import * as React from "react"
import { Label } from "~/components/ui/label"
import { Input } from "~/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/components/ui/select"
import { ModalScaffold } from "./modalScaffold"

export type BlogOption = { id: string; name: string }
export type AddPostPayload = { name: string; parentBlog: string }

type AddPostModalProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  blogs: Array<BlogOption>
  onCreate: (payload: AddPostPayload) => void
}

export function AddPostModal({ open, onOpenChange, blogs, onCreate }: AddPostModalProps) {
  const [name, setName] = React.useState("")
  const [parentBlog, setParentBlog] = React.useState<string>("")

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!name.trim() || !parentBlog) return
    onCreate({ name: name.trim(), parentBlog })
    setName("")
    setParentBlog("")
  }

  return (
    <ModalScaffold
      open={open}
      onOpenChange={onOpenChange}
      title="Add Post"
      description="Create a new post under a blog."
      onSubmit={handleSubmit}
      submitLabel="Create Post"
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
      <div className="grid gap-2">
        <Label>Blog</Label>
        <Select value={parentBlog} onValueChange={setParentBlog}>
          <SelectTrigger>
            <SelectValue placeholder="Select blog" />
          </SelectTrigger>
          <SelectContent>
            {blogs.map((b) => (
              <SelectItem key={b.id} value={b.name}>
                {b.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </ModalScaffold>
  )
}