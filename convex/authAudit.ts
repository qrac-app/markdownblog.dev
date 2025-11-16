import { internalMutation, query } from "./_generated/server";
import { v } from "convex/values";

export const recordEvent = internalMutation({
  args: {
    userId: v.optional(v.string()),
    eventType: v.string(),
    path: v.optional(v.string()),
    status: v.optional(v.union(v.literal("success"), v.literal("failure"))),
    details: v.optional(v.string()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    await ctx.db.insert("authAudit", {
      userId: args.userId,
      eventType: args.eventType,
      path: args.path,
      status: args.status,
      details: args.details,
      createdAt: Date.now(),
    });
    return null;
  },
});

export const listRecent = query({
  args: { limit: v.optional(v.number()) },
  returns: v.array(
    v.object({
      _id: v.id("authAudit"),
      _creationTime: v.number(),
      userId: v.optional(v.string()),
      eventType: v.string(),
      path: v.optional(v.string()),
      status: v.optional(v.union(v.literal("success"), v.literal("failure"))),
      details: v.optional(v.string()),
      createdAt: v.number(),
    })
  ),
  handler: async (ctx, args) => {
    const limit = Math.max(1, Math.min(args.limit ?? 100, 200));
    const rows = await ctx.db.query("authAudit").order("desc").take(limit);
    return rows;
  },
});
