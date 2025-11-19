import { mutation, query, internalMutation, internalQuery } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { deletePostCascade } from "./lib/cascade";
import { HttpError } from "./lib/error";
import type { Doc } from "./_generated/dataModel";
import type { Id } from "./_generated/dataModel";
import type { MutationCtx } from "./_generated/server";
import { canEditPost, canViewPost, canEditBlog } from "./lib/accessControl";

async function generateUniqueSlug(ctx: MutationCtx, blogId: Id<"blogs">, baseTitle: string) {
  const base = baseTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  let candidate = base;
  let n = 1;
  while (
    (await ctx.db
      .query("blogPosts")
      .withIndex("by_blog_and_slug", (q) => q.eq("blogId", blogId).eq("slug", candidate))
      .unique())
  ) {
    candidate = `${base}-${n++}`;
  }
  return candidate;
}

export const list = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return [];
    }

    const posts = await ctx.db
      .query("blogPosts")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .order("desc")
      .collect();

    return posts;
  },
});

export const get = query({
  args: { id: v.id("blogPosts") },
  returns: v.union(
    v.null(),
    v.object({
      _id: v.id("blogPosts"),
      _creationTime: v.number(),
      blogId: v.id("blogs"),
      userId: v.string(),
      title: v.string(),
      slug: v.string(),
      topicDescription: v.optional(v.string()),
      htmlContent: v.string(),
      markdownContent: v.string(),
      aiOutputContent: v.optional(v.string()),
      generationStatus: v.union(
        v.literal("initialized"),
        v.literal("gathering_information"),
        v.literal("outlining"),
        v.literal("generating_content"),
        v.literal("done"),
        v.literal("failed")
      ),
      lengthInWords: v.number(),
      toneOfVoice: v.union(
        v.literal("authoritative"),
        v.literal("conversational"),
        v.literal("educational"),
        v.literal("technical"),
        v.literal("analytical"),
        v.literal("inspirational"),
        v.literal("empathetic")
      ),
      pointOfView: v.union(
        v.literal("second-person"),
        v.literal("first-person-plural"),
        v.literal("third-person")
      ),
      targetAudience: v.optional(v.string()),
      importantNotes: v.optional(v.string()),
      language: v.string(),
      creativity: v.number(),
      includeTables: v.boolean(),
      includeBulletPoints: v.boolean(),
      includeQuotes: v.boolean(),
      dontUseEmDashes: v.boolean(),
      inlineSources: v.boolean(),
      publicationStatus: v.union(
        v.literal("draft"),
        v.literal("scheduled"),
        v.literal("published"),
        v.literal("archived")
      ),
      createdAt: v.number(),
      updatedAt: v.number(),
    })
  ),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;
    const post = await ctx.db.get(args.id);
    if (!post) return null;
    const authorized = await canViewPost(ctx, userId, post);
    if (!authorized) return null;
    return post;
  },
})

export const create = mutation({
  args: {
    blogId: v.id("blogs"),
    title: v.string(),
    topicDescription: v.optional(v.string()),
    lengthInWords: v.number(),
    toneOfVoice: v.union(
      v.literal("authoritative"),
      v.literal("conversational"),
      v.literal("educational"),
      v.literal("technical"),
      v.literal("analytical"),
      v.literal("inspirational"),
      v.literal("empathetic")
    ),
    pointOfView: v.union(
      v.literal("second-person"),
      v.literal("first-person-plural"),
      v.literal("third-person")
    ),
    targetAudience: v.optional(v.string()),
    language: v.string(),
    creativity: v.number(),
  },
  returns: v.id("blogPosts"),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new HttpError("Not authenticated", 401);
    }

    // Authorization: must be company member OR project owner
    const blog = await ctx.db.get(args.blogId);
    if (!blog) throw new HttpError("Blog not found", 404);
    const canEdit = await canEditBlog(ctx, userId, blog);
    if (!canEdit) throw new HttpError("Unauthorized", 403);

    const now = Date.now();
    const slug = await generateUniqueSlug(ctx, args.blogId, args.title);
    if (args.creativity < 0 || args.creativity > 2) {
      throw new HttpError("Invalid creativity: must be between 0.0 and 2.0", 400);
    }

    const postId = await ctx.db.insert("blogPosts", {
      blogId: args.blogId,
      userId,
      title: args.title,
      slug,
      topicDescription: args.topicDescription,
      htmlContent: "",
      markdownContent: "",
      generationStatus: "initialized",
      lengthInWords: args.lengthInWords,
      toneOfVoice: args.toneOfVoice,
      pointOfView: args.pointOfView,
      targetAudience: args.targetAudience,
      language: args.language,
      creativity: args.creativity,
      includeTables: false,
      includeBulletPoints: true,
      includeQuotes: false,
      dontUseEmDashes: true,
      inlineSources: false,
      publicationStatus: "draft",
      createdAt: now,
      updatedAt: now,
    });

    return postId;
  },
});

