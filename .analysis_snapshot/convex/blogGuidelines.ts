import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { HttpError } from "./lib/error";

export const set = mutation({
  args: {
    blogId: v.id("blogs"),
    items: v.array(
      v.object({
        guidelineType: v.union(
          v.literal("important"),
          v.literal("formatting"),
          v.literal("style"),
          v.literal("tone")
        ),
        content: v.optional(v.string()),
        selectedOptions: v.optional(v.array(v.string())),
        order: v.number(),
      })
    ),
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

    const existing = await ctx.db
      .query("blogGuidelines")
      .withIndex("by_blog", (q) => q.eq("blogId", args.blogId))
      .collect();
    for (const g of existing) await ctx.db.delete(g._id);

    const now = Date.now();
    for (const item of args.items) {
      await ctx.db.insert("blogGuidelines", {
        blogId: args.blogId,
        guidelineType: item.guidelineType,
        content: item.content,
        selectedOptions: item.selectedOptions,
        order: item.order,
        createdAt: now,
        updatedAt: now,
      });
    }
    return null;
  },
});

export const list = query({
  args: { blogId: v.id("blogs") },
  returns: v.array(
    v.object({
      guidelineType: v.union(
        v.literal("important"),
        v.literal("formatting"),
        v.literal("style"),
        v.literal("tone")
      ),
      content: v.optional(v.string()),
      selectedOptions: v.optional(v.array(v.string())),
    })
  ),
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
      .query("blogGuidelines")
      .withIndex("by_blog_and_order", (q) => q.eq("blogId", args.blogId))
      .order("asc")
      .collect();
    return rows.map((r) => ({ guidelineType: r.guidelineType, content: r.content, selectedOptions: r.selectedOptions }));
  },
});
