import { Label } from "~/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/components/ui/select"

export const lengthOptions: Array<{ label: string; value: number }> = [
  { label: "Quick-read (about 4 min)", value: 1000 },
  { label: "Standard (about 8 min)", value: 2000 },
  { label: "In-depth (about 12 min)", value: 3000 },
  { label: "Comprehensive (about 16 min)", value: 4000 },
  { label: "Deep-dive (about 20 min)", value: 5000 },
]

type Props = {
  value: number
  onChange: (next: number) => void
  label?: string
}

export default function LengthSelect({ value, onChange, label = "Length" }: Props) {
  return (
    <div className="grid gap-2">
      <Label>{label}</Label>
      <Select value={`${value}`} onValueChange={(v) => onChange(Number(v))}>
        <SelectTrigger className="w-full max-w-full overflow-hidden">
          <SelectValue placeholder="Select length" className="block truncate text-ellipsis overflow-hidden" />
        </SelectTrigger>
        <SelectContent>
          {lengthOptions.map((opt) => (
            <SelectItem key={opt.value} value={`${opt.value}`}>{opt.label}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
