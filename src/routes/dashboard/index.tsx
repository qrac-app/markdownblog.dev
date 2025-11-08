import { createFileRoute, redirect } from "@tanstack/react-router"

export const Route = createFileRoute("/dashboard/")({
  beforeLoad: ({ search }) => {
    const projectId =
      typeof search?.projectId === "string" && search.projectId.length > 0
        ? search.projectId
        : undefined
    const companyId =
      typeof search?.companyId === "string" && search.companyId.length > 0
        ? search.companyId
        : undefined

    throw redirect({ to: "/dashboard/overview", search: { projectId, companyId } })
  },
  component: () => null,
})
