import * as React from "react"
import { useSearch } from "@tanstack/react-router"
import { Label } from "~/components/ui/label"
import { Input } from "~/components/ui/input"
import { ScrollArea } from "~/components/ui/scroll-area"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/components/ui/select"
import { ModalScaffold } from "./modalScaffold"
import { formatLanguageCode } from "~/lib/validators"
import { useModalFormSync } from "./modalForm"
import { Combobox, type ComboboxOption } from "~/components/ui/combobox"
import languageCodes from "~/lib/data/language-codes.json"
import MultipleSelector from "~/components/multiple-selector"
import { Slider } from "~/components/ui/slider"
import Stepper, { Step } from "~/components/Stepper"
import { ConfirmDialog } from "../dashboard/editor/confirmDialog"
import PostGenerationProgress from "~/components/posts/PostGenerationProgress"
import { useQuery, useAction, useMutation } from "convex/react"
import { api } from "../../../convex/_generated/api"
import type { Id } from "convex/_generated/dataModel"
import SourcesEditor from "~/components/forms/sourcesEditor"
import ScrollTextarea from "~/components/forms/scrollTextarea"
import IncludeOptionsEditor from "~/components/forms/includeOptionsEditor"
import { Checkbox } from "~/components/ui/checkbox"
import LengthSelect from "~/components/forms/lengthSelect"
import PostOutliner, { type OutlineItem } from "~/components/forms/PostOutliner"
import { toast } from "sonner"

export type BlogOption = { id: string; name: string }
export type AddPostPayload = {
  name: string
  parentBlogId: string
  topicDescription?: string
  lengthInWords: number
  toneOfVoice: "authoritative" | "conversational" | "educational" | "technical" | "analytical" | "inspirational" | "empathetic"
  pointOfView: "second-person" | "first-person-plural" | "third-person"
  language: string
  creativity: number
  tags?: string[]
}

type AddPostModalProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  blogs: Array<BlogOption>
  onCreate: (payload: AddPostPayload) => Promise<string | void>
  existingPosts?: Array<{ id: string; title: string; blogId?: string }>
  existingPost?: {
    id: string
    title: string
    blogId: string
    topicDescription?: string
    lengthInWords: number
    toneOfVoice: "authoritative" | "conversational" | "educational" | "technical" | "analytical" | "inspirational" | "empathetic"
    pointOfView: "second-person" | "first-person-plural" | "third-person"
    language: string
    creativity: number
    tags?: string[]
  }
  onUpdate?: (id: string, payload: AddPostPayload) => void
  defaultParentBlogId?: string
  regenerateAfterUpdate?: boolean
}

