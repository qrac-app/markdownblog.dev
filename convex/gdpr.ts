"use node";

import { query, mutation, action, internalAction, internalQuery, internalMutation } from "./_generated/server";
import type { QueryCtx, MutationCtx } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { internal } from "./_generated/api";
import { HttpError } from "./lib/error";
import { Id } from "./_generated/dataModel";

const THREE_HOURS_MS = 3 * 60 * 60 * 1000;
const STORAGE_BACKED_COLLECTIONS = ["inputDocuments", "postAttachments"] as const;
const maxEmbedBytes = 10 * 1024 * 1024; // 10MB threshold for base64 embedding

type AnyCtx = QueryCtx | MutationCtx;
const getCooldown = async (ctx: AnyCtx, userId: string) => {
  const latest = await ctx.db
    .query("userDataExports")
    .withIndex("by_user_and_created", (q) => q.eq("userId", userId))
    .order("desc")
    .take(1);

  const last = latest[0];
  const lastExportAt = last && last.status !== "failed" ? last.createdAt : undefined;
  const nextAvailableAt = lastExportAt !== undefined ? lastExportAt + THREE_HOURS_MS : undefined;
  return { lastExportAt, nextAvailableAt };
};
const computeExportCapability = async (ctx: AnyCtx, userId: string) => {
  const pendingExisting = await ctx.db
    .query("userDataExports")
    .withIndex("by_user_and_status", (q) => q.eq("userId", userId).eq("status", "pending"))
    .take(1);

  const { lastExportAt, nextAvailableAt } = await getCooldown(ctx, userId);

  let latestExportUrl: string | undefined;
  // Determine latest completed export to provide a convenience URL
  const latest = await ctx.db
    .query("userDataExports")
    .withIndex("by_user_and_created", (q) => q.eq("userId", userId))
    .order("desc")
    .take(1);
  const last = latest[0];
  const latestCompleted =
    last?.status === "completed"
      ? last
      : (
        await ctx.db
          .query("userDataExports")
          .withIndex("by_user_and_status", (q) => q.eq("userId", userId).eq("status", "completed"))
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

    const { nextAvailableAt } = await getCooldown(ctx, userId);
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

    // Double-check uniqueness within the transaction: ensure single pending per user.
    const pendings = await ctx.db
      .query("userDataExports")
      .withIndex("by_user_and_status", (q) => q.eq("userId", userId).eq("status", "pending"))
      .take(2);
    if (pendings.length > 1) {
      // Avoid clutter: delete the newly created duplicate and return 429.
      await ctx.db.delete(exportId);
      throw new HttpError("Export already pending. Please wait for completion.", 429);
    }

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
    const companyPreferences = (
      await Promise.all(
        companies.map((c) =>
          ctx.db
            .query("companyPreferences")
            .withIndex("by_company", (q) => q.eq("companyId", c._id))
            .collect()
        )
      )
    ).flat();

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
    const blogs = (
      await Promise.all(
        projects.map((p) =>
          ctx.db
            .query("blogs")
            .withIndex("by_project", (q) => q.eq("projectId", p._id))
            .collect()
        )
      )
    ).flat();

    const blogKeywords = (
      await Promise.all(
        blogs.map((b) =>
          ctx.db
            .query("blogKeywords")
            .withIndex("by_blog", (q) => q.eq("blogId", b._id))
            .collect()
        )
      )
    ).flat();
    const blogGuidelines = (
      await Promise.all(
        blogs.map((b) =>
          ctx.db
            .query("blogGuidelines")
            .withIndex("by_blog", (q) => q.eq("blogId", b._id))
            .collect()
        )
      )
    ).flat();

    // Posts by the user
    const blogPosts = await ctx.db
      .query("blogPosts")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    const [
      postKeywords,
      postOutlineItems,
      postAttachments,
      postComponents,
      postShareAccess,
      generationJobs,
    ] = await Promise.all([
      Promise.all(
        blogPosts.map((post) =>
          ctx.db
            .query("postKeywords")
            .withIndex("by_post", (q) => q.eq("postId", post._id))
            .collect()
        )
      ).then((res) => res.flat()),
      Promise.all(
        blogPosts.map((post) =>
          ctx.db
            .query("postOutlineItems")
            .withIndex("by_post", (q) => q.eq("postId", post._id))
            .collect()
        )
      ).then((res) => res.flat()),
      Promise.all(
        blogPosts.map((post) =>
          ctx.db
            .query("postAttachments")
            .withIndex("by_post", (q) => q.eq("postId", post._id))
            .collect()
        )
      ).then((res) => res.flat()),
      Promise.all(
        blogPosts.map((post) =>
          ctx.db
            .query("postComponents")
            .withIndex("by_post", (q) => q.eq("postId", post._id))
            .collect()
        )
      ).then((res) => res.flat()),
      Promise.all(
        blogPosts.map((post) =>
          ctx.db
            .query("postShareAccess")
            .withIndex("by_post", (q) => q.eq("postId", post._id))
            .collect()
        )
      ).then((res) => res.flat()),
      Promise.all(
        blogPosts.map((post) =>
          ctx.db
            .query("generationJobs")
            .withIndex("by_post", (q) => q.eq("postId", post._id))
            .collect()
        )
      ).then((res) => res.flat()),
    ]);

    // Entity sources and input documents (company, project, blog, post)
    const entityPairs = [
      ...companies.map((c) => ({ entityType: "company" as const, entityId: c._id })),
      ...projects.map((p) => ({ entityType: "project" as const, entityId: p._id })),
      ...blogs.map((b) => ({ entityType: "blog" as const, entityId: b._id })),
      ...blogPosts.map((post) => ({ entityType: "post" as const, entityId: post._id })),
    ];

    const [sources, inputDocuments] = await Promise.all([
      Promise.all(
        entityPairs.map(({ entityType, entityId }) =>
          ctx.db
            .query("sources")
            .withIndex("by_entityType_and_entityId", (q) =>
              q.eq("entityType", entityType).eq("entityId", entityId)
            )
            .collect()
        )
      ).then((res) => res.flat()),
      Promise.all(
        entityPairs.map(({ entityType, entityId }) =>
          ctx.db
            .query("inputDocuments")
            .withIndex("by_entityType_and_entityId", (q) =>
              q.eq("entityType", entityType).eq("entityId", entityId)
            )
            .collect()
        )
      ).then((res) => res.flat()),
    ]);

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
      const addFileData = async (item: any) => {
        if (!item?.storageId) return;
        const url = await ctx.storage.getUrl(item.storageId as Id<"_storage">);
        if (!url) {
          console.warn(`Failed to generate URL for storage item: ${item.storageId}`);
          return;
        }
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 30000);
        try {
          const res = await fetch(url, { signal: controller.signal });
          clearTimeout(timeoutId);
          if (!res.ok) {
            console.warn(`Failed to fetch storage item: ${item.storageId} status=${res.status}`);
            return;
          }

          const ct = res.headers.get("content-type");
          if (ct && !item.fileType) item.fileType = ct;

          const contentLengthHeader = res.headers.get("content-length");
          const sizeHint = contentLengthHeader ? parseInt(contentLengthHeader, 10) : null;

          // Large file fallback: return signed URL instead of embedding base64
          if (sizeHint !== null && Number.isFinite(sizeHint) && sizeHint > maxEmbedBytes) {
            item.fileBase64 = null;
            item.fileUrl = url;
            item.fileSize = sizeHint;
            try { await res.body?.cancel?.(); } catch {}
            return;
          }

          const arrayBuffer = await res.arrayBuffer();
          const byteLength = arrayBuffer.byteLength;
          if (byteLength > maxEmbedBytes) {
            item.fileBase64 = null;
            item.fileUrl = url;
            item.fileSize = byteLength;
            return;
          }

          const base64 = Buffer.from(arrayBuffer).toString("base64");
          item.fileBase64 = base64;
          if (!item.fileSize) item.fileSize = byteLength;
        } catch (err) {
          clearTimeout(timeoutId);
          console.warn(`Timeout or error fetching storage item: ${item.storageId}`, err);
        }
      };

      await Promise.all(
        STORAGE_BACKED_COLLECTIONS.flatMap((key) => {
          const arr = parsed[key] as Array<any> | undefined;
          return Array.isArray(arr) ? arr.map((it) => addFileData(it)) : [];
        })
      );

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
