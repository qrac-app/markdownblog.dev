import { createFileRoute } from '@tanstack/react-router'
import PricingTable from '~/components/autumn/pricing-table'

export const Route = createFileRoute('/pricing')({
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
];

function RouteComponent() {
  return <div>
    <PricingTable productDetails={productDetails} />
  </div>
}
