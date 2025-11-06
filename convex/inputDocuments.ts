import { mutation, query } from "./_generated/server";
import { HttpError } from "./lib/error";
import { v } from "convex/values";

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
      id: v.id("inputDocuments"),
      storageId: v.id("_storage"),
      fileName: v.string(),
      fileType: v.string(),
      fileSize: v.number(),
      createdAt: v.number(),
    })
  ),
  handler: async (ctx, args) => {
    const rows = await ctx.db
      .query("inputDocuments")
      .withIndex("by_entityType_and_entityId", (q) =>
        q.eq("entityType", args.entityType).eq("entityId", args.entityId)
      )
      .order("asc")
      .collect();

    return rows.map((r) => ({
      id: r._id,
      storageId: r.storageId,
      fileName: r.fileName,
      fileType: r.fileType,
      fileSize: r.fileSize,
      createdAt: r.createdAt,
    }));
  },
});

export const add = mutation({
  args: {
    entityType: entityTypeValidator,
    entityId: entityIdValidator,
    storageId: v.id("_storage"),
    fileName: v.string(),
    fileType: v.string(),
    fileSize: v.number(),
  },
  returns: v.id("inputDocuments"),
  handler: async (ctx, args) => {
    const now = Date.now();
    const id = await ctx.db.insert("inputDocuments", {
      entityType: args.entityType,
      entityId: args.entityId,
      storageId: args.storageId,
      fileName: args.fileName,
      fileType: args.fileType,
      fileSize: args.fileSize,
      createdAt: now,
    });
    return id;
  },
});

export const remove = mutation({
  args: { id: v.id("inputDocuments") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const existing = await ctx.db.get(args.id);
    if (!existing) throw new HttpError("Input document not found", 404);
    await ctx.db.delete(args.id);
    return null;
  },
});