export const createForUser = internalMutation({
  args: {
    userId: v.string(),
    blogId: v.id("blogs"),
    title: v.string(),
    topicDescription: v.optional(v.string()),
    lengthInWords: v.number(),
    toneOfVoice: v.union(
      v.literal("authoritative"),
      v.literal("conversational"),
      v.literal("educational"),
      v.literal("technical"),
      v.literal("analytical"),
      v.literal("inspirational"),
      v.literal("empathetic")
    ),
    pointOfView: v.union(
      v.literal("second-person"),
      v.literal("first-person-plural"),
      v.literal("third-person")
    ),
    targetAudience: v.optional(v.string()),
    language: v.string(),
    creativity: v.number(),
  },
  returns: v.id("blogPosts"),
  handler: async (ctx, args) => {
    // Authorization: must be company member OR project owner
    const blog = await ctx.db.get(args.blogId);
    if (!blog) throw new HttpError("Blog not found", 404);
    const canEdit = await canEditBlog(ctx, args.userId, blog);
    if (!canEdit) throw new HttpError("Unauthorized", 403);

    const now = Date.now();
    const slug = await generateUniqueSlug(ctx, args.blogId, args.title);
    if (args.creativity < 0 || args.creativity > 2) {
      throw new HttpError("Invalid creativity: must be between 0.0 and 2.0", 400);
    }

    const postId = await ctx.db.insert("blogPosts", {
      blogId: args.blogId,
      userId: args.userId,
      title: args.title,
      slug,
      topicDescription: args.topicDescription,
      htmlContent: "",
      markdownContent: "",
      generationStatus: "initialized",
      lengthInWords: args.lengthInWords,
      toneOfVoice: args.toneOfVoice,
      pointOfView: args.pointOfView,
      targetAudience: args.targetAudience,
      language: args.language,
      creativity: args.creativity,
      includeTables: false,
      includeBulletPoints: true,
      includeQuotes: false,
      dontUseEmDashes: true,
      inlineSources: false,
      publicationStatus: "draft",
      createdAt: now,
      updatedAt: now,
    });

    return postId;
  },
});

export const getForUser = internalQuery({
  args: { userId: v.string(), id: v.id("blogPosts") },
  returns: v.union(
    v.null(),
    v.object({
      _id: v.id("blogPosts"),
      _creationTime: v.number(),
      blogId: v.id("blogs"),
      userId: v.string(),
      title: v.string(),
      slug: v.string(),
      topicDescription: v.optional(v.string()),
      htmlContent: v.string(),
      markdownContent: v.string(),
      aiOutputContent: v.optional(v.string()),
      generationStatus: v.union(
        v.literal("initialized"),
        v.literal("gathering_information"),
        v.literal("outlining"),
        v.literal("generating_content"),
        v.literal("done"),
        v.literal("failed")
      ),
      lengthInWords: v.number(),
      toneOfVoice: v.union(
        v.literal("authoritative"),
        v.literal("conversational"),
        v.literal("educational"),
        v.literal("technical"),
        v.literal("analytical"),
        v.literal("inspirational"),
        v.literal("empathetic")
      ),
      pointOfView: v.union(
        v.literal("second-person"),
        v.literal("first-person-plural"),
        v.literal("third-person")
      ),
      targetAudience: v.optional(v.string()),
      importantNotes: v.optional(v.string()),
      language: v.string(),
      creativity: v.number(),
      includeTables: v.boolean(),
      includeBulletPoints: v.boolean(),
      includeQuotes: v.boolean(),
      dontUseEmDashes: v.boolean(),
      inlineSources: v.boolean(),
      publicationStatus: v.union(
        v.literal("draft"),
        v.literal("scheduled"),
        v.literal("published"),
        v.literal("archived")
      ),
      createdAt: v.number(),
      updatedAt: v.number(),
    })
  ),
  handler: async (ctx, args) => {
    const post = await ctx.db.get(args.id);
    if (!post) return null;
    const authorized = await canViewPost(ctx, args.userId, post);
    if (!authorized) return null;
    return post;
  },
});

