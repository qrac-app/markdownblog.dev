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
    const isProjectOwner = project.userId === userId;
    const isCompanyAdmin =
      membership && (membership.role === "owner" || membership.role === "admin");
    if (!isProjectOwner && !isCompanyAdmin) {
      throw new Error("Unauthorized");
    }

    // Cascade delete blog posts under this blog
    const posts = await ctx.db
      .query("blogPosts")
      .withIndex("by_blog", (q) => q.eq("blogId", args.id))
      .collect();
    for (const post of posts) {
      const postKeywords = await ctx.db
        .query("postKeywords")
        .withIndex("by_post", (q) => q.eq("postId", post._id))
        .collect();
      for (const keyword of postKeywords) await ctx.db.delete(keyword._id);

      const outlines = await ctx.db
        .query("postOutlineItems")
        .withIndex("by_post", (q) => q.eq("postId", post._id))
        .collect();
      for (const outline of outlines) await ctx.db.delete(outline._id);

      const attachments = await ctx.db
        .query("postAttachments")
        .withIndex("by_post", (q) => q.eq("postId", post._id))
        .collect();
      for (const attachment of attachments) await ctx.db.delete(attachment._id);

      const components = await ctx.db
        .query("postComponents")
        .withIndex("by_post", (q) => q.eq("postId", post._id))
        .collect();
      for (const component of components) await ctx.db.delete(component._id);

      const shareAccess = await ctx.db
        .query("postShareAccess")
        .withIndex("by_post", (q) => q.eq("postId", post._id))
        .collect();
      for (const share of shareAccess) await ctx.db.delete(share._id);

      const postDocs = await ctx.db
        .query("inputDocuments")
        .withIndex("by_entityType_and_entityId", (q) =>
          q.eq("entityType", "post").eq("entityId", post._id)
        )
        .collect();
      for (const doc of postDocs) await ctx.db.delete(doc._id);

      const postSources = await ctx.db
        .query("sources")
        .withIndex("by_entityType_and_entityId", (q) =>
          q.eq("entityType", "post").eq("entityId", post._id)
        )
        .collect();
      for (const source of postSources) await ctx.db.delete(source._id);

      await ctx.db.delete(post._id);
    }

    const blogKeywords = await ctx.db
      .query("blogKeywords")
      .withIndex("by_blog", (q) => q.eq("blogId", args.id))
      .collect();
    for (const keyword of blogKeywords) await ctx.db.delete(keyword._id);

    const blogGuidelines = await ctx.db
      .query("blogGuidelines")
      .withIndex("by_blog", (q) => q.eq("blogId", args.id))
      .collect();
    for (const guideline of blogGuidelines) await ctx.db.delete(guideline._id);

    const blogDocs = await ctx.db
      .query("inputDocuments")
      .withIndex("by_entityType_and_entityId", (q) =>
        q.eq("entityType", "blog").eq("entityId", args.id)
      )
      .collect();
    for (const doc of blogDocs) await ctx.db.delete(doc._id);

    const blogSources = await ctx.db
      .query("sources")
      .withIndex("by_entityType_and_entityId", (q) =>
        q.eq("entityType", "blog").eq("entityId", args.id)
      )
      .collect();
    for (const source of blogSources) await ctx.db.delete(source._id);

    await ctx.db.delete(args.id);
    return null;
  },
});
