import { useEditorSelection } from './hooks/useEditorSelection'
import { useQuery, useMutation } from 'convex/react'
import { api } from '../../../../convex/_generated/api'
import { useDebouncedValue } from '~/hooks/use-debounced-value'
import { useState, useEffect } from 'react'
import { toast } from 'sonner'
import { getErrorMessage } from '~/lib/utils'
import { TiptapEditor } from './tiptap-blog-post-editor'

export function BlogPostViewer() {
  const { search, clearPostSelection } = useEditorSelection()
  const postId = search.postId
  const allPosts = useQuery(api.blogPosts.list, {}) ?? []
  const post = postId ? allPosts.find((p) => p._id === postId) : undefined
  const [draft, setDraft] = useState<string>(post?.htmlContent ?? '')
  const [markdownDraft, setMarkdownDraft] = useState<string>(post?.markdownContent ?? '')
  const debounced = useDebouncedValue(draft, 500)
  const debouncedMarkdown = useDebouncedValue(markdownDraft, 500)
  const updateContent = useMutation(api.blogPosts.updateContent)

  useEffect(() => {
    if (!postId) {
      setDraft('')
      return
    }
    if (!post) return
    const incoming = post.htmlContent ?? ''
    if (incoming !== draft) {
      setDraft(incoming)
    }
    const incomingMd = post.markdownContent ?? ''
    if (incomingMd !== markdownDraft) {
      setMarkdownDraft(incomingMd)
    }
  }, [postId, post?.htmlContent, post?.markdownContent])

  useEffect(() => {
    if (!post) return
    if (debounced !== draft || debouncedMarkdown !== markdownDraft) return
    if (debounced === post.htmlContent && debouncedMarkdown === post.markdownContent) return
    let cancelled = false
    ;(async () => {
      try {
        await updateContent({
          id: post._id,
          htmlContent: debounced,
          markdownContent: debouncedMarkdown ?? '',
        })
      } catch (err) {
        if (cancelled) return
        console.error('Failed to save post:', err)
        const message = getErrorMessage(err)
        toast.error('Failed to save post', { description: message })
      }
    })()

    return () => {
      cancelled = true
    }
  }, [debounced, debouncedMarkdown, draft, markdownDraft, post, updateContent])

  if (!postId) {
    return (
      <div className="flex h-full w-full items-center justify-center text-muted-foreground">
        Select a blog post to view
      </div>
    )
  }

  if (!post) {
    return (
      <div className="flex h-full w-full items-center justify-center text-muted-foreground">
        Loading post...
      </div>
    )
  }

  return (
    <div className="flex h-full w-full flex-col">
      <TiptapEditor
        key={post._id}
        content={draft}
        id={post._id}
        onChange={setDraft}
        onMarkdownChange={setMarkdownDraft}
        onClose={clearPostSelection}
      />
    </div>
  )
}
