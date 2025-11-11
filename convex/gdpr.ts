import { query, mutation, action, internalAction, internalQuery, internalMutation } from "./_generated/server";
import type { QueryCtx, MutationCtx } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { internal, api } from "./_generated/api";
import { HttpError } from "./lib/error";

const THREE_HOURS_MS = 3 * 60 * 60 * 1000;

type AnyCtx = QueryCtx | MutationCtx;
const computeExportCapability = async (ctx: AnyCtx, userId: string) => {
  const pendingExisting = await ctx.db
    .query("userDataExports")
    .withIndex("by_user_and_status", (q) => q.eq("userId", userId).eq("status", "pending"))
    .take(1);

  const latest = await ctx.db
    .query("userDataExports")
    .withIndex("by_user_and_created", (q) => q.eq("userId", userId))
    .order("desc")
    .take(1);

  const last = latest[0];
  const lastExportAt = last && last.status !== "failed" ? last.createdAt : undefined;
  const nextAvailableAt = lastExportAt !== undefined ? lastExportAt + THREE_HOURS_MS : undefined;

  let latestExportUrl: string | undefined;
  const latestCompleted =
    last?.status === "completed"
      ? last
      : (
        await ctx.db
          .query("userDataExports")
          .withIndex("by_user_and_status", (q) =>
            q.eq("userId", userId).eq("status", "completed")
          )
          .order("desc")
          .take(1)
      )[0];
  if (latestCompleted?.fileId) {
    const url = await ctx.storage.getUrl(latestCompleted.fileId);
    if (url) latestExportUrl = url;
  }

  const canExport = pendingExisting.length > 0 ? false : !nextAvailableAt || Date.now() >= nextAvailableAt;
  return { canExport, nextAvailableAt, lastExportAt, latestExportUrl };
};

export const getExportCapability = query({
  args: {},
  returns: v.object({
    canExport: v.boolean(),
    nextAvailableAt: v.optional(v.number()),
    lastExportAt: v.optional(v.number()),
    latestExportUrl: v.optional(v.string()),
  }),
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return { canExport: false };
    }

    const { canExport, nextAvailableAt, lastExportAt, latestExportUrl } = await computeExportCapability(ctx, userId);
    return { canExport, nextAvailableAt, lastExportAt, latestExportUrl };
  },
});

export const requestExport = mutation({
  args: {},
  returns: v.object({ exportId: v.id("userDataExports") }),
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new HttpError("Not authenticated", 401);

    // Enforce single pending export per user and cooldown atomically within this mutation
    const pendingExisting = await ctx.db
      .query("userDataExports")
      .withIndex("by_user_and_status", (q) => q.eq("userId", userId).eq("status", "pending"))
      .take(1);

    if (pendingExisting.length > 0) {
      throw new HttpError("Export already pending. Please wait for completion.", 429);
    }

    const latest = await ctx.db
      .query("userDataExports")
      .withIndex("by_user_and_created", (q) => q.eq("userId", userId))
      .order("desc")
      .take(1);

    const last = latest[0];
    const lastExportAt = last && last.status !== "failed" ? last.createdAt : undefined;
    const nextAvailableAt = lastExportAt !== undefined ? lastExportAt + THREE_HOURS_MS : undefined;
    const canExport = !nextAvailableAt || Date.now() >= nextAvailableAt;
    if (!canExport) {
      const waitMs = (nextAvailableAt ?? Date.now()) - Date.now();
      throw new HttpError(
        `Export not available yet. Try again in ${Math.ceil(waitMs / 60000)} minutes`,
        429
      );
    }

    const exportId = await ctx.db.insert("userDataExports", {
      userId,
      status: "pending",
      createdAt: Date.now(),
      metadata: undefined,
      fileId: undefined,
      completedAt: undefined,
      errorMessage: undefined,
    });

    // Return exportId; client will call a public action to start processing
    return { exportId };
  },
});

export const startExport = action({
  args: { exportId: v.id("userDataExports") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new HttpError("Not authenticated", 401);

    const row = await ctx.runQuery(internal.gdpr.getExportById, { exportId: args.exportId });
    if (!row) throw new HttpError("Export job not found", 404);
    if (row.userId !== userId) throw new HttpError("Forbidden", 403);

    await ctx.runAction(internal.gdpr.generateUserExport, { exportId: args.exportId });
    return null;
  },
});

