import { internalQuery } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import type { Doc } from "./_generated/dataModel";

export const listAccessibleProjects = internalQuery({
  args: {},
  returns: v.array(
    v.object({
      _id: v.id("projects"),
      _creationTime: v.number(),
      userId: v.string(),
      companyId: v.id("companies"),
      title: v.string(),
      description: v.optional(v.string()),
      url: v.optional(v.string()),
      createdAt: v.number(),
      updatedAt: v.number(),
    })
  ),
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    const owned = await ctx.db
      .query("projects")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    const memberships = await ctx.db
      .query("companyMembers")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    const memberProjects: Array<Doc<"projects">> = [];
    for (const m of memberships) {
      const projects = await ctx.db
        .query("projects")
        .withIndex("by_company", (q) => q.eq("companyId", m.companyId))
        .collect();
      memberProjects.push(...projects);
    }

    const dedup = new Map<string, Doc<"projects">>();
    for (const p of [...owned, ...memberProjects]) {
      dedup.set(p._id, p);
    }
    return Array.from(dedup.values());
  },
});
