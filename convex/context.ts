import { query } from "./_generated/server";
import { HttpError } from "./lib/error";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { canViewPost } from "./lib/accessControl";

export const getPostContext = query({
  args: { postId: v.id("blogPosts") },
  returns: v.object({
    company: v.object({
      name: v.string(),
      website: v.optional(v.string()),
    }),
    project: v.object({
      title: v.string(),
      url: v.optional(v.string()),
    }),
    blog: v.object({
      title: v.string(),
      description: v.optional(v.string()),
    }),
    post: v.object({
      title: v.string(),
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
      targetAudience: v.optional(v.string()),
      language: v.optional(v.string()),
      creativity: v.optional(v.number()),
      importantNotes: v.optional(v.string()),
      includeTables: v.boolean(),
      includeBulletPoints: v.boolean(),
      includeQuotes: v.boolean(),
      dontUseEmDashes: v.boolean(),
      inlineSources: v.boolean(),
    }),
    keywords: v.array(v.string()),
    guidelines: v.array(
      v.object({
        guidelineType: v.union(
          v.literal("important"),
          v.literal("formatting"),
          v.literal("style"),
          v.literal("tone")
        ),
        content: v.optional(v.string()),
        order: v.number(),
      })
    ),
    sources: v.array(
      v.object({
        scope: v.union(
          v.literal("company"),
          v.literal("project"),
          v.literal("blog"),
          v.literal("post")
        ),
        url: v.string(),
        title: v.optional(v.string()),
        description: v.optional(v.string()),
        order: v.number(),
      })
    ),
    preferences: v.object({
      language: v.optional(v.string()),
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
      length: v.optional(v.number()),
      creativity: v.optional(v.number()),
      includeTables: v.optional(v.boolean()),
      includeBulletPoints: v.optional(v.boolean()),
      includeQuotes: v.optional(v.boolean()),
      dontUseEmDashes: v.optional(v.boolean()),
      inlineSources: v.optional(v.boolean()),
    }),
    outline: v.array(
      v.object({
        heading: v.string(),
        level: v.number(),
        order: v.number(),
      })
    ),
  }),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new HttpError("Not authenticated", 401);
    const post = await ctx.db.get(args.postId);
    if (!post) throw new HttpError("Post not found", 404);
    const canView = await canViewPost(ctx, userId, post);
    if (!canView) throw new HttpError("Unauthorized", 403);
    const blog = await ctx.db.get(post.blogId);
    if (!blog) throw new HttpError("Blog not found", 404);
    const project = await ctx.db.get(blog.projectId);
    if (!project) throw new HttpError("Project not found", 404);
    const company = await ctx.db.get(project.companyId);
    if (!company) throw new HttpError("Company not found", 404);

    const keywords: string[] = [];
    const pk = await ctx.db
      .query("postKeywords")
      .withIndex("by_post", (q) => q.eq("postId", post._id))
      .collect();
    keywords.push(...pk.map((k) => k.keyword));

    const bk = await ctx.db
      .query("blogKeywords")
      .withIndex("by_blog", (q) => q.eq("blogId", blog._id))
      .collect();
    keywords.push(...bk.map((k) => k.keyword));

    const projK = await ctx.db
      .query("projectKeywords")
      .withIndex("by_project", (q) => q.eq("projectId", project._id))
      .collect();
    keywords.push(...projK.map((k) => k.keyword));

    const guidelines = await ctx.db
      .query("blogGuidelines")
      .withIndex("by_blog", (q) => q.eq("blogId", blog._id))
      .order("asc")
      .collect();

    const companySources = await ctx.db
      .query("sources")
      .withIndex("by_entityType_and_entityId_and_order", (q) =>
        q.eq("entityType", "company").eq("entityId", company._id)
      )
      .order("asc")
      .collect();
    const projectSources = await ctx.db
      .query("sources")
      .withIndex("by_entityType_and_entityId_and_order", (q) =>
        q.eq("entityType", "project").eq("entityId", project._id)
      )
      .order("asc")
      .collect();
    const blogSources = await ctx.db
      .query("sources")
      .withIndex("by_entityType_and_entityId_and_order", (q) =>
        q.eq("entityType", "blog").eq("entityId", blog._id)
      )
      .order("asc")
      .collect();
    const postSources = await ctx.db
      .query("sources")
      .withIndex("by_entityType_and_entityId_and_order", (q) =>
        q.eq("entityType", "post").eq("entityId", post._id)
      )
      .order("asc")
      .collect();

    const companyPrefs = await ctx.db
      .query("companyPreferences")
      .withIndex("by_company", (q) => q.eq("companyId", company._id))
      .collect();
    const prefs = companyPrefs[0] ?? {};

    const outlineItems = await ctx.db
      .query("postOutlineItems")
      .withIndex("by_post_and_order", (q) => q.eq("postId", post._id))
      .order("asc")
      .collect();

    return {
      company: {
        name: company.name,
        website: company.website,
      },
      project: {
        title: project.title,
        url: project.url,
      },
      blog: {
        title: blog.title,
        description: blog.description,
      },
      post: {
        title: post.title,
        topicDescription: post.topicDescription,
        lengthInWords: post.lengthInWords,
        toneOfVoice: post.toneOfVoice,
        pointOfView: post.pointOfView,
        targetAudience: post.targetAudience,
        language: post.language,
        creativity: post.creativity,
        importantNotes: post.importantNotes,
        includeTables: post.includeTables,
        includeBulletPoints: post.includeBulletPoints,
        includeQuotes: post.includeQuotes,
        dontUseEmDashes: post.dontUseEmDashes,
        inlineSources: post.inlineSources,
      },
      keywords,
      guidelines: guidelines.map((g) => ({ guidelineType: g.guidelineType, content: g.content, order: g.order })),
      sources: [
        ...companySources.map((s) => ({ scope: "company" as const, url: s.url, title: s.title, description: s.description, order: s.order })),
        ...projectSources.map((s) => ({ scope: "project" as const, url: s.url, title: s.title, description: s.description, order: s.order })),
        ...blogSources.map((s) => ({ scope: "blog" as const, url: s.url, title: s.title, description: s.description, order: s.order })),
        ...postSources.map((s) => ({ scope: "post" as const, url: s.url, title: s.title, description: s.description, order: s.order })),
      ],
      preferences: {
        language: prefs.language,
        toneOfVoice: prefs.toneOfVoice,
        pointOfView: prefs.pointOfView,
        length: prefs.length,
        creativity: prefs.creativity,
        includeTables: prefs.includeTables,
        includeBulletPoints: prefs.includeBulletPoints,
        includeQuotes: prefs.includeQuotes,
        dontUseEmDashes: prefs.dontUseEmDashes,
        inlineSources: prefs.inlineSources,
      },
      outline: outlineItems.map((o) => ({ heading: o.heading, level: o.level, order: o.order })),
    };
  },
});
