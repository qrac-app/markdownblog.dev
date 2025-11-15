import { Checkbox } from "~/components/ui/checkbox"
import { Label } from "~/components/ui/label"

type IncludeOptionsValue = {
  includeTables: boolean
  includeBulletPoints: boolean
  includeQuotes: boolean
  dontUseEmDashes: boolean
  inlineSources?: boolean
}

type Props = {
  entityType: "company" | "project" | "blog" | "post"
  value: IncludeOptionsValue
  onChange: (next: IncludeOptionsValue) => void
}

export default function IncludeOptionsEditor({ entityType, value, onChange }: Props) {
  return (
    <div className="grid grid-cols-2 gap-2">
      <Label><Checkbox checked={value.includeTables} onCheckedChange={(v) => onChange({ ...value, includeTables: Boolean(v) })} />Tables</Label>
      <Label><Checkbox checked={value.includeBulletPoints} onCheckedChange={(v) => onChange({ ...value, includeBulletPoints: Boolean(v) })} />Bullet points</Label>
      <Label><Checkbox checked={value.includeQuotes} onCheckedChange={(v) => onChange({ ...value, includeQuotes: Boolean(v) })} />Quotes</Label>
      <Label><Checkbox checked={value.dontUseEmDashes} onCheckedChange={(v) => onChange({ ...value, dontUseEmDashes: Boolean(v) })} />Avoid em dashes</Label>
      {entityType === "post" ? (
        <Label className="col-span-2 sm:col-span-1"><Checkbox checked={Boolean(value.inlineSources)} onCheckedChange={(v) => onChange({ ...value, inlineSources: Boolean(v) })} />Cite sources inline</Label>
      ) : null}
    </div>
  )
}
