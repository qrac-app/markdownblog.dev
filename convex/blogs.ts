import { v } from "convex/values";
import { mutation, query, internalMutation } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";
import { getAuthUserId } from "@convex-dev/auth/server";
import { deleteBlogCascade } from "./lib/cascade";
import { HttpError } from "./lib/error";

export const list = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return [];
    }

    const projects: Array<Doc<"projects">> = await ctx.runQuery(
      internal.access.listAccessibleProjects,
      {}
    );

    const blogs = [];
    for (const project of projects) {
      const projectBlogs = await ctx.db
        .query("blogs")
        .withIndex("by_project", (q) => q.eq("projectId", project._id))
        .collect();
      blogs.push(...projectBlogs);
    }

    return blogs;
  },
});

export const create = mutation({
  args: {
    projectId: v.id("projects"),
    title: v.string(),
    description: v.optional(v.string()),
    url: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new HttpError("Not authenticated", 401);
    }

    const project = await ctx.db.get(args.projectId);
    if (!project) {
      throw new HttpError("Project not found", 404);
    }
    const membership = await ctx.db
      .query("companyMembers")
      .withIndex("by_company_and_user", (q) =>
        q.eq("companyId", project.companyId).eq("userId", userId)
      )
      .unique();
    if (!membership && project.userId !== userId) {
      throw new HttpError("Unauthorized", 403);
    }

    const now = Date.now();
    const slug = await generateUniqueBlogSlug(ctx, args.title);
    const blogId = await ctx.db.insert("blogs", {
      projectId: args.projectId,
      title: args.title,
      description: args.description,
      url: args.url,
      slug,
      createdAt: now,
      updatedAt: now,
    });

    return blogId;
  },
});

export const update = mutation({
  args: {
    id: v.id("blogs"),
    title: v.optional(v.string()),
    description: v.optional(v.string()),
    url: v.optional(v.string()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new HttpError("Not authenticated", 401);

    const blog = await ctx.db.get(args.id);
    if (!blog) return null;
    const project = await ctx.db.get(blog.projectId);
    if (!project) return null;
    const membership = await ctx.db
      .query("companyMembers")
      .withIndex("by_company_and_user", (q) =>
        q.eq("companyId", project.companyId).eq("userId", userId)
      )
      .unique();
    if (!membership && project.userId !== userId) {
      throw new HttpError("Unauthorized", 403);
    }

    const patch: Partial<Doc<"blogs">> = {};
    if (args.title !== undefined) patch.title = args.title;
    if (args.description !== undefined) patch.description = args.description;
    if (args.url !== undefined) patch.url = args.url;
    patch.updatedAt = Date.now();
    await ctx.db.patch(args.id, patch);
    return null;
  },
});

export const remove = mutation({
  args: { id: v.id("blogs") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new HttpError("Not authenticated", 401);

    const blog = await ctx.db.get(args.id);
    if (!blog) return null;
    const project = await ctx.db.get(blog.projectId);
    if (!project) return null;
    const membership = await ctx.db
      .query("companyMembers")
      .withIndex("by_company_and_user", (q) =>
        q.eq("companyId", project.companyId).eq("userId", userId)
      )
      .unique();
    const isProjectOwner = project.userId === userId;
    const isCompanyAdmin =
      membership && (membership.role === "owner" || membership.role === "admin");
    if (!isProjectOwner && !isCompanyAdmin) {
      throw new HttpError("Unauthorized", 403);
    }

    await deleteBlogCascade(ctx, args.id);
    return null;
  },
});

async function generateUniqueBlogSlug(ctx: any, baseTitle: string) {
  const base = baseTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  let candidate = base || "blog";
  let n = 1;
  while (await ctx.db
    .query("blogs")
    .withIndex("by_slug", (q: any) => q.eq("slug", candidate))
    .unique()) {
    candidate = `${base}-${n++}`;
  }
  return candidate;
}

export const backfillSlugs = internalMutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    for await (const b of ctx.db.query("blogs")) {
      const s = (b as Doc<"blogs">).slug as string | undefined;
      if (!s || !s.trim()) {
        const slug = await generateUniqueBlogSlug(ctx, (b as Doc<"blogs">).title);
        await ctx.db.patch((b as Doc<"blogs">)._id, { slug });
      }
    }
    return null;
  },
});
