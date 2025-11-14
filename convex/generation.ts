"use node";
import { action } from "./_generated/server";
import { v } from "convex/values";
import { api, internal } from "./_generated/api";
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

    const context = await ctx.runQuery(api.context.getPostContext, { postId });
    const prompt = await import("../src/lib/ai/prompts/post").then(m => m.buildPostPrompt(context));

    try {
      const result = await generateText({
        model: model,
        tools: { google_search: vertex.tools.googleSearch({}) },
        prompt,
      });

      const text = result.text;
      await ctx.runMutation(api.blogPosts.setAiOutputContent, { postId, content: text });

      const urls: Array<{ url: string; title?: string; description?: string }> = [];
      const invocations = (result as unknown as { toolInvocations?: Array<{ toolName: string; result?: unknown }> }).toolInvocations || [];
      for (const inv of invocations) {
        if (inv.toolName === "google_search" && inv.result && Array.isArray(inv.result)) {
          for (const r of inv.result as Array<any>) {
            const url = typeof r?.url === "string" ? r.url : undefined;
            const title = typeof r?.title === "string" ? r.title : undefined;
            const description = typeof r?.description === "string" ? r.description : undefined;
            if (url) urls.push({ url, title, description });
          }
        }
      }
      if (!urls.length) {
        const regex = /(https?:\/\/[^\s)\]]+)/g;
        const found = Array.from(text.matchAll(regex)).map(m => m[1]);
        for (const u of found) urls.push({ url: u });
      }
      if (urls.length) {
        await ctx.runMutation(internal.sources.setPostSources, { postId, urls });
      }
      await ctx.runMutation(api.blogPosts.updateStatus, { postId, status: "done" });
      return null;
    } catch (err) {
      await ctx.runMutation(api.blogPosts.updateStatus, { postId, status: "failed" });
      return null;
    }
  },
});
