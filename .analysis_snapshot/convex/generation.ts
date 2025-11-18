"use node";
import { action } from "./_generated/server";
import { v } from "convex/values";
import { api, internal } from "./_generated/api";
import { generateText } from "ai";
import type { Id } from "./_generated/dataModel";
import { createVertexProvider } from "./vertexAiProvider";
import { getErrorMessage } from "./lib/error";

export const generatePostDraft = action({
  args: { postId: v.id("blogPosts") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const vertex = createVertexProvider();
    const modelName = 'gemini-2.5-flash-lite'; // Alternatives: gemini-2.5-flash, gemini-2.5-pro
    const model = vertex(modelName);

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
    await ctx.runMutation(internal.generationJobs.logPrompt, { postId, jobType: "draft", prompt, modelName });

    try {
      const creativity =
        typeof context.post.creativity === "number"
          ? context.post.creativity
          : typeof context.preferences.creativity === "number"
          ? context.preferences.creativity
          : 1;
      const temperature = Math.max(0, Math.min(2, Number(creativity)));

      const result = await generateText({
        model: model,
        temperature,
        tools: {
          google_search: vertex.tools.googleSearch({}), // maybe disable if context.preferences.disableGoogleSearch is true in the future
          url_context: vertex.tools.urlContext({}),
        },
        // maxTokens: Math.min(8192, Math.ceil(((context.post.lengthInWords ?? (context.preferences.length ?? 1000)) * 2))),
        providerOptions: {
          google: {
            safetySettings: [
              { category: 'HARM_CATEGORY_UNSPECIFIED', threshold: 'BLOCK_NONE' },
              { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_NONE' },
              { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_NONE' },
              { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_NONE' },
              { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_NONE' },
              { category: 'HARM_CATEGORY_CIVIC_INTEGRITY', threshold: 'BLOCK_NONE' },
            ],
            // maxOutputTokens: Math.min(8192, Math.ceil(((context.post.lengthInWords ?? (context.preferences.length ?? 1000)) * 2))),
            // thinkingConfig: { includeThoughts: true },
          },
        },
        prompt,
      });

      const text = result.text;
      await ctx.runMutation(api.blogPosts.setAiOutputContent, { postId, content: text });

      const usageInfo = result.usage;
      const totalTokens =
        typeof usageInfo?.totalTokens === "number"
          ? usageInfo.totalTokens
          : typeof usageInfo?.inputTokens === "number" || typeof usageInfo?.outputTokens === "number"
          ? (Number(usageInfo?.inputTokens || 0) + Number(usageInfo?.outputTokens || 0))
          : undefined;
      const tokensUsed = typeof totalTokens === "number" && totalTokens > 0 ? totalTokens : undefined;
      const creditsUsed = 0; // TODO: fix once I figure out pricing
      const headers = result.response?.headers;
      let externalId: string | undefined;
      if (headers && typeof headers === "object") {
        const h = headers as { get?: (name: string) => string | null } & Record<string, unknown>;
        if (typeof h.get === "function") {
          externalId = h.get("x-request-id") ?? h.get("x-google-request-id") ?? undefined;
        } else {
          const a = h["x-request-id"];
          const b = h["x-google-request-id"];
          externalId = (typeof a === "string" ? a : undefined) ?? (typeof b === "string" ? b : undefined);
        }
      }
      const metadata = JSON.stringify({ promptLength: prompt.length, outputLength: text.length, usage: usageInfo ?? null });
      await ctx.runMutation(internal.usage.record, {
        userId: post.userId,
        operationType: "content_generation",
        status: "completed",
        creditsUsed,
        tokensUsed,
        modelName,
        metadata,
        ...(externalId !== undefined ? { externalId } : {}), // TODO: replace with pricing id for usage based pricing
      });

      const urls: Array<{ url: string; title?: string; description?: string }> = [];
      const toolResults = result.toolResults || [];
      for (const tr of toolResults) {
        if (tr.toolName === "google_search") {
          const anyTr = tr;
          const rows = Array.isArray((anyTr as any).result)
            ? (anyTr as any).result
            : Array.isArray(anyTr.output)
            ? anyTr.output
            : [];
          for (const item of rows) {
            let url: string | undefined;
            let title: string | undefined;
            let description: string | undefined;
            if (item && typeof item === "object") {
              const obj = item as Record<string, unknown>;
              url = typeof obj.url === "string" ? obj.url : undefined;
              title = typeof obj.title === "string" ? obj.title : undefined;
              description = typeof obj.description === "string" ? obj.description : undefined;
            }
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
      const metadata = JSON.stringify({ error: getErrorMessage(err) });
      await ctx.runMutation(internal.usage.record, {
        userId: post.userId,
        operationType: "content_generation",
        status: "failed",
        creditsUsed: 0,
        tokensUsed: undefined,
        modelName,
        metadata,
      });
      return null;
    }
  },
});
