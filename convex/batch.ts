import { mutation } from "./_generated/server"
import { v } from "convex/values"
import { getAuthUserId } from "@convex-dev/auth/server"
import { entityTypeValidator, entityIdValidator } from "./validators"
import type { Id } from "./_generated/dataModel"
import type { MutationCtx } from "./_generated/server"
import { deleteProjectCascade, deleteBlogCascade, deletePostCascade } from "./lib/cascade"
import { getErrorMessage, HttpError } from "./lib/error"

type EntityType = "company" | "project" | "blog" | "post"
type EntityId = Id<"companies"> | Id<"projects"> | Id<"blogs"> | Id<"blogPosts">
type DeletedItem = { entityType: EntityType; entityId: EntityId }
type FailedItem = DeletedItem & { reason: string }

// Collect child keys under a project to stage merges after a successful cascade.
async function collectProjectChildKeys(
  ctx: MutationCtx,
  projectId: Id<"projects">
): Promise<Array<DeletedItem>> {
  const keys: Array<DeletedItem> = []
  const projBlogs = await ctx.db
    .query("blogs")
    .withIndex("by_project", (q) => q.eq("projectId", projectId))
    .collect()
  for (const blog of projBlogs) {
    keys.push({ entityType: "blog", entityId: blog._id })
    const blogPosts = await ctx.db
      .query("blogPosts")
      .withIndex("by_blog", (q) => q.eq("blogId", blog._id))
      .collect()
    for (const post of blogPosts) {
      keys.push({ entityType: "post", entityId: post._id })
    }
  }
  return keys
}

// Collect child keys under a blog to stage merges after a successful cascade.
async function collectBlogChildKeys(
  ctx: MutationCtx,
  blogId: Id<"blogs">
): Promise<Array<DeletedItem>> {
  const keys: Array<DeletedItem> = []
  const blogPosts = await ctx.db
    .query("blogPosts")
    .withIndex("by_blog", (q) => q.eq("blogId", blogId))
    .collect()
  for (const post of blogPosts) {
    keys.push({ entityType: "post", entityId: post._id })
  }
  return keys
}

