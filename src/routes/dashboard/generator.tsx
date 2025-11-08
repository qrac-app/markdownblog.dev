import { createFileRoute } from "@tanstack/react-router"
import { DashboardPageWrapper } from "~/components/dashboard/base"
import { requireAuth } from "~/server/auth"

export const Route = createFileRoute("/dashboard/generator")({
  beforeLoad: async () => {
    await requireAuth()
  },
  component: Page,
})

function Page() {
  return (
    <DashboardPageWrapper>
      <div className="flex flex-1 flex-col">
        <div className="@container/main flex flex-1 flex-col gap-2">
          <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6" />
        </div>
      </div>
    </DashboardPageWrapper>
  )
}
