"use client"

import * as React from "react"
import ChevronsUpDown from "~icons/lucide/chevrons-up-down"
import CheckIcon from "~icons/lucide/check"
import { cn } from "~/lib/utils"
import { Button } from "~/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "~/components/ui/popover"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "~/components/ui/command"
import { ScrollArea } from "~/components/ui/scroll-area"

export type ComboboxOption = { value: string; label: string }

type ComboboxProps = {
  options: Array<ComboboxOption>
  value?: string
  onChange?: (value: string) => void
  placeholder?: string
  searchPlaceholder?: string
  emptyLabel?: string
  className?: string
  disabled?: boolean
}

export function Combobox({
  options,
  value = "",
  onChange,
  placeholder = "Select option",
  searchPlaceholder = "Search...",
  emptyLabel = "No results found.",
  className,
  disabled,
}: ComboboxProps) {
  const [open, setOpen] = React.useState(false)
  const [query, setQuery] = React.useState("")
  const triggerRef = React.useRef<HTMLButtonElement | null>(null)
  const [triggerWidth, setTriggerWidth] = React.useState<number | undefined>(undefined)
  const scrollRef = React.useRef<HTMLDivElement | null>(null)

  const selectedLabel = React.useMemo(() => {
    if (!value) return ""
    const found = options.find((o) => o.value === value)
    return found?.label ?? value
  }, [value, options])

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return options
    return options.filter((o) =>
      o.label.toLowerCase().includes(q) || o.value.toLowerCase().includes(q)
    )
  }, [query, options])

  const listHeight = React.useMemo(() => {
    const itemHeight = 36
    const minHeight = 144
    const maxHeight = 256
    const desired = filtered.length * itemHeight
    return Math.min(maxHeight, Math.max(minHeight, desired))
  }, [filtered.length])

  React.useEffect(() => {
    if (!open) setQuery("")
  }, [open])

  React.useLayoutEffect(() => {
    if (!open) return
    const el = triggerRef.current
    if (!el) return
    const ro = new ResizeObserver(() => setTriggerWidth(el.offsetWidth))
    setTriggerWidth(el.offsetWidth)
    ro.observe(el)
    return () => ro.disconnect()
  }, [open])

  const handleSelect = (next: string) => {
    onChange?.(next)
    setOpen(false)
  }

  const handleWheel = (e: React.WheelEvent) => {
    const viewport = scrollRef.current?.querySelector('[data-slot="scroll-area-viewport"]') as HTMLElement | null
    if (!viewport) return
    e.preventDefault()
    const firstItem = viewport.querySelector('[data-slot="command-item"]') as HTMLElement | null
    const itemHeight = firstItem?.clientHeight || 36
    const maxScrollTop = Math.max(0, itemHeight * filtered.length - viewport.clientHeight)
    const currentIndex = Math.round(viewport.scrollTop / itemHeight)
    const direction = e.deltaY > 0 ? 1 : -1
    const maxIndex = Math.round(maxScrollTop / itemHeight)
    const targetIndex = Math.min(Math.max(0, currentIndex + direction), maxIndex)
    const targetTop = Math.min(maxScrollTop, targetIndex * itemHeight)
    viewport.scrollTop = targetTop
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          disabled={disabled}
          className={cn("w-full justify-between", className)}
          ref={triggerRef}
        >
          {selectedLabel || placeholder}
          <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="p-0" style={{ width: triggerWidth }}>
        <Command>
          <CommandInput
            placeholder={searchPlaceholder}
            value={query}
            onValueChange={setQuery}
            className="h-9"
          />
          <ScrollArea ref={scrollRef} className="max-h-64 min-h-0 w-full" style={{ height: listHeight }}>
            <CommandList className="overflow-visible" onWheel={handleWheel}>
              <CommandEmpty>{emptyLabel}</CommandEmpty>
              <CommandGroup>
                {filtered.map((o) => (
                  <CommandItem
                    key={o.value}
                    value={o.value}
                    onSelect={(currentValue) => handleSelect(currentValue)}
                  >
                    <CheckIcon
                      className={cn(
                        "mr-2",
                        value === o.value ? "opacity-100" : "opacity-0"
                      )}
                    />
                    <span className="truncate">{o.label}</span>
                    <span className="ml-auto text-xs text-muted-foreground">{o.value}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </ScrollArea>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
