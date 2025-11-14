import { internalMutation, mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { HttpError } from "./lib/error";

const entityTypeValidator = v.union(
  v.literal("company"),
  v.literal("project"),
  v.literal("blog"),
  v.literal("post")
);

const entityIdValidator = v.union(
  v.id("companies"),
  v.id("projects"),
  v.id("blogs"),
  v.id("blogPosts")
);

export const listByEntity = query({
  args: { entityType: entityTypeValidator, entityId: entityIdValidator },
  returns: v.array(
    v.object({
      id: v.id("sources"),
      url: v.string(),
      title: v.optional(v.string()),
      description: v.optional(v.string()),
      order: v.number(),
      createdAt: v.number(),
    })
  ),
  handler: async (ctx, args) => {
    const rows = await ctx.db
      .query("sources")
      .withIndex("by_entityType_and_entityId_and_order", (q) =>
        q.eq("entityType", args.entityType).eq("entityId", args.entityId)
      )
      .order("asc")
      .collect();

    return rows.map((r) => ({
      id: r._id,
      url: r.url,
      title: r.title,
      description: r.description,
      order: r.order,
      createdAt: r.createdAt,
    }));
  },
});

export const create = mutation({
  args: {
    entityType: entityTypeValidator,
    entityId: entityIdValidator,
    url: v.string(),
    title: v.optional(v.string()),
    description: v.optional(v.string()),
    order: v.optional(v.number()),
  },
  returns: v.id("sources"),
  handler: async (ctx, args) => {
    const now = Date.now();

    let order = args.order;
    if (order === undefined) {
      const lastRows = await ctx.db
        .query("sources")
        .withIndex("by_entityType_and_entityId_and_order", (q) =>
          q.eq("entityType", args.entityType).eq("entityId", args.entityId)
        )
        .order("desc")
        .take(1);
      order = lastRows.length ? lastRows[0].order + 1 : 1;
    }

    const id = await ctx.db.insert("sources", {
      entityType: args.entityType,
      entityId: args.entityId,
      url: args.url,
      title: args.title,
      description: args.description,
      order,
      createdAt: now,
    });
    return id;
  },
});

export const update = mutation({
  args: {
    id: v.id("sources"),
    url: v.optional(v.string()),
    title: v.optional(v.string()),
    description: v.optional(v.string()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const existing = await ctx.db.get(args.id);
    if (!existing) throw new HttpError("Source not found", 404);
    await ctx.db.patch(args.id, {
      url: args.url ?? existing.url,
      title: args.title ?? existing.title,
      description: args.description ?? existing.description,
    });
    return null;
  },
});

export const reorder = mutation({
  args: {
    items: v.array(
      v.object({ id: v.id("sources"), order: v.number() })
    ),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    for (const { id, order } of args.items) {
      await ctx.db.patch(id, { order });
    }
    return null;
  },
});

export const remove = mutation({
  args: { id: v.id("sources") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const existing = await ctx.db.get(args.id);
    if (!existing) throw new HttpError("Source not found", 404);
    await ctx.db.delete(args.id);
    return null;
  },
});

export const setPostSources = internalMutation({
  args: {
    postId: v.id("blogPosts"),
    urls: v.array(
      v.object({
        url: v.string(),
        title: v.optional(v.string()),
        description: v.optional(v.string()),
      })
    ),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("sources")
      .withIndex("by_entityType_and_entityId", (q) =>
        q.eq("entityType", "post").eq("entityId", args.postId)
      )
      .collect();
    for (const s of existing) {
      await ctx.db.delete(s._id);
    }
    let order = 0;
    const now = Date.now();
    for (const src of args.urls) {
      await ctx.db.insert("sources", {
        entityType: "post",
        entityId: args.postId,
        url: src.url,
        title: src.title,
        description: src.description,
        order,
        createdAt: now,
      });
      order++;
    }
    return null;
  },
});
