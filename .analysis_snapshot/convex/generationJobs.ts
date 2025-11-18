import { internalMutation } from "./_generated/server";
import { v } from "convex/values";

export const logPrompt = internalMutation({
  args: {
    postId: v.id("blogPosts"),
    jobType: v.union(
      v.literal("outline"),
      v.literal("research"),
      v.literal("draft"),
      v.literal("revise")
    ),
    prompt: v.string(),
    modelName: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const now = Date.now();
    const metadata = JSON.stringify({ prompt: args.prompt, modelName: args.modelName });
    await ctx.db.insert("generationJobs", {
      postId: args.postId,
      jobType: args.jobType,
      status: "completed",
      startedAt: now,
      completedAt: now,
      metadata,
      createdAt: now,
    });
    return null;
  },
});
