"use client"

import * as React from "react"
import RefreshCcwIcon from "~icons/lucide/refresh-ccw"
import FileTextIcon from "~icons/lucide/file-text"
import { ModalScaffold } from "./modalScaffold"
import { Label } from "~/components/ui/label"
import { Input } from "~/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/components/ui/select"
import ScrollTextarea from "~/components/forms/scrollTextarea"
import LengthSelect from "~/components/forms/lengthSelect"
import { Checkbox } from "~/components/ui/checkbox"
import IncludeOptionsEditor from "~/components/forms/includeOptionsEditor"
import MultipleSelector from "~/components/multiple-selector"
import { Combobox, type ComboboxOption } from "~/components/ui/combobox"
import languageCodes from "~/lib/data/language-codes.json"
import PostOutliner, { type OutlineItem } from "~/components/forms/PostOutliner"
import SourcesEditor from "~/components/forms/sourcesEditor"
import { Slider } from "~/components/ui/slider"
import Stepper, { Step } from "~/components/Stepper"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "~/components/ui/tabs"
import { useQuery, useAction, useMutation } from "convex/react"
import { api } from "../../../convex/_generated/api"
import type { Id } from "../../../convex/_generated/dataModel"
import { TiptapEditor } from "../dashboard/editor/tiptap-blog-post-editor"
import { toast } from "sonner"
import { getErrorMessage } from "~/lib/utils"
import { useSearch } from "@tanstack/react-router"
import { ConfirmDialog } from "../dashboard/editor/confirmDialog"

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

type ExistingPost = {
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

type EditPostTabbedModalProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  blogs: Array<BlogOption>
  existingPost: ExistingPost
  onUpdate: (id: string, payload: AddPostPayload) => Promise<void> | void
}

