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
} from "@dnd-kit/core"
import { restrictToVerticalAxis, restrictToParentElement } from "@dnd-kit/modifiers"
import { SortableContext, useSortable, arrayMove, verticalListSortingStrategy } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { Button } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
import { Label } from "~/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/components/ui/select"
import IconGripVertical from "~icons/tabler/grip-vertical"
import IconPlus from "~icons/tabler/plus"
import IconTrash from "~icons/tabler/trash"

export type OutlineItem = { heading: string; level: number }

function DragHandle({ id }: { id: string }) {
  const { attributes, listeners } = useSortable({ id })
  return (
    <Button {...attributes} {...listeners} variant="ghost" size="icon" className="text-muted-foreground size-7 hover:bg-transparent">
      <IconGripVertical className="text-muted-foreground size-3" />
      <span className="sr-only">Drag to reorder</span>
    </Button>
  )
}

function DraggableRow({ id, children }: { id: string; children: React.ReactNode }) {
  const { transform, transition, setNodeRef, isDragging } = useSortable({ id })
  return (
    <div
      ref={setNodeRef}
      data-dragging={isDragging}
      className="relative z-0 data-[dragging=true]:z-10 data-[dragging=true]:bg-muted"
      style={{ transform: CSS.Transform.toString(transform), transition }}
    >
      {children}
    </div>
  )
}

export default function PostOutliner({ value, onChange }: { value: OutlineItem[]; onChange: (next: OutlineItem[]) => void }) {
  const sensors = useSensors(useSensor(MouseSensor, {}), useSensor(TouchSensor, {}), useSensor(KeyboardSensor, {}))
  const sortableId = React.useId()

  function addRow() {
    onChange([...value, { heading: "", level: 2 }])
  }

  function removeRow(index: number) {
    const next = value.slice()
    next.splice(index, 1)
    onChange(next)
  }

  function updateHeading(index: number, heading: string) {
    const next = value.slice()
    next[index] = { ...next[index], heading }
    onChange(next)
  }

  function updateLevel(index: number, level: number) {
    const next = value.slice()
    next[index] = { ...next[index], level }
    onChange(next)
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!active || !over) return
    const activeId = String(active.id)
    const overId = String(over.id)
    if (activeId === overId) return
    const ids = value.map((_, i) => `${i}`)
    const oldIndex = ids.indexOf(activeId)
    const newIndex = ids.indexOf(overId)
    if (oldIndex < 0 || newIndex < 0) return
    const reordered = arrayMove(value, oldIndex, newIndex)
    onChange(reordered)
  }

  const ids = value.map((_, i) => `${i}`)

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <Label>Outline</Label>
        <Button variant="outline" size="sm" onClick={addRow}>
          <IconPlus />
          Add Item
        </Button>
      </div>
      <DndContext collisionDetection={closestCenter} modifiers={[restrictToVerticalAxis, restrictToParentElement]} sensors={sensors} onDragEnd={handleDragEnd} id={sortableId}>
        <SortableContext items={ids} strategy={verticalListSortingStrategy}>
          <div className="flex flex-col gap-2">
            {value.length === 0 && <div className="text-muted-foreground text-sm">No outline items</div>}
            {value.map((item, index) => (
              <DraggableRow key={`${index}`} id={`${index}`}>
                <div className="grid grid-cols-[auto,1fr,auto,auto] items-center gap-2">
                  <DragHandle id={`${index}`} />
                  <Input value={item.heading} onChange={(e) => updateHeading(index, e.target.value)} placeholder="Heading" />
                  <Select value={String(item.level)} onValueChange={(v) => updateLevel(index, Number(v))}>
                    <SelectTrigger className="w-24">
                      <SelectValue placeholder="Level" />
                    </SelectTrigger>
                    <SelectContent>
                      {[1, 2, 3, 4, 5, 6].map((lvl) => (
                        <SelectItem key={lvl} value={String(lvl)}>
                          H{lvl}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button variant="ghost" size="icon" className="text-muted-foreground hover:bg-transparent" onClick={() => removeRow(index)}>
                    <IconTrash />
                    <span className="sr-only">Remove</span>
                  </Button>
                </div>
              </DraggableRow>
            ))}
          </div>
        </SortableContext>
      </DndContext>
    </div>
  )
}
