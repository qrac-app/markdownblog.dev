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

export type CompanyOption = { id: string; name: string }
export type AddProjectPayload = {
  name: string
  parentCompanyId: string
  description?: string
  url?: string
  keywords?: string[]
  sources?: Array<{ url: string; title?: string; description?: string }>
}

type AddProjectModalProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  companies: Array<CompanyOption>
  onCreate: (payload: AddProjectPayload) => void
  existingProjects?: Array<{ id: string; title: string; companyId?: string }>
  existingProject?: { id: string; title: string; description?: string; url?: string; companyId: string }
  onUpdate?: (id: string, payload: AddProjectPayload) => void
  defaultParentCompanyId?: string
}

export function AddProjectModal({ open, onOpenChange, companies, onCreate, existingProjects = [], existingProject, onUpdate, defaultParentCompanyId }: AddProjectModalProps) {
  const [name, setName] = React.useState("")
  const [parentCompanyId, setParentCompanyId] = React.useState<string>("")
  const [description, setDescription] = React.useState("")
  const [url, setUrl] = React.useState("")
  const [keywords, setKeywords] = React.useState<string[]>([])
  const [sources, setSources] = React.useState<Array<{ url: string; title?: string; description?: string }>>([])
  const dashboardSearch = useSearch({ from: "/dashboard" })
  const isEdit = !!existingProject
  const resetForm = () => {
    setName("")
    setParentCompanyId("")
    setDescription("")
    setUrl("")
    setKeywords([])
    setSources([])
  }
  useModalFormSync(open, existingProject, (p) => {
    setName(p.title || "")
    setParentCompanyId(p.companyId || "")
    setDescription(p.description || "")
    setUrl(p.url || "")
  }, resetForm)
  const duplicate = React.useMemo(() => {
    const n = name.trim().toLowerCase()
    if (!n || !parentCompanyId) return false
    return existingProjects.some(
      (p) =>
        p.title.trim().toLowerCase() === n &&
        p.companyId === parentCompanyId &&
        (!existingProject || p.id !== existingProject.id)
    )
  }, [name, parentCompanyId, existingProjects, existingProject])

  React.useEffect(() => {
    if (!open || isEdit) return
    const defId = defaultParentCompanyId
      ? String(defaultParentCompanyId)
      : dashboardSearch?.companyId
        ? String(dashboardSearch.companyId)
        : ""
    if (!defId) return
    if (companies.some((c) => c.id === defId)) {
      setParentCompanyId((prev) => prev || defId)
    }
  }, [open, isEdit, defaultParentCompanyId, dashboardSearch?.companyId, companies])

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const nameClean = name.trim()
    if (!nameClean || !parentCompanyId || duplicate) return
    const urlInput = url.trim()
    const urlValid = urlInput ? optionalUrlInputSchema.safeParse(urlInput).success : true
    if (!urlValid) return
    const urlNorm = urlInput ? normalizeHttpUrl(urlInput) : undefined
    if (urlInput && !urlNorm) return
    const payload: AddProjectPayload = {
      name: nameClean,
      parentCompanyId,
      description: description.trim() || undefined,
      url: urlNorm || undefined,
      keywords,
      sources,
    }
    submitWithEditGuard({
      isEdit,
      existingId: existingProject?.id,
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
      title={isEdit ? "Edit Project" : "Add Project"}
      description={isEdit ? "Update project details." : "Create a new project under a company."}
      onSubmit={handleSubmit}
      submitLabel={isEdit ? "Update Project" : "Create Project"}
      submitDisabled={
        !name.trim() ||
        !parentCompanyId ||
        companies.length === 0 ||
        duplicate ||
        (!!url.trim() && (!optionalUrlInputSchema.safeParse(url.trim()).success || !normalizeHttpUrl(url.trim())))
      }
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
        <Select value={parentCompanyId} onValueChange={setParentCompanyId} disabled={isEdit}>
          <SelectTrigger className="w-full">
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
        <ScrollArea className="max-h-48 rounded-md border border-input bg-transparent shadow-xs transition-[color,box-shadow] outline-none focus-within:border-ring focus-within:ring-ring/50 focus-within:ring-[3px]">
          <Textarea
            id="project-description"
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
        <Label htmlFor="project-url">Website URL</Label>
        <Input id="project-url" placeholder="https://example.com" value={url} onChange={(e) => setUrl(e.target.value)} />
        {!!url.trim() && !optionalUrlInputSchema.safeParse(url.trim()).success ? (
          <div className="text-destructive text-sm">Invalid URL</div>
        ) : null}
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
