import CircleCheckIcon from "~icons/lucide/circle-check"
import InfoIcon from "~icons/lucide/info"
import TriangleAlertIcon from "~icons/lucide/triangle-alert"
import OctagonXIcon from "~icons/lucide/octagon-x"
import Loader2Icon from "~icons/lucide/loader"

import { useTheme } from "~/components/provider/theme-provider"
import { Toaster as Sonner, type ToasterProps } from "sonner"

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme } = useTheme()
  const isClient = typeof window !== "undefined"
  const resolvedTheme: ToasterProps["theme"] =
    theme === "system"
      ? (isClient && window.matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light")
      : theme

  return (
    <Sonner
      theme={resolvedTheme}
      className="toaster group"
      icons={{
        success: <CircleCheckIcon className="size-4" />,
        info: <InfoIcon className="size-4" />,
        warning: <TriangleAlertIcon className="size-4" />,
        error: <OctagonXIcon className="size-4" />,
        loading: <Loader2Icon className="size-4 animate-spin" />,
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--radius)",
        } as React.CSSProperties
      }
      {...props}
    />
  )
}

export { Toaster }
