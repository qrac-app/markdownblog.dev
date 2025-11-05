import * as React from "react"
import { Label } from "~/components/ui/label"
import { Input } from "~/components/ui/input"
import { ModalScaffold } from "./modalScaffold"
import { normalizeHttpUrl, normalizeDomain } from "~/lib/validators"

export type AddCompanyPayload = {
  name: string
  description?: string
  domain?: string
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
  const [domain, setDomain] = React.useState("")
  const [website, setWebsite] = React.useState("")
  const isEdit = !!existingCompany
  const resetForm = () => {
    setName("")
    setDescription("")
    setDomain("")
    setWebsite("")
  }
  React.useEffect(() => {
    if (open && existingCompany) {
      setName(existingCompany.name || "")
      setDescription(existingCompany.description || "")
      setDomain(existingCompany.domain || "")
      setWebsite(existingCompany.website || "")
    }
  }, [open, existingCompany])
  React.useEffect(() => {
    if (!open) {
      resetForm()
    }
  }, [open])
  const duplicate = React.useMemo(() => {
    const n = name.trim().toLowerCase()
    if (!n) return false
    return existingCompanies.some((c) => c.name.trim().toLowerCase() === n && (!existingCompany || c.id !== existingCompany.id))
  }, [name, existingCompanies, existingCompany])

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const nameClean = name.trim()
    if (!nameClean || duplicate) return
    const domainNorm = domain.trim() ? normalizeDomain(domain.trim()) : undefined
    const websiteNorm = website.trim() ? normalizeHttpUrl(website.trim()) : undefined
    const hasDomainError = !!domain.trim() && !domainNorm
    const hasWebsiteError = !!website.trim() && !websiteNorm
    if (hasDomainError || hasWebsiteError) return
    const payload: AddCompanyPayload = {
      name: nameClean,
      description: description.trim() || undefined,
      domain: domainNorm || undefined,
      website: websiteNorm || undefined,
    }
    if (isEdit && existingCompany) {
      if (!onUpdate) {
        console.error("Missing update handler in edit mode; refusing to create.")
        return
      }
      onUpdate(existingCompany.id, payload)
      onOpenChange(false)
      return
    }

    onCreate(payload)
    resetForm()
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
        (!!domain.trim() && !normalizeDomain(domain.trim())) ||
        (!!website.trim() && !normalizeHttpUrl(website.trim()))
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
        <Input id="company-description" placeholder="Brief description" value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="company-domain">Domain</Label>
        <Input id="company-domain" placeholder="example.com" value={domain} onChange={(e) => setDomain(e.target.value)} />
        {!!domain.trim() && !normalizeDomain(domain.trim()) ? (
          <div className="text-destructive text-sm">Enter a valid domain like example.com</div>
        ) : null}
      </div>
      <div className="grid gap-2">
        <Label htmlFor="company-website">Website</Label>
        <Input id="company-website" placeholder="https://example.com" value={website} onChange={(e) => setWebsite(e.target.value)} />
        {!!website.trim() && !normalizeHttpUrl(website.trim()) ? (
          <div className="text-destructive text-sm">Enter a valid URL starting with http or https</div>
        ) : null}
      </div>
    </ModalScaffold>
  )
}