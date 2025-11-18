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
    const blogId =
      typeof search?.blogId === "string" && search.blogId.length > 0
        ? search.blogId
        : undefined
    const postId =
      typeof search?.postId === "string" && search.postId.length > 0
        ? search.postId
        : undefined

    throw redirect({ to: "/dashboard/overview", search: { projectId, companyId, blogId, postId } })
  },
  component: () => null,
})
