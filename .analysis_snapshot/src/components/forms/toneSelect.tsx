import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/components/ui/select"

type Tone = "authoritative" | "conversational" | "educational" | "technical" | "analytical" | "inspirational" | "empathetic"

type Props = {
  value: Tone
  onChange: (value: Tone) => void
  placeholder?: string
  disabled?: boolean
}

export default function ToneSelect({ value, onChange, placeholder, disabled }: Props) {
  return (
    <Select value={value} onValueChange={(v) => onChange(v as Tone)} disabled={disabled}>
      <SelectTrigger className="w-full">
        <SelectValue placeholder={placeholder || "Select tone"} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="authoritative">Authoritative</SelectItem>
        <SelectItem value="conversational">Conversational</SelectItem>
        <SelectItem value="educational">Educational</SelectItem>
        <SelectItem value="technical">Technical</SelectItem>
        <SelectItem value="analytical">Analytical</SelectItem>
        <SelectItem value="inspirational">Inspirational</SelectItem>
        <SelectItem value="empathetic">Empathetic</SelectItem>
      </SelectContent>
    </Select>
  )
}