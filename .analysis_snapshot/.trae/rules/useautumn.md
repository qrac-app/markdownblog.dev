# Convex

> Implementing the Autumn + Convex component

<Note>
  As a prerequisite, you will require Convex version 1.25.0 or higher. Additionally, if you already have `autumn-js` installed, it will need to be version 0.1.24 or higher.
</Note>

## Setup

#### 1. Install the npm packages

<CodeGroup>
  ```bash npm theme={null}
  npm install autumn-js @useautumn/convex
  ```

  ```bash pnpm theme={null}
  pnpm add autumn-js @useautumn/convex
  ```

  ```bash yarn theme={null}
  yarn add autumn-js @useautumn/convex
  ```

  ```bash bun theme={null}
  bun add autumn-js @useautumn/convex
  ```
</CodeGroup>

#### 2. Set the Autumn secret key in your convex environment

<CodeGroup>
  ```bash  theme={null}
  npx convex env set AUTUMN_SECRET_KEY=am_sk_xxx
  ```
</CodeGroup>

#### 3. Add the component to your application

Add the autumn convex component to your `convex/convex.config.ts`

```typescript convex/convex.config.ts theme={null}
import { defineApp } from "convex/server";
import autumn from "@useautumn/convex/convex.config";

const app = defineApp();
app.use(autumn);

export default app;
```

#### 4. Initialize the Autumn client

Paste the following code into `convex/autumn.ts`

<CodeGroup>
  ```typescript Convex Auth theme={null}
  import { components } from "./_generated/api";
  import { Autumn } from "@useautumn/convex";

  export const autumn = new Autumn(components.autumn, {
  	secretKey: process.env.AUTUMN_SECRET_KEY ?? "",
  	identify: async (ctx: any) => {
  		const user = await ctx.auth.getUserIdentity();
  		if (!user) return null;

  		const userId = user.subject.split("|")[0];
  		return {
  			customerId: user.subject as string,
  			customerData: {
  				name: user.name as string,
  				email: user.email as string,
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
  ```

  ```typescript Clerk / Better Auth theme={null}
  import { components } from "./_generated/api";
  import { Autumn } from "@useautumn/convex";

  export const autumn = new Autumn(components.autumn, {
  	secretKey: process.env.AUTUMN_SECRET_KEY ?? "",
  	identify: async (ctx: any) => {
  		const user = await ctx.auth.getUserIdentity();
  		if (!user) return null

  		return {
  			customerId: user.subject as string,
  			customerData: {
  				name: user.name as string,
  				email: user.email as string,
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
  ```

  ```typescript Others theme={null}
  import { components } from "./_generated/api";
  import { Autumn } from "@useautumn/convex";

  export const autumn = new Autumn(components.autumn, {
  	secretKey: process.env.AUTUMN_SECRET_KEY ?? "",
  	identify: async (ctx: any) => {
  		const user = await ctx.auth.getUserIdentity();
  		if (!user) return null

  		return {
  			customerId: user.subject as string,
  			customerData: {
  				name: user.name as string,
  				email: user.email as string,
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
  ```
</CodeGroup>

<Note>
  The `identify()` function determines which customer is making the request. You may customise it based on your use case. For example, if organizations are your customers, you should return an organization ID as `customerId`. This can help you with
  [entity billing](/features/feature-entities).
</Note>

<Warning>
  In the `identify()` function, you may need to change `user.subject` to `user.id` depending on your auth provider.
</Warning>

#### 5. Setting up \<AutumnProvider/> on your frontend

This allows your React app to make use of our hooks and components. To do this, add the following to a file `AutumnWrapper.tsx`:

<CodeGroup>
  ```typescript  theme={null}
  "use client";
  import { AutumnProvider } from "autumn-js/react";
  import { api } from "../convex/_generated/api";
  import { useConvex } from "convex/react";

  export function AutumnWrapper({ children }: { children: React.ReactNode }) {
    const convex = useConvex();

    return (
      <AutumnProvider convex={convex} convexApi={(api as any).autumn}>
        {children}
      </AutumnProvider>
    );
  }
  ```
</CodeGroup>

<Note>
  If you're using Autumn purely on the backend, you may skip this step.
</Note>

## Using Autumn hooks and components on the frontend

`<PricingTable/>`

The quickest way to get started is to use our \<PricingTable/> component:

