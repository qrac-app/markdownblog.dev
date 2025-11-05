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

export async function submitWithEditGuard<TId extends string, TPayload>(opts: {
  isEdit: boolean
  existingId?: TId
  onUpdate?: (id: TId, payload: TPayload) => Promise<void> | void
  onCreate: (payload: TPayload) => Promise<void> | void
  payload: TPayload
  onOpenChange: (open: boolean) => void
  reset: () => void
}): Promise<void> {
  const { isEdit, existingId, onUpdate, onCreate, payload, onOpenChange, reset } = opts
  if (isEdit && existingId) {
    if (!onUpdate) {
      console.error("Missing update handler in edit mode; refusing to create.")
      return
    }
    try {
      await onUpdate(existingId, payload)
      onOpenChange(false)
    } catch (err) {
      console.error(err)
    }
    return
  }

  try {
    await onCreate(payload)
    reset()
  } catch (err) {
    console.error(err)
  }
}
