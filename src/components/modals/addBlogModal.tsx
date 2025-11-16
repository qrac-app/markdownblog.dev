import * as React from "react"
import { useSearch } from "@tanstack/react-router"
import { ModalScaffold } from "./modalScaffold"
import { submitWithEditGuard, useModalFormSync } from "./modalForm"
import { Label } from "~/components/ui/label"
import { Input } from "~/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/components/ui/select"
import { normalizeHttpUrl, optionalUrlInputSchema } from "~/lib/validators"
import { useQuery } from "convex/react"
import { api } from "convex/_generated/api"
import MultipleSelector from "~/components/multiple-selector"
import ScrollTextarea from "~/components/forms/scrollTextarea"
import SourcesEditor from "~/components/forms/sourcesEditor"
import { Checkbox } from "~/components/ui/checkbox"
import GuidelinesEditor, { type GuidelineItem } from "~/components/forms/guidelinesEditor"
import type { Id } from "convex/_generated/dataModel"

export type ProjectOption = { id: string; name: string }
export type AddBlogPayload = {
  name: string
  parentProjectId: string
  description?: string
  url?: string
  keywords?: string[]
  guidelines?: GuidelineItem[]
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
  const [guidelines, setGuidelines] = React.useState<GuidelineItem[]>([])
  const [sources, setSources] = React.useState<Array<{ url: string; title?: string; description?: string }>>([])
  const [showAdvanced, setShowAdvanced] = React.useState(false)
  const dashboardSearch = useSearch({ from: "/dashboard" })
  const isEdit = !!existingBlog
  const existingKeywordsQuery = useQuery(isEdit && existingBlog ? api.blogKeywords.list : api.blogKeywords.list, isEdit && existingBlog ? { blogId: existingBlog.id as Id<"blogs"> } : "skip")
  const existingGuidelinesQuery = useQuery(isEdit && existingBlog ? api.blogGuidelines.list : api.blogGuidelines.list, isEdit && existingBlog ? { blogId: existingBlog.id as Id<"blogs"> } : "skip")
  const existingSourcesQuery = useQuery(isEdit && existingBlog ? api.sources.listByEntity : api.sources.listByEntity, isEdit && existingBlog ? { entityType: "blog", entityId: existingBlog.id as Id<"blogs"> } : "skip")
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
  React.useEffect(() => {
    if (!isEdit || !existingKeywordsQuery) return
    setKeywords(existingKeywordsQuery)
  }, [isEdit, existingKeywordsQuery])
  React.useEffect(() => {
    if (!isEdit || !existingGuidelinesQuery) return
    setGuidelines(existingGuidelinesQuery)
  }, [isEdit, existingGuidelinesQuery])
  React.useEffect(() => {
    if (!isEdit || !existingSourcesQuery) return
    setSources(existingSourcesQuery.map((s) => ({ url: s.url, title: s.title, description: s.description })))
  }, [isEdit, existingSourcesQuery])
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
      contentClassName={`w-full max-w-full ${showAdvanced ? 'sm:max-w-[700px] lg:max-w-[980px]' : 'sm:max-w-[350px] lg:max-w-[490px]'} overflow-hidden`}
      footerStart={<label className="flex items-center gap-2 text-sm"><Checkbox checked={showAdvanced} onCheckedChange={(v) => setShowAdvanced(Boolean(v))} />Advanced Settings</label>}
      submitDisabled={
        !name.trim() ||
        !parentProjectId ||
        projects.length === 0 ||
        duplicate ||
        (!!url.trim() && (!optionalUrlInputSchema.safeParse(url.trim()).success || !normalizeHttpUrl(url.trim())))
      }
    >
      <div className={showAdvanced ? "grid grid-cols-1 lg:grid-cols-2 items-start gap-4 w-full" : "grid grid-cols-1 items-start gap-4 w-full"}>
        <div className="flex flex-col items-start justify-start gap-3 w-full min-w-0">
          <div className="grid gap-2 w-full min-w-0">
            <Label htmlFor="blog-name">Name</Label>
            <Input id="blog-name" placeholder="Knowledge Base" value={name} onChange={(e) => setName(e.target.value)} required />
            {duplicate ? (<div className="text-destructive text-sm">A blog with this name already exists.</div>) : null}
          </div>
          <div className="grid gap-2 w-full min-w-0">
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
          <div className="grid gap-2 w-full min-w-0">
            <Label htmlFor="blog-description">Description</Label>
            <ScrollTextarea id="blog-description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Brief description" />
          </div>
        </div>
        {showAdvanced ? (
          <div className="grid gap-4 w-full min-w-0 self-start">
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
            <div className="grid gap-2 w-full min-w-0">
              <Label htmlFor="blog-url">Website URL</Label>
              <Input id="blog-url" placeholder="https://example.com" value={url} onChange={(e) => setUrl(e.target.value)} />
              {!!url.trim() && !optionalUrlInputSchema.safeParse(url.trim()).success ? (<div className="text-destructive text-sm">Invalid URL</div>) : null}
            </div>
            <div className="grid gap-3 w-full min-w-0">
              <GuidelinesEditor value={guidelines} onChange={setGuidelines} />
            </div>
            <div className="grid gap-3 w-full min-w-0">
              <Label>Sources</Label>
              <SourcesEditor entityType="blog" value={sources} onChange={setSources} />
            </div>
          </div>
        ) : null}
      </div>
    </ModalScaffold>
  )
}
