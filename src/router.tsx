// avoid top-level imports to prevent SSR circular initialization

export async function getRouter() {
  const [
    { createRouter },
    { QueryClient },
    { routerWithQueryClient },
    { ConvexQueryClient },
    { ConvexProvider, ConvexReactClient },
    { AutumnWrapper },
    { getErrorMessage },
  ] = await Promise.all([
    import('@tanstack/react-router'),
    import('@tanstack/react-query'),
    import('@tanstack/react-router-with-query'),
    import('@convex-dev/react-query'),
    import('convex/react'),
    import('~/components/autumn/AutumnWrapper'),
    import('~/lib/utils'),
  ])
  const { routeTree } = await import('./routeTree.gen')
  const { convexUrl, showErrorStacks } = await import('~/lib/env')
  const CONVEX_URL = convexUrl

  if (!CONVEX_URL) {
    console.error('missing envar CONVEX_URL')
  }
  const convex = new ConvexReactClient(CONVEX_URL, {
    unsavedChangesWarning: false,
  })
  const convexQueryClient = new ConvexQueryClient(convex)

  const queryClient = new QueryClient({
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