export const getExportById = internalQuery({
  args: { exportId: v.id("userDataExports") },
  returns: v.union(
    v.object({
      _id: v.id("userDataExports"),
      _creationTime: v.number(),
      userId: v.string(),
      status: v.union(v.literal("pending"), v.literal("completed"), v.literal("failed")),
      fileId: v.optional(v.id("_storage")),
      errorMessage: v.optional(v.string()),
      createdAt: v.number(),
      completedAt: v.optional(v.number()),
      metadata: v.optional(v.string()),
    }),
    v.null()
  ),
  handler: async (ctx, args) => {
    const row = await ctx.db.get(args.exportId);
    return row ?? null;
  },
});

export const markExportCompleted = internalMutation({
  args: { exportId: v.id("userDataExports"), fileId: v.id("_storage") },
  returns: v.null(),
  handler: async (ctx, args) => {
    await ctx.db.patch(args.exportId, { status: "completed", fileId: args.fileId, completedAt: Date.now() });
    return null;
  },
});

export const markExportFailed = internalMutation({
  args: { exportId: v.id("userDataExports"), errorMessage: v.string() },
  returns: v.null(),
  handler: async (ctx, args) => {
    await ctx.db.patch(args.exportId, { status: "failed", errorMessage: args.errorMessage });
    return null;
  },
});

