import * as React from "react"
import { Label } from "~/components/ui/label"
import { Input } from "~/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/components/ui/select"
import { ModalScaffold } from "./modalScaffold"

export type ProjectOption = { id: string; name: string }
export type AddBlogPayload = { name: string; parentProjectId: string; description?: string }

type AddBlogModalProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  projects: Array<ProjectOption>
  onCreate: (payload: AddBlogPayload) => void
  existingBlogs?: Array<{ id: string; title: string }>
}

export function AddBlogModal({ open, onOpenChange, projects, onCreate, existingBlogs = [] }: AddBlogModalProps) {
  const [name, setName] = React.useState("")
  const [parentProjectId, setParentProjectId] = React.useState<string>("")
  const [description, setDescription] = React.useState("")
  const duplicate = React.useMemo(() => {
    const n = name.trim().toLowerCase()
    if (!n) return false
    return existingBlogs.some((b) => b.title.trim().toLowerCase() === n)
  }, [name, existingBlogs])

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!name.trim() || !parentProjectId || duplicate) return
    onCreate({ name: name.trim(), parentProjectId, description: description.trim() || undefined })
    setName("")
    setParentProjectId("")
    setDescription("")
  }

  return (
    <ModalScaffold
      open={open}
      onOpenChange={onOpenChange}
      title="Add Blog"
      description="Create a new blog under a project."
      onSubmit={handleSubmit}
      submitLabel="Create Blog"
      submitDisabled={!name.trim() || !parentProjectId || projects.length === 0 || duplicate}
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
      {duplicate ? (
        <div className="text-destructive text-sm">A blog with this name already exists.</div>
      ) : null}
      <div className="grid gap-2">
        <Label>Project</Label>
        <Select value={parentProjectId} onValueChange={setParentProjectId}>
          <SelectTrigger>
            <SelectValue placeholder={projects.length ? "Select project" : "No elements found"} />
          </SelectTrigger>
          <SelectContent>
            {projects.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="blog-description">Description</Label>
        <Input id="blog-description" placeholder="Brief description" value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>
    </ModalScaffold>
  )
}