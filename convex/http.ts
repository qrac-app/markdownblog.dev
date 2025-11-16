import router from "./router";
import { authComponent, createAuth } from "./auth";
import { httpAction } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { getErrorMessage, getHttpStatus } from "./lib/error";

const http = router;

authComponent.registerRoutes(http, createAuth);

/* REST API will be usable via Cloudflare Worker Proxy */

// Create post in a blog
http.route({
  path: "/api/blogs/posts",
  method: "POST",
  handler: httpAction(async (ctx, req) => {
    try {
      const apiKey = req.headers.get("x-api-key");
      if (!apiKey) {
        await ctx.runMutation(internal.authAudit.recordEvent, {
          userId: undefined,
          eventType: "api_key_request",
          path: "/api/blogs/posts",
          status: "failure",
          details: "missing_api_key_header",
        });
        return new Response(JSON.stringify({ error: "Missing x-api-key header" }), {
          status: 401,
          headers: { "content-type": "application/json" },
        });
      }

      const { auth } = await authComponent.getAuth(createAuth, ctx);
      const verify = await auth.api.verifyApiKey({
        body: { key: apiKey, permissions: { posts: ["write"] } },
      });
      if (!verify.valid || !verify.key) {
        await ctx.runMutation(internal.authAudit.recordEvent, {
          userId: undefined,
          eventType: "api_key_request",
          path: "/api/blogs/posts",
          status: "failure",
          details: "invalid_or_unauthorized_key",
        });
        return new Response(JSON.stringify({ error: verify.error?.message ?? "Invalid API key" }), {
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

      const postId = await ctx.runMutation(internal.blogPosts.createForUser, {
        userId: verify.key.userId,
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

      await ctx.runMutation(internal.authAudit.recordEvent, {
        userId: verify.key.userId,
        eventType: "api_key_request",
        path: "/api/blogs/posts",
        status: "success",
        details: "post_created",
      });

      const links = [
        { rel: "self", href: `/api/posts?id=${postId}` },
        { rel: "blog", href: `/api/blogs?id=${blogId}` },
      ];

      return new Response(JSON.stringify({ postId, links }), {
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

// List posts by blog
http.route({
  path: "/api/blogs/posts",
  method: "GET",
  handler: httpAction(async (ctx, req) => {
    try {
      const apiKey = req.headers.get("x-api-key");
      if (!apiKey) {
        return new Response(JSON.stringify({ error: "Missing x-api-key header" }), {
          status: 401,
          headers: { "content-type": "application/json" },
        });
      }
      const url = new URL(req.url);
      const blogId = url.searchParams.get("blogId");
      if (!blogId) {
        return new Response(JSON.stringify({ error: "Missing blogId" }), {
          status: 400,
          headers: { "content-type": "application/json" },
        });
      }
      const { auth } = await authComponent.getAuth(createAuth, ctx);
      const verify = await auth.api.verifyApiKey({ body: { key: apiKey, permissions: { posts: ["read"] } } });
      if (!verify.valid || !verify.key) {
        return new Response(JSON.stringify({ error: verify.error?.message ?? "Invalid API key" }), {
          status: 401,
          headers: { "content-type": "application/json" },
        });
      }

      const rows = await ctx.runQuery(internal.blogPosts.listByBlog, { userId: verify.key.userId, blogId: blogId as Id<"blogs"> });
      const items = rows.map((r: any) => ({ id: r._id, title: r.title, blogId: r.blogId }));

      const links = [
        { rel: "self", href: `/api/blogs/posts?blogId=${blogId}` },
        { rel: "blog", href: `/api/blogs?id=${blogId}` },
      ];

      return new Response(JSON.stringify({ items, links }), {
        status: 200,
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

// List posts by project
http.route({
  path: "/api/projects/posts",
  method: "GET",
  handler: httpAction(async (ctx, req) => {
    try {
      const apiKey = req.headers.get("x-api-key");
      if (!apiKey) {
        return new Response(JSON.stringify({ error: "Missing x-api-key header" }), {
          status: 401,
          headers: { "content-type": "application/json" },
        });
      }
      const url = new URL(req.url);
      const projectId = url.searchParams.get("projectId");
      if (!projectId) {
        return new Response(JSON.stringify({ error: "Missing projectId" }), {
          status: 400,
          headers: { "content-type": "application/json" },
        });
      }
      const { auth } = await authComponent.getAuth(createAuth, ctx);
      const verify = await auth.api.verifyApiKey({ body: { key: apiKey, permissions: { posts: ["read"] } } });
      if (!verify.valid || !verify.key) {
        return new Response(JSON.stringify({ error: verify.error?.message ?? "Invalid API key" }), {
          status: 401,
          headers: { "content-type": "application/json" },
        });
      }

      const rows = await ctx.runQuery(internal.blogPosts.listByProject, { userId: verify.key.userId, projectId: projectId as Id<"projects"> });
      const items = rows.map((r: any) => ({ id: r._id, title: r.title, blogId: r.blogId }));

      const links = [
        { rel: "self", href: `/api/projects/posts?projectId=${projectId}` },
        { rel: "project", href: `/api/projects?id=${projectId}` },
      ];

      return new Response(JSON.stringify({ items, links }), {
        status: 200,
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

// List posts by company
http.route({
  path: "/api/companies/posts",
  method: "GET",
  handler: httpAction(async (ctx, req) => {
    try {
      const apiKey = req.headers.get("x-api-key");
      if (!apiKey) {
        return new Response(JSON.stringify({ error: "Missing x-api-key header" }), {
          status: 401,
          headers: { "content-type": "application/json" },
        });
      }
      const url = new URL(req.url);
      const companyId = url.searchParams.get("companyId");
      if (!companyId) {
        return new Response(JSON.stringify({ error: "Missing companyId" }), {
          status: 400,
          headers: { "content-type": "application/json" },
        });
      }
      const { auth } = await authComponent.getAuth(createAuth, ctx);
      const verify = await auth.api.verifyApiKey({ body: { key: apiKey, permissions: { posts: ["read"] } } });
      if (!verify.valid || !verify.key) {
        return new Response(JSON.stringify({ error: verify.error?.message ?? "Invalid API key" }), {
          status: 401,
          headers: { "content-type": "application/json" },
        });
      }

      const rows = await ctx.runQuery(internal.blogPosts.listByCompany, { userId: verify.key.userId, companyId: companyId as Id<"companies"> });
      const items = rows.map((r: any) => ({ id: r._id, title: r.title, blogId: r.blogId }));

      const links = [
        { rel: "self", href: `/api/companies/posts?companyId=${companyId}` },
        { rel: "company", href: `/api/companies?id=${companyId}` },
      ];

      return new Response(JSON.stringify({ items, links }), {
        status: 200,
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

// Get a single post
http.route({
  path: "/api/posts",
  method: "GET",
  handler: httpAction(async (ctx, req) => {
    try {
      const apiKey = req.headers.get("x-api-key");
      if (!apiKey) {
        return new Response(JSON.stringify({ error: "Missing x-api-key header" }), {
          status: 401,
          headers: { "content-type": "application/json" },
        });
      }
      const url = new URL(req.url);
      const postId = url.searchParams.get("id");
      if (!postId) {
        return new Response(JSON.stringify({ error: "Missing id" }), {
          status: 400,
          headers: { "content-type": "application/json" },
        });
      }
      const { auth } = await authComponent.getAuth(createAuth, ctx);
      const verify = await auth.api.verifyApiKey({ body: { key: apiKey, permissions: { posts: ["read"] } } });
      if (!verify.valid || !verify.key) {
        return new Response(JSON.stringify({ error: verify.error?.message ?? "Invalid API key" }), {
          status: 401,
          headers: { "content-type": "application/json" },
        });
      }

      const post = await ctx.runQuery(internal.blogPosts.getForUser, { userId: verify.key.userId, id: postId as Id<"blogPosts"> });
      if (!post) {
        return new Response(JSON.stringify({ error: "Post not found" }), {
          status: 404,
          headers: { "content-type": "application/json" },
        });
      }
      if (!post) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 403,
          headers: { "content-type": "application/json" },
        });
      }

      const links = [
        { rel: "self", href: `/api/posts?id=${postId}` },
        { rel: "blog", href: `/api/blogs?id=${post.blogId}` },
      ];

      return new Response(JSON.stringify({ post, links }), {
        status: 200,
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

// Update a post
http.route({
  path: "/api/posts",
  method: "PATCH",
  handler: httpAction(async (ctx, req) => {
    try {
      const apiKey = req.headers.get("x-api-key");
      if (!apiKey) {
        return new Response(JSON.stringify({ error: "Missing x-api-key header" }), {
          status: 401,
          headers: { "content-type": "application/json" },
        });
      }
      const { id, title, content, settings, status } = await req.json();
      if (!id || typeof id !== "string") {
        return new Response(JSON.stringify({ error: "Missing or invalid id" }), {
          status: 400,
          headers: { "content-type": "application/json" },
        });
      }
      const { auth } = await authComponent.getAuth(createAuth, ctx);
      const verify = await auth.api.verifyApiKey({ body: { key: apiKey, permissions: { posts: ["write"] } } });
      if (!verify.valid || !verify.key) {
        return new Response(JSON.stringify({ error: verify.error?.message ?? "Invalid API key" }), {
          status: 401,
          headers: { "content-type": "application/json" },
        });
      }

      const post = await ctx.runQuery(internal.blogPosts.getForUser, { userId: verify.key.userId, id: id as Id<"blogPosts"> });
      if (!post) {
        return new Response(JSON.stringify({ error: "Post not found" }), {
          status: 404,
          headers: { "content-type": "application/json" },
        });
      }
      if (!post) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 403,
          headers: { "content-type": "application/json" },
        });
      }

      if (typeof title === "string") {
        await ctx.runMutation(internal.blogPosts.updateForUser, { userId: verify.key.userId, id: id as Id<"blogPosts">, title });
      }
      if (typeof content === "string") {
        await ctx.runMutation(internal.blogPosts.updateContentForUser, { userId: verify.key.userId, id: id as Id<"blogPosts">, htmlContent: content, markdownContent: content });
      }
      if (settings && typeof settings === "object") {
        await ctx.runMutation(internal.blogPosts.updateSettingsForUser, { userId: verify.key.userId, id: id as Id<"blogPosts">, ...settings });
      }
      if (typeof status === "string") {
        await ctx.runMutation(internal.blogPosts.updateStatusForUser, { userId: verify.key.userId, postId: id as Id<"blogPosts">, status: status as any });
      }

      return new Response(JSON.stringify({ success: true }), {
        status: 200,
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

// Delete a post
http.route({
  path: "/api/posts",
  method: "DELETE",
  handler: httpAction(async (ctx, req) => {
    try {
      const apiKey = req.headers.get("x-api-key");
      if (!apiKey) {
        return new Response(JSON.stringify({ error: "Missing x-api-key header" }), {
          status: 401,
          headers: { "content-type": "application/json" },
        });
      }
      const url = new URL(req.url);
      const postId = url.searchParams.get("id");
      if (!postId) {
        return new Response(JSON.stringify({ error: "Missing id" }), {
          status: 400,
          headers: { "content-type": "application/json" },
        });
      }
      const { auth } = await authComponent.getAuth(createAuth, ctx);
      const verify = await auth.api.verifyApiKey({ body: { key: apiKey, permissions: { posts: ["write"] } } });
      if (!verify.valid || !verify.key) {
        return new Response(JSON.stringify({ error: verify.error?.message ?? "Invalid API key" }), {
          status: 401,
          headers: { "content-type": "application/json" },
        });
      }

      const post = await ctx.runQuery(internal.blogPosts.getForUser, { userId: verify.key.userId, id: postId as Id<"blogPosts"> });
      if (!post) {
        return new Response(JSON.stringify({ error: "Post not found" }), {
          status: 404,
          headers: { "content-type": "application/json" },
        });
      }
      if (!post) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 403,
          headers: { "content-type": "application/json" },
        });
      }

      await ctx.runMutation(internal.blogPosts.removeForUser, { userId: verify.key.userId, id: (post as any)._id });

      return new Response(JSON.stringify({ success: true }), {
        status: 200,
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
