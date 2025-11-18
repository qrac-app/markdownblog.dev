import { useNavigate } from '@tanstack/react-router'

export function useRouter() {
  const navigate = useNavigate()

  return {
    push: (path: string) => navigate({ to: path }),
    replace: (path: string) => navigate({ to: path, replace: true }),
    back: () => window.history.back(),
    forward: () => window.history.forward(),
    refresh: () => window.location.reload(),
  }
}

export function preserveDashboardSearch(prev: {
  companyId?: string | undefined
  projectId?: string | undefined
  blogId?: string | undefined
  postId?: string | undefined
}) {
  return {
    companyId: prev.companyId,
    projectId: prev.projectId,
    blogId: prev.blogId,
    postId: prev.postId,
  }
}
