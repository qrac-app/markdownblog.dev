import * as React from "react"

export function useModalFormSync<TExisting>(
  open: boolean,
  existing: TExisting | undefined,
  populate: (existing: TExisting) => void,
  reset: () => void,
) {
  React.useEffect(() => {
    if (!open) {
      reset()
      return
    }
    if (existing) {
      populate(existing)
    } else {
      reset()
    }
  }, [open, existing, populate, reset])
}

export function submitWithEditGuard<TId extends string, TPayload>(opts: {
  isEdit: boolean
  existingId?: TId
  onUpdate?: (id: TId, payload: TPayload) => void
  onCreate: (payload: TPayload) => void
  payload: TPayload
  onOpenChange: (open: boolean) => void
  reset: () => void
}) {
  const { isEdit, existingId, onUpdate, onCreate, payload, onOpenChange, reset } = opts
  if (isEdit && existingId) {
    if (!onUpdate) {
      console.error("Missing update handler in edit mode; refusing to create.")
      return
    }
    onUpdate(existingId, payload)
    onOpenChange(false)
    return
  }

  onCreate(payload)
  reset()
}
