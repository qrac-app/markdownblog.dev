import type { ReactNode } from 'react'
import { cn } from '~/lib/utils'

type MainProps = {
  children: ReactNode
  className?: string
}

export default function Main({ children, className }: MainProps) {
  return (
    <main className={cn('min-h-screen bg-background text-foreground', className)}>
      {children}
    </main>
  )
}
