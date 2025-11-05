import * as React from "react"
import { Label } from "~/components/ui/label"
import { Input } from "~/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/components/ui/select"
import { ModalScaffold } from "./modalScaffold"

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
}

export function AddPostModal({ open, onOpenChange, blogs, onCreate, existingPosts = [] }: AddPostModalProps) {
  const [name, setName] = React.useState("")
  const [parentBlogId, setParentBlogId] = React.useState<string>("")
  const [topicDescription, setTopicDescription] = React.useState("")
  const [lengthInWords, setLengthInWords] = React.useState<number>(800)
  const [toneOfVoice, setToneOfVoice] = React.useState<"professional" | "casual" | "technical">("professional")
  const [pointOfView, setPointOfView] = React.useState<"first-person" | "third-person">("third-person")
  const [language, setLanguage] = React.useState("en")
  const [creativity, setCreativity] = React.useState<"low" | "medium" | "high">("medium")
  const duplicate = React.useMemo(() => {
    const n = name.trim().toLowerCase()
    if (!n || !parentBlogId) return false
    return existingPosts.some((p) => (p.title.trim().toLowerCase() === n))
  }, [name, parentBlogId, existingPosts])

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!name.trim() || !parentBlogId || duplicate) return
    onCreate({
      name: name.trim(),
      parentBlogId,
      topicDescription: topicDescription.trim() || undefined,
      lengthInWords,
      toneOfVoice,
      pointOfView,
      language,
      creativity,
    })
    setName("")
    setParentBlogId("")
    setTopicDescription("")
    setLengthInWords(800)
    setToneOfVoice("professional")
    setPointOfView("third-person")
    setLanguage("en")
    setCreativity("medium")
  }

  return (
    <ModalScaffold
      open={open}
      onOpenChange={onOpenChange}
      title="Add Post"
      description="Create a new post under a blog."
      onSubmit={handleSubmit}
      submitLabel="Create Post"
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
        <Select value={parentBlogId} onValueChange={setParentBlogId}>
          <SelectTrigger>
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
          <Select value={toneOfVoice} onValueChange={(v) => setToneOfVoice(v as any)}>
            <SelectTrigger>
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
          <Select value={pointOfView} onValueChange={(v) => setPointOfView(v as any)}>
            <SelectTrigger>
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
          <Select value={creativity} onValueChange={(v) => setCreativity(v as any)}>
            <SelectTrigger>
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
        <Input id="post-language" placeholder="en" value={language} onChange={(e) => setLanguage(e.target.value)} />
      </div>
    </ModalScaffold>
  )
}