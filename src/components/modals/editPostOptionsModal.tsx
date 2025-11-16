"use client"

import * as React from "react"
import RefreshCcwIcon from "~icons/lucide/refresh-ccw"
import FileTextIcon from "~icons/lucide/file-text"
import { Card, CardHeader, CardTitle, CardDescription } from "~/components/ui/card"
import { Button } from "~/components/ui/button"
import { ModalScaffold } from "./modalScaffold"
import { AddPostModal, type AddPostPayload, type BlogOption } from "./addPostModal"
import type { Id } from "../../../convex/_generated/dataModel"
import { EditPostContentModal } from "./editPostContentModal"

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

type EditPostOptionsModalProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  blogs: Array<BlogOption>
  existingPosts: Array<{ id: string; title: string; blogId?: string }>
  existingPost?: ExistingPost
  onUpdate: (id: string, payload: AddPostPayload) => Promise<void> | void
}

export function EditPostOptionsModal({ open, onOpenChange, blogs, existingPosts, existingPost, onUpdate }: EditPostOptionsModalProps) {
  const [regenerateOpen, setRegenerateOpen] = React.useState(false)
  const [contentOpen, setContentOpen] = React.useState(false)

  function openRegenerate() {
    onOpenChange(false)
    if (existingPost) setRegenerateOpen(true)
  }

  function openContent() {
    onOpenChange(false)
    if (existingPost) setContentOpen(true)
  }

  return (
    <>
      <ModalScaffold
        open={open}
        onOpenChange={onOpenChange}
        title="Edit Post"
        description="Choose how you want to edit this post."
        onSubmit={(e) => { e.preventDefault(); onOpenChange(false) }}
        submitLabel="Close"
        contentClassName="w-full sm:max-w-[600px] lg:max-w-[720px]"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Card onClick={openRegenerate} className="cursor-pointer">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <RefreshCcwIcon className="size-4" />
                Regenerate Post
              </CardTitle>
              <CardDescription>
                Update settings, then regenerate AI output. This resets HTML & Markdown.
              </CardDescription>
            </CardHeader>
          </Card>
          <Card onClick={openContent} className="cursor-pointer">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileTextIcon className="size-4" />
                Edit Post Content
              </CardTitle>
              <CardDescription>
                Open the editor to update the post body only.
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
        <div className="sr-only">
          <Button type="submit">Close</Button>
        </div>
      </ModalScaffold>

      {regenerateOpen && existingPost ? (
        <AddPostModal
          open={regenerateOpen}
          onOpenChange={setRegenerateOpen}
          blogs={blogs}
          existingPosts={existingPosts}
          existingPost={existingPost}
          onCreate={async () => ""}
          onUpdate={onUpdate}
          regenerateAfterUpdate
        />
      ) : null}

      {contentOpen && existingPost ? (
        <EditPostContentModal
          open={contentOpen}
          onOpenChange={setContentOpen}
          postId={existingPost.id as Id<"blogPosts">}
        />
      ) : null}
    </>
  )
}
