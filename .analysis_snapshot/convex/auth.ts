import { createClient, type GenericCtx } from "@convex-dev/better-auth";
import { convex } from "@convex-dev/better-auth/plugins";
import { components } from "./_generated/api";
import type { DataModel } from "./_generated/dataModel";
import { query } from "./_generated/server";
import { betterAuth } from "better-auth";
import { passkey } from "better-auth/plugins/passkey"
import { apiKey } from "better-auth/plugins"
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

const siteUrl = process.env.SITE_URL!;

// https://convex-better-auth.netlify.app/framework-guides/tanstack-start
// https://convex-better-auth.netlify.app/basic-usage
// https://www.better-auth.com/docs/integrations/tanstack (check if not working)
export const authComponent = createClient<DataModel>(components.betterAuth);

export const createAuth = (
  ctx: GenericCtx<DataModel>,
  { optionsOnly } = { optionsOnly: false },
) => {
  return betterAuth({
    // disable logging when createAuth is called just to generate options.
    // this is not required, but there's a lot of noise in logs without it.
    logger: {
      disabled: optionsOnly,
    },
    baseURL: siteUrl,
    trustedOrigins: [/* siteUrl,  */"http://localhost:3100"],
    database: authComponent.adapter(ctx),
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: false,
      async sendResetPassword(_data, _request) {
        // Send an email to the user with a link to reset their password
      },
    },
    socialProviders: {
      github: {
        clientId: process.env.GITHUB_CLIENT_ID!,
        clientSecret: process.env.GITHUB_CLIENT_SECRET!
      },
      /* google: {
        clientId: process.env.GOOGLE_CLIENT_ID!,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET!
      },
      twitter: {
        clientId: process.env.TWITTER_CLIENT_ID!,
        clientSecret: process.env.TWITTER_CLIENT_SECRET!
      },
      linkedin: {
        clientId: process.env.LINKEDIN_CLIENT_ID!,
        clientSecret: process.env.LINKEDIN_CLIENT_SECRET!
      },
      gitlab: {
        clientId: process.env.GITLAB_CLIENT_ID!,
        clientSecret: process.env.GITLAB_CLIENT_SECRET!
      },
      apple: {
        clientId: process.env.APPLE_CLIENT_ID!,
        clientSecret: process.env.APPLE_CLIENT_SECRET!
      },
      microsoft: {
        clientId: process.env.MICROSOFT_CLIENT_ID!,
        clientSecret: process.env.MICROSOFT_CLIENT_SECRET!
      },
      discord: {
        clientId: process.env.DISCORD_CLIENT_ID!,
        clientSecret: process.env.DISCORD_CLIENT_SECRET!
      },
      facebook: {
        clientId: process.env.FACEBOOK_CLIENT_ID!,
        clientSecret: process.env.FACEBOOK_CLIENT_SECRET!
      } */
    },
    user: {
      deleteUser: {
        enabled: true,
      },
    },
    plugins: [
      convex(),
      passkey(),
      apiKey({
        apiKeyHeaders: ["x-api-key"],
        defaultKeyLength: 64,
        enableMetadata: true,
        rateLimit: {
          enabled: true,
          timeWindow: 1000 * 60 * 60 * 24,
          maxRequests: 10,
        },
        permissions: {
          defaultPermissions: {
            posts: ["read"],
          },
        },
        enableSessionForAPIKeys: false,
      }),
    ],
  });
};

export const getCurrentUser = query({
  args: {},
  handler: async (ctx) => {
    return authComponent.getAuthUser(ctx);
  },
});

export const getPasswordCapability = query({
  args: {},
  returns: v.object({
    canChangePassword: v.boolean(),
    providers: v.array(v.string()),
  }),
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return { canChangePassword: false, providers: [] };
    }

    const credentialAccount = await ctx.runQuery(
      components.betterAuth.adapter.findOne,
      {
        model: "account",
        select: ["providerId"],
        where: [
          { field: "userId", operator: "eq", value: userId },
          { field: "providerId", operator: "eq", value: "credential" },
        ],
      }
    );

    const canChangePassword = Boolean(credentialAccount);

    const res = await ctx.runQuery(
      components.betterAuth.adapter.findMany,
      {
        model: "account",
        where: [{ field: "userId", operator: "eq", value: userId }],
        paginationOpts: { numItems: 10, cursor: null },
      }
    );

    const accounts: Array<{ providerId?: string }> = Array.isArray(res)
      ? (res as Array<{ providerId?: string }>)
      : Array.isArray((res as any)?.page)
        ? ((res as any).page as Array<{ providerId?: string }>)
        : [];

    const providers = accounts
      .map((a) => a?.providerId)
      .filter((p): p is string => typeof p === "string");

    return { canChangePassword, providers };
  },
});
