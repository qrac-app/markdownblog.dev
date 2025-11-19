"use client"

import * as React from "react"
import { Button } from "~/components/ui/button"
import { cn } from "~/lib/utils"

type ActionButtonProps = React.ComponentProps<typeof Button>

export function ActionButton({
  className,
  variant = "outline",
  size = "icon-sm",
  ...props
}: ActionButtonProps) {
  return (
    <Button
      variant={variant}
      size={size}
      className={cn(
        // Fit within tree row height and match line color
        "h-7 w-7 p-0 border-muted-foreground/25",
        className,
      )}
      {...props}
    />
  )
}
