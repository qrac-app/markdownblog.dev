import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";

export async function deletePostCascade(ctx: MutationCtx, postId: Id<"blogPosts">) {
  const postKeywords = await ctx.db
    .query("postKeywords")
    .withIndex("by_post", (q) => q.eq("postId", postId))
    .collect();
  for (const keyword of postKeywords) await ctx.db.delete(keyword._id);

  const outlines = await ctx.db
    .query("postOutlineItems")
    .withIndex("by_post", (q) => q.eq("postId", postId))
    .collect();
  for (const outline of outlines) await ctx.db.delete(outline._id);

  const attachments = await ctx.db
    .query("postAttachments")
    .withIndex("by_post", (q) => q.eq("postId", postId))
    .collect();
  for (const attachment of attachments) await ctx.db.delete(attachment._id);

  const components = await ctx.db
    .query("postComponents")
    .withIndex("by_post", (q) => q.eq("postId", postId))
    .collect();
  for (const component of components) await ctx.db.delete(component._id);

  const shareAccess = await ctx.db
    .query("postShareAccess")
    .withIndex("by_post", (q) => q.eq("postId", postId))
    .collect();
  for (const share of shareAccess) await ctx.db.delete(share._id);

  const postDocs = await ctx.db
    .query("inputDocuments")
    .withIndex("by_entityType_and_entityId", (q) =>
      q.eq("entityType", "post").eq("entityId", postId)
    )
    .collect();
  for (const doc of postDocs) await ctx.db.delete(doc._id);

  const postSources = await ctx.db
    .query("sources")
    .withIndex("by_entityType_and_entityId", (q) =>
      q.eq("entityType", "post").eq("entityId", postId)
    )
    .collect();
  for (const source of postSources) await ctx.db.delete(source._id);

  const postPrefs = await ctx.db
    .query("entityPreferences")
    .withIndex("by_entityType_and_entityId", (q) =>
      q.eq("entityType", "post").eq("entityId", postId)
    )
    .collect();
  for (const pref of postPrefs) await ctx.db.delete(pref._id);

  const genJobs = await ctx.db
    .query("generationJobs")
    .withIndex("by_post", (q) => q.eq("postId", postId))
    .collect();
  for (const job of genJobs) await ctx.db.delete(job._id);

  await ctx.db.delete(postId);
}

export async function deleteBlogCascade(ctx: MutationCtx, blogId: Id<"blogs">) {
  const posts = await ctx.db
    .query("blogPosts")
    .withIndex("by_blog", (q) => q.eq("blogId", blogId))
    .collect();
  for (const post of posts) {
    await deletePostCascade(ctx, post._id);
  }

  const blogKeywords = await ctx.db
    .query("blogKeywords")
    .withIndex("by_blog", (q) => q.eq("blogId", blogId))
    .collect();
  for (const keyword of blogKeywords) await ctx.db.delete(keyword._id);

  const blogGuidelines = await ctx.db
    .query("blogGuidelines")
    .withIndex("by_blog", (q) => q.eq("blogId", blogId))
    .collect();
  for (const guideline of blogGuidelines) await ctx.db.delete(guideline._id);

  const blogDocs = await ctx.db
    .query("inputDocuments")
    .withIndex("by_entityType_and_entityId", (q) =>
      q.eq("entityType", "blog").eq("entityId", blogId)
    )
    .collect();
  for (const doc of blogDocs) await ctx.db.delete(doc._id);

  const blogSources = await ctx.db
    .query("sources")
    .withIndex("by_entityType_and_entityId", (q) =>
      q.eq("entityType", "blog").eq("entityId", blogId)
    )
    .collect();
  for (const source of blogSources) await ctx.db.delete(source._id);

  const blogPrefs = await ctx.db
    .query("entityPreferences")
    .withIndex("by_entityType_and_entityId", (q) =>
      q.eq("entityType", "blog").eq("entityId", blogId)
    )
    .collect();
  for (const pref of blogPrefs) await ctx.db.delete(pref._id);

  await ctx.db.delete(blogId);
}

export async function deleteProjectCascade(ctx: MutationCtx, projectId: Id<"projects">) {
  const projectKeywords = await ctx.db
    .query("projectKeywords")
    .withIndex("by_project", (q) => q.eq("projectId", projectId))
    .collect();
  for (const keyword of projectKeywords) await ctx.db.delete(keyword._id);

  const blogs = await ctx.db
    .query("blogs")
    .withIndex("by_project", (q) => q.eq("projectId", projectId))
    .collect();
  for (const blog of blogs) {
    await deleteBlogCascade(ctx, blog._id);
  }

  const projectDocs = await ctx.db
    .query("inputDocuments")
    .withIndex("by_entityType_and_entityId", (q) =>
      q.eq("entityType", "project").eq("entityId", projectId)
    )
    .collect();
  for (const doc of projectDocs) await ctx.db.delete(doc._id);

  const projectSources = await ctx.db
    .query("sources")
    .withIndex("by_entityType_and_entityId", (q) =>
      q.eq("entityType", "project").eq("entityId", projectId)
    )
    .collect();
  for (const source of projectSources) await ctx.db.delete(source._id);

  const projectPrefs = await ctx.db
    .query("entityPreferences")
    .withIndex("by_entityType_and_entityId", (q) =>
      q.eq("entityType", "project").eq("entityId", projectId)
    )
    .collect();
  for (const pref of projectPrefs) await ctx.db.delete(pref._id);

  await ctx.db.delete(projectId);
}
