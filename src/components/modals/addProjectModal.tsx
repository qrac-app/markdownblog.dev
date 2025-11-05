import * as React from "react"
import { Label } from "~/components/ui/label"
import { Input } from "~/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/components/ui/select"
import { ModalScaffold } from "./modalScaffold"

export type CompanyOption = { id: string; name: string }
export type AddProjectPayload = { name: string; parentCompanyId: string; description?: string; url?: string }

type AddProjectModalProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  companies: Array<CompanyOption>
  onCreate: (payload: AddProjectPayload) => void
  existingProjects?: Array<{ id: string; title: string }>
}

export function AddProjectModal({ open, onOpenChange, companies, onCreate, existingProjects = [] }: AddProjectModalProps) {
  const [name, setName] = React.useState("")
  const [parentCompanyId, setParentCompanyId] = React.useState<string>("")
  const [description, setDescription] = React.useState("")
  const [url, setUrl] = React.useState("")
  const duplicate = React.useMemo(() => {
    const n = name.trim().toLowerCase()
    if (!n) return false
    return existingProjects.some((p) => p.title.trim().toLowerCase() === n)
  }, [name, existingProjects])

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!name.trim() || !parentCompanyId || duplicate) return
    onCreate({ name: name.trim(), parentCompanyId, description: description.trim() || undefined, url: url.trim() || undefined })
    setName("")
    setParentCompanyId("")
    setDescription("")
    setUrl("")
  }

  return (
    <ModalScaffold
      open={open}
      onOpenChange={onOpenChange}
      title="Add Project"
      description="Create a new project under a company."
      onSubmit={handleSubmit}
      submitLabel="Create Project"
      submitDisabled={!name.trim() || !parentCompanyId || companies.length === 0 || duplicate}
    >
      <div className="grid gap-2">
        <Label htmlFor="project-name">Name</Label>
        <Input
          id="project-name"
          placeholder="Website Redesign"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
      </div>
      {duplicate ? (
        <div className="text-destructive text-sm">A project with this name already exists.</div>
      ) : null}
      <div className="grid gap-2">
        <Label>Company</Label>
        <Select value={parentCompanyId} onValueChange={setParentCompanyId}>
          <SelectTrigger>
            <SelectValue placeholder={companies.length ? "Select company" : "No elements found"} />
          </SelectTrigger>
          <SelectContent>
            {companies.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="project-description">Description</Label>
        <Input id="project-description" placeholder="Brief description" value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="project-url">Website URL</Label>
        <Input id="project-url" placeholder="https://example.com" value={url} onChange={(e) => setUrl(e.target.value)} />
      </div>
    </ModalScaffold>
  )
}