export function EditPostTabbedModal({ open, onOpenChange, blogs, existingPost, onUpdate }: EditPostTabbedModalProps) {
  const [activeTab, setActiveTab] = React.useState<"regenerate" | "content">("content")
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
  const [showAdvanced, setShowAdvanced] = React.useState(false)
  const [currentStep, setCurrentStep] = React.useState<number>(1)
  const [html, setHtml] = React.useState<string>("")
  const [markdown, setMarkdown] = React.useState<string>("")
  const [createdPostId, setCreatedPostId] = React.useState<string | null>(null)
  const [confirmRegenerateOpen, setConfirmRegenerateOpen] = React.useState(false)
  const [hydratedAdvanced, setHydratedAdvanced] = React.useState(false)
  const originalAdvancedRef = React.useRef<{
    targetAudience?: string
    importantNotes?: string
    includeTables?: boolean
    includeBulletPoints?: boolean
    includeQuotes?: boolean
    dontUseEmDashes?: boolean
    inlineSources?: boolean
  } | null>(null)

  const triggerGeneration = useAction(api.generation.generatePostDraft)
  const updateSettings = useMutation(api.blogPosts.updateSettings)
  const setPostSources = useMutation(api.sources.replacePostSources)
  const setOutline = useMutation(api.postOutlineItems.setAll)
  const setPostKeywords = useMutation(api.blogPosts.setKeywords)
  const updateContent = useMutation(api.blogPosts.updateContent)
  const postDoc = useQuery(api.blogPosts.get, createdPostId ? { id: createdPostId as Id<"blogPosts"> } : "skip")
  void useSearch({ from: "/dashboard" })

  const toneOptions = ["authoritative", "conversational", "educational", "technical", "analytical", "inspirational", "empathetic"] as const
  const povOptions = ["second-person", "first-person-plural", "third-person"] as const
  const isOneOf = <T extends readonly string[]>(val: string, options: T): val is T[number] => (options as readonly string[]).includes(val)
  const languageOptions = React.useMemo<ComboboxOption[]>(() => Object.entries(languageCodes).map(([code, n]) => ({ value: code, label: n })), [])

  React.useEffect(() => {
    if (!open) return
    setActiveTab("content")
    setName(existingPost.title || "")
    setParentBlogId(existingPost.blogId || "")
    setTopicDescription(existingPost.topicDescription || "")
    setLengthInWords(existingPost.lengthInWords || 1000)
    setToneOfVoice(existingPost.toneOfVoice)
    setPointOfView(existingPost.pointOfView)
    setLanguage(existingPost.language || "en")
    setCreativity(existingPost.creativity)
    setTags(existingPost.tags || [])
    setShowAdvanced(false)
    setCurrentStep(1)
    setCreatedPostId(null)
    setHydratedAdvanced(false)
    originalAdvancedRef.current = null
  }, [open, existingPost])

  const outlineQuery = useQuery(api.postOutlineItems.list, open ? { postId: existingPost.id as Id<"blogPosts"> } : "skip")
  React.useEffect(() => {
    if (!outlineQuery) return
    const next = outlineQuery.map((o) => ({ heading: o.heading, level: o.level }))
    setOutlineItems(next)
  }, [outlineQuery])

  const postViewDoc = useQuery(api.blogPosts.get, open ? { id: existingPost.id as Id<"blogPosts"> } : "skip")
  React.useEffect(() => {
    if (!postViewDoc) return
    const initialHtml = (postViewDoc.htmlContent ?? "").trim()
    const initialMd = (postViewDoc.markdownContent ?? "").trim()
    const ai = (postViewDoc.aiOutputContent ?? "").trim()
    setHtml(initialHtml || ai || "")
    setMarkdown(initialMd || ai || "")
    if (!hydratedAdvanced) {
      const nextTarget = (postViewDoc as any).targetAudience ?? targetAudience
      const nextNotes = (postViewDoc as any).importantNotes ?? importantNotes
      const nextIncludeTables = (postViewDoc as any).includeTables ?? includeTables
      const nextIncludeBulletPoints = (postViewDoc as any).includeBulletPoints ?? includeBulletPoints
      const nextIncludeQuotes = (postViewDoc as any).includeQuotes ?? includeQuotes
      const nextDontUseEmDashes = (postViewDoc as any).dontUseEmDashes ?? dontUseEmDashes
      const nextInlineSources = (postViewDoc as any).inlineSources ?? inlineSources
      setTargetAudience(nextTarget || "")
      setImportantNotes(nextNotes || "")
      setIncludeTables(Boolean(nextIncludeTables))
      setIncludeBulletPoints(Boolean(nextIncludeBulletPoints))
      setIncludeQuotes(Boolean(nextIncludeQuotes))
      setDontUseEmDashes(Boolean(nextDontUseEmDashes))
      setInlineSources(Boolean(nextInlineSources))
      originalAdvancedRef.current = {
        targetAudience: nextTarget || "",
        importantNotes: nextNotes || "",
        includeTables: Boolean(nextIncludeTables),
        includeBulletPoints: Boolean(nextIncludeBulletPoints),
        includeQuotes: Boolean(nextIncludeQuotes),
        dontUseEmDashes: Boolean(nextDontUseEmDashes),
        inlineSources: Boolean(nextInlineSources),
      }
      setHydratedAdvanced(true)
    }
  }, [postViewDoc])

  React.useEffect(() => {
    if (!createdPostId || !postDoc) return
    const status = postDoc?.generationStatus
    if (status === "done") {
      setCurrentStep(3)
    }
  }, [createdPostId, postDoc])

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (currentStep !== 1) {
      return
    }

    if (activeTab === "content") {
      try {
        await updateContent({ id: existingPost.id as Id<"blogPosts">, htmlContent: html, markdownContent: markdown })
        toast.success("Post content updated")
      } catch (err: unknown) {
        toast.error("Failed to update content", { description: getErrorMessage(err) })
      }
      return
    }
    setConfirmRegenerateOpen(true)
  }

  const submitLabel = currentStep === 1 ? (activeTab === "regenerate" ? "Update & Regenerate" : "Update Post Content") : "Close"

  return (
    <ModalScaffold
      open={open}
      onOpenChange={onOpenChange}
      title="Edit Post"
      description={currentStep === 1 ? "Change content or regenerate the post." : undefined}
      onSubmit={handleSubmit}
      submitLabel={submitLabel}
      contentClassName={`w-full max-w-full ${showAdvanced ? 'sm:max-w-[700px] lg:max-w-[980px]' : 'sm:max-w-[560px] lg:max-w-[860px]'} min-w-0 overflow-x-hidden`}
      scrollable={activeTab !== "content"}
      footerStart={currentStep === 1 ? (
        activeTab === "regenerate" ? (
          <label className="flex items-center gap-2 text-sm">
            <Checkbox checked={showAdvanced} onCheckedChange={(v) => setShowAdvanced(Boolean(v))} />
            Advanced Settings
          </label>
        ) : null
      ) : null}
      submitDisabled={currentStep === 1 ? (activeTab === "regenerate" ? (!name.trim() || !parentBlogId || blogs.length === 0) : false) : false}
    >
      <ConfirmDialog
        open={confirmRegenerateOpen}
        onOpenChange={setConfirmRegenerateOpen}
        title="Regenerate Post"
        description="Regenerating resets HTML & Markdown and overwrites AI output. Continue?"
        confirmLabel="Regenerate"
        onConfirm={async () => {
          const nameClean = name.trim()
          if (!nameClean || !parentBlogId) return
          const payload: AddPostPayload = {
            name: nameClean,
            parentBlogId,
            topicDescription: topicDescription.trim() || undefined,
            lengthInWords,
            toneOfVoice,
            pointOfView,
            language,
            creativity,
            tags,
          }
          try {
            await onUpdate(existingPost.id, payload)
            await setOutline({ postId: existingPost.id as Id<"blogPosts">, items: outlineItems })
            {
              const orig = originalAdvancedRef.current
              const settings: any = { id: existingPost.id as Id<"blogPosts"> }
              const ta = targetAudience.trim() || ""
              const inotes = importantNotes.trim() || ""
              if (!orig || ta !== (orig.targetAudience ?? "")) settings.targetAudience = ta || undefined
              if (!orig || inotes !== (orig.importantNotes ?? "")) settings.importantNotes = inotes || undefined
              if (!orig || includeTables !== Boolean(orig.includeTables)) settings.includeTables = includeTables
              if (!orig || includeBulletPoints !== Boolean(orig.includeBulletPoints)) settings.includeBulletPoints = includeBulletPoints
              if (!orig || includeQuotes !== Boolean(orig.includeQuotes)) settings.includeQuotes = includeQuotes
              if (!orig || dontUseEmDashes !== Boolean(orig.dontUseEmDashes)) settings.dontUseEmDashes = dontUseEmDashes
              if (!orig || inlineSources !== Boolean(orig.inlineSources)) settings.inlineSources = inlineSources
              const keys = Object.keys(settings)
              if (keys.length > 1) {
                await updateSettings(settings)
              }
            }
            {
              const seen = new Set<string>()
              const urls = sources
                .map((s) => ({ url: s.url.trim(), title: s.title?.trim() || undefined, description: s.description?.trim() || undefined }))
                .filter((s) => !!s.url && !seen.has(s.url) && (seen.add(s.url), true))
              if (urls.length) {
                await setPostSources({ postId: existingPost.id as Id<"blogPosts">, urls })
              }
            }
            if (tags && tags.length) {
              await setPostKeywords({ postId: existingPost.id as Id<"blogPosts">, keywords: tags })
            }
            await updateContent({ id: existingPost.id as Id<"blogPosts">, htmlContent: "", markdownContent: "" })
          } catch (err: unknown) {
            toast.error("Failed to update settings", { description: getErrorMessage(err) })
            return
          }
          setCreatedPostId(String(existingPost.id))
          setCurrentStep(2)
          try {
            await triggerGeneration({ postId: existingPost.id as Id<"blogPosts"> })
          } catch {}
        }}
      />
      {currentStep === 1 ? (
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)}>
          <TabsList className="mb-3">
            <TabsTrigger value="regenerate" className="flex items-center gap-2">
              <RefreshCcwIcon className="size-4" />
              Regenerate Post
            </TabsTrigger>
            <TabsTrigger value="content" className="flex items-center gap-2">
              <FileTextIcon className="size-4" />
              Edit Post Content
            </TabsTrigger>
          </TabsList>
          <TabsContent value="regenerate">
            <div className={showAdvanced ? "grid grid-cols-1 lg:grid-cols-2 items-start gap-4 w-full min-w-0" : "grid grid-cols-1 items-start gap-4 w-full min-w-0"}>
              <div className="flex flex-col items-start justify-start gap-3 w-full min-w-0">
                <div className="grid gap-2 w-full min-w-0">
                  <Label htmlFor="post-name">Title</Label>
                  <Input id="post-name" value={name} onChange={(e) => setName(e.target.value)} required />
                </div>
                <div className="grid gap-2 w-full min-w-0">
                  <Label>Blog</Label>
                  <Select value={parentBlogId} onValueChange={setParentBlogId} disabled>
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
                  <ScrollTextarea id="post-topic" value={topicDescription} onChange={(e) => setTopicDescription(e.target.value)} />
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
                  <Combobox options={languageOptions} value={language} onChange={setLanguage} placeholder="Select language" searchPlaceholder="Search language..." emptyLabel="No language found." />
                </div>
                <div className="grid gap-2 w-full min-w-0">
                  <Label>Tags</Label>
                  <MultipleSelector value={tags.map((t) => ({ value: t, label: t }))} creatable hidePlaceholderWhenSelected placeholder="Add tags" onChange={(opts) => setTags(opts.map((o) => o.value))} />
                </div>
              </div>
              {showAdvanced ? (
                <div className="grid gap-4 w-full min-w-0 self-start">
                  <div className="grid gap-2 w-full min-w-0">
                    <Label htmlFor="post-target">Target Audience</Label>
                    <Input id="post-target" value={targetAudience} onChange={(e) => setTargetAudience(e.target.value)} />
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
                    <ScrollTextarea id="post-notes" value={importantNotes} onChange={(e) => setImportantNotes(e.target.value)} />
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
          </TabsContent>
          <TabsContent value="content">
            <div className="grid gap-4 w-full min-w-0">
              <div className="w-full min-w-0 max-h-[65vh] overflow-y-auto border-y">
                <TiptapEditor content={html} onChange={setHtml} onMarkdownChange={setMarkdown} />
              </div>
            </div>
          </TabsContent>
        </Tabs>
      ) : (
        <Stepper initialStep={currentStep} footerClassName="hidden" disableStepIndicators key={`step-${currentStep}`}>
          <Step>
            <div />
          </Step>
          <Step>
            <div className="grid gap-4">
              <Label>Generation Progress</Label>
              <div className="text-sm">{postDoc?.generationStatus}</div>
            </div>
          </Step>
          <Step>
            <div className="grid gap-4">
              <Label>Generated Output</Label>
              <div className="p-3 text-sm whitespace-pre-wrap border rounded-md">{postDoc?.aiOutputContent || ""}</div>
            </div>
          </Step>
        </Stepper>
      )}
    </ModalScaffold>
  )
}
