import * as React from "react"
import { Label } from "~/components/ui/label"
import { Checkbox } from "~/components/ui/checkbox"
import { Button } from "~/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/components/ui/select"
import ScrollTextarea from "~/components/forms/scrollTextarea"

export type GuidelineItem = {
  guidelineType: "important" | "formatting" | "style" | "tone"
  content?: string
  selectedOptions?: string[]
}

type Props = {
  value: Array<GuidelineItem>
  onChange: (items: Array<GuidelineItem>) => void
}

const formattingOptions: Array<string> = [
  "use-oxford-comma",
  "short-paragraphs",
  "subheadings-every-300-words",
  "bullet-lists-for-steps",
  "bold-key-terms",
  "include-tldr",
  "include-key-takeaways",
  "use-callout-boxes",
]

const styleOptions: Array<string> = [
  "active-voice-preferred",
  "avoid-jargon",
  "use-contractions",
  "avoid-contractions",
  "use-examples",
  "include-statistics",
  "story-driven",
  "scannable-content",
]

const toneOptions: Array<string> = [
  "avoid-hype",
  "be-direct",
  "show-personality",
  "remain-neutral",
  "be-opinionated",
  "acknowledge-limitations",
  "encouraging-optimistic",
]

function initialForType(t: GuidelineItem["guidelineType"]): GuidelineItem {
  if (t === "important") return { guidelineType: t, content: "" }
  return { guidelineType: t, selectedOptions: [] }
}

export default function GuidelinesEditor({ value, onChange }: Props) {
  const [typeToAdd, setTypeToAdd] = React.useState<GuidelineItem["guidelineType"] | "">("")
  const add = (t: GuidelineItem["guidelineType"]) => onChange([...value, initialForType(t)])
  const remove = (idx: number) => onChange(value.filter((_, i) => i !== idx))
  const setItem = (idx: number, next: Partial<GuidelineItem>) => {
    const nextItems = value.map((x, i) => (i === idx ? { ...x, ...next } : x))
    onChange(nextItems)
  }
  const setOption = (idx: number, opt: string, checked: boolean) => {
    const row = value[idx]
    const selected = new Set(row.selectedOptions || [])
    if (checked) selected.add(opt)
    else selected.delete(opt)
    setItem(idx, { selectedOptions: Array.from(selected) })
  }

  const optionsFor = (t: GuidelineItem["guidelineType"]) => {
    switch (t) {
      case "formatting":
        return formattingOptions
      case "style":
        return styleOptions
      case "tone":
        return toneOptions
      default:
        return []
    }
  }

  return (
    <fieldset className="grid gap-3 border border-input rounded-md p-3">
      <legend className="text-sm font-medium px-1">Guidelines</legend>
      {value.map((g, idx) => (
        <div key={idx} className="grid gap-3 rounded-md bg-muted/20 p-3">
          <div className="grid gap-2">
            <Label id={`guideline-type-label-${idx}`}>Guideline Type</Label>
            <Select value={g.guidelineType} onValueChange={(t) => {
              const type = t as GuidelineItem["guidelineType"]
              setItem(idx, initialForType(type))
            }}>
              <SelectTrigger className="w-full" aria-labelledby={`guideline-type-label-${idx}`}>
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="important">Important</SelectItem>
                <SelectItem value="formatting">Formatting</SelectItem>
                <SelectItem value="style">Style</SelectItem>
                <SelectItem value="tone">Tone</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {g.guidelineType === "important" ? (
            <div className="grid gap-2">
              <Label>Content</Label>
              <ScrollTextarea id={`guideline-important-${idx}`} value={g.content || ""} onChange={(e) => setItem(idx, { content: e.target.value })} placeholder="Critical must-follow rules" />
            </div>
          ) : (
            <div className="grid gap-2">
              <Label>Options</Label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {optionsFor(g.guidelineType).map((opt) => {
                  const checked = (g.selectedOptions || []).includes(opt)
                  return (
                    <Label key={opt} className="w-full sm:w-auto">
                      <Checkbox checked={checked} onCheckedChange={(v) => setOption(idx, opt, Boolean(v))} />{opt}
                    </Label>
                  )
                })}
              </div>
            </div>
          )}

          <div className="flex justify-end">
            <Button type="button" className="w-full" variant="outline" onClick={() => remove(idx)}>Remove</Button>
          </div>
        </div>
      ))}

      <div className="grid gap-2">
        <Label id="add-guideline-label" className="mb-0.5">Add Guideline</Label>
        <div className="flex gap-2">
          <Select value={typeToAdd || ""} onValueChange={(t) => setTypeToAdd(t as GuidelineItem["guidelineType"])}>
            <SelectTrigger className="w-full" aria-labelledby="add-guideline-label">
              <SelectValue placeholder="Choose type to add" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="important">Important</SelectItem>
              <SelectItem value="formatting">Formatting</SelectItem>
              <SelectItem value="style">Style</SelectItem>
              <SelectItem value="tone">Tone</SelectItem>
            </SelectContent>
          </Select>
          <Button
            type="button"
            onClick={() => { if (!typeToAdd) return; add(typeToAdd as GuidelineItem["guidelineType"]); setTypeToAdd("") }}
          >
            Add
          </Button>
        </div>
      </div>
    </fieldset>
  )
}
