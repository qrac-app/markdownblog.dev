import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import type { Doc } from "./_generated/dataModel";
import { HttpError } from "./lib/error";

export const set = mutation({
  args: {
    companyId: v.id("companies"),
    language: v.optional(v.string()),
    length: v.optional(v.number()),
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
    creativity: v.optional(v.number()),
    includeTables: v.optional(v.boolean()),
    includeBulletPoints: v.optional(v.boolean()),
    includeQuotes: v.optional(v.boolean()),
    dontUseEmDashes: v.optional(v.boolean()),
    inlineSources: v.optional(v.boolean()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new HttpError("Not authenticated", 401);

    const company = await ctx.db.get(args.companyId);
    if (!company) throw new HttpError("Company not found", 404);

    const membership = await ctx.db
      .query("companyMembers")
      .withIndex("by_company_and_user", (q) => q.eq("companyId", args.companyId).eq("userId", userId))
      .unique();
    if (!membership || (membership.role !== "owner" && membership.role !== "admin")) {
      throw new HttpError("Unauthorized: need owner or admin role", 403);
    }

    const now = Date.now();
    const existing = await ctx.db
      .query("companyPreferences")
      .withIndex("by_company", (q) => q.eq("companyId", args.companyId))
      .unique();

    if (args.creativity !== undefined && (args.creativity < 0 || args.creativity > 2)) {
      throw new HttpError("Invalid creativity: must be between 0.0 and 2.0", 400);
    }

    const payload: Partial<Doc<"companyPreferences">> = { updatedAt: now };
    if (args.language !== undefined) payload.language = args.language;
    if (args.length !== undefined) payload.length = args.length;
    if (args.toneOfVoice !== undefined) payload.toneOfVoice = args.toneOfVoice;
    if (args.pointOfView !== undefined) payload.pointOfView = args.pointOfView;
    if (args.creativity !== undefined) payload.creativity = args.creativity;
    if (args.includeTables !== undefined) payload.includeTables = args.includeTables;
    if (args.includeBulletPoints !== undefined) payload.includeBulletPoints = args.includeBulletPoints;
    if (args.includeQuotes !== undefined) payload.includeQuotes = args.includeQuotes;
    if (args.dontUseEmDashes !== undefined) payload.dontUseEmDashes = args.dontUseEmDashes;
    if (args.inlineSources !== undefined) payload.inlineSources = args.inlineSources;

    if (existing) {
      await ctx.db.patch(existing._id, payload);
    } else {
      await ctx.db.insert("companyPreferences", {
        companyId: args.companyId,
        language: args.language,
        length: args.length,
        toneOfVoice: args.toneOfVoice,
        pointOfView: args.pointOfView,
        creativity: args.creativity,
        includeTables: args.includeTables,
        includeBulletPoints: args.includeBulletPoints,
        includeQuotes: args.includeQuotes,
        dontUseEmDashes: args.dontUseEmDashes,
        inlineSources: args.inlineSources,
        createdAt: now,
        updatedAt: now,
      });
    }
    return null;
  },
});

export const get = query({
  args: { companyId: v.id("companies") },
  returns: v.object({
    language: v.optional(v.string()),
    length: v.optional(v.number()),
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
    creativity: v.optional(v.number()),
    includeTables: v.optional(v.boolean()),
    includeBulletPoints: v.optional(v.boolean()),
    includeQuotes: v.optional(v.boolean()),
    dontUseEmDashes: v.optional(v.boolean()),
    inlineSources: v.optional(v.boolean()),
  }),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new HttpError("Not authenticated", 401);

    const company = await ctx.db.get(args.companyId);
    if (!company) throw new HttpError("Company not found", 404);

    const membership = await ctx.db
      .query("companyMembers")
      .withIndex("by_company_and_user", (q) => q.eq("companyId", args.companyId).eq("userId", userId))
      .unique();
    if (!membership && company.userId !== userId) {
      throw new HttpError("Unauthorized", 403);
    }

    const existing = await ctx.db
      .query("companyPreferences")
      .withIndex("by_company", (q) => q.eq("companyId", args.companyId))
      .unique();

    if (!existing) {
      return {};
    }
    return {
      language: existing.language,
      length: existing.length,
      toneOfVoice: existing.toneOfVoice,
      pointOfView: existing.pointOfView,
      creativity: existing.creativity,
      includeTables: existing.includeTables,
      includeBulletPoints: existing.includeBulletPoints,
      includeQuotes: existing.includeQuotes,
      dontUseEmDashes: existing.dontUseEmDashes,
      inlineSources: existing.inlineSources,
    };
  },
});
