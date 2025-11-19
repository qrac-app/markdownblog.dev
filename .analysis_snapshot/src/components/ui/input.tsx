import * as React from "react"

import { cn } from "~/lib/utils"

type InputProps = React.ComponentProps<"input"> & {
  icon?: React.ReactNode
  inputSize?: "sm" | "md"
}

function Input({ className, type, icon, inputSize = "md", ...props }: InputProps) {
  const heightClass = inputSize === "sm" ? "h-8" : "h-9"
  const textClass = inputSize === "sm" ? "text-sm" : "text-sm md:text-base"
  const baseClasses = cn(
    "file:text-foreground placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground dark:bg-input/30 border-input w-full min-w-0 rounded-md border bg-transparent shadow-xs transition-[color,box-shadow] outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
    "focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]",
    "aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
    heightClass,
    textClass
  )

  if (!icon) {
    return (
      <input
        type={type}
        data-slot="input"
        className={cn(baseClasses, "py-1 px-3", className)}
        {...props}
      />
    )
  }

  return (
    <div className="relative w-full">
      <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground" aria-hidden="true">
        {icon}
      </span>
      <input
        type={type}
        data-slot="input"
        className={cn(baseClasses, "py-1 pl-9 pr-3", className)}
        {...props}
      />
    </div>
  )
}

export { Input }
