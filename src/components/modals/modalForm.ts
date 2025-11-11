import * as React from "react"

export function useModalFormSync<TExisting>(
  open: boolean,
  existing: TExisting | undefined,
  populate: (existing: TExisting) => void,
  reset: () => void,
) {
  // Keep stable refs for callbacks to avoid re-populating on every render
  const populateRef = React.useRef(populate)
  const resetRef = React.useRef(reset)

  // Update refs when callbacks change
  React.useEffect(() => {
    populateRef.current = populate
    resetRef.current = reset
  }, [populate, reset])

  // Only react to open/existing changes to populate or reset form state
  React.useEffect(() => {
    if (!open) {
      resetRef.current()
      return
    }
    if (existing) {
      populateRef.current(existing)
    } else {
      resetRef.current()
    }
  }, [open, existing])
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
    onOpenChange(false)
    reset()
  } catch (err) {
    console.error(err)
  }
}
