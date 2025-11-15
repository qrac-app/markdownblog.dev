import * as React from "react"
import { useSearch } from "@tanstack/react-router"
import { Label } from "~/components/ui/label"
import { Input } from "~/components/ui/input"
import { Textarea } from "~/components/ui/textarea"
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
import PostGenerationProgress from "~/components/posts/PostGenerationProgress"
import { useQuery, useAction, useMutation } from "convex/react"
import { api } from "../../../convex/_generated/api"
import type { Id } from "convex/_generated/dataModel"
import { Button } from "~/components/ui/button"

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
}

export function AddPostModal({ open, onOpenChange, blogs, onCreate, existingPosts = [], existingPost, onUpdate, defaultParentBlogId }: AddPostModalProps) {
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
  const [currentStep, setCurrentStep] = React.useState<number>(1)
  const [createdPostId, setCreatedPostId] = React.useState<string | null>(null)
  const triggerGeneration = useAction(api.generation.generatePostDraft)
  const updateSettings = useMutation(api.blogPosts.updateSettings)
  const createSource = useMutation(api.sources.create)
  const postDoc = useQuery(api.blogPosts.get, createdPostId ? { id: createdPostId as Id<"blogPosts"> } : "skip")
  const dashboardSearch = useSearch({ from: "/dashboard" })
  const toneOptions = ["authoritative", "conversational", "educational", "technical", "analytical", "inspirational", "empathetic"] as const
  const povOptions = ["second-person", "first-person-plural", "third-person"] as const
  const isOneOf = <T extends readonly string[]>(val: string, options: T): val is T[number] =>
    (options as readonly string[]).includes(val)
  const isEdit = !!existingPost
  const languageOptions = React.useMemo<ComboboxOption[]>(() => {
    return Object.entries(languageCodes).map(([code, name]) => ({ value: code, label: name }))
  }, [])
  const lengthOptions = React.useMemo(() => (
    [
      { label: "Quick-read (about 4 min)", value: 1000 },
      { label: "Standard (about 8 min)", value: 2000 },
      { label: "In-depth (about 12 min)", value: 3000 },
      { label: "Comprehensive (about 16 min)", value: 4000 },
      { label: "Deep-dive (about 20 min)", value: 5000 },
    ]
  ), [])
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
      await onUpdate(existingPost.id, payload)
      onOpenChange(false)
      return
    }
    const newId = await onCreate(payload)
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
    } catch {}
    try {
      for (const s of sources) {
        const url = s.url.trim()
        if (!url) continue
        await createSource({ entityType: "post", entityId: newId as Id<"blogPosts">, url, title: s.title?.trim() || undefined, description: s.description?.trim() || undefined })
      }
    } catch {}
    setCurrentStep(2)
    try {
      await triggerGeneration({ postId: newId as Id<"blogPosts"> })
    } catch { }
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
      submitDisabled={currentStep === 1 ? (!name.trim() || !parentBlogId || blogs.length === 0 || duplicate) : false}
    >
      <Stepper initialStep={currentStep} footerClassName="hidden" disableStepIndicators key={`step-${currentStep}`}>
        <Step>
          <div className="flex flex-col gap-3">
            <div className="grid gap-2">
              <Label htmlFor="post-name">Title</Label>
              <Input
                id="post-name"
                placeholder="Getting Started"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            {duplicate ? (
              <div className="text-destructive text-sm">A post with this title already exists.</div>
            ) : null}
            <div className="grid gap-2">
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
            <div className="grid gap-2">
              <Label htmlFor="post-topic">Topic Description</Label>
              <ScrollArea className="max-h-48 rounded-md border border-input bg-transparent shadow-xs transition-[color,box-shadow] outline-none focus-within:border-ring focus-within:ring-ring/50 focus-within:ring-[3px]">
                <Textarea
                  id="post-topic"
                  placeholder="Optional brief description"
                  value={topicDescription}
                  onChange={(e) => setTopicDescription(e.target.value)}
                  className="border-none shadow-none focus-visible:ring-0 focus-visible:outline-0"
                />
              </ScrollArea>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="grid gap-2">
                <Label>Length</Label>
                <Select value={`${lengthInWords}`} onValueChange={(v) => setLengthInWords(Number(v))}>
                  <SelectTrigger className="w-full max-w-full overflow-hidden">
                    <SelectValue placeholder="Select length" className="block truncate text-ellipsis overflow-hidden" />
                  </SelectTrigger>
                  <SelectContent>
                    {lengthOptions.map((opt) => (
                      <SelectItem key={opt.value} value={`${opt.value}`}>{opt.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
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
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="post-target">Target Audience</Label>
                <Input id="post-target" placeholder="e.g., New hires, SMB marketers" value={targetAudience} onChange={(e) => setTargetAudience(e.target.value)} />
              </div>
              <div className="grid gap-2">
                <Label>Include Options</Label>
                <div className="grid grid-cols-2 gap-2">
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={includeTables} onChange={(e) => setIncludeTables(e.target.checked)} />Tables</label>
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={includeBulletPoints} onChange={(e) => setIncludeBulletPoints(e.target.checked)} />Bullet points</label>
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={includeQuotes} onChange={(e) => setIncludeQuotes(e.target.checked)} />Quotes</label>
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={dontUseEmDashes} onChange={(e) => setDontUseEmDashes(e.target.checked)} />Avoid em dashes</label>
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={inlineSources} onChange={(e) => setInlineSources(e.target.checked)} />Cite sources inline</label>
                </div>
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="post-notes">Important Notes</Label>
              <ScrollArea className="max-h-48 rounded-md border border-input bg-transparent shadow-xs transition-[color,box-shadow] outline-none focus-within:border-ring focus-within:ring-ring/50 focus-within:ring-[3px]">
                <Textarea id="post-notes" placeholder="Constraints, must-include points" value={importantNotes} onChange={(e) => setImportantNotes(e.target.value)} className="border-none shadow-none focus-visible:ring-0 focus-visible:outline-0" />
              </ScrollArea>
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
            <div className="grid gap-2">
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
            <div className="grid gap-2">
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
