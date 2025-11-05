import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";
import { getAuthUserId } from "@convex-dev/auth/server";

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
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const project = await ctx.db.get(args.projectId);
    if (!project) {
      throw new Error("Project not found");
    }
    const membership = await ctx.db
      .query("companyMembers")
      .withIndex("by_company_and_user", (q) =>
        q.eq("companyId", project.companyId).eq("userId", userId)
      )
      .unique();
    if (!membership && project.userId !== userId) {
      throw new Error("Unauthorized");
    }

    const now = Date.now();
    const blogId = await ctx.db.insert("blogs", {
      projectId: args.projectId,
      title: args.title,
      description: args.description,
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
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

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
      throw new Error("Unauthorized");
    }

    const patch: Partial<Doc<"blogs">> = {};
    if (args.title !== undefined) patch.title = args.title;
    if (args.description !== undefined) patch.description = args.description;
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
    if (!userId) throw new Error("Not authenticated");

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
      throw new Error("Unauthorized");
    }

    // Cascade delete blog posts under this blog
    const posts = await ctx.db
      .query("blogPosts")
      .withIndex("by_blog", (q) => q.eq("blogId", args.id))
      .collect();
    for (const post of posts) {
      await ctx.db.delete(post._id);
    }
    await ctx.db.delete(args.id);
    return null;
  },
});
