export const isServer = typeof window === 'undefined'

export const convexUrl: string = isServer
  ? process.env.VITE_CONVEX_URL ?? process.env.CONVEX_URL ?? ''
  : import.meta.env.VITE_CONVEX_URL ?? ''

export const showErrorStacks: boolean = isServer
  ? (process.env.VITE_SHOW_ERROR_STACKS ?? process.env.SHOW_ERROR_STACKS) === 'true'
  : import.meta.env.VITE_SHOW_ERROR_STACKS === 'true'

export const purchasingDisabled: boolean = isServer
  ? (process.env.VITE_PURCHASING_DISABLED ?? process.env.PURCHASING_DISABLED) === 'true'
  : import.meta.env.VITE_PURCHASING_DISABLED === 'true'