export const collectUserData = internalQuery({
  args: { userId: v.string() },
  returns: v.string(),
  handler: async (ctx, args) => {
    const { userId } = args;

    // Companies owned by the user
    const companies = await ctx.db
      .query("companies")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    // Memberships
    const companyMembers = await ctx.db
      .query("companyMembers")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    // Company preferences per owned company
    const companyPreferences = [] as Array<any>;
    for (const c of companies) {
      const prefs = await ctx.db
        .query("companyPreferences")
        .withIndex("by_company", (q) => q.eq("companyId", c._id))
        .collect();
      companyPreferences.push(...prefs);
    }

    // API Keys
    const apiKeys = await ctx.db
      .query("apiKeys")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    // Projects owned by the user
    const projects = await ctx.db
      .query("projects")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    // Blogs for owned projects
    const blogs = [] as Array<any>;
    for (const p of projects) {
      const bs = await ctx.db
        .query("blogs")
        .withIndex("by_project", (q) => q.eq("projectId", p._id))
        .collect();
      blogs.push(...bs);
    }

    const blogKeywords = [] as Array<any>;
    const blogGuidelines = [] as Array<any>;
    for (const b of blogs) {
      const bks = await ctx.db
        .query("blogKeywords")
        .withIndex("by_blog", (q) => q.eq("blogId", b._id))
        .collect();
      blogKeywords.push(...bks);

      const gls = await ctx.db
        .query("blogGuidelines")
        .withIndex("by_blog", (q) => q.eq("blogId", b._id))
        .collect();
      blogGuidelines.push(...gls);
    }

    // Posts by the user
    const blogPosts = await ctx.db
      .query("blogPosts")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    const postKeywords = [] as Array<any>;
    const postOutlineItems = [] as Array<any>;
    const postAttachments = [] as Array<any>;
    const postComponents = [] as Array<any>;
    const postShareAccess = [] as Array<any>;
    const generationJobs = [] as Array<any>;
    for (const post of blogPosts) {
      const pks = await ctx.db
        .query("postKeywords")
        .withIndex("by_post", (q) => q.eq("postId", post._id))
        .collect();
      postKeywords.push(...pks);

      const outlines = await ctx.db
        .query("postOutlineItems")
        .withIndex("by_post", (q) => q.eq("postId", post._id))
        .collect();
      postOutlineItems.push(...outlines);

      const attachments = await ctx.db
        .query("postAttachments")
        .withIndex("by_post", (q) => q.eq("postId", post._id))
        .collect();
      postAttachments.push(...attachments);

      const comps = await ctx.db
        .query("postComponents")
        .withIndex("by_post", (q) => q.eq("postId", post._id))
        .collect();
      postComponents.push(...comps);

      const shares = await ctx.db
        .query("postShareAccess")
        .withIndex("by_post", (q) => q.eq("postId", post._id))
        .collect();
      postShareAccess.push(...shares);

      const jobs = await ctx.db
        .query("generationJobs")
        .withIndex("by_post", (q) => q.eq("postId", post._id))
        .collect();
      generationJobs.push(...jobs);
    }

    // Entity sources and input documents (company, project, blog, post)
    const sources = [] as Array<any>;
    const inputDocuments = [] as Array<any>;
    for (const c of companies) {
      sources.push(
        ...await ctx.db
          .query("sources")
          .withIndex("by_entityType_and_entityId", (q) => q.eq("entityType", "company").eq("entityId", c._id))
          .collect()
      );
      inputDocuments.push(
        ...await ctx.db
          .query("inputDocuments")
          .withIndex("by_entityType_and_entityId", (q) => q.eq("entityType", "company").eq("entityId", c._id))
          .collect()
      );
    }
    for (const p of projects) {
      sources.push(
        ...await ctx.db
          .query("sources")
          .withIndex("by_entityType_and_entityId", (q) => q.eq("entityType", "project").eq("entityId", p._id))
          .collect()
      );
      inputDocuments.push(
        ...await ctx.db
          .query("inputDocuments")
          .withIndex("by_entityType_and_entityId", (q) => q.eq("entityType", "project").eq("entityId", p._id))
          .collect()
      );
    }
    for (const b of blogs) {
      sources.push(
        ...await ctx.db
          .query("sources")
          .withIndex("by_entityType_and_entityId", (q) => q.eq("entityType", "blog").eq("entityId", b._id))
          .collect()
      );
      inputDocuments.push(
        ...await ctx.db
          .query("inputDocuments")
          .withIndex("by_entityType_and_entityId", (q) => q.eq("entityType", "blog").eq("entityId", b._id))
          .collect()
      );
    }
    for (const post of blogPosts) {
      sources.push(
        ...await ctx.db
          .query("sources")
          .withIndex("by_entityType_and_entityId", (q) => q.eq("entityType", "post").eq("entityId", post._id))
          .collect()
      );
      inputDocuments.push(
        ...await ctx.db
          .query("inputDocuments")
          .withIndex("by_entityType_and_entityId", (q) => q.eq("entityType", "post").eq("entityId", post._id))
          .collect()
      );
    }

    // Usage and preferences
    const usage = await ctx.db
      .query("usage")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    const entityPreferences = await ctx.db
      .query("entityPreferences")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    const exportData = {
      version: 1,
      generatedAt: Date.now(),
      userId,
      companies,
      companyMembers,
      companyPreferences,
      apiKeys,
      projects,
      blogs,
      blogKeywords,
      blogGuidelines,
      blogPosts,
      postKeywords,
      postOutlineItems,
      postAttachments,
      postComponents,
      postShareAccess,
      generationJobs,
      sources,
      inputDocuments,
      usage,
      entityPreferences,
    };

    return JSON.stringify(exportData);
  },
});

export const generateUserExport = internalAction({
  args: { exportId: v.id("userDataExports") },
  returns: v.null(),
  handler: async (ctx, args) => {
    try {
      const row = await ctx.runQuery(internal.gdpr.getExportById, { exportId: args.exportId });
      if (!row) throw new Error("Export job not found");
      const jsonString: string = await ctx.runQuery(internal.gdpr.collectUserData, { userId: row.userId });

      // Add signed URLs for storage-backed items
      const parsed = JSON.parse(jsonString) as Record<string, unknown>;
      const addUrl = async (item: any) => {
        if (item?.storageId) {
          const url = await ctx.storage.getUrl(item.storageId);
          if (url) item.fileUrl = url;
        }
      };
      for (const key of ["inputDocuments", "postAttachments"]) {
        const arr = parsed[key] as Array<any> | undefined;
        if (Array.isArray(arr)) {
          for (const it of arr) await addUrl(it);
        }
      }

      const finalString = JSON.stringify(parsed);
      const blob = new Blob([finalString], { type: "application/json" });
      const fileId = await ctx.storage.store(blob);
      await ctx.runMutation(internal.gdpr.markExportCompleted, { exportId: args.exportId, fileId });
      return null;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      await ctx.runMutation(internal.gdpr.markExportFailed, { exportId: args.exportId, errorMessage: message });
      return null;
    }
  },
});
