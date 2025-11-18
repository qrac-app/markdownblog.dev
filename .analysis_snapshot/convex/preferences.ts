import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { entityTypeValidator, entityIdValidator } from "./validators";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { HttpError } from "./lib/error";

const entityExists = async (
  ctx: MutationCtx | QueryCtx,
  type: "company" | "project" | "blog" | "post",
  id: Id<"companies"> | Id<"projects"> | Id<"blogs"> | Id<"blogPosts">
) => {
  switch (type) {
    case "company":
      return (await ctx.db.get(id as Id<"companies">)) !== null;
    case "project":
      return (await ctx.db.get(id as Id<"projects">)) !== null;
    case "blog":
      return (await ctx.db.get(id as Id<"blogs">)) !== null;
    case "post":
      return (await ctx.db.get(id as Id<"blogPosts">)) !== null;
    default:
      return false;
  }
};

export const listAll = query({
  args: {},
  returns: v.array(
    v.object({
      entityType: entityTypeValidator,
      entityId: entityIdValidator,
      favorite: v.boolean(),
      order: v.number(),
    })
  ),
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    const prefs = await ctx.db
      .query("entityPreferences")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    return prefs.map((p) => ({
      entityType: p.entityType,
      entityId: p.entityId,
      favorite: p.favorite,
      order: p.order,
    }));
  },
});

export const setFavorite = mutation({
  args: {
    entityType: entityTypeValidator,
    entityId: entityIdValidator,
    favorite: v.boolean(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new HttpError("Not authenticated", 401);

    const existing = await ctx.db
      .query("entityPreferences")
      .withIndex("by_user_and_entityType_and_entityId", (q) =>
        q.eq("userId", userId).eq("entityType", args.entityType).eq("entityId", args.entityId)
      )
      .unique();

    const now = Date.now();
    if (existing) {
      await ctx.db.patch(existing._id, { favorite: args.favorite, updatedAt: now });
    } else {
      const exists = await entityExists(ctx, args.entityType, args.entityId);
      if (!exists) throw new HttpError("Entity not found", 404);
      // Place new preference at end of current order range for this user
      const maxPref = await ctx.db
        .query("entityPreferences")
        .withIndex("by_user", (q) => q.eq("userId", userId))
        .order("desc")
        .first();
      const nextOrder = maxPref ? (maxPref.order ?? 0) + 1 : 1;
      await ctx.db.insert("entityPreferences", {
        userId,
        entityType: args.entityType,
        entityId: args.entityId,
        favorite: args.favorite,
        order: nextOrder,
        createdAt: now,
        updatedAt: now,
      });
    }
    return null;
  },
});

export const reorder = mutation({
  args: {
    items: v.array(
      v.object({ entityType: entityTypeValidator, entityId: entityIdValidator, order: v.number() })
    ),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new HttpError("Not authenticated", 401);

    const now = Date.now();
    for (const item of args.items) {
      const existing = await ctx.db
        .query("entityPreferences")
        .withIndex("by_user_and_entityType_and_entityId", (q) =>
          q.eq("userId", userId).eq("entityType", item.entityType).eq("entityId", item.entityId)
        )
        .unique();
      if (existing) {
        await ctx.db.patch(existing._id, { order: item.order, updatedAt: now });
      } else {
        const exists = await entityExists(ctx, item.entityType, item.entityId);
        if (!exists) throw new HttpError("Entity not found", 404);
        await ctx.db.insert("entityPreferences", {
          userId,
          entityType: item.entityType,
          entityId: item.entityId,
          favorite: false,
          order: item.order,
          createdAt: now,
          updatedAt: now,
        });
      }
    }
    return null;
  },
});
