import * as React from "react"
import { Label } from "~/components/ui/label"
import { Input } from "~/components/ui/input"
import { ModalScaffold } from "./modalScaffold"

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
}

export function AddCompanyModal({ open, onOpenChange, onCreate, existingCompanies = [] }: AddCompanyModalProps) {
  const [name, setName] = React.useState("")
  const [description, setDescription] = React.useState("")
  const [domain, setDomain] = React.useState("")
  const [website, setWebsite] = React.useState("")
  const duplicate = React.useMemo(() => {
    const n = name.trim().toLowerCase()
    if (!n) return false
    return existingCompanies.some((c) => c.name.trim().toLowerCase() === n)
  }, [name, existingCompanies])

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!name.trim() || duplicate) return
    onCreate({ name: name.trim(), description: description.trim() || undefined, domain: domain.trim() || undefined, website: website.trim() || undefined })
    setName("")
    setDescription("")
    setDomain("")
    setWebsite("")
  }

  return (
    <ModalScaffold
      open={open}
      onOpenChange={onOpenChange}
      title="Add Company"
      description="Create a new company."
      onSubmit={handleSubmit}
      submitLabel="Create Company"
      submitDisabled={!name.trim() || duplicate}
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
      </div>
      <div className="grid gap-2">
        <Label htmlFor="company-website">Website</Label>
        <Input id="company-website" placeholder="https://example.com" value={website} onChange={(e) => setWebsite(e.target.value)} />
      </div>
    </ModalScaffold>
  )
}