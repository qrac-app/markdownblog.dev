import router from "./router";
import { authComponent, createAuth } from "./auth";
import { httpAction } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { getErrorMessage, getHttpStatus } from "./lib/error";
import { verifyApiKeyForRequest } from "./lib/apiKeyAuth";
import { validatePostCreationBody } from "./lib/validation";
import { assertValidConvexId, isValidConvexId } from "./lib/ids";
import { generationStatusOptions } from "./lib/constants";

const http = router;

authComponent.registerRoutes(http, createAuth);

/* REST API will be usable via Cloudflare Worker Proxy */

// Create post in a blog
http.route({
  path: "/api/blogs/posts",
  method: "POST",
  handler: httpAction(async (ctx, req) => {
    try {
      const apiKeyData = await verifyApiKeyForRequest(ctx, req, { posts: ["write"] }, { auditPath: "/api/blogs/posts", auditOperation: "write" });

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
      const validation = validatePostCreationBody(body);
      if (!validation.valid) {
        return new Response(
          JSON.stringify({ error: validation.errors?.join(", ") }),
          { status: 400, headers: { "content-type": "application/json" } }
        );
      }

      const postId = await ctx.runMutation(internal.blogPosts.createForUser, {
        userId: apiKeyData.userId,
        blogId: assertValidConvexId(blogId, "blogId") as Id<"blogs">,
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
        userId: apiKeyData.userId,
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
      const apiKeyData = await verifyApiKeyForRequest(ctx, req, { posts: ["read"] }, { auditPath: "/api/blogs/posts", auditOperation: "read" });
      const url = new URL(req.url);
      const blogId = url.searchParams.get("blogId");
      if (!blogId) {
        return new Response(JSON.stringify({ error: "Missing blogId" }), {
          status: 400,
          headers: { "content-type": "application/json" },
        });
      }
      if (!isValidConvexId(blogId)) {
        return new Response(JSON.stringify({ error: "Invalid blogId format" }), {
          status: 400,
          headers: { "content-type": "application/json" },
        });
      }

      const rows = await ctx.runQuery(internal.blogPosts.listByBlog, { userId: apiKeyData.userId, blogId: blogId as Id<"blogs"> });
      const items = rows.map((r) => ({ id: r._id, title: r.title, blogId: r.blogId }));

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
      const apiKeyData = await verifyApiKeyForRequest(ctx, req, { posts: ["read"] }, { auditPath: "/api/projects/posts", auditOperation: "read" });
      const url = new URL(req.url);
      const projectId = url.searchParams.get("projectId");
      if (!projectId) {
        return new Response(JSON.stringify({ error: "Missing projectId" }), {
          status: 400,
          headers: { "content-type": "application/json" },
        });
      }
      if (!isValidConvexId(projectId)) {
        return new Response(JSON.stringify({ error: "Invalid projectId format" }), {
          status: 400,
          headers: { "content-type": "application/json" },
        });
      }

      const rows = await ctx.runQuery(internal.blogPosts.listByProject, { userId: apiKeyData.userId, projectId: projectId as Id<"projects"> });
      const items = rows.map((r) => ({ id: r._id, title: r.title, blogId: r.blogId }));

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
      const apiKeyData = await verifyApiKeyForRequest(ctx, req, { posts: ["read"] }, { auditPath: "/api/companies/posts", auditOperation: "read" });
      const url = new URL(req.url);
      const companyId = url.searchParams.get("companyId");
      if (!companyId) {
        return new Response(JSON.stringify({ error: "Missing companyId" }), {
          status: 400,
          headers: { "content-type": "application/json" },
        });
      }
      if (!isValidConvexId(companyId)) {
        return new Response(JSON.stringify({ error: "Invalid companyId format" }), {
          status: 400,
          headers: { "content-type": "application/json" },
        });
      }

      const rows = await ctx.runQuery(internal.blogPosts.listByCompany, { userId: apiKeyData.userId, companyId: companyId as Id<"companies"> });
      const items = rows.map((r) => ({ id: r._id, title: r.title, blogId: r.blogId }));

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
      const apiKeyData = await verifyApiKeyForRequest(ctx, req, { posts: ["read"] }, { auditPath: "/api/posts", auditOperation: "read" });
      const url = new URL(req.url);
      const postId = url.searchParams.get("id");
      if (!postId) {
        return new Response(JSON.stringify({ error: "Missing id" }), {
          status: 400,
          headers: { "content-type": "application/json" },
        });
      }
      if (!isValidConvexId(postId)) {
        return new Response(JSON.stringify({ error: "Invalid id format" }), {
          status: 400,
          headers: { "content-type": "application/json" },
        });
      }

      const post = await ctx.runQuery(internal.blogPosts.getForUser, { userId: apiKeyData.userId, id: postId as Id<"blogPosts"> });
      if (!post) {
        return new Response(JSON.stringify({ error: "Post not found" }), {
          status: 404,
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
      const apiKeyData = await verifyApiKeyForRequest(ctx, req, { posts: ["write"] }, { auditPath: "/api/posts", auditOperation: "write" });
      const { id, title, htmlContent, markdownContent, settings, status } = await req.json();
      if (!id || typeof id !== "string") {
        return new Response(JSON.stringify({ error: "Missing or invalid id" }), {
          status: 400,
          headers: { "content-type": "application/json" },
        });
      }
      if (!isValidConvexId(id)) {
        return new Response(JSON.stringify({ error: "Invalid id format" }), {
          status: 400,
          headers: { "content-type": "application/json" },
        });
      }

      const post = await ctx.runQuery(internal.blogPosts.getForUser, { userId: apiKeyData.userId, id: id as Id<"blogPosts"> });
      if (!post) {
        return new Response(JSON.stringify({ error: "Post not found" }), {
          status: 404,
          headers: { "content-type": "application/json" },
        });
      }

      const hasActionableUpdate = (
        typeof title === "string" ||
        typeof htmlContent === "string" ||
        typeof markdownContent === "string" ||
        (settings && typeof settings === "object") ||
        typeof status === "string"
      );
      if (!hasActionableUpdate) {
        return new Response(JSON.stringify({ error: "No fields to update" }), {
          status: 400,
          headers: { "content-type": "application/json" },
        });
      }

      if (typeof title === "string") {
        await ctx.runMutation(internal.blogPosts.updateForUser, { userId: apiKeyData.userId, id: id as Id<"blogPosts">, title });
      }
      if (typeof htmlContent === "string" || typeof markdownContent === "string") {
        const payload: any = { userId: apiKeyData.userId, id: id as Id<"blogPosts"> };
        if (typeof htmlContent === "string") payload.htmlContent = htmlContent;
        if (typeof markdownContent === "string") payload.markdownContent = markdownContent;
        await ctx.runMutation(internal.blogPosts.updateContentForUser, payload);
      }
      if (settings && typeof settings === "object" && !Array.isArray(settings)) {
        const { targetAudience, importantNotes, includeTables, includeBulletPoints, includeQuotes, dontUseEmDashes, inlineSources } = settings as any;
        const payload: any = { userId: apiKeyData.userId, id: id as Id<"blogPosts"> };
        if (typeof targetAudience === "string") payload.targetAudience = targetAudience;
        if (typeof importantNotes === "string") payload.importantNotes = importantNotes;
        if (typeof includeTables === "boolean") payload.includeTables = includeTables;
        if (typeof includeBulletPoints === "boolean") payload.includeBulletPoints = includeBulletPoints;
        if (typeof includeQuotes === "boolean") payload.includeQuotes = includeQuotes;
        if (typeof dontUseEmDashes === "boolean") payload.dontUseEmDashes = dontUseEmDashes;
        if (typeof inlineSources === "boolean") payload.inlineSources = inlineSources;
        await ctx.runMutation(internal.blogPosts.updateSettingsForUser, payload);
      }
      if (typeof status === "string") {
        if (!(generationStatusOptions as readonly string[]).includes(status)) {
          return new Response(JSON.stringify({ error: "Invalid status value" }), {
            status: 400,
            headers: { "content-type": "application/json" },
          });
        }
        await ctx.runMutation(internal.blogPosts.updateStatusForUser, {
          userId: apiKeyData.userId,
          postId: id as Id<"blogPosts">,
          status: status as typeof generationStatusOptions[number],
        });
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
      const apiKeyData = await verifyApiKeyForRequest(ctx, req, { posts: ["write"] }, { auditPath: "/api/posts", auditOperation: "write" });
      const url = new URL(req.url);
      const postId = url.searchParams.get("id");
      if (!postId) {
        return new Response(JSON.stringify({ error: "Missing id" }), {
          status: 400,
          headers: { "content-type": "application/json" },
        });
      }
      if (!isValidConvexId(postId)) {
        return new Response(JSON.stringify({ error: "Invalid id format" }), {
          status: 400,
          headers: { "content-type": "application/json" },
        });
      }

      const post = await ctx.runQuery(internal.blogPosts.getForUser, { userId: apiKeyData.userId, id: postId as Id<"blogPosts"> });
      if (!post) {
        return new Response(JSON.stringify({ error: "Post not found" }), {
          status: 404,
          headers: { "content-type": "application/json" },
        });
      }

      await ctx.runMutation(internal.blogPosts.removeForUser, { userId: apiKeyData.userId, id: postId as Id<"blogPosts"> });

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
