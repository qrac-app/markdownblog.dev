import * as React from "react"
import { Label } from "~/components/ui/label"
import { Input } from "~/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/components/ui/select"
import { ModalScaffold } from "./modalScaffold"

export type ProjectOption = { id: string; name: string }
export type AddBlogPayload = { name: string; parentProject: string }

type AddBlogModalProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  projects: Array<ProjectOption>
  onCreate: (payload: AddBlogPayload) => void
}

export function AddBlogModal({ open, onOpenChange, projects, onCreate }: AddBlogModalProps) {
  const [name, setName] = React.useState("")
  const [parentProject, setParentProject] = React.useState<string>("")

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!name.trim() || !parentProject) return
    onCreate({ name: name.trim(), parentProject })
    setName("")
    setParentProject("")
  }

  return (
    <ModalScaffold
      open={open}
      onOpenChange={onOpenChange}
      title="Add Blog"
      description="Create a new blog under a project."
      onSubmit={handleSubmit}
      submitLabel="Create Blog"
    >
      <div className="grid gap-2">
        <Label htmlFor="blog-name">Name</Label>
        <Input
          id="blog-name"
          placeholder="Knowledge Base"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
      </div>
      <div className="grid gap-2">
        <Label>Project</Label>
        <Select value={parentProject} onValueChange={setParentProject}>
          <SelectTrigger>
            <SelectValue placeholder="Select project" />
          </SelectTrigger>
          <SelectContent>
            {projects.map((p) => (
              <SelectItem key={p.id} value={p.name}>
                {p.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </ModalScaffold>
  )
}