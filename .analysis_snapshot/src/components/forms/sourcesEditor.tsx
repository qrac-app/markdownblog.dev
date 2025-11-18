import { Input } from "~/components/ui/input"
import { Button } from "~/components/ui/button"

export type SourceItem = { url: string; title?: string; description?: string }

type Props = {
  entityType: "company" | "project" | "blog" | "post"
  value: Array<SourceItem>
  onChange: (items: Array<SourceItem>) => void
}

export default function SourcesEditor({ entityType, value, onChange }: Props) {
  const add = () => onChange([...value, { url: "" }])
  const remove = (idx: number) => onChange(value.filter((_, i) => i !== idx))
  const setItem = (idx: number, next: Partial<SourceItem>) => {
    const nextItems = value.map((x, i) => (i === idx ? { ...x, ...next } : x))
    onChange(nextItems)
  }
  return (
    <div className="grid gap-3">
      {value.map((s, idx) => (
        <div key={`${entityType}-${idx}`} className="grid gap-2">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            <Input placeholder="https://example.com" value={s.url} onChange={(e) => setItem(idx, { url: e.target.value })} />
            <Input placeholder="Title (optional)" value={s.title || ""} onChange={(e) => setItem(idx, { title: e.target.value })} />
          </div>
          <div className="flex gap-2">
            <Input className="flex-1" placeholder="Description (optional)" value={s.description || ""} onChange={(e) => setItem(idx, { description: e.target.value })} />
            <Button type="button" variant="outline" onClick={() => remove(idx)}>Remove</Button>
          </div>
        </div>
      ))}
      <div>
        <Button type="button" className="w-full" variant="outline" onClick={add}>Add Source</Button>
      </div>
    </div>
  )
}