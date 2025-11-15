import * as React from "react"
import { Combobox, type ComboboxOption } from "~/components/ui/combobox"
import languageCodes from "~/lib/data/language-codes.json"

type Props = {
  value?: string
  onChange: (value: string) => void
  placeholder?: string
  disabled?: boolean
}

export default function LanguageSelect({ value, onChange, placeholder, disabled }: Props) {
  const options = React.useMemo<ComboboxOption[]>(() => {
    return Object.entries(languageCodes).map(([code, name]) => ({ value: code, label: name }))
  }, [])
  const selected = value && value.trim() ? value : "en"
  return (
    <Combobox
      options={options}
      value={selected}
      onChange={onChange}
      placeholder={placeholder || "Select language"}
      searchPlaceholder="Search language..."
      emptyLabel="No language found."
      disabled={disabled}
    />
  )
}
