import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { getAuthUserId } from "@convex-dev/auth/server";
import type { Doc } from "./_generated/dataModel";
import { deleteProjectCascade } from "./lib/cascade";
import { HttpError } from "./lib/error";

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

    const dedup = new Map<string, Doc<"companies">>();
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
    if (!userId) throw new HttpError("Not authenticated", 401);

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

export const update = mutation({
  args: {
    id: v.id("companies"),
    name: v.optional(v.string()),
    description: v.optional(v.string()),
    domain: v.optional(v.string()),
    website: v.optional(v.string()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new HttpError("Not authenticated", 401);

    const company = await ctx.db.get(args.id);
    if (!company) return null;

    const membership = await ctx.db
      .query("companyMembers")
      .withIndex("by_company_and_user", (q) =>
        q.eq("companyId", args.id).eq("userId", userId)
      )
      .unique();
    if (!membership || (membership.role !== "owner" && membership.role !== "admin")) {
      throw new HttpError("Unauthorized: need owner or admin role", 403);
    }

    const patch: Partial<Doc<"companies">> = {};
    if (args.name !== undefined) patch.name = args.name;
    if (args.description !== undefined) patch.description = args.description;
    if (args.domain !== undefined) patch.domain = args.domain;
    if (args.website !== undefined) patch.website = args.website;
    patch.updatedAt = Date.now();
    await ctx.db.patch(args.id, patch);
    return null;
  },
});

export const remove = mutation({
  args: { id: v.id("companies") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new HttpError("Not authenticated", 401);

    const company = await ctx.db.get(args.id);
    if (!company) return null;

    const membership = await ctx.db
      .query("companyMembers")
      .withIndex("by_company_and_user", (q) =>
        q.eq("companyId", args.id).eq("userId", userId)
      )
      .unique();
    if (!membership || (membership.role !== "owner" && membership.role !== "admin")) {
      throw new HttpError("Unauthorized: need owner or admin role", 403);
    }

    // Cascade delete projects, blogs, posts under this company
    const projects = await ctx.db
      .query("projects")
      .withIndex("by_company", (q) => q.eq("companyId", args.id))
      .collect();

    for (const project of projects) {
      await deleteProjectCascade(ctx, project._id);
    }

    // Remove memberships
    const members = await ctx.db
      .query("companyMembers")
      .withIndex("by_company", (q) => q.eq("companyId", args.id))
      .collect();
    for (const m of members) {
      await ctx.db.delete(m._id);
    }

    // Remove company-level documents and sources
    const companyDocs = await ctx.db
      .query("inputDocuments")
      .withIndex("by_entityType_and_entityId", (q) =>
        q.eq("entityType", "company").eq("entityId", args.id)
      )
      .collect();
    for (const doc of companyDocs) await ctx.db.delete(doc._id);

    const companySources = await ctx.db
      .query("sources")
      .withIndex("by_entityType_and_entityId", (q) =>
        q.eq("entityType", "company").eq("entityId", args.id)
      )
      .collect();
    for (const source of companySources) await ctx.db.delete(source._id);

    // Remove company preferences
    const companyPrefs = await ctx.db
      .query("companyPreferences")
      .withIndex("by_company", (q) => q.eq("companyId", args.id))
      .collect();
    for (const pref of companyPrefs) await ctx.db.delete(pref._id);

    // Remove entity-scoped preferences referencing this company
    const entityPrefs = await ctx.db
      .query("entityPreferences")
      .withIndex("by_entityType_and_entityId", (q) =>
        q.eq("entityType", "company").eq("entityId", args.id)
      )
      .collect();
    for (const pref of entityPrefs) await ctx.db.delete(pref._id);

    await ctx.db.delete(args.id);
    return null;
  },
});
