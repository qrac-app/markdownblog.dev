import {
  HeadContent,
  Outlet,
  Scripts,
  createRootRouteWithContext,
  useRouteContext
} from '@tanstack/react-router'
import * as React from 'react'
import type { QueryClient } from '@tanstack/react-query'
import appCss from '@/styles/app.css?url'
import { ConvexQueryClient } from '@convex-dev/react-query'
import { ConvexReactClient } from 'convex/react'
import { ConvexBetterAuthProvider } from '@convex-dev/better-auth/react'
import { readAuthCookie, fetchAuth } from "~/server/auth"
import { authClient } from '~/lib/auth-client'
import { ThemeProvider } from "~/components/provider/theme-provider"
import { Toaster } from "~/components/ui/sonner"

export const Route = createRootRouteWithContext<{
  queryClient: QueryClient
  convexClient: ConvexReactClient
  convexQueryClient: ConvexQueryClient
}>()({
  head: () => ({
    meta: [
      {
        charSet: 'utf-8',
      },
      {
        name: 'viewport',
        content: 'width=device-width, initial-scale=1',
      },
      {
        title: 'Markdown Blog',
      },
    ],
    links: [
      { rel: 'stylesheet', href: appCss },
      { rel: 'preconnect', href: 'https://api.fonts.coollabs.io', crossOrigin: '' },
      {
        rel: 'stylesheet',
        href:
          'https://api.fonts.coollabs.io/css2?family=Oxanium:wght@200;300;400;500;600;700;800&family=Fira+Code&family=Merriweather:wght@300;400;700&display=swap',
      },
      {
        rel: 'apple-touch-icon',
        sizes: '180x180',
        href: '/apple-touch-icon.png',
      },
      {
        rel: 'icon',
        type: 'image/png',
        sizes: '32x32',
        href: '/favicon-32x32.png',
      },
      {
        rel: 'icon',
        type: 'image/png',
        sizes: '16x16',
        href: '/favicon-16x16.png',
      },
      { rel: 'manifest', href: '/site.webmanifest', color: '#fffff' },
      { rel: 'icon', href: '/favicon.ico' },
    ],
  }),
  beforeLoad: async (ctx) => {
    const pathname = ctx.location.pathname
    const isProtected = pathname.startsWith("/dashboard") || pathname.startsWith("/onboarding")
    if (isProtected) {
      const { userId, token } = await fetchAuth()
      if (token) {
        ctx.context.convexQueryClient.serverHttpClient?.setAuth(token)
      }
      return { userId, token }
    }
    const { token } = await readAuthCookie()
    if (token) {
      ctx.context.convexQueryClient.serverHttpClient?.setAuth(token)
    }
    return { userId: undefined, token }
  },
  notFoundComponent: () => <div>Route not found</div>,
  component: RootComponent,
})

function RootComponent() {
  const context = useRouteContext({ from: Route.id })

  return (
    <ThemeProvider defaultTheme="dark" storageKey="vite-ui-theme">
      <ConvexBetterAuthProvider
        client={context.convexClient}
        authClient={authClient}
      >
        <RootDocument>
          <Outlet />
        </RootDocument>
      </ConvexBetterAuthProvider>
    </ThemeProvider>
  )
}

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html>
      <head>
        {/* Pre-hydration theme script to reduce flicker */}
        <script
          suppressHydrationWarning
          dangerouslySetInnerHTML={{
            __html: `(() => {
              try {
                var storageKey = 'vite-ui-theme';
                var defaultTheme = 'dark';
                var stored = null;
                try { stored = localStorage.getItem(storageKey); } catch (_) {}
                var theme = stored || defaultTheme;
                var root = document.documentElement;
                root.classList.remove('light','dark');
                if (theme === 'system') {
                  var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
                  root.classList.add(prefersDark ? 'dark' : 'light');
                } else if (theme === 'dark' || theme === 'light') {
                  root.classList.add(theme);
                } else {
                  root.classList.add(defaultTheme);
                }
              } catch (_) {}
            })();`,
          }}
        />
        <HeadContent />
      </head>
      <body className="h-svh">
        {children}
        <Toaster richColors />
        <Scripts />
      </body>
    </html>
  )
}
