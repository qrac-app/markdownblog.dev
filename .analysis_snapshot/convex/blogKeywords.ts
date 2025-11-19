import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { mutation, query } from "./_generated/server";
import { HttpError } from "./lib/error";

export const set = mutation({
  args: {
    blogId: v.id("blogs"),
    keywords: v.array(v.string()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new HttpError("Not authenticated", 401);

    const blog = await ctx.db.get(args.blogId);
    if (!blog) throw new HttpError("Blog not found", 404);
    const project = await ctx.db.get(blog.projectId);
    if (!project) throw new HttpError("Project not found", 404);
    const membership = await ctx.db
      .query("companyMembers")
      .withIndex("by_company_and_user", (q) => q.eq("companyId", project.companyId).eq("userId", userId))
      .unique();
    if (!membership && project.userId !== userId) throw new HttpError("Unauthorized", 403);

    const now = Date.now();
    const existing = await ctx.db
      .query("blogKeywords")
      .withIndex("by_blog", (q) => q.eq("blogId", args.blogId))
      .collect();
    for (const k of existing) await ctx.db.delete(k._id);
    for (const keyword of args.keywords) {
      await ctx.db.insert("blogKeywords", { blogId: args.blogId, keyword, createdAt: now });
    }
    return null;
  },
});

export const list = query({
  args: { blogId: v.id("blogs") },
  returns: v.array(v.string()),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new HttpError("Not authenticated", 401);

    const blog = await ctx.db.get(args.blogId);
    if (!blog) throw new HttpError("Blog not found", 404);
    const project = await ctx.db.get(blog.projectId);
    if (!project) throw new HttpError("Project not found", 404);
    const membership = await ctx.db
      .query("companyMembers")
      .withIndex("by_company_and_user", (q) => q.eq("companyId", project.companyId).eq("userId", userId))
      .unique();
    if (!membership && project.userId !== userId) throw new HttpError("Unauthorized", 403);

    const rows = await ctx.db
      .query("blogKeywords")
      .withIndex("by_blog", (q) => q.eq("blogId", args.blogId))
      .order("asc")
      .collect();
    return rows.map((r) => r.keyword);
  },
});
