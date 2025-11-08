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
      blogId:
        typeof search?.blogId === 'string' && search.blogId.length > 0
          ? (search.blogId)
          : undefined,
      postId:
        typeof search?.postId === 'string' && search.postId.length > 0
          ? (search.postId)
          : undefined,
    }
  },
  component: () => <Outlet />,
})
