"use node";
import { action } from "./_generated/server";
import { v } from "convex/values";
import { api } from "./_generated/api";
import { generateText } from "ai";
import type { Id } from "./_generated/dataModel";
import { createVertexProvider } from "./vertexAiProvider";

export const generatePostDraft = action({
  args: { postId: v.id("blogPosts") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const vertex = createVertexProvider();
    const model = vertex('gemini-2.5-flash-lite'); // Alternatives: gemini-2.5-flash, gemini-2.5-pro

    const postId: Id<"blogPosts"> = args.postId;

    await ctx.runMutation(api.blogPosts.updateStatus, { postId, status: "gathering_information" });

    const post = await ctx.runQuery(api.blogPosts.get, { id: postId });
    if (!post) {
      await ctx.runMutation(api.blogPosts.updateStatus, { postId, status: "failed" });
      return null;
    }

    await ctx.runMutation(api.blogPosts.updateStatus, { postId, status: "generating_content" });

    const prompt = await import("../src/lib/ai/prompts/post").then(m => m.buildPostPrompt(post));

    try {
      const result = await generateText({
        model: model,
        tools: { google_search: vertex.tools.googleSearch({}) },
        prompt,
      });

      const text = result.text;
      await ctx.runMutation(api.blogPosts.setAiOutputContent, { postId, content: text });
      await ctx.runMutation(api.blogPosts.updateStatus, { postId, status: "done" });
      return null;
    } catch (err) {
      await ctx.runMutation(api.blogPosts.updateStatus, { postId, status: "failed" });
      return null;
    }
  },
});

// Models:
// - gemini-2.5-flash
// - gemini-2.5-pro
