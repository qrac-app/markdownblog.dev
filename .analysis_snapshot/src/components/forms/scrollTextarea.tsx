import * as React from "react"
import { Textarea } from "~/components/ui/textarea"

type Props = {
  id?: string
  value: string
  onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void
  placeholder?: string
  heightClass?: string
}

export default function ScrollTextarea({ id, value, onChange, placeholder, heightClass = "h-48" }: Props) {
  return (
    <div className={`rounded-md border border-input bg-transparent shadow-xs transition-[color,box-shadow] outline-none focus-within:border-ring focus-within:ring-ring/50 focus-within:ring-[3px] ${heightClass} overflow-auto`}>
      <Textarea
        id={id}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        fullHeight
        className="resize-none border-none shadow-none focus-visible:ring-0 focus-visible:outline-0"
      />
    </div>
  )
}