export const listByBlog = internalQuery({
  args: { userId: v.string(), blogId: v.id("blogs") },
  returns: v.array(
    v.object({
      _id: v.id("blogPosts"),
      _creationTime: v.number(),
      blogId: v.id("blogs"),
      userId: v.string(),
      title: v.string(),
      createdAt: v.number(),
    })
  ),
  handler: async (ctx, args) => {
    const rows = await ctx.db
      .query("blogPosts")
      .withIndex("by_blog", (q) => q.eq("blogId", args.blogId))
      .order("desc")
      .collect();
    const items: Array<Doc<"blogPosts">> = [];
    for (const r of rows) {
      if (await canViewPost(ctx, args.userId, r)) items.push(r);
    }
    return items.map((r) => ({
      _id: r._id,
      _creationTime: r._creationTime,
      blogId: r.blogId,
      userId: r.userId,
      title: r.title,
      createdAt: r.createdAt,
    }));
  },
});

export const listByProject = internalQuery({
  args: { userId: v.string(), projectId: v.id("projects") },
  returns: v.array(
    v.object({
      _id: v.id("blogPosts"),
      _creationTime: v.number(),
      blogId: v.id("blogs"),
      userId: v.string(),
      title: v.string(),
      createdAt: v.number(),
    })
  ),
  handler: async (ctx, args) => {
    const blogs = await ctx.db
      .query("blogs")
      .withIndex("by_project", (q) => q.eq("projectId", args.projectId))
      .collect();
    const items: Array<Doc<"blogPosts">> = [];
    for (const blog of blogs) {
      const rows = await ctx.db
        .query("blogPosts")
        .withIndex("by_blog", (q) => q.eq("blogId", blog._id))
        .order("desc")
        .collect();
      for (const r of rows) {
        if (await canViewPost(ctx, args.userId, r)) items.push(r);
      }
    }
    return items.map((r) => ({
      _id: r._id,
      _creationTime: r._creationTime,
      blogId: r.blogId,
      userId: r.userId,
      title: r.title,
      createdAt: r.createdAt,
    }));
  },
});

export const listByCompany = internalQuery({
  args: { userId: v.string(), companyId: v.id("companies") },
  returns: v.array(
    v.object({
      _id: v.id("blogPosts"),
      _creationTime: v.number(),
      blogId: v.id("blogs"),
      userId: v.string(),
      title: v.string(),
      createdAt: v.number(),
    })
  ),
  handler: async (ctx, args) => {
    const projects = await ctx.db
      .query("projects")
      .withIndex("by_company", (q) => q.eq("companyId", args.companyId))
      .collect();
    const items: Array<Doc<"blogPosts">> = [];
    for (const project of projects) {
      const blogs = await ctx.db
        .query("blogs")
        .withIndex("by_project", (q) => q.eq("projectId", project._id))
        .collect();
      for (const blog of blogs) {
        const rows = await ctx.db
          .query("blogPosts")
          .withIndex("by_blog", (q) => q.eq("blogId", blog._id))
          .order("desc")
          .collect();
        for (const r of rows) {
          if (await canViewPost(ctx, args.userId, r)) items.push(r);
        }
      }
    }
    return items.map((r) => ({
      _id: r._id,
      _creationTime: r._creationTime,
      blogId: r.blogId,
      userId: r.userId,
      title: r.title,
      createdAt: r.createdAt,
    }));
  },
});

