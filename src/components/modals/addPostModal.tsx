import * as React from "react"
import { useSearch } from "@tanstack/react-router"
import { Label } from "~/components/ui/label"
import { Input } from "~/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/components/ui/select"
import { ModalScaffold } from "./modalScaffold"
import { formatLanguageCode } from "~/lib/validators"
import { submitWithEditGuard, useModalFormSync } from "./modalForm"
import { Combobox, type ComboboxOption } from "~/components/ui/combobox"
import languageCodes from "~/lib/data/language-codes.json"

export type BlogOption = { id: string; name: string }
export type AddPostPayload = {
  name: string
  parentBlogId: string
  topicDescription?: string
  lengthInWords: number
  toneOfVoice: "professional" | "casual" | "technical"
  pointOfView: "first-person" | "third-person"
  language: string
  creativity: "low" | "medium" | "high"
}

type AddPostModalProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  blogs: Array<BlogOption>
  onCreate: (payload: AddPostPayload) => void
  existingPosts?: Array<{ id: string; title: string; blogId?: string }>
  existingPost?: {
    id: string
    title: string
    blogId: string
    topicDescription?: string
    lengthInWords: number
    toneOfVoice: "professional" | "casual" | "technical"
    pointOfView: "first-person" | "third-person"
    language: string
    creativity: "low" | "medium" | "high"
  }
  onUpdate?: (id: string, payload: AddPostPayload) => void
  defaultParentBlogId?: string
}

export function AddPostModal({ open, onOpenChange, blogs, onCreate, existingPosts = [], existingPost, onUpdate, defaultParentBlogId }: AddPostModalProps) {
  const [name, setName] = React.useState("")
  const [parentBlogId, setParentBlogId] = React.useState<string>("")
  const [topicDescription, setTopicDescription] = React.useState("")
  const [lengthInWords, setLengthInWords] = React.useState<number>(800)
  const [toneOfVoice, setToneOfVoice] = React.useState<"professional" | "casual" | "technical">("professional")
  const [pointOfView, setPointOfView] = React.useState<"first-person" | "third-person">("third-person")
  const [language, setLanguage] = React.useState("en")
  const [creativity, setCreativity] = React.useState<"low" | "medium" | "high">("medium")
  const dashboardSearch = useSearch({ from: "/dashboard" })
  const toneOptions = ["professional", "casual", "technical"] as const
  const povOptions = ["first-person", "third-person"] as const
  const creativityOptions = ["low", "medium", "high"] as const
  const isOneOf = <T extends readonly string[]>(val: string, options: T): val is T[number] =>
    (options as readonly string[]).includes(val)
  const isEdit = !!existingPost
  const languageOptions = React.useMemo<ComboboxOption[]>(() => {
    return Object.entries(languageCodes).map(([code, name]) => ({ value: code, label: name }))
  }, [])
  const resetForm = () => {
    setName("")
    setParentBlogId("")
    setTopicDescription("")
    setLengthInWords(800)
    setToneOfVoice("professional")
    setPointOfView("third-person")
    setLanguage("en")
    setCreativity("medium")
  }
  useModalFormSync(open, existingPost, (p) => {
    setName(p.title || "")
    setParentBlogId(p.blogId || "")
    setTopicDescription(p.topicDescription || "")
    setLengthInWords(p.lengthInWords || 800)
    setToneOfVoice(p.toneOfVoice)
    setPointOfView(p.pointOfView)
    setLanguage(p.language || "en")
    setCreativity(p.creativity)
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

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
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
    }
    submitWithEditGuard({
      isEdit,
      existingId: existingPost?.id,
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
      title={isEdit ? "Edit Post" : "Add Post"}
      description={isEdit ? "Update post details." : "Create a new post under a blog."}
      onSubmit={handleSubmit}
      submitLabel={isEdit ? "Update Post" : "Create Post"}
      submitDisabled={!name.trim() || !parentBlogId || blogs.length === 0 || duplicate}
    >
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
        <Input id="post-topic" placeholder="Optional brief description" value={topicDescription} onChange={(e) => setTopicDescription(e.target.value)} />
      </div>
      <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="post-length">Length (words)</Label>
          <Input id="post-length" type="number" min={200} max={5000} value={lengthInWords} onChange={(e) => setLengthInWords(Number(e.target.value))} />
        </div>
        <div className="grid gap-2">
          <Label>Tone of Voice</Label>
          <Select value={toneOfVoice} onValueChange={(v) => { if (isOneOf(v, toneOptions)) setToneOfVoice(v) } }>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select tone" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="professional">Professional</SelectItem>
              <SelectItem value="casual">Casual</SelectItem>
              <SelectItem value="technical">Technical</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-2">
          <Label>Point of View</Label>
          <Select value={pointOfView} onValueChange={(v) => { if (isOneOf(v, povOptions)) setPointOfView(v) } }>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select POV" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="first-person">First-person</SelectItem>
              <SelectItem value="third-person">Third-person</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-2">
          <Label>Creativity</Label>
          <Select value={creativity} onValueChange={(v) => { if (isOneOf(v, creativityOptions)) setCreativity(v) } }>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select creativity" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="low">Low</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="high">High</SelectItem>
            </SelectContent>
          </Select>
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
    </ModalScaffold>
  )
}
