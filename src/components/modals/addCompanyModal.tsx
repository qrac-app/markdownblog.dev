import * as React from "react"
import { Label } from "~/components/ui/label"
import { Input } from "~/components/ui/input"
import { Textarea } from "~/components/ui/textarea"
import { ScrollArea } from "~/components/ui/scroll-area"
import { ModalScaffold } from "./modalScaffold"
import { submitWithEditGuard, useModalFormSync } from "./modalForm"
import { normalizeHttpUrl, optionalUrlInputSchema } from "~/lib/validators"

export type AddCompanyPayload = {
  name: string
  description?: string
  website?: string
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
  const isEdit = !!existingCompany
  const resetForm = () => {
    setName("")
    setDescription("")
    setWebsite("")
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
    </ModalScaffold>
  )
}
