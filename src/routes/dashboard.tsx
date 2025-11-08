import { Outlet, createFileRoute } from "@tanstack/react-router"

export const Route = createFileRoute("/dashboard")({
  validateSearch: (search: Record<string, unknown>) => {
    return {
      projectId:
        typeof search?.projectId === 'string' && search.projectId.length > 0
          ? (search.projectId)
          : undefined,
      companyId:
        typeof search?.companyId === 'string' && search.companyId.length > 0
          ? (search.companyId)
          : undefined,
    }
  },
  component: () => <Outlet />,
})
