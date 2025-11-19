import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { action, mutation, query } from "./_generated/server";
import { api, internal } from "./_generated/api";
import { HttpError } from "./lib/error";
import { extractionResultValidator } from "./firecrawl.schema";
import type { Id } from "./_generated/dataModel";
import type { ExtractedWebsiteData } from "./firecrawl.schema";

const toneValidator = v.union(
  v.literal("authoritative"),
  v.literal("conversational"),
  v.literal("educational"),
  v.literal("technical"),
  v.literal("analytical"),
  v.literal("inspirational"),
  v.literal("empathetic")
);

const povValidator = v.union(
  v.literal("second-person"),
  v.literal("first-person-plural"),
  v.literal("third-person")
);

export const startOnboarding = action({
  args: { websiteUrl: v.string() },
  returns: extractionResultValidator,
  handler: async (ctx, args): Promise<ExtractedWebsiteData> => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new HttpError("Not authenticated", 401);
    return await ctx.runAction(internal.firecrawl.extractWebsiteData, { url: args.websiteUrl });
  },
});

export const completeOnboarding = mutation({
  args: {
    companyName: v.string(),
    companyDescription: v.string(),
    websiteUrl: v.string(),
    language: v.string(),
    toneOfVoice: toneValidator,
    pointOfView: povValidator,
    blogCategories: v.array(v.string()),
  },
  returns: v.object({ companyId: v.id("companies"), projectId: v.id("projects"), blogIds: v.array(v.id("blogs")) }),
  handler: async (
    ctx,
    args
  ): Promise<{ companyId: Id<"companies">; projectId: Id<"projects">; blogIds: Array<Id<"blogs">> }> => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new HttpError("Not authenticated", 401);

    const companyId: Id<"companies"> = await ctx.runMutation(api.companies.create, {
      name: args.companyName,
      description: args.companyDescription,
      website: args.websiteUrl,
    });

    await ctx.runMutation(api.companyPreferences.set, {
      companyId,
      language: args.language,
      toneOfVoice: args.toneOfVoice,
      pointOfView: args.pointOfView,
      creativity: 1.0,
      length: 2000,
      includeTables: true,
      includeBulletPoints: true,
      includeQuotes: false,
      dontUseEmDashes: true,
      inlineSources: true,
    });

    const projectId: Id<"projects"> = await ctx.runMutation(api.projects.create, {
      companyId,
      title: `${args.companyName} Content`,
      description: undefined,
      url: args.websiteUrl,
    });

    const blogTitle = "General";
    const blogId: Id<"blogs"> = await ctx.runMutation(api.blogs.create, {
      projectId,
      title: blogTitle,
      description: undefined,
      url: undefined,
    });

    const tags = args.blogCategories.slice(0, 5);
    const now = Date.now();
    for (const keyword of tags) {
      if (!keyword || !keyword.trim()) continue;
      await ctx.db.insert("blogKeywords", {
        blogId,
        keyword,
        createdAt: now,
      });
    }

    return { companyId, projectId, blogIds: [blogId] };
  },
});

export const needsOnboarding = query({
  args: {},
  returns: v.boolean(),
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return true;

    const ownedCompanies = await ctx.db
      .query("companies")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    if (ownedCompanies.length > 0) return false;

    const memberships = await ctx.db
      .query("companyMembers")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    return memberships.length === 0;
  },
});
