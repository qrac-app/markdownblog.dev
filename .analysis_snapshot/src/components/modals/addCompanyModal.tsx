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
import IncludeOptionsEditor from "~/components/forms/includeOptionsEditor"
import { Slider } from "~/components/ui/slider"
import LengthSelect from "~/components/forms/lengthSelect"
import { useQuery } from "convex/react"
import { api } from "convex/_generated/api"
import type { Id } from "convex/_generated/dataModel"

export type AddCompanyPayload = {
  name: string
  description?: string
  website?: string
  preferences?: {
    language?: string
    length?: number
    toneOfVoice?: "authoritative" | "conversational" | "educational" | "technical" | "analytical" | "inspirational" | "empathetic"
    pointOfView?: "second-person" | "first-person-plural" | "third-person"
    creativity?: number
    includeTables?: boolean
    includeBulletPoints?: boolean
    includeQuotes?: boolean
    dontUseEmDashes?: boolean
    inlineSources?: boolean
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
  const [toneOfVoice, setToneOfVoice] = React.useState<
    "authoritative" | "conversational" | "educational" | "technical" | "analytical" | "inspirational" | "empathetic" | ""
  >("")
  const [pointOfView, setPointOfView] = React.useState<
    "second-person" | "first-person-plural" | "third-person" | ""
  >("")
  const [includeTables, setIncludeTables] = React.useState<boolean>(true)
  const [includeBulletPoints, setIncludeBulletPoints] = React.useState<boolean>(true)
  const [includeQuotes, setIncludeQuotes] = React.useState<boolean>(true)
  const [dontUseEmDashes, setDontUseEmDashes] = React.useState<boolean>(true)
  const [inlineSources, setInlineSources] = React.useState<boolean>(false)
  const [defaultLength, setDefaultLength] = React.useState<number>(1000)
  const [creativity, setCreativity] = React.useState<number>(1.0)
  const [sources, setSources] = React.useState<Array<{ url: string; title?: string; description?: string }>>([])
  const isEdit = !!existingCompany
  const existingPrefsQuery = useQuery(isEdit && existingCompany ? api.companyPreferences.get : api.companyPreferences.get, isEdit && existingCompany ? { companyId: existingCompany.id as Id<"companies"> } : "skip")
  const existingSourcesQuery = useQuery(isEdit && existingCompany ? api.sources.listByEntity : api.sources.listByEntity, isEdit && existingCompany ? { entityType: "company", entityId: existingCompany.id as Id<"companies"> } : "skip")
  const resetForm = () => {
    setName("")
    setDescription("")
    setWebsite("")
    setLanguage("")
    setToneOfVoice("")
    setPointOfView("")
    setIncludeTables(true)
    setIncludeBulletPoints(true)
    setIncludeQuotes(true)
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

  React.useEffect(() => {
    if (!isEdit || !existingPrefsQuery) return
    setLanguage(existingPrefsQuery.language || "")
    setDefaultLength(existingPrefsQuery.length ?? defaultLength)
    setToneOfVoice(existingPrefsQuery.toneOfVoice || "")
    setPointOfView(existingPrefsQuery.pointOfView || "")
    setCreativity(existingPrefsQuery.creativity ?? creativity)
    setIncludeTables(Boolean(existingPrefsQuery.includeTables ?? includeTables))
    setIncludeBulletPoints(Boolean(existingPrefsQuery.includeBulletPoints ?? includeBulletPoints))
    setIncludeQuotes(Boolean(existingPrefsQuery.includeQuotes ?? includeQuotes))
    setDontUseEmDashes(Boolean(existingPrefsQuery.dontUseEmDashes ?? dontUseEmDashes))
    setInlineSources(Boolean(existingPrefsQuery.inlineSources))
  }, [isEdit, existingPrefsQuery])
  React.useEffect(() => {
    if (!isEdit || !existingSourcesQuery) return
    setSources(existingSourcesQuery.map((s) => ({ url: s.url, title: s.title, description: s.description })))
  }, [isEdit, existingSourcesQuery])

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
        length: defaultLength || undefined,
        toneOfVoice: toneOfVoice ? toneOfVoice : undefined,
        pointOfView: pointOfView ? pointOfView : undefined,
        creativity,
        includeTables,
        includeBulletPoints,
        includeQuotes,
        dontUseEmDashes,
        inlineSources,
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
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 w-full min-w-0">
                <div className="grid gap-2">
                  <LengthSelect value={defaultLength} onChange={setDefaultLength} label="Default Length" />
                  <Label>Default Point of View</Label>
                  <PovSelect value={(pointOfView || "second-person") as any} onChange={(v) => setPointOfView(v)} />
                </div>
                <div className="grid gap-2">
                  <Label>Default Tone of Voice</Label>
                  <ToneSelect value={(toneOfVoice || "educational") as any} onChange={(v) => setToneOfVoice(v)} />
                  <Label>Default Creativity (0.0 to 2.0)</Label>
                  <div className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs transition-[color,box-shadow] outline-none items-center gap-2 focus-within:border-ring focus-within:ring-ring/50 focus-within:ring-[3px]">
                    <Slider min={0} max={2} step={0.1} value={[creativity]} onValueChange={(v) => setCreativity(Number(v[0] ?? 0))} className="flex-1" />
                    <div className="text-muted-foreground text-sm w-12 text-right shrink-0">{creativity.toFixed(1)}</div>
                  </div>
                </div>
              </div>
              <Label>Default Language</Label>
              <LanguageSelect value={language} onChange={setLanguage} />
              <Label>Default Include Options</Label>
            <IncludeOptionsEditor
              entityType="company"
              value={{ includeTables, includeBulletPoints, includeQuotes, dontUseEmDashes, inlineSources }}
              labelPrefix="Default "
              onChange={(next) => {
                setIncludeTables(next.includeTables)
                setIncludeBulletPoints(next.includeBulletPoints)
                setIncludeQuotes(next.includeQuotes)
                setDontUseEmDashes(next.dontUseEmDashes)
                setInlineSources(Boolean(next.inlineSources))
              }}
            />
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
