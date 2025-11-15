import * as React from "react"
import { Label } from "~/components/ui/label"
import { Input } from "~/components/ui/input"
import { Textarea } from "~/components/ui/textarea"
import { ScrollArea } from "~/components/ui/scroll-area"
import { ModalScaffold } from "./modalScaffold"
import { submitWithEditGuard, useModalFormSync } from "./modalForm"
import { normalizeHttpUrl, optionalUrlInputSchema } from "~/lib/validators"
import { Button } from "~/components/ui/button"

export type AddCompanyPayload = {
  name: string
  description?: string
  website?: string
  preferences?: {
    language?: string
    toneOfVoice?: string
    pointOfView?: string
    includeTables?: boolean
    includeBulletPoints?: boolean
    includeQuotes?: boolean
    dontUseEmDashes?: boolean
  }
  sources?: Array<{ url: string; title?: string; description?: string }>
}

type AddCompanyModalProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreate: (payload: AddCompanyPayload) => void
  existingCompanies?: Array<{ id: string; name: string }>
  existingCompany?: { id: string; name: string; description?: string; domain?: string; website?: string }
  onUpdate?: (id: string, payload: AddCompanyPayload) => void
}

export function AddCompanyModal({ open, onOpenChange, onCreate, existingCompanies = [], existingCompany, onUpdate }: AddCompanyModalProps) {
  const [name, setName] = React.useState("")
  const [description, setDescription] = React.useState("")
  const [website, setWebsite] = React.useState("")
  const [language, setLanguage] = React.useState("")
  const [toneOfVoice, setToneOfVoice] = React.useState("")
  const [pointOfView, setPointOfView] = React.useState("")
  const [includeTables, setIncludeTables] = React.useState<boolean>(false)
  const [includeBulletPoints, setIncludeBulletPoints] = React.useState<boolean>(true)
  const [includeQuotes, setIncludeQuotes] = React.useState<boolean>(false)
  const [dontUseEmDashes, setDontUseEmDashes] = React.useState<boolean>(true)
  const [sources, setSources] = React.useState<Array<{ url: string; title?: string; description?: string }>>([])
  const isEdit = !!existingCompany
  const resetForm = () => {
    setName("")
    setDescription("")
    setWebsite("")
    setLanguage("")
    setToneOfVoice("")
    setPointOfView("")
    setIncludeTables(false)
    setIncludeBulletPoints(true)
    setIncludeQuotes(false)
    setDontUseEmDashes(true)
    setSources([])
  }
  useModalFormSync(open, existingCompany, (c) => {
    setName(c.name || "")
    setDescription(c.description || "")
    setWebsite(c.website || "")
  }, resetForm)
  const duplicate = React.useMemo(() => {
    const n = name.trim().toLowerCase()
    if (!n) return false
    return existingCompanies.some((c) => c.name.trim().toLowerCase() === n && (!existingCompany || c.id !== existingCompany.id))
  }, [name, existingCompanies, existingCompany])

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const nameClean = name.trim()
    if (!nameClean || duplicate) return
    const websiteInput = website.trim()
    const websiteValid = websiteInput ? optionalUrlInputSchema.safeParse(websiteInput).success : true
    if (!websiteValid) return
    const websiteNorm = websiteInput ? normalizeHttpUrl(websiteInput) : undefined
    if (websiteInput && !websiteNorm) return
    const payload: AddCompanyPayload = {
      name: nameClean,
      description: description.trim() || undefined,
      website: websiteNorm || undefined,
      preferences: {
        language: language.trim() || undefined,
        toneOfVoice: toneOfVoice.trim() || undefined,
        pointOfView: pointOfView.trim() || undefined,
        includeTables,
        includeBulletPoints,
        includeQuotes,
        dontUseEmDashes,
      },
      sources,
    }
    submitWithEditGuard({
      isEdit,
      existingId: existingCompany?.id,
      onUpdate,
      onCreate,
      payload,
      onOpenChange,
      reset: resetForm,
    })
  }

  return (
    <ModalScaffold
      open={open}
      onOpenChange={onOpenChange}
      title={isEdit ? "Edit Company" : "Add Company"}
      description={isEdit ? "Update company details." : "Create a new company."}
      onSubmit={handleSubmit}
      submitLabel={isEdit ? "Update Company" : "Create Company"}
      submitDisabled={
        !name.trim() ||
        duplicate ||
        (!!website.trim() && (!optionalUrlInputSchema.safeParse(website.trim()).success || !normalizeHttpUrl(website.trim())))
      }
    >
      <div className="grid gap-2">
        <Label htmlFor="company-name">Name</Label>
        <Input
          id="company-name"
          placeholder="Acme Corp"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoFocus
          required
        />
      </div>
      {duplicate ? (
        <div className="text-destructive text-sm">A company with this name already exists.</div>
      ) : null}
      <div className="grid gap-2">
        <Label htmlFor="company-description">Description</Label>
        <ScrollArea className="max-h-48 rounded-md border border-input bg-transparent shadow-xs transition-[color,box-shadow] outline-none focus-within:border-ring focus-within:ring-ring/50 focus-within:ring-[3px]">
          <Textarea
            id="company-description"
            placeholder="Brief description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="border-none shadow-none focus-visible:ring-0 focus-visible:outline-0"
          />
        </ScrollArea>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="company-website">Website</Label>
        <Input id="company-website" placeholder="https://example.com" value={website} onChange={(e) => setWebsite(e.target.value)} />
        {!!website.trim() && !optionalUrlInputSchema.safeParse(website.trim()).success ? (
          <div className="text-destructive text-sm">Invalid URL</div>
        ) : null}
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="grid gap-2">
          <Label>Preferences (optional)</Label>
          <Input placeholder="Language (e.g., en, de)" value={language} onChange={(e) => setLanguage(e.target.value)} />
          <Input placeholder="Tone of voice (e.g., educational)" value={toneOfVoice} onChange={(e) => setToneOfVoice(e.target.value)} />
          <Input placeholder="Point of view (e.g., second-person)" value={pointOfView} onChange={(e) => setPointOfView(e.target.value)} />
          <div className="grid grid-cols-2 gap-2">
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={includeTables} onChange={(e) => setIncludeTables(e.target.checked)} />Tables</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={includeBulletPoints} onChange={(e) => setIncludeBulletPoints(e.target.checked)} />Bullet points</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={includeQuotes} onChange={(e) => setIncludeQuotes(e.target.checked)} />Quotes</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={dontUseEmDashes} onChange={(e) => setDontUseEmDashes(e.target.checked)} />Avoid em dashes</label>
          </div>
        </div>
        <div className="grid gap-3">
          <Label>Sources</Label>
          {sources.map((s, idx) => (
            <div key={idx} className="grid gap-2">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                <Input placeholder="https://example.com" value={s.url} onChange={(e) => setSources((prev) => prev.map((x, i) => i === idx ? { ...x, url: e.target.value } : x))} />
                <Input placeholder="Title (optional)" value={s.title || ""} onChange={(e) => setSources((prev) => prev.map((x, i) => i === idx ? { ...x, title: e.target.value } : x))} />
              </div>
              <div className="flex gap-2">
                <Input className="flex-1" placeholder="Description (optional)" value={s.description || ""} onChange={(e) => setSources((prev) => prev.map((x, i) => i === idx ? { ...x, description: e.target.value } : x))} />
                <Button type="button" variant="outline" onClick={() => setSources((prev) => prev.filter((_, i) => i !== idx))}>Remove</Button>
              </div>
            </div>
          ))}
          <div>
            <Button type="button" variant="outline" onClick={() => setSources((prev) => [...prev, { url: "" }])}>Add Source</Button>
          </div>
        </div>
      </div>
    </ModalScaffold>
  )
}
