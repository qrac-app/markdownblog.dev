import * as React from "react"
import { Label } from "~/components/ui/label"
import { Input } from "~/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/components/ui/select"
import { ModalScaffold } from "./modalScaffold"

export type CompanyOption = { id: string; name: string }
export type AddProjectPayload = { name: string; parentCompany: string }

type AddProjectModalProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  companies: Array<CompanyOption>
  onCreate: (payload: AddProjectPayload) => void
}

export function AddProjectModal({ open, onOpenChange, companies, onCreate }: AddProjectModalProps) {
  const [name, setName] = React.useState("")
  const [parentCompany, setParentCompany] = React.useState<string>("")

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!name.trim() || !parentCompany) return
    onCreate({ name: name.trim(), parentCompany })
    setName("")
    setParentCompany("")
  }

  return (
    <ModalScaffold
      open={open}
      onOpenChange={onOpenChange}
      title="Add Project"
      description="Create a new project under a company."
      onSubmit={handleSubmit}
      submitLabel="Create Project"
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
      <div className="grid gap-2">
        <Label>Company</Label>
        <Select value={parentCompany} onValueChange={setParentCompany}>
          <SelectTrigger>
            <SelectValue placeholder="Select company" />
          </SelectTrigger>
          <SelectContent>
            {companies.map((c) => (
              <SelectItem key={c.id} value={c.name}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </ModalScaffold>
  )
}