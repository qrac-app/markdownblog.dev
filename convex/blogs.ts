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
