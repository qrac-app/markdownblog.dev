import { useEditorSelection } from './hooks/useEditorSelection'
import { useQuery, useMutation } from 'convex/react'
import { api } from '../../../../convex/_generated/api'
import type { Id } from '../../../../convex/_generated/dataModel'
import { useDebouncedValue } from '~/hooks/use-debounced-value'
import { useState, useEffect, useRef } from 'react'
import { toast } from 'sonner'
import { getErrorMessage } from '~/lib/utils'
import { TiptapEditor } from './tiptap-blog-post-editor'

export function BlogPostViewer() {
  const { search, clearPostSelection } = useEditorSelection()
  const selectedPostId = search.postId
  const allPosts = useQuery(api.blogPosts.list, {}) ?? []
  
  // Track which post we're EDITING (not just selected)
  const [activePostId, setActivePostId] = useState<Id<'blogPosts'> | undefined>(
    selectedPostId as Id<'blogPosts'> | undefined
  )
  const activePost = activePostId ? allPosts.find((p) => p._id === activePostId) : undefined
  
  // Editor content state
  const [draft, setDraft] = useState<string>('')
  const [markdownDraft, setMarkdownDraft] = useState<string>('')
  
  // Track the post ID that this draft belongs to
  const draftOwnerRef = useRef<Id<'blogPosts'> | undefined>(activePostId)
  const lastAiRef = useRef<string>('')
  const [isInitialized, setIsInitialized] = useState(false)
  
  const debounced = useDebouncedValue(draft, 500)
  const debouncedMarkdown = useDebouncedValue(markdownDraft, 500)
  const updateContent = useMutation(api.blogPosts.updateContent)
  const [isSwitching, setIsSwitching] = useState(false)
  const lastServerHtmlRef = useRef<string>('')
  const lastServerMdRef = useRef<string>('')
  const lastSavedByViewerTsRef = useRef<number>(0)
  const lastSeenServerUpdatedAtRef = useRef<number>(0)

  // Initialize draft from active post on mount or when activePost loads
  useEffect(() => {
    if (!activePostId || !activePost) {
      setDraft('')
      setMarkdownDraft('')
      draftOwnerRef.current = undefined
      setIsInitialized(false)
      return
    }
    
    // Only initialize once when the post loads, not on every render
    if (!isInitialized) {
      const initialHtml = (activePost.htmlContent ?? '').trim()
      const aiMarkdown = (activePost.aiOutputContent ?? '').trim()
      setDraft(initialHtml || aiMarkdown || '')
      setMarkdownDraft(activePost.markdownContent ?? '')
      draftOwnerRef.current = activePostId
      setIsInitialized(true)
    }
  }, [activePostId, activePost, isInitialized])

  // Handle switching posts
  useEffect(() => {
    if (selectedPostId === activePostId) return
    
    let cancelled = false
    
    ;(async () => {
      setIsSwitching(true)
      setIsInitialized(false)
      
      try {
        // Step 1: Save current draft to its owner BEFORE switching
        if (draftOwnerRef.current && activePost) {
          const currentHtml = draft
          const currentMd = markdownDraft ?? ''
          const serverHtml = activePost.htmlContent ?? ''
          const serverMd = activePost.markdownContent ?? ''

          if (currentHtml !== serverHtml || currentMd !== serverMd) {
            await updateContent({
              id: draftOwnerRef.current,
              htmlContent: currentHtml,
              markdownContent: currentMd
            })
            lastSavedByViewerTsRef.current = Date.now()
          }
        }
        
        if (cancelled) return
        
        // Step 2: Switch active post
        const newPostId = selectedPostId as Id<'blogPosts'> | undefined
        setActivePostId(newPostId)
        draftOwnerRef.current = newPostId
        
        // Step 3: Load new post's content
        if (newPostId) {
          const newPost = allPosts.find((p) => p._id === newPostId)
          if (newPost) {
            const initialHtml = (newPost.htmlContent ?? '').trim()
            const aiMarkdown = (newPost.aiOutputContent ?? '').trim()
            setDraft(initialHtml || aiMarkdown || '')
            setMarkdownDraft(newPost.markdownContent ?? '')
          }
        } else {
          setDraft('')
          setMarkdownDraft('')
        }
      } catch (err) {
        if (cancelled) return
        console.error('Failed to save post during switch:', err)
        const message = getErrorMessage(err)
        toast.error('Failed to save post', { description: message })
      } finally {
        if (!cancelled) setIsSwitching(false)
      }
    })()
    
    return () => {
      cancelled = true
    }
  }, [selectedPostId, activePostId]) // ONLY depend on IDs, not draft content

  // Auto-save debounced changes to the OWNER of the current draft
  useEffect(() => {
    if (!draftOwnerRef.current || isSwitching) return
    
    const ownerPost = allPosts.find((p) => p._id === draftOwnerRef.current)
    if (!ownerPost) return
    if ((ownerPost.updatedAt ?? 0) > lastSavedByViewerTsRef.current) return
    
    // Check if debounced values have caught up with current draft
    if (debounced !== draft || debouncedMarkdown !== markdownDraft) return
    
    // Check if there are actually changes to save
    if (
      debounced === (ownerPost.htmlContent ?? '') &&
      debouncedMarkdown === (ownerPost.markdownContent ?? '')
    ) {
      return
    }
    
    let cancelled = false
    
    ;(async () => {
      try {
        await updateContent({
          id: draftOwnerRef.current!,
          htmlContent: debounced,
          markdownContent: debouncedMarkdown ?? '',
        })
        lastSavedByViewerTsRef.current = Date.now()
        lastServerHtmlRef.current = debounced
        lastServerMdRef.current = debouncedMarkdown ?? ''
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
  }, [debounced, debouncedMarkdown, isSwitching, allPosts, updateContent])

  useEffect(() => {
    if (!activePostId || !activePost) return
    const serverHtml = activePost.htmlContent ?? ''
    const serverMd = activePost.markdownContent ?? ''
    const changed = serverHtml !== lastServerHtmlRef.current || serverMd !== lastServerMdRef.current
    const safe = !isSwitching && draftOwnerRef.current === activePostId && draft === lastServerHtmlRef.current && (markdownDraft ?? '') === lastServerMdRef.current
    lastServerHtmlRef.current = serverHtml
    lastServerMdRef.current = serverMd
    const externalUpdate = (activePost.updatedAt ?? 0) > lastSavedByViewerTsRef.current
    if ((changed && safe) || externalUpdate) {
      const ai = (activePost.aiOutputContent ?? '').trim()
      setDraft((serverHtml || ai || '').trim())
      setMarkdownDraft((serverMd || ai || '').trim())
      lastSavedByViewerTsRef.current = activePost.updatedAt ?? Date.now()
    }
    lastSeenServerUpdatedAtRef.current = activePost.updatedAt ?? 0
  }, [activePostId, activePost, activePost?.htmlContent, activePost?.markdownContent, activePost?.updatedAt, isSwitching, draft, markdownDraft])

  useEffect(() => {
    if (!activePostId || !activePost) return
    const ai = (activePost.aiOutputContent ?? '').trim()
    if (!ai) return
    const prevAi = lastAiRef.current
    if (activePost.generationStatus === 'done') {
      if (ai !== prevAi && (draft.trim() === '' || draft === prevAi)) {
        setDraft(ai)
        setMarkdownDraft(ai)
      }
      lastAiRef.current = ai
    }
  }, [activePostId, activePost, activePost?.aiOutputContent, activePost?.generationStatus, draft])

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
        fileBaseName={(activePost.slug || activePost.title).toLowerCase()}
        fileDateTs={activePost.updatedAt}
      />
    </div>
  )
}
