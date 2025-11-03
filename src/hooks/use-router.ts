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
