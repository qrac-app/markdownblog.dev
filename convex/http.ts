import router from "./router";
import { authComponent, createAuth } from "./auth";
import { httpAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { sha256Hex } from "./lib/crypto";
import type { Id } from "./_generated/dataModel";
import { getErrorMessage, getHttpStatus } from "./lib/error";

const http = router;

authComponent.registerRoutes(http, createAuth);

http.route({
  path: "/api/blogPosts",
  method: "POST",
  handler: httpAction(async (ctx, req) => {
    try {
      const auth = req.headers.get("authorization") || req.headers.get("Authorization");
      if (!auth || !auth.toLowerCase().startsWith("bearer ")) {
        await ctx.runMutation(internal.authAudit.recordEvent, {
          userId: undefined,
          eventType: "api_key_request",
          path: "/api/blogPosts",
          status: "failure",
          details: "missing_or_invalid_header",
        });
        return new Response(JSON.stringify({ error: "Missing or invalid Authorization header" }), {
          status: 401,
          headers: { "content-type": "application/json" },
        });
      }
      const apiKey = auth.slice(7).trim();
      const keyHash = await sha256Hex(apiKey);
      const key = await ctx.runQuery(internal.apiKeys.getByHash, { keyHash });
      if (!key) {
        await ctx.runMutation(internal.authAudit.recordEvent, {
          userId: undefined,
          eventType: "api_key_request",
          path: "/api/blogPosts",
          status: "failure",
          details: "invalid_key",
        });
        return new Response(JSON.stringify({ error: "Invalid API key" }), {
          status: 401,
          headers: { "content-type": "application/json" },
        });
      }
      if (key.expiresAt && key.expiresAt < Date.now()) {
        await ctx.runMutation(internal.authAudit.recordEvent, {
          userId: key.userId,
          eventType: "api_key_request",
          path: "/api/blogPosts",
          status: "failure",
          details: "expired_key",
        });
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

      const toneOptions = [
        "authoritative",
        "conversational",
        "educational",
        "technical",
        "analytical",
        "inspirational",
        "empathetic",
      ] as const;
      const povOptions = [
        "second-person",
        "first-person-plural",
        "third-person",
      ] as const;

      const isOneOf = <T extends readonly string[]>(val: string, options: T): val is T[number] =>
        (options as readonly string[]).includes(val);

      if (
        !blogId || typeof blogId !== "string" ||
        !title || typeof title !== "string" ||
        typeof lengthInWords !== "number" ||
        !toneOfVoice || typeof toneOfVoice !== "string" || !isOneOf(toneOfVoice, toneOptions) ||
        !pointOfView || typeof pointOfView !== "string" || !isOneOf(pointOfView, povOptions) ||
        !language || typeof language !== "string" ||
        typeof creativity !== "number" || creativity < 0 || creativity > 2
      ) {
        return new Response(
          JSON.stringify({ error: "Invalid body: required fields missing or wrong types" }),
          { status: 400, headers: { "content-type": "application/json" } }
        );
      }

      const tone = toneOfVoice;
      const pov = pointOfView;
      const creativityLevel = creativity;

      const postId = await ctx.runMutation(internal.blogPosts.createForUser, {
        userId: key.userId,
        blogId: blogId as Id<"blogs">,
        title,
        topicDescription,
        lengthInWords,
        toneOfVoice: tone,
        pointOfView: pov,
        targetAudience,
        language,
        creativity: creativityLevel,
      });

      await ctx.runMutation(internal.apiKeys.touch, { id: key._id });

      await ctx.runMutation(internal.authAudit.recordEvent, {
        userId: key.userId,
        eventType: "api_key_request",
        path: "/api/blogPosts",
        status: "success",
        details: "post_created",
      });

      return new Response(JSON.stringify({ postId }), {
        status: 201,
        headers: { "content-type": "application/json" },
      });
    } catch (err: unknown) {
      const message = getErrorMessage(err);
      const status = getHttpStatus(err);
      return new Response(JSON.stringify({ error: message }), {
        status,
        headers: { "content-type": "application/json" },
      });
    }
  }),
});

export default http;
