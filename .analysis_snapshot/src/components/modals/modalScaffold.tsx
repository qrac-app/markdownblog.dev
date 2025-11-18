import * as React from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "~/components/ui/dialog"
import { Button } from "~/components/ui/button"
import { ScrollArea } from "~/components/ui/scroll-area"

type ModalScaffoldProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void
  children: React.ReactNode
  submitLabel?: string
  submitDisabled?: boolean
  contentClassName?: string
  footerStart?: React.ReactNode
  scrollable?: boolean
}

export function ModalScaffold({
  open,
  onOpenChange,
  title,
  description,
  onSubmit,
  children,
  submitLabel = "Create",
  submitDisabled = false,
  contentClassName,
  footerStart,
  scrollable = true,
}: ModalScaffoldProps) {
  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const submitter = (e as any).nativeEvent?.submitter as HTMLElement | undefined
    if (!submitter) return
    if (submitter instanceof HTMLButtonElement && submitter.name === "__modalSubmit") {
      onSubmit(e)
    }
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={contentClassName ? contentClassName : "overflow-hidden"}>
        <form onSubmit={handleFormSubmit} className="flex flex-col gap-2">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            {description ? (
              <DialogDescription>{description}</DialogDescription>
            ) : null}
          </DialogHeader>
          {scrollable ? (
            <ScrollArea className="pt-3 sm:pt-4 max-h-[70vh]" viewportClassName="pl-2 pr-4">
              <div className="min-h-0">{children}</div>
            </ScrollArea>
          ) : (
            <div className="pt-3 sm:pt-4 px-2 sm:px-4 min-h-0">{children}</div>
          )}
          <DialogFooter className="flex w-full items-center justify-between gap-4 px-4 py-3">
            <div className="flex items-center gap-3 mr-auto">{footerStart}</div>
            <div className="flex items-center gap-3">
              <DialogClose asChild>
                <Button variant="outline" type="button">Cancel</Button>
              </DialogClose>
              <Button type="submit" name="__modalSubmit" disabled={submitDisabled}>{submitLabel}</Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
