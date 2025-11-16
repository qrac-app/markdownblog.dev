import * as React from "react"
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DraggableAttributes,
  type DraggableSyntheticListeners,
} from "@dnd-kit/core"
import { restrictToVerticalAxis, restrictToParentElement } from "@dnd-kit/modifiers"
import { SortableContext, useSortable, arrayMove, verticalListSortingStrategy } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { Button } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/components/ui/select"
import IconGripVertical from "~icons/tabler/grip-vertical"
import IconPlus from "~icons/tabler/plus"
import IconTrash from "~icons/tabler/trash"
import { toast } from "sonner"

export type OutlineItem = { heading: string; level: number }

function DragHandle({ attributes, listeners }: { attributes: DraggableAttributes; listeners: DraggableSyntheticListeners }) {
  return (
    <Button {...attributes} {...listeners} variant="ghost" size="icon" className="text-muted-foreground size-9 hover:bg-transparent shrink-0">
      <IconGripVertical className="text-muted-foreground size-5" />
      <span className="sr-only">Drag to reorder</span>
    </Button>
  )
}

function DraggableRow({
  id,
  children,
}: {
  id: string
  children: (dragProps: { attributes: DraggableAttributes; listeners: DraggableSyntheticListeners }) => React.ReactNode
}) {
  const { transform, transition, setNodeRef, isDragging, attributes, listeners } = useSortable({ id })
  return (
    <div
      ref={setNodeRef}
      data-dragging={isDragging}
      className="relative z-0 data-[dragging=true]:z-10 data-[dragging=true]:bg-muted"
      style={{ transform: CSS.Transform.toString(transform), transition }}
    >
      {children({ attributes, listeners })}
    </div>
  )
}

export default function PostOutliner({ value, onChange }: { value: OutlineItem[]; onChange: (next: OutlineItem[]) => void }) {
  const sensors = useSensors(useSensor(MouseSensor, {}), useSensor(TouchSensor, {}), useSensor(KeyboardSensor, {}))
  const sortableId = React.useId()

  function isValidOutline(items: OutlineItem[]) {
    if (items.length === 0) return true
    const levels = items.map((i) => i.level)
    if (levels[0] !== 2) return false
    for (let i = 1; i < levels.length; i++) {
      const prev = levels[i - 1]
      const curr = levels[i]
      if (curr < 2 || curr > 6) return false
      if (curr > prev + 1) return false
    }
    return true
  }

  function addRow() {
    const prev = document.activeElement as HTMLElement | null
    onChange([...value, { heading: "", level: 2 }])
    if (prev) requestAnimationFrame(() => { if (prev.isConnected) prev.focus() })
  }

  function removeRow(index: number) {
    const prev = document.activeElement as HTMLElement | null
    const next = value.slice()
    next.splice(index, 1)
    onChange(next)
    if (prev) requestAnimationFrame(() => { if (prev.isConnected) prev.focus() })
  }

  function updateHeading(index: number, heading: string) {
    const next = value.slice()
    next[index] = { ...next[index], heading }
    onChange(next)
  }

  function updateLevel(index: number, level: number) {
    const nextLevel = Math.max(2, level)
    const next = value.slice()
    next[index] = { ...next[index], level: nextLevel }
    if (!isValidOutline(next)) {
      toast.info("Invalid level: skipping hierarchy (H2-H6)")
      return
    }
    onChange(next)
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!active || !over) return
    const prev = document.activeElement as HTMLElement | null
    const activeId = String(active.id)
    const overId = String(over.id)
    if (activeId === overId) return
    const ids = value.map((_, i) => `${i}`)
    const oldIndex = ids.indexOf(activeId)
    const newIndex = ids.indexOf(overId)
    if (oldIndex < 0 || newIndex < 0) return
    const reordered = arrayMove(value, oldIndex, newIndex)
    if (!isValidOutline(reordered)) {
      toast.info("Invalid reorder: violates heading hierarchy (H2-H6)")
      if (prev) requestAnimationFrame(() => prev.focus())
      return
    }
    onChange(reordered)
    if (prev) requestAnimationFrame(() => prev.focus())
  }

  const ids = value.map((_, i) => `${i}`)

  return (
    <fieldset className="grid gap-3 border border-input rounded-md p-3">
      <legend className="text-sm font-medium px-1">Outline</legend>
      <DndContext collisionDetection={closestCenter} modifiers={[restrictToVerticalAxis, restrictToParentElement]} sensors={sensors} onDragEnd={handleDragEnd} id={sortableId}>
        <SortableContext items={ids} strategy={verticalListSortingStrategy}>
          <div className="flex flex-col gap-2">
            {value.length === 0 && <div className="text-muted-foreground text-sm">No outline items</div>}
            {value.map((item, index) => (
              <DraggableRow key={`${index}`} id={`${index}`}>
                {({ attributes, listeners }) => (
                  <div className="flex items-center gap-3 rounded-md border border-input bg-muted/20 py-3 px-3">
                    <DragHandle attributes={attributes} listeners={listeners} />
                    <Input className="h-9 flex-1 min-w-0" value={item.heading} onChange={(e) => updateHeading(index, e.target.value)} placeholder="Heading" />
                    <Select value={String(Math.max(2, item.level))} onValueChange={(v) => updateLevel(index, Number(v))}>
                      <SelectTrigger className="w-28 shrink-0 h-9">
                        <SelectValue placeholder="Level" />
                      </SelectTrigger>
                      <SelectContent>
                        {[2, 3, 4, 5, 6].map((lvl) => (
                          <SelectItem
                            key={lvl}
                            value={String(lvl)}
                            disabled={index === 0 ? lvl !== 2 : lvl > Math.min(6, Math.max(2, value[index - 1]?.level + 1))}
                          >
                            H{lvl}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button variant="outline" className="shrink-0 h-9" onClick={() => removeRow(index)}>
                      <IconTrash />
                      Remove
                    </Button>
                  </div>
                )}
              </DraggableRow>
            ))}
          </div>
        </SortableContext>
      </DndContext>
      <div className="w-full">
        <Button variant="outline" size="sm" className="w-full" onClick={addRow}>
          <IconPlus />
          Add Item
        </Button>
      </div>
    </fieldset>
  )
}
