"use client"

import * as React from "react"
import { useQuery, useMutation } from "convex/react"
import type { Id } from "../../../convex/_generated/dataModel"
import { api } from "../../../convex/_generated/api"
import { ModalScaffold } from "./modalScaffold"
import { TiptapEditor } from "../dashboard/editor/tiptap-blog-post-editor"
import { toast } from "sonner"
import { getErrorMessage } from "~/lib/utils"

type EditPostContentModalProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  postId: Id<"blogPosts">
}

export function EditPostContentModal({ open, onOpenChange, postId }: EditPostContentModalProps) {
  const post = useQuery(api.blogPosts.get, open ? { id: postId } : "skip")
  const updateContent = useMutation(api.blogPosts.updateContent)

  const [html, setHtml] = React.useState<string>("")
  const [markdown, setMarkdown] = React.useState<string>("")

  React.useEffect(() => {
    if (!post) return
    const initialHtml = (post.htmlContent ?? "").trim()
    const initialMd = (post.markdownContent ?? "").trim()
    const ai = (post.aiOutputContent ?? "").trim()
    setHtml(initialHtml || ai || "")
    setMarkdown(initialMd || ai || "")
  }, [post])

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    try {
      await updateContent({ id: postId, htmlContent: html, markdownContent: markdown })
      toast.success("Post content updated")
      onOpenChange(false)
    } catch (err: unknown) {
      console.error(err)
      toast.error("Failed to update content", { description: getErrorMessage(err) })
    }
  }

  return (
    <ModalScaffold
      open={open}
      onOpenChange={onOpenChange}
      title="Edit Post Content"
      description="Update the post body (HTML and Markdown)."
      onSubmit={handleSubmit}
      submitLabel="Update Post Content"
      contentClassName="w-full sm:max-w-[700px] lg:max-w-[980px]"
    >
      <div className="grid gap-4">
        <TiptapEditor
          content={html}
          onChange={setHtml}
          onMarkdownChange={setMarkdown}
        />
      </div>
    </ModalScaffold>
  )
}
