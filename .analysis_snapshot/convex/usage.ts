import { query, internalMutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

export const listRecent = query({
  args: { limit: v.optional(v.number()) },
  returns: v.array(
    v.object({
      _id: v.id("usage"),
      _creationTime: v.number(),
      userId: v.string(),
      externalId: v.optional(v.string()),
      operationType: v.string(),
      status: v.union(
        v.literal("pending"),
        v.literal("completed"),
        v.literal("failed")
      ),
      creditsUsed: v.number(),
      tokensUsed: v.optional(v.number()),
      modelName: v.optional(v.string()),
      metadata: v.optional(v.string()),
      createdAt: v.number(),
    })
  ),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    const limit = Math.max(1, Math.min(args.limit ?? 50, 200));
    const rows = await ctx.db
      .query("usage")
      .withIndex("by_user_and_created", (q) => q.eq("userId", userId))
      .order("desc")
      .take(limit);

    return rows;
  },
});

export const record = internalMutation({
  args: {
    userId: v.string(),
    operationType: v.string(),
    status: v.union(
      v.literal("pending"),
      v.literal("completed"),
      v.literal("failed")
    ),
    creditsUsed: v.number(),
    tokensUsed: v.optional(v.number()),
    modelName: v.optional(v.string()),
    metadata: v.optional(v.string()),
    externalId: v.optional(v.string()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const now = Date.now();
    const base = {
      userId: args.userId,
      operationType: args.operationType,
      status: args.status,
      creditsUsed: args.creditsUsed,
      tokensUsed: args.tokensUsed,
      modelName: args.modelName,
      metadata: args.metadata,
      createdAt: now,
    } as const;
    const doc = args.externalId !== undefined ? { ...base, externalId: args.externalId } : base;
    await ctx.db.insert("usage", doc);
    return null;
  },
});
