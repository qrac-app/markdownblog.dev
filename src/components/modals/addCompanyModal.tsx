import * as React from "react"
import { Label } from "~/components/ui/label"
import { Input } from "~/components/ui/input"
import { ModalScaffold } from "./modalScaffold"

export type AddCompanyPayload = {
  name: string
}

type AddCompanyModalProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreate: (payload: AddCompanyPayload) => void
}

export function AddCompanyModal({ open, onOpenChange, onCreate }: AddCompanyModalProps) {
  const [name, setName] = React.useState("")

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!name.trim()) return
    onCreate({ name: name.trim() })
    setName("")
  }

  return (
    <ModalScaffold
      open={open}
      onOpenChange={onOpenChange}
      title="Add Company"
      description="Create a new company."
      onSubmit={handleSubmit}
      submitLabel="Create Company"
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
    </ModalScaffold>
  )
}