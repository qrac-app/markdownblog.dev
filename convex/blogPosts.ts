import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";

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

export const create = mutation({
  args: {
    blogId: v.id("blogs"),
    title: v.string(),
    topicDescription: v.optional(v.string()),
    lengthInWords: v.number(),
    toneOfVoice: v.string(),
    pointOfView: v.string(),
    targetAudience: v.optional(v.string()),
    language: v.string(),
    creativity: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Not authenticated");
    }

    const now = Date.now();
    const slug = args.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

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
      createdAt: now,
      updatedAt: now,
    });

    return postId;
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
      throw new Error("Not authenticated");
    }

    const post = await ctx.db.get(args.postId);
    if (!post || post.userId !== userId) {
      throw new Error("Post not found or unauthorized");
    }

    await ctx.db.patch(args.postId, {
      generationStatus: args.status,
      updatedAt: Date.now(),
    });

    return null;
  },
});
