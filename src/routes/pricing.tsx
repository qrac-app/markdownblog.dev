import { createFileRoute } from '@tanstack/react-router'
import PricingTable from '~/components/autumn/pricing-table'

export const Route = createFileRoute('/pricing')({
  component: RouteComponent,
})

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

function RouteComponent() {
  return <div>
    <PricingTable productDetails={productDetails} />
  </div>
}
