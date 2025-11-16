import { mutation, internalMutation } from "./_generated/server";
import { v } from "convex/values";
import { createAuth, authComponent } from "./auth";
import { getAuthUserId } from "@convex-dev/auth/server";
import { deleteProjectCascade, deletePostCascade } from "./lib/cascade";
import { internal } from "./_generated/api";
import { HttpError } from "./lib/error";

export const updateUserPassword = mutation({
    args: {
        currentPassword: v.string(),
        newPassword: v.string(),
    },
    returns: v.null(),
    handler: async (ctx, args) => {
        const userId = await getAuthUserId(ctx);
        if (!userId) throw new HttpError("Not authenticated", 401);
        const { auth, headers } = await authComponent.getAuth(createAuth, ctx);
        try {
            await auth.api.changePassword({
                body: {
                    currentPassword: args.currentPassword,
                    newPassword: args.newPassword,
                },
                headers,
            });
            await ctx.runMutation(internal.authAudit.recordEvent, {
                userId,
                eventType: "password_change",
                status: "success",
                details: undefined,
            });
        } catch (e) {
            await ctx.runMutation(internal.authAudit.recordEvent, {
                userId,
                eventType: "password_change",
                status: "failure",
                details: undefined,
            });
            throw e;
        }
        return null;
    },
});

export const deleteAccount = mutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;

    // Delete all application data owned or scoped to this user
    await ctx.runMutation(internal.users.deleteUserData, { userId });

    // Hard delete auth user (requires deleteUser enabled in Better Auth config)
    const { auth, headers } = await authComponent.getAuth(createAuth, ctx);
    await auth.api.deleteUser({ body: {}, headers });
    return null;
  },
});

export const deleteUserData = internalMutation({
  args: { userId: v.string() },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = args.userId;

    // Remove post share access entries
    const postShares = await ctx.db
      .query("postShareAccess")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    for (const s of postShares) await ctx.db.delete(s._id);

    // Remove entity preferences for this user
    const prefs = await ctx.db
      .query("entityPreferences")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    for (const p of prefs) await ctx.db.delete(p._id);

    // Remove usage rows
    const usageRows = await ctx.db
      .query("usage")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    for (const u of usageRows) await ctx.db.delete(u._id);

    // Remove api keys
    const apiKeys = await ctx.db
      .query("apiKeys")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    for (const k of apiKeys) await ctx.db.delete(k._id);

    // Remove GDPR export tracking rows
    const exports = await ctx.db
      .query("userDataExports")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    for (const e of exports) await ctx.db.delete(e._id);

    // Remove memberships in companies
    const memberships = await ctx.db
      .query("companyMembers")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    for (const m of memberships) await ctx.db.delete(m._id);

    // Delete posts authored by this user
    const posts = await ctx.db
      .query("blogPosts")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    for (const post of posts) {
      // Reuse cascade to remove all post-linked records
      await deletePostCascade(ctx, post._id);
    }

    // Delete companies owned by the user (and all nested projects/blogs/posts)
    const companies = await ctx.db
      .query("companies")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    for (const company of companies) {
      const projects = await ctx.db
        .query("projects")
        .withIndex("by_company", (q) => q.eq("companyId", company._id))
        .collect();
      for (const project of projects) {
        await deleteProjectCascade(ctx, project._id);
      }

      // Company-level docs, sources, prefs, entity prefs
      const companyDocs = await ctx.db
        .query("inputDocuments")
        .withIndex("by_entityType_and_entityId", (q) =>
          q.eq("entityType", "company").eq("entityId", company._id)
        )
        .collect();
      for (const d of companyDocs) await ctx.db.delete(d._id);

      const companySources = await ctx.db
        .query("sources")
        .withIndex("by_entityType_and_entityId", (q) =>
          q.eq("entityType", "company").eq("entityId", company._id)
        )
        .collect();
      for (const s of companySources) await ctx.db.delete(s._id);

      const companyPrefs = await ctx.db
        .query("companyPreferences")
        .withIndex("by_company", (q) => q.eq("companyId", company._id))
        .collect();
      for (const p of companyPrefs) await ctx.db.delete(p._id);

      const companyEntityPrefs = await ctx.db
        .query("entityPreferences")
        .withIndex("by_entityType_and_entityId", (q) =>
          q.eq("entityType", "company").eq("entityId", company._id)
        )
        .collect();
      for (const ep of companyEntityPrefs) await ctx.db.delete(ep._id);

      await ctx.db.delete(company._id);
    }

    // Projects owned by user that may belong to companies not owned by them
    const ownedProjects = await ctx.db
      .query("projects")
      .withIndex("by_user", (q) => q.eq("userId", userId))
      .collect();
    for (const project of ownedProjects) {
      // If company was already deleted above, project will be gone; skip missing
      const exists = await ctx.db.get(project._id);
      if (exists) {
        await deleteProjectCascade(ctx, project._id);
      }
    }

    return null;
  },
});