```typescript src/app/page.tsx [expandable] wrap theme={null}
import { PricingTable } from "autumn-js/react";

export default function Home() {
  return (
    <PricingTable/>
  );
}
```

<Note>
  Our components can be downloaded as shadcn components and are fully customizable. You can learn how to do so [here](https://docs.useautumn.com/setup/shadcn)
</Note>

`useCustomer`

We also provide a `useCustomer` hook which lets you easily access your customer data and interact with the Autumn API directly from your frontend. For example, to upgrade a user:

```typescript src/app/page.tsx [expandable] wrap theme={null}
import { useCustomer, CheckoutDialog } from "autumn-js/react";

export default function Home() {
  const { customer, track, check, checkout } = useCustomer();
  return (
    <button onClick={() =>
        checkout({
          productId: "pro",
          dialog: CheckoutDialog,
        })
      }>
      Upgrade to Pro
    </button>
  );
}
```

You can use all of the `useCustomer()` and `useEntity()` features as you would normally. If you aren't familiar with these,
you can read more about them [here](/api-reference/hooks/useCustomer).

## Using Autumn on the backend

You will also need to use Autumn on your backend for actions such as tracking or gating usage of a feature. To do so, you can use our Autumn client:

#### Check feature access

```typescript  theme={null}
import { autumn } from "convex/autumn";

const { data, error } = await autumn.check(ctx, {
	featureId: "messages"
});

if (data.allowed) {
	// Action to perform if user is allowed messages
}
```

#### Track feature usage

```typescript  theme={null}
import { autumn } from "convex/autumn";

const { data, error } = await autumn.track(ctx, {
	featureId: "messages",
	value: 10
});
```

<Note>
  These are the most common functions you'll be using, but we also export all other functions in our JS SDK / API reference, for eg:

  * `checkout`
  * `attach`
    And more!

  Check out our API reference [here](https://docs.useautumn.com/api-reference/core/checkout)
</Note>

**Congrats 🎉**

Nice! You've now integrated Autumn into your application with Convex.

Next steps:

* Learn how to make [credits-based](/guides/credits) pricing models with Autumn
* Learn how to make [prepaid](/guides/prepaid) pricing models with Autumn

{/* If you have used autumn-js before, this should be very familiar for you. The code is almost identical,
  you just need to pass in some Convex-specific props to your `<AutumnProvider />`. Below are examples using Clerk and Better Auth for authentication.
  You may simply copy this into your codebase. */}

---

# React and Shadcn/UI components

> Drop in Autumn's components to handle upgrades, downgrades, paywalls etc

Autumn handles your billing flows, so you don't need to build and maintain user flows like:

* Purchasing a product
* Inputting quantities for prepaid products
* Upgrading, downgrading, cancelling or renewing a product's subscription
* Paywalling features
* Failed payments \[coming soon]

Autumn offers the components in 2 forms: React components to drop in, or customizable shadcn/ui components that can be downloaded and edited.

## Pricing Table

The pricing table component displays your available products, the features available in each and any prices. You can also pass in a `productDetails` prop to add information to the pricing card contents.

<img src="https://mintcdn.com/autumn/8P4Ww_ThPm4Zw_jj/assets/quickstart/ui-components/pricing-table.png?fit=max&auto=format&n=8P4Ww_ThPm4Zw_jj&q=85&s=0491a61812c9bf55a24e309207ae5e93" alt="Pricing Table" className="border" data-og-width="1664" width="1664" data-og-height="944" height="944" data-path="assets/quickstart/ui-components/pricing-table.png" data-optimize="true" data-opv="3" srcset="https://mintcdn.com/autumn/8P4Ww_ThPm4Zw_jj/assets/quickstart/ui-components/pricing-table.png?w=280&fit=max&auto=format&n=8P4Ww_ThPm4Zw_jj&q=85&s=2ab9879091e8bc1e23b5ba77df3b9f22 280w, https://mintcdn.com/autumn/8P4Ww_ThPm4Zw_jj/assets/quickstart/ui-components/pricing-table.png?w=560&fit=max&auto=format&n=8P4Ww_ThPm4Zw_jj&q=85&s=8927fd91a69228e77a4a7c1a3535c82d 560w, https://mintcdn.com/autumn/8P4Ww_ThPm4Zw_jj/assets/quickstart/ui-components/pricing-table.png?w=840&fit=max&auto=format&n=8P4Ww_ThPm4Zw_jj&q=85&s=95c33a1f0013dd64e92ef4df38da2eb2 840w, https://mintcdn.com/autumn/8P4Ww_ThPm4Zw_jj/assets/quickstart/ui-components/pricing-table.png?w=1100&fit=max&auto=format&n=8P4Ww_ThPm4Zw_jj&q=85&s=d1cc99c78a34fc420f0d698493acd054 1100w, https://mintcdn.com/autumn/8P4Ww_ThPm4Zw_jj/assets/quickstart/ui-components/pricing-table.png?w=1650&fit=max&auto=format&n=8P4Ww_ThPm4Zw_jj&q=85&s=dcb1728e2dfdabebba9d07c7e173a8d2 1650w, https://mintcdn.com/autumn/8P4Ww_ThPm4Zw_jj/assets/quickstart/ui-components/pricing-table.png?w=2500&fit=max&auto=format&n=8P4Ww_ThPm4Zw_jj&q=85&s=eb51e5a7519cf8b7a5eb98ddc019cfcd 2500w" />

**React**

```jsx  theme={null}
import { PricingTable } from "autumn-js/react";
```

**shadcn/ui**

<CodeGroup>
  ```bash npm theme={null}
  npx shadcn@latest add https://ui.useautumn.com/pricing-table
  ```

  ```bash pnpm theme={null}
  pnpm dlx shadcn@latest add https://ui.useautumn.com/pricing-table
  ```

  ```bash yarn theme={null}
  yarn dlx shadcn@latest add https://ui.useautumn.com/pricing-table
  ```

  ```bash bun theme={null}
  bunx --bun shadcn@latest add https://ui.useautumn.com/pricing-table
  ```
</CodeGroup>

This will download the pricing-table component in your `/components` directory, under a `/autumn` folder.

#### Usage

```javascript  theme={null}
import { PricingTable } from "@components/autumn/pricing-table";

export const PricingTableExample = () => (
  <div>
    <PricingTable productDetails={productDetails} />
  </div>
);
```

The component can take in `productDetails`, which can be used to pass in content that can override the default contents (which are generated from your Autumn products). The example below was used to render the screenshot above.

You can choose which products should be displayed, and what items each card should have. The items array can either take an object with `primaryText` and `secondaryText` properties, or a string with the `featureId`, which will just take the item from Autumn's default contents.

```tsx [expandable] theme={null}
const productDetails = [
  {
    id: "free",
    description: "A great free plan to get started with",
  },
  {
    id: "pro",
    description: "For all your extra messaging needs",
    recommendText: "Most Popular",
    price: {
      primaryText: "$10/month",
      secondaryText: "billed monthly",
    },
    items: [
      {
        featureId: "messages",
      },
      {
        primaryText: "Premium support",
        secondaryText: "Get help from our team",
      },
    ],
  },
  {
    id: "pro_annual",
  },
  {
    id: "premium",
    description: "For those of you who are really serious",
  },
  {
    id: "premium_annual",
  },
];
```

#### Scenarios

When you install `pricing-table`, a `@/lib/autumn/pricing-table-content.tsx` file is also installed. This file contains the pricing card button texts for each `scenario`, which you can customize how you want.

```tsx /lib/autumn/get-checkout-content.tsx [expandable] theme={null}
import { type Product } from "autumn-js";

export const getPricingTableContent = (product: Product) => {
  const { scenario, free_trial, properties } = product;
  const { is_one_off, has_prepaid, has_trial } = properties;

  if (has_trial) {
    return {
      buttonText: <p>Start Free Trial</p>,
    };
  }

  switch (scenario) {
    case "scheduled":
      return {
        buttonText: <p>Plan Scheduled</p>,
      };

    case "active":
      if (has_prepaid) {
        return {
          buttonText: <p>Update Plan</p>,
        };
      }

      return {
        buttonText: <p>Current Plan</p>,
      };

    case "new":
      if (is_one_off) {
        return {
          buttonText: <p>Purchase</p>,
        };
      }

      return {
        buttonText: <p>Get started</p>,
      };

    case "renew":
      return {
        buttonText: <p>Renew</p>,
      };

    case "upgrade":
      return {
        buttonText: <p>Upgrade</p>,
      };

    case "downgrade":
      return {
        buttonText: <p>Downgrade</p>,
      };

    case "cancel":
      return {
        buttonText: <p>Cancel Plan</p>,
      };

    default:
      return {
        buttonText: <p>Get Started</p>,
      };
  }
};
```

## Checkout Dialog

The Checkout dialog will open when a customer wants to change their active product, such as when they upgrade or downgrade, to let them preview how much will be charged, and confirm the change.

<img src="https://mintcdn.com/autumn/8P4Ww_ThPm4Zw_jj/assets/quickstart/ui-components/product-change-dialog.png?fit=max&auto=format&n=8P4Ww_ThPm4Zw_jj&q=85&s=d0bacea03117d056d0f065dc15e3d516" alt="Product Change Dialog" className="border" data-og-width="781" width="781" data-og-height="376" height="376" data-path="assets/quickstart/ui-components/product-change-dialog.png" data-optimize="true" data-opv="3" srcset="https://mintcdn.com/autumn/8P4Ww_ThPm4Zw_jj/assets/quickstart/ui-components/product-change-dialog.png?w=280&fit=max&auto=format&n=8P4Ww_ThPm4Zw_jj&q=85&s=07787825f27069605c05a2f15a573d8f 280w, https://mintcdn.com/autumn/8P4Ww_ThPm4Zw_jj/assets/quickstart/ui-components/product-change-dialog.png?w=560&fit=max&auto=format&n=8P4Ww_ThPm4Zw_jj&q=85&s=4c77cea5f4942dcc97262a4020e34577 560w, https://mintcdn.com/autumn/8P4Ww_ThPm4Zw_jj/assets/quickstart/ui-components/product-change-dialog.png?w=840&fit=max&auto=format&n=8P4Ww_ThPm4Zw_jj&q=85&s=42405b80778249f0fa05d3b5ad3b7c3f 840w, https://mintcdn.com/autumn/8P4Ww_ThPm4Zw_jj/assets/quickstart/ui-components/product-change-dialog.png?w=1100&fit=max&auto=format&n=8P4Ww_ThPm4Zw_jj&q=85&s=055d703c1ade7c6d041c35f887512e87 1100w, https://mintcdn.com/autumn/8P4Ww_ThPm4Zw_jj/assets/quickstart/ui-components/product-change-dialog.png?w=1650&fit=max&auto=format&n=8P4Ww_ThPm4Zw_jj&q=85&s=7e1985d9ffa04bc95e43e78c5a68a35d 1650w, https://mintcdn.com/autumn/8P4Ww_ThPm4Zw_jj/assets/quickstart/ui-components/product-change-dialog.png?w=2500&fit=max&auto=format&n=8P4Ww_ThPm4Zw_jj&q=85&s=f5c2dd18bf5ef81fdb9ace19418c0bb2 2500w" />

**React**

```jsx  theme={null}
import { CheckoutDialog } from "autumn-js/react";
```

**shadcn/ui**

<CodeGroup>
  ```bash npm theme={null}
  npx shadcn@latest add https://ui.useautumn.com/checkout-dialog
  ```

  ```bash pnpm theme={null}
  pnpm dlx shadcn@latest add https://ui.useautumn.com/checkout-dialog
  ```

  ```bash yarn theme={null}
  yarn dlx shadcn@latest add https://ui.useautumn.com/checkout-dialog
  ```

  ```bash bun theme={null}
  bunx --bun shadcn@latest add https://ui.useautumn.com/checkout-dialog
  ```
</CodeGroup>

This will download the checkout-dialog component in your `/components` directory, under a `/autumn` folder.

#### Usage

Pass in the `checkout-dialog` component to the `checkout()` hook. This allows Autumn to automatically open the checkout dialog when they want to change their active product. The dialog will open if:

* The customer needs to input a quantity for their purchase (ie, if the product has prepaid prices)
* If the customer's payment method is already on file (ie, for upgrades, downgrades or add-ons).

When the customer confirms the purchase, Autumn will attach the product to the customer.

<Check>
  If there are no inputs required and it's a new customer (without an existing
  payment method), the customer will be redirected straight to the Stripe
  checkout page.
</Check>

```jsx  theme={null}
import CheckoutDialog from "@/components/autumn/checkout-dialog";
// or import { CheckoutDialog } from "autumn-js/react";
import { useCustomer } from "autumn-js/react";

const { checkout } = useCustomer();

<Button
  onClick={async () =>
    await checkout({
      productId: "pro",
      dialog: CheckoutDialog,
    })
  }
/>;
```

#### Scenarios

When you install `checkout-dialog`, a `@/lib/autumn/checkout-content.tsx` file is also installed. This file contains the dialog texts for each `scenario` (returned from the `checkout` function), which you can customize how you want.

```tsx /lib/autumn/get-checkout-content.tsx [expandable] theme={null}
import { CheckProductPreview } from "autumn-js";

export const getAttachContent = (preview: CheckProductPreview) => {
  const {
    scenario,
    product_name,
    recurring,
    current_product_name,
    next_cycle_at,
  } = preview;

  const nextCycleAtStr = next_cycle_at
    ? new Date(next_cycle_at).toLocaleDateString()
    : undefined;

  switch (scenario) {
    case "scheduled":
      return {
        title: <p>Scheduled product already exists</p>,
        message: <p>You already have this product scheduled to start soon.</p>,
      };

    case "active":
      return {
        title: <p>Product already active</p>,
        message: <p>You are already subscribed to this product.</p>,
      };

    case "new":
      if (recurring) {
        return {
          title: <p>Subscribe to {product_name}</p>,
          message: (
            <p>
              By clicking confirm, you will be subscribed to {product_name} and
              your card will be charged immediately.
            </p>
          ),
        };
      } else {
        return {
          title: <p>Purchase {product_name}</p>,
          message: (
            <p>
              By clicking confirm, you will purchase {product_name} and your
              card will be charged immedaitely.
            </p>
          ),
        };
      }

    case "renew":
      return {
        title: <p>Renew</p>,
        message: (
          <p>
            By clicking confirm, you will renew your subscription to{" "}
            {product_name}.
          </p>
        ),
      };

    case "upgrade":
      return {
        title: <p>Upgrade to {product_name}</p>,
        message: (
          <p>
            By clicking confirm, you will upgrade your subscription to{" "}
            {product_name} and your card will be charged immediately.
          </p>
        ),
      };

    case "downgrade":
      return {
        title: <p>Downgrade to {product_name}</p>,
        message: (
          <p>
            By clicking confirm, your current subscription to{" "}
            {current_product_name} will be cancelled and a new subscription to{" "}
            {product_name} will begin on {nextCycleAtStr}.
          </p>
        ),
      };

    case "cancel":
      return {
        title: <p>Cancel</p>,
        message: (
          <p>
            By clicking confirm, your subscription to {current_product_name}{" "}
            will end on {nextCycleAtStr}.
          </p>
        ),
      };

    default:
      return {
        title: <p>Change Subscription</p>,
        message: <p>You are about to change your subscription.</p>,
      };
  }
};
```

## Paywall Dialog

A paywall that prompts users to upgrade to the next tier when they hit a usage limit, or don't have access to a feature.

#### Install

<CodeGroup>
  ```bash npm theme={null}
  npx shadcn@latest add https://ui.useautumn.com/paywall-dialog
  ```

  ```bash pnpm theme={null}
  pnpm dlx shadcn@latest add https://ui.useautumn.com/paywall-dialog
  ```

  ```bash yarn theme={null}
  yarn dlx shadcn@latest add https://ui.useautumn.com/paywall-dialog
  ```

  ```bash bun theme={null}
  bunx --bun shadcn@latest add https://ui.useautumn.com/paywall-dialog
  ```
</CodeGroup>

<img src="https://mintcdn.com/autumn/8P4Ww_ThPm4Zw_jj/assets/quickstart/ui-components/paywall-dialog.png?fit=max&auto=format&n=8P4Ww_ThPm4Zw_jj&q=85&s=6e3543f3c039411fa428e84434facc53" alt="Paywall Dialog" className="border" data-og-width="884" width="884" data-og-height="282" height="282" data-path="assets/quickstart/ui-components/paywall-dialog.png" data-optimize="true" data-opv="3" srcset="https://mintcdn.com/autumn/8P4Ww_ThPm4Zw_jj/assets/quickstart/ui-components/paywall-dialog.png?w=280&fit=max&auto=format&n=8P4Ww_ThPm4Zw_jj&q=85&s=69b28bcc6bc1892e09051ebd8cc65736 280w, https://mintcdn.com/autumn/8P4Ww_ThPm4Zw_jj/assets/quickstart/ui-components/paywall-dialog.png?w=560&fit=max&auto=format&n=8P4Ww_ThPm4Zw_jj&q=85&s=1de34e0229a1c1748b8172ede8bbc0ae 560w, https://mintcdn.com/autumn/8P4Ww_ThPm4Zw_jj/assets/quickstart/ui-components/paywall-dialog.png?w=840&fit=max&auto=format&n=8P4Ww_ThPm4Zw_jj&q=85&s=32e85dbe228088c6745581743582e4da 840w, https://mintcdn.com/autumn/8P4Ww_ThPm4Zw_jj/assets/quickstart/ui-components/paywall-dialog.png?w=1100&fit=max&auto=format&n=8P4Ww_ThPm4Zw_jj&q=85&s=aaad52da0362933579aba297ae98ffd8 1100w, https://mintcdn.com/autumn/8P4Ww_ThPm4Zw_jj/assets/quickstart/ui-components/paywall-dialog.png?w=1650&fit=max&auto=format&n=8P4Ww_ThPm4Zw_jj&q=85&s=b73e2950c0133bc9eeaa096c1a7814b6 1650w, https://mintcdn.com/autumn/8P4Ww_ThPm4Zw_jj/assets/quickstart/ui-components/paywall-dialog.png?w=2500&fit=max&auto=format&n=8P4Ww_ThPm4Zw_jj&q=85&s=f4e02bb092ae63c1b8da8aca7496fe79 2500w" />

This will download the `paywall-dialog` component in your `/components` directory, under a `/autumn` folder.

#### Usage

Pass in the `paywall-dialog` component to the `check` function (exported from the `useCustomer` hook).

```jsx  theme={null}
import PaywallDialog from "@/components/autumn/paywall-dialog";
// or import { PaywallDialog } from "autumn-js/react";
import { useCustomer } from "autumn-js/react";

const { check } = useCustomer();

const { data, error } = await check({
  featureId: "ai-messages",
  dialog: PaywallDialog,
});
```

Now when you use the `check()` function, Autumn will automatically pass in the `withPreview: true` parameter. If `data.allowed: false` is returned for the feature, the paywall will open with the following details:

* The feature they don't have access to, or have run out of
* The next product tier they should upgrade to, in order to access the feature (or an add-on if no additional tier exists)
* A button that lets them purchase the next tier or add-on

#### Scenarios

When the `paywall-dialog` component is installed, a `/lib/autumn/get-paywall-content.tsx` file is also installed. This file contains the dialog texts for each scenario (depending on the available products), which you can customize how you want.

```tsx /lib/autumn/get-paywall-content.tsx [expandable] theme={null}
import { CheckFeaturePreview } from "autumn-js";

export const getPaywallDialogTexts = (preview: CheckFeaturePreview) => {
  const { scenario, products, feature_name } = preview;

  if (products.length == 0) {
    switch (scenario) {
      case "usage_limit":
        return {
          title: `Feature Unavailable`,
          message: `You have reached the usage limit for ${feature_name}. Please contact us to increase your limit.`,
        };
      default:
        return {
          title: "Feature Unavailable",
          message:
            "This feature is not available for your account. Please contact us to enable it.",
        };
    }
  }

  const nextProduct = products[0];

  const isAddOn = nextProduct && nextProduct.is_add_on;

  const title = nextProduct.free_trial
    ? `Start trial for ${nextProduct.name}`
    : nextProduct.is_add_on
    ? `Purchase ${nextProduct.name}`
    : `Upgrade to ${nextProduct.name}`;

  let message = "";
  if (isAddOn) {
    message = `Please purchase the ${nextProduct.name} add-on to continue using ${feature_name}.`;
  } else {
    message = `Please upgrade to the ${nextProduct.name} plan to continue using ${feature_name}.`;
  }

  switch (scenario) {
    case "usage_limit":
      return {
        title: title,
        message: `You have reached the usage limit for ${feature_name}. ${message}`,
      };
    case "feature_flag":
      return {
        title: title,
        message: `This feature is not available for your account. ${message}`,
      };
    default:
      return {
        title: "Feature Unavailable",
        message: "This feature is not available for your account.",
      };
  }
};
```