export function AddPostModal({ open, onOpenChange, blogs, onCreate, existingPosts = [], existingPost, onUpdate, defaultParentBlogId, regenerateAfterUpdate }: AddPostModalProps) {
  const [name, setName] = React.useState("")
  const [parentBlogId, setParentBlogId] = React.useState<string>("")
  const [topicDescription, setTopicDescription] = React.useState("")
  const [lengthInWords, setLengthInWords] = React.useState<number>(1000)
  const [toneOfVoice, setToneOfVoice] = React.useState<"authoritative" | "conversational" | "educational" | "technical" | "analytical" | "inspirational" | "empathetic">("educational")
  const [pointOfView, setPointOfView] = React.useState<"second-person" | "first-person-plural" | "third-person">("second-person")
  const [language, setLanguage] = React.useState("en")
  const [creativity, setCreativity] = React.useState<number>(1.0)
  const [tags, setTags] = React.useState<string[]>([])
  const [targetAudience, setTargetAudience] = React.useState("")
  const [importantNotes, setImportantNotes] = React.useState("")
  const [includeTables, setIncludeTables] = React.useState<boolean>(false)
  const [includeBulletPoints, setIncludeBulletPoints] = React.useState<boolean>(true)
  const [includeQuotes, setIncludeQuotes] = React.useState<boolean>(false)
  const [dontUseEmDashes, setDontUseEmDashes] = React.useState<boolean>(true)
  const [inlineSources, setInlineSources] = React.useState<boolean>(false)
  const [sources, setSources] = React.useState<Array<{ url: string; title?: string; description?: string }>>([])
  const [outlineItems, setOutlineItems] = React.useState<OutlineItem[]>([])
  const [currentStep, setCurrentStep] = React.useState<number>(1)
  const [createdPostId, setCreatedPostId] = React.useState<string | null>(null)
  const [showAdvanced, setShowAdvanced] = React.useState(false)
  const triggerGeneration = useAction(api.generation.generatePostDraft)
  const updateContentMutation = useMutation(api.blogPosts.updateContent)
  const updateSettings = useMutation(api.blogPosts.updateSettings)
  const createSource = useMutation(api.sources.create)
  const setPostSources = useMutation(api.sources.replacePostSources)
  const setOutline = useMutation(api.postOutlineItems.setAll)
  const postDoc = useQuery(api.blogPosts.get, createdPostId ? { id: createdPostId as Id<"blogPosts"> } : "skip")
  const dashboardSearch = useSearch({ from: "/dashboard" })
  const toneOptions = ["authoritative", "conversational", "educational", "technical", "analytical", "inspirational", "empathetic"] as const
  const povOptions = ["second-person", "first-person-plural", "third-person"] as const
  const isOneOf = <T extends readonly string[]>(val: string, options: T): val is T[number] =>
    (options as readonly string[]).includes(val)
  const isEdit = !!existingPost
  const [confirmRegenerateOpen, setConfirmRegenerateOpen] = React.useState(false)
  const languageOptions = React.useMemo<ComboboxOption[]>(() => {
    return Object.entries(languageCodes).map(([code, name]) => ({ value: code, label: name }))
  }, [])
  const resetForm = () => {
    setName("")
    setParentBlogId("")
    setTopicDescription("")
    setLengthInWords(1000)
    setToneOfVoice("educational")
    setPointOfView("second-person")
    setLanguage("en")
    setCreativity(1.0)
    setTags([])
    setTargetAudience("")
    setImportantNotes("")
    setIncludeTables(false)
    setIncludeBulletPoints(true)
    setIncludeQuotes(false)
    setDontUseEmDashes(true)
    setInlineSources(false)
    setSources([])
    setOutlineItems([])
    setCurrentStep(1)
    setCreatedPostId(null)
  }
  useModalFormSync(open, existingPost, (p) => {
    setName(p.title || "")
    setParentBlogId(p.blogId || "")
    setTopicDescription(p.topicDescription || "")
    setLengthInWords(p.lengthInWords || 1000)
    setToneOfVoice(p.toneOfVoice)
    setPointOfView(p.pointOfView)
    setLanguage(p.language || "en")
    setCreativity(p.creativity)
    setTags(p.tags || [])
    setTargetAudience((p as any).targetAudience || "")
    setImportantNotes((p as any).importantNotes || "")
    setIncludeTables((p as any).includeTables ?? false)
    setIncludeBulletPoints((p as any).includeBulletPoints ?? true)
    setIncludeQuotes((p as any).includeQuotes ?? false)
    setDontUseEmDashes((p as any).dontUseEmDashes ?? true)
    setInlineSources((p as any).inlineSources ?? false)
  }, resetForm)
  const outlineQuery = useQuery(api.postOutlineItems.list, existingPost ? { postId: existingPost.id as Id<"blogPosts"> } : "skip")
  const existingPostSourcesQuery = useQuery(api.sources.listByEntity, existingPost ? { entityType: "post", entityId: existingPost.id as Id<"blogPosts"> } : "skip")
  React.useEffect(() => {
    if (!outlineQuery) return
    const next = outlineQuery.map((o) => ({ heading: o.heading, level: o.level }))
    setOutlineItems(next)
  }, [outlineQuery])
  React.useEffect(() => {
    if (!isEdit || !existingPostSourcesQuery) return
    setSources(existingPostSourcesQuery.map((s) => ({ url: s.url, title: s.title, description: s.description })))
  }, [isEdit, existingPostSourcesQuery])
  const duplicate = React.useMemo(() => {
    const n = name.trim().toLowerCase()
    if (!n || !parentBlogId) return false
    return existingPosts.some(
      (p) =>
        p.title.trim().toLowerCase() === n &&
        p.blogId === parentBlogId &&
        (!existingPost || p.id !== existingPost.id)
    )
  }, [name, parentBlogId, existingPosts, existingPost])

  React.useEffect(() => {
    if (!open || isEdit) return
    const defId = defaultParentBlogId
      ? String(defaultParentBlogId)
      : dashboardSearch?.blogId
        ? String(dashboardSearch.blogId)
        : ""
    if (!defId) return
    if (blogs.some((b) => b.id === defId)) {
      setParentBlogId((prev) => prev || defId)
    }
  }, [open, isEdit, defaultParentBlogId, dashboardSearch?.blogId, blogs])

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (currentStep !== 1) {
      onOpenChange(false)
      return
    }
    const nameClean = name.trim()
    if (!nameClean || !parentBlogId || duplicate) return
    const payload: AddPostPayload = {
      name: nameClean,
      parentBlogId,
      topicDescription: topicDescription.trim() || undefined,
      lengthInWords,
      toneOfVoice,
      pointOfView,
      language: formatLanguageCode(language),
      creativity,
      tags,
    }
    if (isEdit && existingPost && onUpdate) {
      if (regenerateAfterUpdate) {
        setConfirmRegenerateOpen(true)
        return
      }
      await onUpdate(existingPost.id, payload)
      try {
        await setOutline({ postId: existingPost.id as Id<"blogPosts">, items: outlineItems })
      } catch (err) { console.error(err) }
      try {
        await updateSettings({
          id: existingPost.id as Id<"blogPosts">,
          targetAudience: targetAudience.trim() || undefined,
          importantNotes: importantNotes.trim() || undefined,
          includeTables,
          includeBulletPoints,
          includeQuotes,
          dontUseEmDashes,
          inlineSources,
        })
      } catch (err) { console.error(err) }
      try {
        const urls = sources
          .map((s) => ({ url: s.url.trim(), title: s.title?.trim() || undefined, description: s.description?.trim() || undefined }))
          .filter((s) => !!s.url)
        await setPostSources({ postId: existingPost.id as Id<"blogPosts">, urls })
      } catch (err) { console.error(err) }
      return
    }
    let newId: string | void
    try {
      newId = await onCreate(payload)
    } catch (err) {
      console.error(err)
      toast.error("Failed to create post")
      return
    }
    if (!newId) return
    setCreatedPostId(String(newId))
    try {
      await updateSettings({
        id: newId as Id<"blogPosts">,
        targetAudience: targetAudience.trim() || undefined,
        importantNotes: importantNotes.trim() || undefined,
        includeTables,
        includeBulletPoints,
        includeQuotes,
        dontUseEmDashes,
        inlineSources,
      })
    } catch (err) { console.error(err) }
    try {
      if (outlineItems.length) {
        await setOutline({ postId: newId as Id<"blogPosts">, items: outlineItems })
      }
    } catch (err) { console.error(err) }
    try {
      for (const s of sources) {
        const url = s.url.trim()
        if (!url) continue
        await createSource({ entityType: "post", entityId: newId as Id<"blogPosts">, url, title: s.title?.trim() || undefined, description: s.description?.trim() || undefined })
      }
    } catch (err) { console.error(err) }
    setCurrentStep(2)
    try {
      await triggerGeneration({ postId: newId as Id<"blogPosts"> })
    } catch (err) { console.error(err) }
  }

  React.useEffect(() => {
    if (!createdPostId || !postDoc) return
    const status = postDoc?.generationStatus
    if (status === "done") {
      setCurrentStep(3)
    }
  }, [createdPostId, postDoc])

  return (
    <ModalScaffold
      open={open}
      onOpenChange={onOpenChange}
      title={isEdit ? "Edit Post" : "Add Post"}
      description={isEdit ? "Update post details." : "Create a new post under a blog."}
      onSubmit={handleSubmit}
      submitLabel={currentStep === 1 ? (isEdit ? "Update Post" : "Create Post") : "Close"}
      contentClassName={`w-full max-w-full ${showAdvanced ? 'sm:max-w-[700px] lg:max-w-[980px]' : 'sm:max-w-[350px] lg:max-w-[490px]'} overflow-hidden`}
      footerStart={currentStep === 1 ? (
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={showAdvanced} onCheckedChange={(v) => setShowAdvanced(Boolean(v))} />
          Advanced Settings
        </label>
      ) : null}
      submitDisabled={currentStep === 1 ? (!name.trim() || !parentBlogId || blogs.length === 0 || duplicate) : false}
    >
      {isEdit && regenerateAfterUpdate ? (
        <ConfirmRegenerateDialog
          open={confirmRegenerateOpen}
          onOpenChange={setConfirmRegenerateOpen}
          onConfirm={async () => {
            if (!existingPost || !onUpdate) return
            const payload: AddPostPayload = {
              name: name.trim(),
              parentBlogId,
              topicDescription: topicDescription.trim() || undefined,
              lengthInWords,
              toneOfVoice,
              pointOfView,
              language: formatLanguageCode(language),
              creativity,
              tags,
            }
            await onUpdate(existingPost.id, payload)
            try {
              await setOutline({ postId: existingPost.id as Id<"blogPosts">, items: outlineItems })
            } catch {}
            try {
              await updateSettings({
                id: existingPost.id as Id<"blogPosts">,
                targetAudience: targetAudience.trim() || undefined,
                importantNotes: importantNotes.trim() || undefined,
                includeTables,
                includeBulletPoints,
                includeQuotes,
                dontUseEmDashes,
                inlineSources,
              })
            } catch {}
            try {
              const urls = sources
                .map((s) => ({ url: s.url.trim(), title: s.title?.trim() || undefined, description: s.description?.trim() || undefined }))
                .filter((s) => !!s.url)
              await setPostSources({ postId: existingPost.id as Id<"blogPosts">, urls })
            } catch {}
            try {
              await updateContentMutation({ id: existingPost.id as Id<"blogPosts">, htmlContent: "", markdownContent: "" })
            } catch {}
            setCreatedPostId(String(existingPost.id))
            setCurrentStep(2)
            try {
              await triggerGeneration({ postId: existingPost.id as Id<"blogPosts"> })
            } catch {}
          }}
        />
      ) : null}
      <Stepper initialStep={currentStep} footerClassName="hidden" disableStepIndicators key={`step-${currentStep}`}>
        <Step>
          <div className={showAdvanced ? "grid grid-cols-1 lg:grid-cols-2 items-start gap-4 w-full" : "grid grid-cols-1 items-start gap-4 w-full"}>
            <div className="flex flex-col items-start justify-start gap-3 w-full min-w-0">
              <div className="grid gap-2 w-full min-w-0">
                <Label htmlFor="post-name">Title</Label>
                <Input id="post-name" placeholder="Getting Started" value={name} onChange={(e) => setName(e.target.value)} required />
                {duplicate ? (<div className="text-destructive text-sm">A post with this title already exists.</div>) : null}
              </div>
              <div className="grid gap-2 w-full min-w-0">
                <Label>Blog</Label>
                <Select value={parentBlogId} onValueChange={setParentBlogId} disabled={isEdit}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder={blogs.length ? "Select blog" : "No elements found"} />
                  </SelectTrigger>
                  <SelectContent>
                    {blogs.map((b) => (
                      <SelectItem key={b.id} value={b.id}>
                        {b.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2 w-full min-w-0">
                <Label htmlFor="post-topic">Description</Label>
                <ScrollTextarea id="post-topic" placeholder="Brief description" value={topicDescription} onChange={(e) => setTopicDescription(e.target.value)} />
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 w-full min-w-0">
                <LengthSelect value={lengthInWords} onChange={setLengthInWords} />
                <div className="grid gap-2">
                  <Label>Tone of Voice</Label>
                  <Select value={toneOfVoice} onValueChange={(v) => { if (isOneOf(v, toneOptions)) setToneOfVoice(v) }}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select tone" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="authoritative">Authoritative</SelectItem>
                      <SelectItem value="conversational">Conversational</SelectItem>
                      <SelectItem value="educational">Educational</SelectItem>
                      <SelectItem value="technical">Technical</SelectItem>
                      <SelectItem value="analytical">Analytical</SelectItem>
                      <SelectItem value="inspirational">Inspirational</SelectItem>
                      <SelectItem value="empathetic">Empathetic</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label>Point of View</Label>
                  <Select value={pointOfView} onValueChange={(v) => { if (isOneOf(v, povOptions)) setPointOfView(v) }}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select POV" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="second-person">Second-person</SelectItem>
                      <SelectItem value="first-person-plural">First-person plural</SelectItem>
                      <SelectItem value="third-person">Third-person</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label>Creativity (0.0 to 2.0)</Label>
                  <div className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs transition-[color,box-shadow] outline-none items-center gap-2 focus-within:border-ring focus-within:ring-ring/50 focus-within:ring-[3px]">
                    <Slider min={0} max={2} step={0.1} value={[creativity]} onValueChange={(v) => setCreativity(Number(v[0] ?? 0))} className="flex-1" />
                    <div className="text-muted-foreground text-sm w-12 text-right shrink-0">{creativity.toFixed(1)}</div>
                  </div>
                </div>
              </div>
              <div className="grid gap-2 w-full min-w-0">
                <Label htmlFor="post-language">Language</Label>
                <Combobox
                  options={languageOptions}
                  value={language}
                  onChange={setLanguage}
                  placeholder="Select language"
                  searchPlaceholder="Search language..."
                  emptyLabel="No language found."
                />
              </div>
              <div className="grid gap-2 w-full min-w-0">
                <Label>Tags</Label>
                <MultipleSelector
                  value={tags.map((t) => ({ value: t, label: t }))}
                  creatable
                  hidePlaceholderWhenSelected
                  placeholder="Add tags"
                  onChange={(opts) => setTags(opts.map((o) => o.value))}
                />
              </div>
            </div>
            {showAdvanced ? (
              <div className="grid gap-4 w-full min-w-0 self-start">
                <div className="grid gap-2 w-full min-w-0">
                  <Label htmlFor="post-target">Target Audience</Label>
                  <Input id="post-target" placeholder="e.g., New hires, SMB marketers" value={targetAudience} onChange={(e) => setTargetAudience(e.target.value)} />
                </div>
                <div className="grid gap-2 w-full min-w-0">
                  <Label>Include Options</Label>
                  <IncludeOptionsEditor
                    entityType="post"
                    value={{ includeTables, includeBulletPoints, includeQuotes, dontUseEmDashes, inlineSources }}
                    onChange={(next) => {
                      setIncludeTables(next.includeTables)
                      setIncludeBulletPoints(next.includeBulletPoints)
                      setIncludeQuotes(next.includeQuotes)
                      setDontUseEmDashes(next.dontUseEmDashes)
                      setInlineSources(Boolean(next.inlineSources))
                    }}
                  />
                </div>
                <div className="grid gap-2 w-full min-w-0">
                  <Label htmlFor="post-notes">Important Notes</Label>
                  <ScrollTextarea id="post-notes" value={importantNotes} onChange={(e) => setImportantNotes(e.target.value)} placeholder="Constraints, must-include points" />
                </div>
                <div className="grid gap-3 w-full min-w-0">
                  <PostOutliner value={outlineItems} onChange={setOutlineItems} />
                </div>
                <div className="grid gap-3 w-full min-w-0">
                  <Label>Sources</Label>
                  <SourcesEditor entityType="post" value={sources} onChange={setSources} />
                </div>
              </div>
            ) : null}
          </div>
        </Step>
        <Step>
          <div className="grid gap-4">
            <PostGenerationProgress status={postDoc?.generationStatus} />
          </div>
        </Step>
        <Step>
          <div className="grid gap-4">
            <Label>Generated Output</Label>
            <ScrollArea className="max-h-80 rounded-md border border-input bg-transparent shadow-xs">
              <div className="p-3 text-sm whitespace-pre-wrap">
                {postDoc?.aiOutputContent || ""}
              </div>
            </ScrollArea>
          </div>
        </Step>
      </Stepper>
    </ModalScaffold>
  )
}

function ConfirmRegenerateDialog({ open, onOpenChange, onConfirm }: { open: boolean; onOpenChange: (open: boolean) => void; onConfirm: () => Promise<void> | void }) {
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Regenerate Post"
      description="Regenerating overwrites generated HTML & Markdown and overwrites existing AI output. Continue?"
      confirmLabel="Regenerate"
      onConfirm={onConfirm}
    />
  )
}
