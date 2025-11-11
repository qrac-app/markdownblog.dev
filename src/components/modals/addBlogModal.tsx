import * as React from "react"
import { useSearch } from "@tanstack/react-router"
import { Label } from "~/components/ui/label"
import { Input } from "~/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/components/ui/select"
import { ModalScaffold } from "./modalScaffold"
import { submitWithEditGuard, useModalFormSync } from "./modalForm"

export type ProjectOption = { id: string; name: string }
export type AddBlogPayload = { name: string; parentProjectId: string; description?: string }

type AddBlogModalProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  projects: Array<ProjectOption>
  onCreate: (payload: AddBlogPayload) => void
  existingBlogs?: Array<{ id: string; title: string; projectId?: string }>
  existingBlog?: { id: string; title: string; description?: string; projectId: string }
  onUpdate?: (id: string, payload: AddBlogPayload) => void
  defaultParentProjectId?: string
}

export function AddBlogModal({ open, onOpenChange, projects, onCreate, existingBlogs = [], existingBlog, onUpdate, defaultParentProjectId }: AddBlogModalProps) {
  const [name, setName] = React.useState("")
  const [parentProjectId, setParentProjectId] = React.useState<string>("")
  const [description, setDescription] = React.useState("")
  const dashboardSearch = useSearch({ from: "/dashboard" })
  const isEdit = !!existingBlog
  const resetForm = () => {
    setName("")
    setParentProjectId("")
    setDescription("")
  }
  useModalFormSync(open, existingBlog, (b) => {
    setName(b.title || "")
    setParentProjectId(b.projectId || "")
    setDescription(b.description || "")
  }, resetForm)
  const duplicate = React.useMemo(() => {
    const n = name.trim().toLowerCase()
    if (!n || !parentProjectId) return false
    return existingBlogs.some(
      (b) =>
        b.title.trim().toLowerCase() === n &&
        b.projectId === parentProjectId &&
        (!existingBlog || b.id !== existingBlog.id)
    )
  }, [name, parentProjectId, existingBlogs, existingBlog])

  React.useEffect(() => {
    if (!open || isEdit) return
    const defId = defaultParentProjectId
      ? String(defaultParentProjectId)
      : dashboardSearch?.projectId
        ? String(dashboardSearch.projectId)
        : ""
    if (!defId) return
    if (projects.some((p) => p.id === defId)) {
      setParentProjectId((prev) => prev || defId)
    }
  }, [open, isEdit, defaultParentProjectId, dashboardSearch?.projectId, projects])

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const nameClean = name.trim()
    if (!nameClean || !parentProjectId || duplicate) return
    const payload: AddBlogPayload = { name: nameClean, parentProjectId, description: description.trim() || undefined }
    submitWithEditGuard({
      isEdit,
      existingId: existingBlog?.id,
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
      title={isEdit ? "Edit Blog" : "Add Blog"}
      description={isEdit ? "Update blog details." : "Create a new blog under a project."}
      onSubmit={handleSubmit}
      submitLabel={isEdit ? "Update Blog" : "Create Blog"}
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
        <Select value={parentProjectId} onValueChange={setParentProjectId} disabled={isEdit}>
          <SelectTrigger className="w-full">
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