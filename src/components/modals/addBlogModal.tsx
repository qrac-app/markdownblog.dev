import * as React from "react"
import { useSearch } from "@tanstack/react-router"
import { Label } from "~/components/ui/label"
import { Input } from "~/components/ui/input"
import { Textarea } from "~/components/ui/textarea"
import { ScrollArea } from "~/components/ui/scroll-area"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/components/ui/select"
import { ModalScaffold } from "./modalScaffold"
import { submitWithEditGuard, useModalFormSync } from "./modalForm"
import { normalizeHttpUrl, optionalUrlInputSchema } from "~/lib/validators"
import MultipleSelector from "~/components/multiple-selector"
import { Button } from "~/components/ui/button"

export type ProjectOption = { id: string; name: string }
export type AddBlogPayload = {
  name: string
  parentProjectId: string
  description?: string
  url?: string
  keywords?: string[]
  guidelines?: Array<{ guidelineType: string; content: string }>
  sources?: Array<{ url: string; title?: string; description?: string }>
}

type AddBlogModalProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  projects: Array<ProjectOption>
  onCreate: (payload: AddBlogPayload) => void
  existingBlogs?: Array<{ id: string; title: string; projectId?: string }>
  existingBlog?: { id: string; title: string; description?: string; url?: string; projectId: string }
  onUpdate?: (id: string, payload: AddBlogPayload) => void
  defaultParentProjectId?: string
}

export function AddBlogModal({ open, onOpenChange, projects, onCreate, existingBlogs = [], existingBlog, onUpdate, defaultParentProjectId }: AddBlogModalProps) {
  const [name, setName] = React.useState("")
  const [parentProjectId, setParentProjectId] = React.useState<string>("")
  const [description, setDescription] = React.useState("")
  const [url, setUrl] = React.useState("")
  const [keywords, setKeywords] = React.useState<string[]>([])
  const [guidelines, setGuidelines] = React.useState<Array<{ guidelineType: string; content: string }>>([])
  const [sources, setSources] = React.useState<Array<{ url: string; title?: string; description?: string }>>([])
  const dashboardSearch = useSearch({ from: "/dashboard" })
  const isEdit = !!existingBlog
  const resetForm = () => {
    setName("")
    setParentProjectId("")
    setDescription("")
    setUrl("")
    setKeywords([])
    setGuidelines([])
    setSources([])
  }
  useModalFormSync(open, existingBlog, (b) => {
    setName(b.title || "")
    setParentProjectId(b.projectId || "")
    setDescription(b.description || "")
    setUrl(b.url || "")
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
    const urlInput = url.trim()
    const urlValid = urlInput ? optionalUrlInputSchema.safeParse(urlInput).success : true
    if (!urlValid) return
    const urlNorm = urlInput ? normalizeHttpUrl(urlInput) : undefined
    if (urlInput && !urlNorm) return
    const payload: AddBlogPayload = {
      name: nameClean,
      parentProjectId,
      description: description.trim() || undefined,
      url: urlNorm || undefined,
      keywords,
      guidelines,
      sources,
    }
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
      submitDisabled={
        !name.trim() ||
        !parentProjectId ||
        projects.length === 0 ||
        duplicate ||
        (!!url.trim() && (!optionalUrlInputSchema.safeParse(url.trim()).success || !normalizeHttpUrl(url.trim())))
      }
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
        <ScrollArea className="max-h-48 rounded-md border border-input bg-transparent shadow-xs transition-[color,box-shadow] outline-none focus-within:border-ring focus-within:ring-ring/50 focus-within:ring-[3px]">
          <Textarea
            id="blog-description"
            placeholder="Brief description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="border-none shadow-none focus-visible:ring-0 focus-visible:outline-0"
          />
        </ScrollArea>
      </div>
      <div className="grid gap-2">
        <Label>Keywords</Label>
        <MultipleSelector
          value={keywords.map((t) => ({ value: t, label: t }))}
          creatable
          hidePlaceholderWhenSelected
          placeholder="Add keywords"
          onChange={(opts) => setKeywords(opts.map((o) => o.value))}
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="blog-url">Website URL</Label>
        <Input id="blog-url" placeholder="https://example.com" value={url} onChange={(e) => setUrl(e.target.value)} />
        {!!url.trim() && !optionalUrlInputSchema.safeParse(url.trim()).success ? (
          <div className="text-destructive text-sm">Invalid URL</div>
        ) : null}
      </div>
      <div className="grid gap-3">
        <Label>Guidelines</Label>
        {guidelines.map((g, idx) => (
          <div key={idx} className="grid grid-cols-1 md:grid-cols-2 gap-2">
            <Input placeholder="Type (e.g., tone, formatting)" value={g.guidelineType} onChange={(e) => setGuidelines((prev) => prev.map((x, i) => i === idx ? { ...x, guidelineType: e.target.value } : x))} />
            <div className="flex gap-2">
              <Input className="flex-1" placeholder="Content" value={g.content} onChange={(e) => setGuidelines((prev) => prev.map((x, i) => i === idx ? { ...x, content: e.target.value } : x))} />
              <Button type="button" variant="outline" onClick={() => setGuidelines((prev) => prev.filter((_, i) => i !== idx))}>Remove</Button>
            </div>
          </div>
        ))}
        <div>
          <Button type="button" variant="outline" onClick={() => setGuidelines((prev) => [...prev, { guidelineType: "", content: "" }])}>Add Guideline</Button>
        </div>
      </div>
      <div className="grid gap-3">
        <Label>Sources</Label>
        {sources.map((s, idx) => (
          <div key={idx} className="grid gap-2">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              <Input placeholder="https://example.com" value={s.url} onChange={(e) => setSources((prev) => prev.map((x, i) => i === idx ? { ...x, url: e.target.value } : x))} />
              <Input placeholder="Title (optional)" value={s.title || ""} onChange={(e) => setSources((prev) => prev.map((x, i) => i === idx ? { ...x, title: e.target.value } : x))} />
            </div>
            <div className="flex gap-2">
              <Input className="flex-1" placeholder="Description (optional)" value={s.description || ""} onChange={(e) => setSources((prev) => prev.map((x, i) => i === idx ? { ...x, description: e.target.value } : x))} />
              <Button type="button" variant="outline" onClick={() => setSources((prev) => prev.filter((_, i) => i !== idx))}>Remove</Button>
            </div>
          </div>
        ))}
        <div>
          <Button type="button" variant="outline" onClick={() => setSources((prev) => [...prev, { url: "" }])}>Add Source</Button>
        </div>
      </div>
    </ModalScaffold>
  )
}
