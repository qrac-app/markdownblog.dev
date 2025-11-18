import { createFileRoute } from '@tanstack/react-router'
import PricingTable from '~/components/autumn/pricing-table'

export const Route = createFileRoute('/_public/pricing')({
  component: RouteComponent,
})

const productDetails = [
  {
    id: "basic",
    description: "Baby steps.",
    recommendText: "Most Popular",
    price: {
      primaryText: "$10/month",
      secondaryText: "billed monthly",
    },
    items: [
      {
        featureId: "posts",
      },
      {
        primaryText: "E-Mail support",
        secondaryText: "Get help from our team",
      },
    ],
  },
  {
    id: "basic",
    description: "Baby steps.",
    recommendText: "Most Popular",
    price: {
      primaryText: "$10/month",
      secondaryText: "billed monthly",
    },
    items: [
      {
        featureId: "posts",
      },
      {
        primaryText: "E-Mail support",
        secondaryText: "Get help from our team",
      },
    ],
  },
  {
    id: "basic",
    description: "Baby steps.",
    recommendText: "Most Popular",
    price: {
      primaryText: "$10/month",
      secondaryText: "billed monthly",
    },
    items: [
      {
        featureId: "posts",
      },
      {
        primaryText: "E-Mail support",
        secondaryText: "Get help from our team",
      },
    ],
  },
];

function RouteComponent() {
  return (
    <div className="min-h-screen bg-background overflow-x-hidden">
      <div className="container mx-auto px-4 py-16">
        {/* Header Section */}
        <div className="text-center mb-16">
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-6">
            Choose Your Plan
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Start your journey with our flexible pricing options.
            Scale as you grow with features designed for every stage of your business.
          </p>
        </div>

        {/* Pricing Table Container */}
        <div className="flex justify-center">
          <div className="max-w-full w-6xl">
            <PricingTable productDetails={productDetails} />
          </div>
        </div>

        {/* Footer Section */}
        <div className="text-center mt-16">
          <p className="text-sm text-muted-foreground">
            All plans include our core features. Upgrade or downgrade anytime.
          </p>
        </div>
      </div>
    </div>
  )
}
