import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { HttpError } from "./lib/error";

export const set = mutation({
  args: {
    projectId: v.id("projects"),
    keywords: v.array(v.string()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new HttpError("Not authenticated", 401);

    const project = await ctx.db.get(args.projectId);
    if (!project) throw new HttpError("Project not found", 404);

    const membership = await ctx.db
      .query("companyMembers")
      .withIndex("by_company_and_user", (q) => q.eq("companyId", project.companyId).eq("userId", userId))
      .unique();
    if (!membership && project.userId !== userId) throw new HttpError("Unauthorized", 403);

    const now = Date.now();
    const existing = await ctx.db
      .query("projectKeywords")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .collect();
    for (const k of existing) await ctx.db.delete(k._id);
    for (const keyword of args.keywords) {
      await ctx.db.insert("projectKeywords", { projectId: args.projectId, keyword, createdAt: now });
    }
    return null;
  },
});

export const list = query({
  args: { projectId: v.id("projects") },
  returns: v.array(v.string()),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new HttpError("Not authenticated", 401);

    const project = await ctx.db.get(args.projectId);
    if (!project) throw new HttpError("Project not found", 404);

    const membership = await ctx.db
      .query("companyMembers")
      .withIndex("by_company_and_user", (q) => q.eq("companyId", project.companyId).eq("userId", userId))
      .unique();
    if (!membership && project.userId !== userId) throw new HttpError("Unauthorized", 403);

    const rows = await ctx.db
      .query("projectKeywords")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .order("asc")
      .collect();
    return rows.map((r) => r.keyword);
  },
});