export const removeMany = mutation({
  args: {
    items: v.array(
      v.object({ entityType: entityTypeValidator, entityId: entityIdValidator })
    ),
  },
  returns: v.object({
    // All items actually deleted, including cascaded children
    deleted: v.array(
      v.object({ entityType: entityTypeValidator, entityId: entityIdValidator })
    ),
    // Only requested items that failed
    failed: v.array(
      v.object({
        entityType: entityTypeValidator,
        entityId: entityIdValidator,
        reason: v.string(),
      })
    ),
  }),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx)
    if (!userId) throw new HttpError("Not authenticated", 401)

    const asKey = (type: EntityType, id: string | EntityId) => `${type}:${id}`
    const deletedMap = new Map<string, DeletedItem>()
    const failReasons = new Map<string, string>()

    const companies = args.items.filter((i) => i.entityType === "company")
    const projects = args.items.filter((i) => i.entityType === "project")
    const blogs = args.items.filter((i) => i.entityType === "blog")
    const posts = args.items.filter((i) => i.entityType === "post")

    // Delete companies (cascades: projects -> blogs -> posts, and memberships)
    for (const c of companies) {
      const companyId = c.entityId as Id<"companies">
      try {
        const company = await ctx.db.get(companyId)
        if (!company) {
          failReasons.set(asKey("company", companyId), "Not found")
          continue
        }
        const membership = await ctx.db
          .query("companyMembers")
          .withIndex("by_company_and_user", (q) =>
            q.eq("companyId", companyId).eq("userId", userId)
          )
          .unique()
        if (!membership || (membership.role !== "owner" && membership.role !== "admin")) {
          failReasons.set(asKey("company", companyId), "Unauthorized")
          continue
        }

        const companyProjects = await ctx.db
          .query("projects")
          .withIndex("by_company", (q) => q.eq("companyId", companyId))
          .collect()
        for (const proj of companyProjects) {
          const childKeys = await collectProjectChildKeys(ctx, proj._id)
          await deleteProjectCascade(ctx, proj._id)
          for (const item of childKeys) {
            deletedMap.set(asKey(item.entityType, item.entityId), item)
          }
          deletedMap.set(asKey("project", proj._id), { entityType: "project", entityId: proj._id })
        }

        const members = await ctx.db
          .query("companyMembers")
          .withIndex("by_company", (q) => q.eq("companyId", companyId))
          .collect()
        for (const m of members) {
          await ctx.db.delete(m._id)
        }

        // Company-scoped cleanup: docs, sources, preferences
        const companyDocs = await ctx.db
          .query("inputDocuments")
          .withIndex("by_entityType_and_entityId", (q) =>
            q.eq("entityType", "company").eq("entityId", companyId)
          )
          .collect()
        for (const doc of companyDocs) await ctx.db.delete(doc._id)

        const companySources = await ctx.db
          .query("sources")
          .withIndex("by_entityType_and_entityId", (q) =>
            q.eq("entityType", "company").eq("entityId", companyId)
          )
          .collect()
        for (const source of companySources) await ctx.db.delete(source._id)

        const companyPrefs = await ctx.db
          .query("companyPreferences")
          .withIndex("by_company", (q) => q.eq("companyId", companyId))
          .collect()
        for (const pref of companyPrefs) await ctx.db.delete(pref._id)

        const entityPrefs = await ctx.db
          .query("entityPreferences")
          .withIndex("by_entityType_and_entityId", (q) =>
            q.eq("entityType", "company").eq("entityId", companyId)
          )
          .collect()
        for (const pref of entityPrefs) await ctx.db.delete(pref._id)

        await ctx.db.delete(companyId)
        deletedMap.set(asKey("company", companyId), { entityType: "company", entityId: companyId })
      } catch (err) {
        failReasons.set(asKey("company", companyId), getErrorMessage(err))
      }
    }

    // Delete projects (cascades: blogs -> posts)
    for (const p of projects) {
      const projectId = p.entityId as Id<"projects">
      if (deletedMap.has(asKey("project", projectId))) continue
      try {
        const project = await ctx.db.get(projectId)
        if (!project) {
          // Might have been deleted via company cascade, otherwise not found
          if (!deletedMap.has(asKey("project", projectId))) {
            failReasons.set(asKey("project", projectId), "Not found")
          }
          continue
        }
        const membership = await ctx.db
          .query("companyMembers")
          .withIndex("by_company_and_user", (q) =>
            q.eq("companyId", project.companyId).eq("userId", userId)
          )
          .unique()
        if (!membership || (membership.role !== "owner" && membership.role !== "admin")) {
          failReasons.set(asKey("project", projectId), "Unauthorized")
          continue
        }

        const childKeys = await collectProjectChildKeys(ctx, projectId)
        await deleteProjectCascade(ctx, projectId)
        for (const item of childKeys) {
          deletedMap.set(asKey(item.entityType, item.entityId), item)
        }
        deletedMap.set(asKey("project", projectId), { entityType: "project", entityId: projectId })
      } catch (err) {
        failReasons.set(asKey("project", projectId), getErrorMessage(err))
      }
    }

    // Delete blogs (cascade: posts)
    for (const b of blogs) {
      const blogId = b.entityId as Id<"blogs">
      if (deletedMap.has(asKey("blog", blogId))) continue
      try {
        const blog = await ctx.db.get(blogId)
        if (!blog) {
          if (!deletedMap.has(asKey("blog", blogId))) {
            failReasons.set(asKey("blog", blogId), "Not found")
          }
          continue
        }
        const project = await ctx.db.get(blog.projectId)
        if (!project) {
          failReasons.set(asKey("blog", blogId), "Project not found")
          continue
        }
        const membership = await ctx.db
          .query("companyMembers")
          .withIndex("by_company_and_user", (q) =>
            q.eq("companyId", project.companyId).eq("userId", userId)
          )
          .unique()
        const isProjectOwner = project.userId === userId
        const isCompanyAdmin =
          membership && (membership.role === "owner" || membership.role === "admin")
        if (!isProjectOwner && !isCompanyAdmin) {
          failReasons.set(asKey("blog", blogId), "Unauthorized")
          continue
        }

        const childKeys = await collectBlogChildKeys(ctx, blogId)
        await deleteBlogCascade(ctx, blogId)
        for (const item of childKeys) {
          deletedMap.set(asKey(item.entityType, item.entityId), item)
        }
        deletedMap.set(asKey("blog", blogId), { entityType: "blog", entityId: blogId })
      } catch (err) {
        failReasons.set(asKey("blog", blogId), getErrorMessage(err))
      }
    }

    // Delete posts
    for (const po of posts) {
      const postId = po.entityId as Id<"blogPosts">
      if (deletedMap.has(asKey("post", postId))) continue
      try {
        const post = await ctx.db.get(postId)
        if (!post) {
          if (!deletedMap.has(asKey("post", postId))) {
            failReasons.set(asKey("post", postId), "Not found")
          }
          continue
        }
        const blog = await ctx.db.get(post.blogId)
        if (!blog) {
          failReasons.set(asKey("post", postId), "Blog not found")
          continue
        }
        const project = await ctx.db.get(blog.projectId)
        if (!project) {
          failReasons.set(asKey("post", postId), "Project not found")
          continue
        }
        const membership = await ctx.db
          .query("companyMembers")
          .withIndex("by_company_and_user", (q) =>
            q.eq("companyId", project.companyId).eq("userId", userId)
          )
          .unique()
        const isProjectOwner = project.userId === userId
        const isCompanyAdmin =
          membership && (membership.role === "owner" || membership.role === "admin")
        if (!isProjectOwner && !isCompanyAdmin) {
          failReasons.set(asKey("post", postId), "Unauthorized")
          continue
        }
        await deletePostCascade(ctx, postId)
        deletedMap.set(asKey("post", postId), { entityType: "post", entityId: postId })
      } catch (err) {
        failReasons.set(asKey("post", postId), getErrorMessage(err))
      }
    }

    const deleted = Array.from(deletedMap.values())

    // Failures are only for requested items not deleted
    const failed: FailedItem[] = []
    for (const item of args.items) {
      const key = asKey(item.entityType, item.entityId)
      if (!deletedMap.has(key)) {
        const reason = failReasons.get(key) || "Unauthorized or not found"
        failed.push({ entityType: item.entityType, entityId: item.entityId, reason })
      }
    }

    return { deleted, failed }
  },
})
