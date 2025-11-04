import router from "./router";
import { authComponent, createAuth } from "./auth";
import { httpAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { sha256Hex } from "./lib/crypto";
import type { Id } from "./_generated/dataModel";

const http = router;

authComponent.registerRoutes(http, createAuth);

http.route({
  path: "/api/blogPosts",
  method: "POST",
  handler: httpAction(async (ctx, req) => {
    try {
      const auth = req.headers.get("authorization") || req.headers.get("Authorization");
      if (!auth || !auth.toLowerCase().startsWith("bearer ")) {
        return new Response(JSON.stringify({ error: "Missing or invalid Authorization header" }), {
          status: 401,
          headers: { "content-type": "application/json" },
        });
      }
      const apiKey = auth.slice(7).trim();
      const keyHash = await sha256Hex(apiKey);
      const key = await ctx.runQuery(internal.apiKeys.getByHash, { keyHash });
      if (!key) {
        return new Response(JSON.stringify({ error: "Invalid API key" }), {
          status: 401,
          headers: { "content-type": "application/json" },
        });
      }
      if (key.expiresAt && key.expiresAt < Date.now()) {
        return new Response(JSON.stringify({ error: "API key expired" }), {
          status: 401,
          headers: { "content-type": "application/json" },
        });
      }

      const body = await req.json();
      const {
        blogId,
        title,
        topicDescription,
        lengthInWords,
        toneOfVoice,
        pointOfView,
        targetAudience,
        language,
        creativity,
      } = body || {};

      if (
        !blogId ||
        typeof blogId !== "string" ||
        !title ||
        typeof title !== "string" ||
        typeof lengthInWords !== "number" ||
        !toneOfVoice ||
        typeof toneOfVoice !== "string" ||
        !pointOfView ||
        typeof pointOfView !== "string" ||
        !language ||
        typeof language !== "string" ||
        !creativity ||
        typeof creativity !== "string"
      ) {
        return new Response(
          JSON.stringify({ error: "Invalid body: required fields missing or wrong types" }),
          { status: 400, headers: { "content-type": "application/json" } }
        );
      }

      const postId = await ctx.runMutation(internal.blogPosts.createForUser, {
        userId: key.userId,
        blogId: blogId as Id<"blogs">,
        title,
        topicDescription,
        lengthInWords,
        toneOfVoice,
        pointOfView,
        targetAudience,
        language,
        creativity,
      });

      await ctx.runMutation(internal.apiKeys.touch, { id: key._id });

      return new Response(JSON.stringify({ postId }), {
        status: 201,
        headers: { "content-type": "application/json" },
      });
    } catch (err: any) {
      const status = err?.message === "Unauthorized" ? 403 : 500;
      return new Response(JSON.stringify({ error: err?.message || "Server error" }), {
        status,
        headers: { "content-type": "application/json" },
      });
    }
  }),
});

export default http;