export const updateForUser = internalMutation({
  args: {
    userId: v.string(),
    id: v.id("blogPosts"),
    title: v.optional(v.string()),
    topicDescription: v.optional(v.string()),
    lengthInWords: v.optional(v.number()),
    toneOfVoice: v.optional(
      v.union(
        v.literal("authoritative"),
        v.literal("conversational"),
        v.literal("educational"),
        v.literal("technical"),
        v.literal("analytical"),
        v.literal("inspirational"),
        v.literal("empathetic")
      )
    ),
    pointOfView: v.optional(
      v.union(
        v.literal("second-person"),
        v.literal("first-person-plural"),
        v.literal("third-person")
      )
    ),
    language: v.optional(v.string()),
    creativity: v.optional(v.number()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const post = await ctx.db.get(args.id);
    if (!post) return null;
    const canEdit = await canEditPost(ctx, args.userId, post);
    if (!canEdit) throw new HttpError("Unauthorized", 403);
    const patch: Partial<Doc<"blogPosts">> = {};
    if (args.title !== undefined) patch.title = args.title;
    if (args.topicDescription !== undefined) patch.topicDescription = args.topicDescription;
    if (args.lengthInWords !== undefined) patch.lengthInWords = args.lengthInWords;
    if (args.toneOfVoice !== undefined) patch.toneOfVoice = args.toneOfVoice as any;
    if (args.pointOfView !== undefined) patch.pointOfView = args.pointOfView as any;
    if (args.language !== undefined) patch.language = args.language;
    if (args.creativity !== undefined) {
      if (args.creativity < 0 || args.creativity > 2) {
        throw new HttpError("Invalid creativity: must be between 0.0 and 2.0", 400);
      }
      patch.creativity = args.creativity;
    }
    patch.updatedAt = Date.now();
    await ctx.db.patch(args.id, patch);
    return null;
  },
});

export const updateSettingsForUser = internalMutation({
  args: {
    userId: v.string(),
    id: v.id("blogPosts"),
    targetAudience: v.optional(v.string()),
    importantNotes: v.optional(v.string()),
    includeTables: v.optional(v.boolean()),
    includeBulletPoints: v.optional(v.boolean()),
    includeQuotes: v.optional(v.boolean()),
    dontUseEmDashes: v.optional(v.boolean()),
    inlineSources: v.optional(v.boolean()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const post = await ctx.db.get(args.id);
    if (!post) throw new HttpError("Post not found", 404);
    const authorized = await canEditPost(ctx, args.userId, post);
    if (!authorized) throw new HttpError("Unauthorized", 403);
    const patch: Partial<Doc<"blogPosts">> = {};
    if (args.targetAudience !== undefined) patch.targetAudience = args.targetAudience;
    if (args.importantNotes !== undefined) patch.importantNotes = args.importantNotes;
    if (args.includeTables !== undefined) patch.includeTables = args.includeTables;
    if (args.includeBulletPoints !== undefined) patch.includeBulletPoints = args.includeBulletPoints;
    if (args.includeQuotes !== undefined) patch.includeQuotes = args.includeQuotes;
    if (args.dontUseEmDashes !== undefined) patch.dontUseEmDashes = args.dontUseEmDashes;
    if (args.inlineSources !== undefined) patch.inlineSources = args.inlineSources;
    patch.updatedAt = Date.now();
    await ctx.db.patch(args.id, patch);
    return null;
  },
});

export const updateContentForUser = internalMutation({
  args: {
    userId: v.string(),
    id: v.id("blogPosts"),
    htmlContent: v.optional(v.string()),
    markdownContent: v.optional(v.string()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const post = await ctx.db.get(args.id);
    if (!post) throw new HttpError("Post not found", 404);
    const authorized = await canEditPost(ctx, args.userId, post);
    if (!authorized) throw new HttpError("Unauthorized", 403);
    if (args.htmlContent === undefined && args.markdownContent === undefined) {
      throw new HttpError("No content provided", 400);
    }
    const patch: Partial<Doc<"blogPosts">> = { updatedAt: Date.now() };
    if (args.htmlContent !== undefined) patch.htmlContent = args.htmlContent;
    if (args.markdownContent !== undefined) patch.markdownContent = args.markdownContent;
    await ctx.db.patch(args.id, patch);
    return null;
  },
});

export const updateStatusForUser = internalMutation({
  args: {
    userId: v.string(),
    postId: v.id("blogPosts"),
    status: v.union(
      v.literal("initialized"),
      v.literal("gathering_information"),
      v.literal("outlining"),
      v.literal("generating_content"),
      v.literal("done"),
      v.literal("failed")
    ),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const post = await ctx.db.get(args.postId);
    if (!post) throw new HttpError("Post not found", 404);
    const authorized = await canEditPost(ctx, args.userId, post);
    if (!authorized) throw new HttpError("Unauthorized", 403);
    await ctx.db.patch(args.postId, {
      generationStatus: args.status,
      updatedAt: Date.now(),
    });
    return null;
  },
});

export const removeForUser = internalMutation({
  args: { userId: v.string(), id: v.id("blogPosts") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const post = await ctx.db.get(args.id);
    if (!post) return null;
    const blog = await ctx.db.get(post.blogId);
    if (!blog) return null;
    const project = await ctx.db.get(blog.projectId);
    if (!project) return null;
    const membership = await ctx.db
      .query("companyMembers")
      .withIndex("by_company_and_user", (q) =>
        q.eq("companyId", project.companyId).eq("userId", args.userId)
      )
      .unique();
    const isProjectOwner = project.userId === args.userId;
    const isCompanyAdmin =
      membership && (membership.role === "owner" || membership.role === "admin");
    if (!isProjectOwner && !isCompanyAdmin) {
      throw new HttpError("Unauthorized", 403);
    }
    await deletePostCascade(ctx, args.id);
    return null;
  },
});

export const updateStatus = mutation({
  args: {
    postId: v.id("blogPosts"),
    status: v.union(
      v.literal("initialized"),
      v.literal("gathering_information"),
      v.literal("outlining"),
      v.literal("generating_content"),
      v.literal("done"),
      v.literal("failed")
    ),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new HttpError("Not authenticated", 401);
    }

    const post = await ctx.db.get(args.postId);
    if (!post || post.userId !== userId) {
      throw new HttpError("Post not found or unauthorized", 403);
    }

    await ctx.db.patch(args.postId, {
      generationStatus: args.status,
      updatedAt: Date.now(),
    });

    return null;
  },
});

export const update = mutation({
  args: {
    id: v.id("blogPosts"),
    title: v.optional(v.string()),
    topicDescription: v.optional(v.string()),
    lengthInWords: v.optional(v.number()),
    toneOfVoice: v.optional(
      v.union(
        v.literal("authoritative"),
        v.literal("conversational"),
        v.literal("educational"),
        v.literal("technical"),
        v.literal("analytical"),
        v.literal("inspirational"),
        v.literal("empathetic")
      )
    ),
    pointOfView: v.optional(
      v.union(
        v.literal("second-person"),
        v.literal("first-person-plural"),
        v.literal("third-person")
      )
    ),
    language: v.optional(v.string()),
    creativity: v.optional(v.number()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new HttpError("Not authenticated", 401);

    const post = await ctx.db.get(args.id);
    if (!post) return null;

    const canEdit = await canEditPost(ctx, userId, post);
    if (!canEdit) throw new HttpError("Unauthorized", 403);

    const patch: Partial<Doc<"blogPosts">> = {};
    if (args.title !== undefined) patch.title = args.title;
    if (args.topicDescription !== undefined) patch.topicDescription = args.topicDescription;
    if (args.lengthInWords !== undefined) patch.lengthInWords = args.lengthInWords;
    if (args.toneOfVoice !== undefined) patch.toneOfVoice = args.toneOfVoice;
    if (args.pointOfView !== undefined) patch.pointOfView = args.pointOfView;
    if (args.language !== undefined) patch.language = args.language;
    if (args.creativity !== undefined) {
      if (args.creativity < 0 || args.creativity > 2) {
        throw new HttpError("Invalid creativity: must be between 0.0 and 2.0", 400);
      }
      patch.creativity = args.creativity;
    }
    patch.updatedAt = Date.now();
    await ctx.db.patch(args.id, patch);
    return null;
  },
});

export const updateSettings = mutation({
  args: {
    id: v.id("blogPosts"),
    targetAudience: v.optional(v.string()),
    importantNotes: v.optional(v.string()),
    includeTables: v.optional(v.boolean()),
    includeBulletPoints: v.optional(v.boolean()),
    includeQuotes: v.optional(v.boolean()),
    dontUseEmDashes: v.optional(v.boolean()),
    inlineSources: v.optional(v.boolean()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new HttpError("Not authenticated", 401);

    const post = await ctx.db.get(args.id);
    if (!post) throw new HttpError("Post not found", 404);

    const authorized = await canEditPost(ctx, userId, post);
    if (!authorized) throw new HttpError("Unauthorized", 403);

    const patch: Partial<Doc<"blogPosts">> = {};
    if (args.targetAudience !== undefined) patch.targetAudience = args.targetAudience;
    if (args.importantNotes !== undefined) patch.importantNotes = args.importantNotes;
    if (args.includeTables !== undefined) patch.includeTables = args.includeTables;
    if (args.includeBulletPoints !== undefined) patch.includeBulletPoints = args.includeBulletPoints;
    if (args.includeQuotes !== undefined) patch.includeQuotes = args.includeQuotes;
    if (args.dontUseEmDashes !== undefined) patch.dontUseEmDashes = args.dontUseEmDashes;
    if (args.inlineSources !== undefined) patch.inlineSources = args.inlineSources;
    patch.updatedAt = Date.now();
    await ctx.db.patch(args.id, patch);
    return null;
  },
});

export const setKeywords = mutation({
  args: {
    postId: v.id("blogPosts"),
    keywords: v.array(v.string()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new HttpError("Not authenticated", 401);
    const post = await ctx.db.get(args.postId);
    if (!post) throw new HttpError("Post not found", 404);
    const authorized = await canEditPost(ctx, userId, post);
    if (!authorized) throw new HttpError("Unauthorized", 403);
    const now = Date.now();
    const existing = await ctx.db
      .query("postKeywords")
      .withIndex("by_post", (q) => q.eq("postId", args.postId))
      .collect();
    for (const k of existing) {
      await ctx.db.delete(k._id);
    }
    for (const keyword of args.keywords) {
      await ctx.db.insert("postKeywords", { postId: args.postId, keyword, createdAt: now });
    }
    return null;
  },
});

export const migrateVoicePovCreativity = internalMutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const all = await ctx.db.query("blogPosts").collect();
    for (const p of all) {
      const toneMap: Record<string, string> = { professional: "authoritative", casual: "conversational", technical: "technical" };
      const povMap: Record<string, string> = { "first-person": "first-person-plural", "third-person": "third-person" };
      const creativityMap: Record<string, number> = { low: 0.3, medium: 1.0, high: 1.7 };
      const allowedTones = ["authoritative","conversational","educational","technical","analytical","inspirational","empathetic"];
      const allowedPovs = ["second-person","first-person-plural","third-person"];
      const patch: Partial<Doc<"blogPosts">> = {};

      const normalizedTone = typeof p.toneOfVoice === "string"
        ? (toneMap[p.toneOfVoice] ?? (allowedTones.includes(p.toneOfVoice) ? p.toneOfVoice : "conversational"))
        : "conversational";
      if (p.toneOfVoice !== normalizedTone) patch.toneOfVoice = normalizedTone as any;

      const normalizedPov = typeof p.pointOfView === "string"
        ? (povMap[p.pointOfView] ?? (allowedPovs.includes(p.pointOfView) ? p.pointOfView : "third-person"))
        : "third-person";
      if (p.pointOfView !== normalizedPov) patch.pointOfView = normalizedPov as any;

      const normalizedCreativity = typeof p.creativity === "string"
        ? (creativityMap[p.creativity] ?? 1.0)
        : (typeof p.creativity === "number" ? p.creativity : 1.0);
      if (p.creativity !== normalizedCreativity) patch.creativity = normalizedCreativity as any;

      if (Object.keys(patch).length) {
        patch.updatedAt = Date.now();
        await ctx.db.patch(p._id, patch);
      }
    }
    return null;
  },
});

export const updateContent = mutation({
  args: {
    id: v.id("blogPosts"),
    htmlContent: v.string(),
    markdownContent: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new HttpError("Not authenticated", 401);

    const post = await ctx.db.get(args.id);
    if (!post) throw new HttpError("Post not found", 404);

    const authorized = await canEditPost(ctx, userId, post);
    if (!authorized) throw new HttpError("Unauthorized", 403);

    await ctx.db.patch(args.id, {
      htmlContent: args.htmlContent,
      markdownContent: args.markdownContent,
      updatedAt: Date.now(),
    });

    return null;
  },
});

export const setAiOutputContent = mutation({
  args: { postId: v.id("blogPosts"), content: v.string() },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new HttpError("Not authenticated", 401);
    const post = await ctx.db.get(args.postId);
    if (!post) throw new HttpError("Post not found", 404);
    const authorized = await canEditPost(ctx, userId, post);
    if (!authorized) throw new HttpError("Unauthorized", 403);
    await ctx.db.patch(args.postId, {
      aiOutputContent: args.content,
      updatedAt: Date.now(),
    });
    return null;
  },
});

export const remove = mutation({
  args: { id: v.id("blogPosts") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new HttpError("Not authenticated", 401);

    const post = await ctx.db.get(args.id);
    if (!post) return null;

    const blog = await ctx.db.get(post.blogId);
    if (!blog) return null;
    const project = await ctx.db.get(blog.projectId);
    if (!project) return null;
    const membership = await ctx.db
      .query("companyMembers")
      .withIndex("by_company_and_user", (q) =>
        q.eq("companyId", project.companyId).eq("userId", userId)
      )
      .unique();
    const isProjectOwner = project.userId === userId;
    const isCompanyAdmin =
      membership && (membership.role === "owner" || membership.role === "admin");
    if (!isProjectOwner && !isCompanyAdmin) {
      throw new HttpError("Unauthorized", 403);
    }

    await deletePostCascade(ctx, args.id);
    return null;
  },
});
