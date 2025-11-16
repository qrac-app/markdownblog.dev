import { query, mutation } from "./_generated/server"
import { v } from "convex/values"
import { getAuthUserId } from "@convex-dev/auth/server"
import type { Id } from "./_generated/dataModel"
import type { MutationCtx } from "./_generated/server"
import { HttpError } from "./lib/error"

function isAuthorizedToWritePost(ctx: MutationCtx, userId: string, post: { blogId: Id<"blogs">; userId: string }) {
  return (async () => {
    const blog = await ctx.db.get(post.blogId)
    if (!blog) return false
    const project = await ctx.db.get(blog.projectId)
    if (!project) return false
    const membership = await ctx.db
      .query("companyMembers")
      .withIndex("by_company_and_user", (q) => q.eq("companyId", project.companyId).eq("userId", userId))
      .unique()
    const isProjectOwner = project.userId === userId
    return Boolean(membership) || post.userId === userId || isProjectOwner
  })()
}

export const list = query({
  args: { postId: v.id("blogPosts") },
  returns: v.array(
    v.object({
      _id: v.id("postOutlineItems"),
      postId: v.id("blogPosts"),
      heading: v.string(),
      level: v.number(),
      order: v.number(),
      createdAt: v.number(),
    })
  ),
  handler: async (ctx, args) => {
    const items = await ctx.db
      .query("postOutlineItems")
      .withIndex("by_post_and_order", (q) => q.eq("postId", args.postId))
      .order("asc")
      .collect()
    return items
  },
})

export const setAll = mutation({
  args: {
    postId: v.id("blogPosts"),
    items: v.array(
      v.object({
        heading: v.string(),
        level: v.number(),
      })
    ),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx)
    if (!userId) throw new HttpError("Not authenticated", 401)
    const post = await ctx.db.get(args.postId)
    if (!post) throw new HttpError("Post not found", 404)
    const authorized = await isAuthorizedToWritePost(ctx, userId, post)
    if (!authorized) throw new HttpError("Unauthorized", 403)
    const existing = await ctx.db
      .query("postOutlineItems")
      .withIndex("by_post", (q) => q.eq("postId", args.postId))
      .collect()
    for (const e of existing) {
      await ctx.db.delete(e._id)
    }
    const now = Date.now()
    let order = 1
    for (const item of args.items) {
      const level = item.level >= 2 ? item.level : 2
      await ctx.db.insert("postOutlineItems", {
        postId: args.postId,
        heading: item.heading,
        level,
        order,
        createdAt: now,
      })
      order++
    }
    return null
  },
})

export const reorder = mutation({
  args: {
    postId: v.id("blogPosts"),
    items: v.array(
      v.object({ id: v.id("postOutlineItems"), order: v.number() })
    ),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx)
    if (!userId) throw new HttpError("Not authenticated", 401)
    const post = await ctx.db.get(args.postId)
    if (!post) throw new HttpError("Post not found", 404)
    const authorized = await isAuthorizedToWritePost(ctx, userId, post)
    if (!authorized) throw new HttpError("Unauthorized", 403)
    const rows = await ctx.db
      .query("postOutlineItems")
      .withIndex("by_post", (q) => q.eq("postId", args.postId))
      .collect()
    const map = new Map(rows.map((r) => [r._id, r]))
    for (const { id, order } of args.items) {
      const row = map.get(id)
      if (!row || row.postId !== args.postId) throw new HttpError("Invalid outline item", 400)
      await ctx.db.patch(id, { order })
    }
    return null
  },
})
