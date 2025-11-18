import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/components/ui/select"

type Pov = "second-person" | "first-person-plural" | "third-person"

type Props = {
  value: Pov
  onChange: (value: Pov) => void
  placeholder?: string
  disabled?: boolean
}

export default function PovSelect({ value, onChange, placeholder, disabled }: Props) {
  return (
    <Select value={value} onValueChange={(v) => onChange(v as Pov)} disabled={disabled}>
      <SelectTrigger className="w-full">
        <SelectValue placeholder={placeholder || "Select POV"} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="second-person">Second-person</SelectItem>
        <SelectItem value="first-person-plural">First-person plural</SelectItem>
        <SelectItem value="third-person">Third-person</SelectItem>
      </SelectContent>
    </Select>
  )
}