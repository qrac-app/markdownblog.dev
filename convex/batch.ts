import { mutation } from "./_generated/server"
import { v } from "convex/values"
import { getAuthUserId } from "@convex-dev/auth/server"
import { entityTypeValidator, entityIdValidator } from "./validators"
import type { Id } from "./_generated/dataModel"
import { deleteProjectCascade, deleteBlogCascade, deletePostCascade } from "./lib/cascade"

// Pre-mark children slated for deletion to keep deletedSet accurate and avoid false failures.
async function markProjectChildrenDeleted(
  ctx: any,
  projectId: Id<"projects">,
  deletedSet: Set<string>,
  asKey: (type: string, id: string) => string
) {
  const projBlogs = await ctx.db
    .query("blogs")
    .withIndex("by_project", (q: any) => q.eq("projectId", projectId))
    .collect()
  for (const blog of projBlogs) {
    deletedSet.add(asKey("blog", blog._id))
    const blogPosts = await ctx.db
      .query("blogPosts")
      .withIndex("by_blog", (q: any) => q.eq("blogId", blog._id))
      .collect()
    for (const post of blogPosts) {
      deletedSet.add(asKey("post", post._id))
    }
  }
}

async function markBlogChildrenDeleted(
  ctx: any,
  blogId: Id<"blogs">,
  deletedSet: Set<string>,
  asKey: (type: string, id: string) => string
) {
  const blogPosts = await ctx.db
    .query("blogPosts")
    .withIndex("by_blog", (q: any) => q.eq("blogId", blogId))
    .collect()
  for (const post of blogPosts) {
    deletedSet.add(asKey("post", post._id))
  }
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
    if (!userId) throw new Error("Not authenticated")

    const asKey = (type: string, id: string) => `${type}:${id}`
    const deletedSet = new Set<string>()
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
          await markProjectChildrenDeleted(ctx, proj._id as Id<"projects">, deletedSet, asKey)
          await deleteProjectCascade(ctx, proj._id as Id<"projects">)
          deletedSet.add(asKey("project", proj._id))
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
        deletedSet.add(asKey("company", companyId))
      } catch (err) {
        failReasons.set(asKey("company", companyId), (err as any)?.message || "Error")
      }
    }

    // Delete projects (cascades: blogs -> posts)
    for (const p of projects) {
      const projectId = p.entityId as Id<"projects">
      if (deletedSet.has(asKey("project", projectId))) continue
      try {
        const project = await ctx.db.get(projectId)
        if (!project) {
          // Might have been deleted via company cascade, otherwise not found
          if (!deletedSet.has(asKey("project", projectId))) {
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

        // Pre-mark blogs and posts under this project before cascading deletion.
        await markProjectChildrenDeleted(ctx, projectId, deletedSet, asKey)
        await deleteProjectCascade(ctx, projectId)
        deletedSet.add(asKey("project", projectId))
      } catch (err) {
        failReasons.set(asKey("project", projectId), (err as any)?.message || "Error")
      }
    }

    // Delete blogs (cascade: posts)
    for (const b of blogs) {
      const blogId = b.entityId as Id<"blogs">
      if (deletedSet.has(asKey("blog", blogId))) continue
      try {
        const blog = await ctx.db.get(blogId)
        if (!blog) {
          if (!deletedSet.has(asKey("blog", blogId))) {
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

        // Pre-mark posts under this blog before cascading deletion.
        await markBlogChildrenDeleted(ctx, blogId, deletedSet, asKey)
        await deleteBlogCascade(ctx, blogId)
        deletedSet.add(asKey("blog", blogId))
      } catch (err) {
        failReasons.set(asKey("blog", blogId), (err as any)?.message || "Error")
      }
    }

    // Delete posts
    for (const po of posts) {
      const postId = po.entityId as Id<"blogPosts">
      if (deletedSet.has(asKey("post", postId))) continue
      try {
        const post = await ctx.db.get(postId)
        if (!post) {
          if (!deletedSet.has(asKey("post", postId))) {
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
        deletedSet.add(asKey("post", postId))
      } catch (err) {
        failReasons.set(asKey("post", postId), (err as any)?.message || "Error")
      }
    }

    // Build deleted from everything removed (requested and cascaded)
    const deleted: Array<{ entityType: any; entityId: any }> = []
    for (const key of Array.from(deletedSet.values())) {
      const [entityType, entityId] = key.split(":")
      if (entityType === "company" || entityType === "project" || entityType === "blog" || entityType === "post") {
        deleted.push({ entityType, entityId })
      }
    }

    // Failures are only for requested items not deleted
    const failed: Array<{ entityType: any; entityId: any; reason: string }> = []
    for (const item of args.items) {
      const key = asKey(item.entityType, item.entityId as string)
      if (!deletedSet.has(key)) {
        const reason = failReasons.get(key) || "Unauthorized or not found"
        failed.push({ entityType: item.entityType, entityId: item.entityId, reason })
      }
    }

    return { deleted, failed }
  },
})
