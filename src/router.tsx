import { createRouter } from '@tanstack/react-router'
import { QueryClient } from '@tanstack/react-query'
import { routerWithQueryClient } from '@tanstack/react-router-with-query'
import { ConvexQueryClient } from '@convex-dev/react-query'
import { ConvexProvider, ConvexReactClient } from 'convex/react'
import { routeTree } from './routeTree.gen'
import { AutumnWrapper } from '~/components/autumn/AutumnWrapper'
import { getErrorMessage } from '~/lib/utils'
import { convexUrl, showErrorStacks } from '~/lib/env'

export function getRouter() {
  const CONVEX_URL = convexUrl

  if (!CONVEX_URL) {
    console.error('missing envar CONVEX_URL')
  }
  const convex = new ConvexReactClient(CONVEX_URL, {
    unsavedChangesWarning: false,
  })
  const convexQueryClient = new ConvexQueryClient(convex)

  const queryClient: QueryClient = new QueryClient({
    defaultOptions: {
      queries: {
        queryKeyHashFn: convexQueryClient.hashFn(),
        queryFn: convexQueryClient.queryFn(),
        gcTime: 5000,
      },
    },
  })
  convexQueryClient.connect(queryClient)

  const router = routerWithQueryClient(
    createRouter({
      routeTree,
      defaultPreload: 'intent',
      context: { queryClient, convexClient: convex, convexQueryClient },
      scrollRestoration: true,
      defaultPreloadStaleTime: 0, // Let React Query handle all caching
      defaultErrorComponent: (err) => {
        const stack = err.error?.stack
        const message = getErrorMessage(err.error)
        return showErrorStacks && stack ? <pre>{stack}</pre> : <p>{message}</p>
      },
      defaultNotFoundComponent: () => <p>not found</p>,
      Wrap: ({ children }) => (
        <ConvexProvider client={convexQueryClient.convexClient}>
          <AutumnWrapper>{children}</AutumnWrapper>
        </ConvexProvider>
      ),
    }),
    queryClient,
  )

  return router
}
