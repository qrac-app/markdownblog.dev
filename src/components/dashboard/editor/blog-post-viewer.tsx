import { useEditorSelection } from './hooks/useEditorSelection'
import { useQuery, useMutation } from 'convex/react'
import { api } from '../../../../convex/_generated/api'
import { useDebouncedValue } from '~/hooks/use-debounced-value'
import { useState, useEffect } from 'react'
import { TiptapEditor } from './tiptap-blog-post-editor'

export function BlogPostViewer() {
  const { search, clearPostSelection } = useEditorSelection()
  const postId = search.postId
  const allPosts = useQuery(api.blogPosts.list, {}) ?? []
  const post = postId ? allPosts.find((p) => p._id === postId) : undefined
  const [draft, setDraft] = useState<string>(post?.htmlContent ?? '')
  const debounced = useDebouncedValue(draft, 500)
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
  }, [postId, post?.htmlContent])

  useEffect(() => {
    if (!post) return
    if (debounced === undefined) return
    if (debounced === post.htmlContent) return
    void updateContent({ id: post._id, htmlContent: debounced, markdownContent: debounced })
  }, [debounced, post, updateContent])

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
      <TiptapEditor key={post._id} content={draft} id={post._id} onChange={setDraft} onClose={clearPostSelection} />
    </div>
  )
}
