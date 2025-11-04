import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";
import type { Doc } from "./_generated/dataModel";

export const list = query({
  args: {},
  returns: v.array(
    v.object({
      _id: v.id("companies"),
      _creationTime: v.number(),
      userId: v.string(),
      name: v.string(),
      description: v.optional(v.string()),
      domain: v.optional(v.string()),
      website: v.optional(v.string()),
      createdAt: v.number(),
      updatedAt: v.number(),
    })
  ),
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    const owned = await ctx.db
      .query("companies")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    const memberships = await ctx.db
      .query("companyMembers")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();

    const memberCompanies: Array<Doc<"companies">> = [];
    for (const m of memberships) {
      const c = await ctx.db.get(m.companyId);
      if (c) memberCompanies.push(c);
    }

    const dedup = new Map<string, any>();
    for (const c of [...owned, ...memberCompanies]) {
      dedup.set(c._id, c);
    }
    return Array.from(dedup.values());
  },
});

export const create = mutation({
  args: {
    name: v.string(),
    description: v.optional(v.string()),
    domain: v.optional(v.string()),
    website: v.optional(v.string()),
  },
  returns: v.id("companies"),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const now = Date.now();
    const companyId = await ctx.db.insert("companies", {
      userId,
      name: args.name,
      description: args.description,
      domain: args.domain,
      website: args.website,
      createdAt: now,
      updatedAt: now,
    });

    await ctx.db.insert("companyMembers", {
      companyId,
      userId,
      role: "owner",
      createdAt: now,
    });

    return companyId;
  },
});
