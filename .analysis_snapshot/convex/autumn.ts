import { components } from "./_generated/api";
import { Autumn } from "@useautumn/convex";
import type { ActionCtx, MutationCtx, QueryCtx } from "./_generated/server";

export const autumn = new Autumn(components.autumn, {
	secretKey: process.env.AUTUMN_SECRET_KEY ?? "",
	identify: async (ctx: QueryCtx | MutationCtx | ActionCtx) => {
		const user = await ctx.auth.getUserIdentity();
		if (!user) return null;

		return {
			customerId: user.subject,
			customerData: {
				name: user.name ?? "",
				email: user.email ?? "",
			},
		};
	},
});

/**
 * These exports are required for our react hooks and components
 */

export const {
  track,
  cancel,
  query,
  attach,
  check,
  checkout,
  usage,
  setupPayment,
  createCustomer,
  listProducts,
  billingPortal,
  createReferralCode,
  redeemReferralCode,
  createEntity,
  getEntity,
} = autumn.api();
