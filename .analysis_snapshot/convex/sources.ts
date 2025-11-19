import { internalMutation, mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { HttpError } from "./lib/error";
import { getAuthUserId } from "@convex-dev/auth/server";
import type { Id } from "./_generated/dataModel";
import { canEditCompany, canEditProject, canEditBlog, canEditPost } from "./lib/accessControl";
import { internal } from "./_generated/api";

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
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new HttpError("Not authenticated", 401);

    const authorized = await (async () => {
      if (args.entityType === "company") {
        return await canEditCompany(ctx, userId, args.entityId as Id<"companies">);
      } else if (args.entityType === "project") {
        const project = await ctx.db.get(args.entityId as Id<"projects">);
        return project ? await canEditProject(ctx, userId, project) : false;
      } else if (args.entityType === "blog") {
        const blog = await ctx.db.get(args.entityId as Id<"blogs">);
        return blog ? await canEditBlog(ctx, userId, blog) : false;
      } else {
        const post = await ctx.db.get(args.entityId as Id<"blogPosts">);
        return post ? await canEditPost(ctx, userId, post) : false;
      }
    })();
    if (!authorized) throw new HttpError("Unauthorized", 403);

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
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new HttpError("Not authenticated", 401);
    const existing = await ctx.db.get(args.id);
    if (!existing) throw new HttpError("Source not found", 404);
    const authorized = await (async () => {
      if (existing.entityType === "company") {
        return await canEditCompany(ctx, userId, existing.entityId as Id<"companies">);
      } else if (existing.entityType === "project") {
        const project = await ctx.db.get(existing.entityId as Id<"projects">);
        return project ? await canEditProject(ctx, userId, project) : false;
      } else if (existing.entityType === "blog") {
        const blog = await ctx.db.get(existing.entityId as Id<"blogs">);
        return blog ? await canEditBlog(ctx, userId, blog) : false;
      } else {
        const post = await ctx.db.get(existing.entityId as Id<"blogPosts">);
        return post ? await canEditPost(ctx, userId, post) : false;
      }
    })();
    if (!authorized) throw new HttpError("Unauthorized", 403);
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
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new HttpError("Not authenticated", 401);
    const rows = await Promise.all(args.items.map(async ({ id }) => ({ row: await ctx.db.get(id) })));
    for (const { row } of rows) {
      if (!row) throw new HttpError("Source not found", 404);
      const authorized = await (async () => {
        if (row.entityType === "company") {
          return await canEditCompany(ctx, userId, row.entityId as Id<"companies">);
        } else if (row.entityType === "project") {
          const project = await ctx.db.get(row.entityId as Id<"projects">);
          return project ? await canEditProject(ctx, userId, project) : false;
        } else if (row.entityType === "blog") {
          const blog = await ctx.db.get(row.entityId as Id<"blogs">);
          return blog ? await canEditBlog(ctx, userId, blog) : false;
        } else {
          const post = await ctx.db.get(row.entityId as Id<"blogPosts">);
          return post ? await canEditPost(ctx, userId, post) : false;
        }
      })();
      if (!authorized) throw new HttpError("Unauthorized", 403);
    }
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
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new HttpError("Not authenticated", 401);
    const existing = await ctx.db.get(args.id);
    if (!existing) throw new HttpError("Source not found", 404);
    const authorized = await (async () => {
      if (existing.entityType === "company") {
        return await canEditCompany(ctx, userId, existing.entityId as Id<"companies">);
      } else if (existing.entityType === "project") {
        const project = await ctx.db.get(existing.entityId as Id<"projects">);
        return project ? await canEditProject(ctx, userId, project) : false;
      } else if (existing.entityType === "blog") {
        const blog = await ctx.db.get(existing.entityId as Id<"blogs">);
        return blog ? await canEditBlog(ctx, userId, blog) : false;
      } else {
        const post = await ctx.db.get(existing.entityId as Id<"blogPosts">);
        return post ? await canEditPost(ctx, userId, post) : false;
      }
    })();
    if (!authorized) throw new HttpError("Unauthorized", 403);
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

export const replacePostSources = mutation({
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
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new HttpError("Not authenticated", 401);
    const post = await ctx.db.get(args.postId);
    if (!post) throw new HttpError("Post not found", 404);
    const authorized = await canEditPost(ctx, userId, post);
    if (!authorized) throw new HttpError("Unauthorized", 403);
    await ctx.runMutation(internal.sources.setPostSources, { postId: args.postId, urls: args.urls });
    return null;
  },
});

export const setBlogSources = mutation({
  args: {
    blogId: v.id("blogs"),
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
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new HttpError("Not authenticated", 401);
    const blog = await ctx.db.get(args.blogId);
    if (!blog) throw new HttpError("Blog not found", 404);
    const authorized = await canEditBlog(ctx, userId, blog);
    if (!authorized) throw new HttpError("Unauthorized", 403);

    const existing = await ctx.db
      .query("sources")
      .withIndex("by_entityType_and_entityId", (q) =>
        q.eq("entityType", "blog").eq("entityId", args.blogId)
      )
      .collect();
    for (const s of existing) {
      await ctx.db.delete(s._id);
    }

    let order = 0;
    const now = Date.now();
    for (const src of args.urls) {
      await ctx.db.insert("sources", {
        entityType: "blog",
        entityId: args.blogId,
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

export const replaceCompanySources = mutation({
  args: {
    companyId: v.id("companies"),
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
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new HttpError("Not authenticated", 401);
    const authorized = await canEditCompany(ctx, userId, args.companyId);
    if (!authorized) throw new HttpError("Unauthorized", 403);

    const existing = await ctx.db
      .query("sources")
      .withIndex("by_entityType_and_entityId", (q) =>
        q.eq("entityType", "company").eq("entityId", args.companyId)
      )
      .collect();
    for (const s of existing) {
      await ctx.db.delete(s._id);
    }

    let order = 0;
    const now = Date.now();
    for (const src of args.urls) {
      await ctx.db.insert("sources", {
        entityType: "company",
        entityId: args.companyId,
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

export const replaceProjectSources = mutation({
  args: {
    projectId: v.id("projects"),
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
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new HttpError("Not authenticated", 401);
    const project = await ctx.db.get(args.projectId);
    if (!project) throw new HttpError("Project not found", 404);
    const authorized = await canEditProject(ctx, userId, project);
    if (!authorized) throw new HttpError("Unauthorized", 403);

    const existing = await ctx.db
      .query("sources")
      .withIndex("by_entityType_and_entityId", (q) =>
        q.eq("entityType", "project").eq("entityId", args.projectId)
      )
      .collect();
    for (const s of existing) {
      await ctx.db.delete(s._id);
    }

    let order = 0;
    const now = Date.now();
    for (const src of args.urls) {
      await ctx.db.insert("sources", {
        entityType: "project",
        entityId: args.projectId,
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
