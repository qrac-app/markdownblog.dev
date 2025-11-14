import { useEditorSelection } from './hooks/useEditorSelection'
import { useQuery, useMutation } from 'convex/react'
import { api } from '../../../../convex/_generated/api'
import type { Id } from '../../../../convex/_generated/dataModel'
import { useDebouncedValue } from '~/hooks/use-debounced-value'
import { useState, useEffect } from 'react'
import { toast } from 'sonner'
import { getErrorMessage } from '~/lib/utils'
import { TiptapEditor } from './tiptap-blog-post-editor'

export function BlogPostViewer() {
  const { search, clearPostSelection } = useEditorSelection()
  const selectedPostId = search.postId
  const allPosts = useQuery(api.blogPosts.list, {}) ?? []
  const [activePostId, setActivePostId] = useState<Id<'blogPosts'> | undefined>(selectedPostId as Id<'blogPosts'> | undefined)
  const activePost = activePostId ? allPosts.find((p) => p._id === activePostId) : undefined
  const [draft, setDraft] = useState<string>(activePost?.htmlContent ?? '')
  const [markdownDraft, setMarkdownDraft] = useState<string>(activePost?.markdownContent ?? '')
  const debounced = useDebouncedValue(draft, 500)
  const debouncedMarkdown = useDebouncedValue(markdownDraft, 500)
  const updateContent = useMutation(api.blogPosts.updateContent)
  const [isSwitching, setIsSwitching] = useState(false)

  useEffect(() => {
    if (!activePostId) {
      setDraft('')
      setMarkdownDraft('')
      return
    }
    if (!activePost) return
    const incoming = activePost.htmlContent ?? ''
    if (incoming !== draft) {
      setDraft(incoming)
    }
    const incomingMd = activePost.markdownContent ?? ''
    if (incomingMd !== markdownDraft) {
      setMarkdownDraft(incomingMd)
    }
  }, [activePostId, activePost?.htmlContent, activePost?.markdownContent])

  useEffect(() => {
    if (!activePostId || !activePost) return
    if (isSwitching) return
    if (debounced !== draft || debouncedMarkdown !== markdownDraft) return
    if (debounced === (activePost.htmlContent ?? '') && debouncedMarkdown === (activePost.markdownContent ?? '')) return
    let cancelled = false
    ;(async () => {
      try {
        await updateContent({
          id: activePostId,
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
  }, [debounced, debouncedMarkdown, draft, markdownDraft, activePostId, activePost, updateContent, isSwitching])

  useEffect(() => {
    if (selectedPostId === activePostId) return
    let cancelled = false
    ;(async () => {
      if (activePostId && activePost) {
        const currentHtml = draft
        const currentMd = markdownDraft ?? ''
        const serverHtml = activePost.htmlContent ?? ''
        const serverMd = activePost.markdownContent ?? ''
        if (currentHtml !== serverHtml || currentMd !== serverMd) {
          setIsSwitching(true)
          try {
            await updateContent({ id: activePostId, htmlContent: currentHtml, markdownContent: currentMd })
          } catch (err) {
            if (cancelled) return
            console.error('Failed to save post:', err)
            const message = getErrorMessage(err)
            toast.error('Failed to save post', { description: message })
          } finally {
            if (!cancelled) setIsSwitching(false)
          }
        }
      }
      if (!cancelled) setActivePostId(selectedPostId as Id<'blogPosts'> | undefined)
    })()
    return () => {
      cancelled = true
    }
  }, [selectedPostId, activePostId, activePost, draft, markdownDraft, updateContent])

  if (!selectedPostId) {
    return (
      <div className="flex h-full w-full items-center justify-center text-muted-foreground">
        Select a blog post to view
      </div>
    )
  }

  if (!activePostId || !activePost) {
    return (
      <div className="flex h-full w-full items-center justify-center text-muted-foreground">
        Loading post...
      </div>
    )
  }

  return (
    <div className="flex h-full w-full flex-col">
      <TiptapEditor
        key={activePostId}
        content={draft}
        id={activePostId}
        onChange={setDraft}
        onMarkdownChange={setMarkdownDraft}
        onClose={clearPostSelection}
      />
    </div>
  )
}
