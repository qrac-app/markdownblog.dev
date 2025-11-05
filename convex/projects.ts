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

    // Order by most recently created
    projects.sort((a, b) => b.createdAt - a.createdAt);
    return projects;
  },
});

export const create = mutation({
  args: {
    companyId: v.id("companies"),
    title: v.string(),
    description: v.optional(v.string()),
    url: v.optional(v.string()),
  },
  returns: v.id("projects"),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    // Ensure user is owner/admin of the company
    const membership = await ctx.db
      .query("companyMembers")
      .withIndex("by_company_and_user", (q) =>
        q.eq("companyId", args.companyId).eq("userId", userId)
      )
      .unique();
    if (!membership || (membership.role !== "owner" && membership.role !== "admin")) {
      throw new Error("Unauthorized: need owner or admin role");
    }

    const now = Date.now();
    const projectId = await ctx.db.insert("projects", {
      userId,
      companyId: args.companyId,
      title: args.title,
      description: args.description,
      url: args.url,
      createdAt: now,
      updatedAt: now,
    });

    return projectId;
  },
});

export const remove = mutation({
  args: { id: v.id("projects") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const project = await ctx.db.get(args.id);
    if (!project) {
      return null;
    }

    const membership = await ctx.db
      .query("companyMembers")
      .withIndex("by_company_and_user", (q) =>
        q.eq("companyId", project.companyId).eq("userId", userId)
      )
      .unique();
    if (!membership || (membership.role !== "owner" && membership.role !== "admin")) {
      throw new Error("Unauthorized: need owner or admin role");
    }
    // Cascade delete blogs and posts under this project
    const blogs = await ctx.db
      .query("blogs")
      .withIndex("by_project", (q) => q.eq("projectId", args.id))
      .collect();
    for (const blog of blogs) {
      const posts = await ctx.db
        .query("blogPosts")
        .withIndex("by_blog", (q) => q.eq("blogId", blog._id))
        .collect();
      for (const post of posts) {
        await ctx.db.delete(post._id);
      }
      await ctx.db.delete(blog._id);
    }
    await ctx.db.delete(args.id);
    return null;
  },
});

export const update = mutation({
  args: {
    id: v.id("projects"),
    title: v.optional(v.string()),
    description: v.optional(v.string()),
    url: v.optional(v.string()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const project = await ctx.db.get(args.id);
    if (!project) return null;

    const membership = await ctx.db
      .query("companyMembers")
      .withIndex("by_company_and_user", (q) =>
        q.eq("companyId", project.companyId).eq("userId", userId)
      )
      .unique();
    if (!membership || (membership.role !== "owner" && membership.role !== "admin")) {
      throw new Error("Unauthorized: need owner or admin role");
    }

    const patch: Partial<Doc<"projects">> = {};
    if (args.title !== undefined) patch.title = args.title;
    if (args.description !== undefined) patch.description = args.description;
    if (args.url !== undefined) patch.url = args.url;
    patch.updatedAt = Date.now();
    await ctx.db.patch(args.id, patch);
    return null;
  },
});
