import { internalMutation, internalQuery, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { sha256Hex, randomKey } from "./lib/crypto";
import { HttpError } from "./lib/error";

export const getByHash = internalQuery({
  args: { keyHash: v.string() },
  returns: v.union(
    v.object({
      _id: v.id("apiKeys"),
      _creationTime: v.number(),
      userId: v.string(),
      keyHash: v.string(),
      name: v.string(),
      lastUsedAt: v.optional(v.number()),
      expiresAt: v.optional(v.number()),
      createdAt: v.number(),
      updatedAt: v.number(),
    }),
    v.null()
  ),
  handler: async (ctx, args) => {
    const key = await ctx.db
      .query("apiKeys")
      .withIndex("by_keyHash", (q) => q.eq("keyHash", args.keyHash))
      .unique();
    return key ?? null;
  },
});

export const touch = internalMutation({
  args: { id: v.id("apiKeys") },
  returns: v.null(),
  handler: async (ctx, args) => {
    await ctx.db.patch(args.id, { lastUsedAt: Date.now() });
    return null;
  },
});

export const create = mutation({
  args: {
    name: v.string(),
    expiresAt: v.optional(v.number()),
  },
  returns: v.object({ key: v.string(), keyId: v.id("apiKeys") }),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new HttpError("Not authenticated", 401);

    const now = Date.now();
    const key = randomKey(32);
    const keyHash = await sha256Hex(key);
    const id = await ctx.db.insert("apiKeys", {
      userId,
      keyHash,
      name: args.name,
      lastUsedAt: undefined,
      expiresAt: args.expiresAt,
      createdAt: now,
      updatedAt: now,
    });

    return { key, keyId: id };
  },
});

export const revoke = mutation({
  args: { id: v.id("apiKeys") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new HttpError("Not authenticated", 401);

    const key = await ctx.db.get(args.id);
    if (!key) throw new HttpError("API key not found", 404);
    if (key.userId !== userId) throw new HttpError("Unauthorized", 403);
    await ctx.db.patch(args.id, { expiresAt: Date.now() });
    return null;
  },
})
