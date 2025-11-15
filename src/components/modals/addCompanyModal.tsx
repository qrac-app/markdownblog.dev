import * as React from "react"
import { Label } from "~/components/ui/label"
import { Input } from "~/components/ui/input"
import { ModalScaffold } from "./modalScaffold"
import { submitWithEditGuard, useModalFormSync } from "./modalForm"
import { normalizeHttpUrl, optionalUrlInputSchema } from "~/lib/validators"
import { Checkbox } from "~/components/ui/checkbox"
import SourcesEditor from "~/components/forms/sourcesEditor"
import LanguageSelect from "~/components/forms/languageSelect"
import ToneSelect from "~/components/forms/toneSelect"
import PovSelect from "~/components/forms/povSelect"
import ScrollTextarea from "~/components/forms/scrollTextarea"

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
  const [showAdvanced, setShowAdvanced] = React.useState(false)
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
      contentClassName={`w-full max-w-full ${showAdvanced ? 'sm:max-w-[700px] lg:max-w-[980px]' : 'sm:max-w-[350px] lg:max-w-[490px]'} overflow-hidden`}
      footerStart={<label className="flex items-center gap-2 text-sm"><Checkbox checked={showAdvanced} onCheckedChange={(v) => setShowAdvanced(Boolean(v))} />Advanced Settings</label>}
      submitDisabled={
        !name.trim() ||
        duplicate ||
        (!!website.trim() && (!optionalUrlInputSchema.safeParse(website.trim()).success || !normalizeHttpUrl(website.trim())))
      }
    >
      <div className={showAdvanced ? "grid grid-cols-1 lg:grid-cols-2 items-start gap-4 w-full" : "grid grid-cols-1 items-start gap-4 w-full"}>
        <div className="flex flex-col items-start justify-start gap-3 w-full min-w-0">
          <div className="grid gap-2 w-full min-w-0">
            <Label htmlFor="company-name">Name</Label>
            <Input id="company-name" placeholder="Acme Corp" value={name} onChange={(e) => setName(e.target.value)} autoFocus required />
            {duplicate ? (<div className="text-destructive text-sm">A company with this name already exists.</div>) : null}
          </div>
          <div className="grid gap-2 w-full min-w-0">
            <Label htmlFor="company-description">Description</Label>
            <ScrollTextarea id="company-description" placeholder="Brief description" value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div className="grid gap-2 w-full min-w-0">
            <Label htmlFor="company-website">Website</Label>
            <Input id="company-website" placeholder="https://example.com" value={website} onChange={(e) => setWebsite(e.target.value)} />
            {!!website.trim() && !optionalUrlInputSchema.safeParse(website.trim()).success ? (<div className="text-destructive text-sm">Invalid URL</div>) : null}
          </div>
        </div>
        {showAdvanced ? (
          <div className="grid gap-4 w-full min-w-0 self-start">
            <div className="grid gap-2">
              <Label>Preferences</Label>
              <LanguageSelect value={language} onChange={setLanguage} />
              <ToneSelect value={(toneOfVoice || "educational") as any} onChange={(v) => setToneOfVoice(v)} />
              <PovSelect value={(pointOfView || "second-person") as any} onChange={(v) => setPointOfView(v)} />
            <div className="flex flex-wrap gap-y-3 gap-x-3">
              <label className="flex items-center gap-2 text-sm w-full sm:w-auto"><Checkbox checked={includeTables} onCheckedChange={(v) => setIncludeTables(Boolean(v))} />Tables</label>
              <label className="flex items-center gap-2 text-sm w-full sm:w-auto"><Checkbox checked={includeBulletPoints} onCheckedChange={(v) => setIncludeBulletPoints(Boolean(v))} />Bullet points</label>
              <label className="flex items-center gap-2 text-sm w-full sm:w-auto"><Checkbox checked={includeQuotes} onCheckedChange={(v) => setIncludeQuotes(Boolean(v))} />Quotes</label>
              <label className="flex items-center gap-2 text-sm w-full sm:w-auto"><Checkbox checked={dontUseEmDashes} onCheckedChange={(v) => setDontUseEmDashes(Boolean(v))} />Avoid em dashes</label>
            </div>
            </div>
            <div className="grid gap-2 w-full min-w-0">
              <Label>Sources</Label>
              <SourcesEditor entityType="company" value={sources} onChange={setSources} />
            </div>
          </div>
        ) : null}
      </div>
    </ModalScaffold>
  )
}
