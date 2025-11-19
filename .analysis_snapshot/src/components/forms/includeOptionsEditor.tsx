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
  labelPrefix?: string
}

export default function IncludeOptionsEditor({ entityType, value, onChange, labelPrefix = "" }: Props) {
  return (
    <div className="grid grid-cols-2 gap-2">
      <Label><Checkbox checked={value.includeTables} onCheckedChange={(v) => onChange({ ...value, includeTables: Boolean(v) })} />{labelPrefix}Include Tables</Label>
      <Label><Checkbox checked={value.includeBulletPoints} onCheckedChange={(v) => onChange({ ...value, includeBulletPoints: Boolean(v) })} />{labelPrefix}Include Bullet Points</Label>
      <Label><Checkbox checked={value.includeQuotes} onCheckedChange={(v) => onChange({ ...value, includeQuotes: Boolean(v) })} />{labelPrefix}Include Quotes</Label>
      <Label><Checkbox checked={value.dontUseEmDashes} onCheckedChange={(v) => onChange({ ...value, dontUseEmDashes: Boolean(v) })} />{labelPrefix}Avoid Em Dashes</Label>
      {entityType === "post" || entityType === "company" ? (
        <Label className="col-span-2 sm:col-span-1"><Checkbox checked={Boolean(value.inlineSources)} onCheckedChange={(v) => onChange({ ...value, inlineSources: Boolean(v) })} />{labelPrefix}Cite sources inline</Label>
      ) : null}
    </div>
  )
}
