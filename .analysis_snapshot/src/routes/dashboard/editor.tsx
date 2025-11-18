import { createFileRoute, useSearch } from "@tanstack/react-router"
import { DashboardPageWrapper } from "~/components/dashboard/base"
import { requireAuth } from "~/server/auth"
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from "~/components/ui/resizable"
import * as React from "react"
const EditorOverviewLazy = React.lazy(() =>
  import("~/components/dashboard/editor").then((m) => ({ default: m.EditorOverview }))
)
const BlogPostViewerLazy = React.lazy(() =>
  import("~/components/dashboard/editor/tiptap-blog-post-editor").then((m) => ({ default: m.BlogPostViewer }))
)
import { ScrollArea } from "~/components/ui/scroll-area"

type SearchParams = {
  companyId?: string
  projectId?: string
  blogId?: string
  postId?: string
}

export const Route = createFileRoute("/dashboard/editor")({
  beforeLoad: async () => {
    await requireAuth()
  },
  validateSearch: (search: Partial<SearchParams>): SearchParams => ({
    companyId: search.companyId,
    projectId: search.projectId,
    blogId: search.blogId,
    postId: search.postId,
  }),
  component: Page,
})

function Page() {
  const { postId } = useSearch({ from: "/dashboard/editor" }) as SearchParams
  const hasSelection = Boolean(postId)

  return (
    <DashboardPageWrapper>
      <div className="flex flex-1 flex-col border-t border-border min-h-0">
        <div className="flex flex-1 min-h-0 overflow-hidden">
          <ResizablePanelGroup direction="horizontal" className="min-h-0">
            <ResizablePanel defaultSize={hasSelection ? 33 : 100} minSize={20}>
              <ScrollArea className="h-full w-full">
                <React.Suspense fallback={<div className="p-4">Loading editor…</div>}>
                  <EditorOverviewLazy />
                </React.Suspense>
              </ScrollArea>
            </ResizablePanel>
            <ResizableHandle withHandle />
            <ResizablePanel defaultSize={hasSelection ? 67 : 0} minSize={hasSelection ? 35 : 0}>
              <React.Suspense fallback={<div className="p-4">Loading post…</div>}>
                <BlogPostViewerLazy />
              </React.Suspense>
            </ResizablePanel>
          </ResizablePanelGroup>
        </div>
      </div>
    </DashboardPageWrapper>
  )
}
