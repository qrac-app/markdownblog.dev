import * as React from "react"
import { useSearch } from "@tanstack/react-router"
import { Label } from "~/components/ui/label"
import { Input } from "~/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/components/ui/select"
import { ModalScaffold } from "./modalScaffold"
import { submitWithEditGuard, useModalFormSync } from "./modalForm"
import { normalizeHttpUrl, optionalUrlInputSchema } from "~/lib/validators"
import MultipleSelector from "~/components/multiple-selector"
import ScrollTextarea from "~/components/forms/scrollTextarea"
import SourcesEditor from "~/components/forms/sourcesEditor"
import { Checkbox } from "~/components/ui/checkbox"
import { useQuery } from "convex/react"
import { api } from "convex/_generated/api"
import type { Id } from "convex/_generated/dataModel"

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
  const [showAdvanced, setShowAdvanced] = React.useState(false)
  const dashboardSearch = useSearch({ from: "/dashboard" })
  const isEdit = !!existingProject
  const existingKeywordsQuery = useQuery(isEdit && existingProject ? api.projectKeywords.list : api.projectKeywords.list, isEdit && existingProject ? { projectId: existingProject.id as Id<"projects"> } : "skip")
  const existingSourcesQuery = useQuery(isEdit && existingProject ? api.sources.listByEntity : api.sources.listByEntity, isEdit && existingProject ? { entityType: "project", entityId: existingProject.id as Id<"projects"> } : "skip")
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
    if (!isEdit || !existingKeywordsQuery) return
    setKeywords(existingKeywordsQuery)
  }, [isEdit, existingKeywordsQuery])
  React.useEffect(() => {
    if (!isEdit || !existingSourcesQuery) return
    setSources(existingSourcesQuery.map((s) => ({ url: s.url, title: s.title, description: s.description })))
  }, [isEdit, existingSourcesQuery])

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
      contentClassName={`w-full max-w-full ${showAdvanced ? 'sm:max-w-[700px] lg:max-w-[980px]' : 'sm:max-w-[350px] lg:max-w-[490px]'} overflow-hidden`}
      footerStart={<label className="flex items-center gap-2 text-sm"><Checkbox checked={showAdvanced} onCheckedChange={(v) => setShowAdvanced(Boolean(v))} />Advanced Settings</label>}
      submitDisabled={
        !name.trim() ||
        !parentCompanyId ||
        companies.length === 0 ||
        duplicate ||
        (!!url.trim() && (!optionalUrlInputSchema.safeParse(url.trim()).success || !normalizeHttpUrl(url.trim())))
      }
    >
      <div className={showAdvanced ? "grid grid-cols-1 lg:grid-cols-2 items-start gap-4 w-full" : "grid grid-cols-1 items-start gap-4 w-full"}>
        <div className="flex flex-col items-start justify-start gap-3 w-full min-w-0">
          <div className="grid gap-2 w-full min-w-0">
            <Label htmlFor="project-name">Name</Label>
            <Input id="project-name" placeholder="Website Redesign" value={name} onChange={(e) => setName(e.target.value)} required />
            {duplicate ? (<div className="text-destructive text-sm">A project with this name already exists.</div>) : null}
          </div>
          <div className="grid gap-2 w-full min-w-0">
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
          <div className="grid gap-2 w-full min-w-0">
            <Label htmlFor="project-description">Description</Label>
            <ScrollTextarea id="project-description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Brief description" />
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
              <Label htmlFor="project-url">Website URL</Label>
              <Input id="project-url" placeholder="https://example.com" value={url} onChange={(e) => setUrl(e.target.value)} />
              {!!url.trim() && !optionalUrlInputSchema.safeParse(url.trim()).success ? (<div className="text-destructive text-sm">Invalid URL</div>) : null}
            </div>
            <div className="grid gap-3 w-full min-w-0">
              <Label>Sources</Label>
              <SourcesEditor entityType="project" value={sources} onChange={setSources} />
            </div>
          </div>
        ) : null}
      </div>
    </ModalScaffold>
  )
}
