import { createFileRoute, useSearch } from "@tanstack/react-router"
import { DashboardPageWrapper } from "~/components/dashboard/base"
import { requireAuth } from "~/server/auth"
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from "~/components/ui/resizable"
import { GeneratorOverview } from "~/components/dashboard/generator"
import { BlogPostViewer } from "~/components/dashboard/generator/tiptap-blog-post-editor"
import { ScrollArea } from "~/components/ui/scroll-area"

type SearchParams = {
  companyId?: string
  projectId?: string
  blogId?: string
  postId?: string
}

export const Route = createFileRoute("/dashboard/generator")({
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
  const { postId } = useSearch({ from: "/dashboard/generator" }) as SearchParams
  const hasSelection = Boolean(postId)

  return (
    <DashboardPageWrapper>
      <div className="flex flex-1 flex-col border-t border-border min-h-0">
        <div className="flex flex-1 min-h-0 overflow-hidden">
          <ResizablePanelGroup direction="horizontal" className="min-h-0">
            <ResizablePanel defaultSize={hasSelection ? 33 : 100} minSize={20}>
              <ScrollArea className="h-full w-full">
                <GeneratorOverview />
              </ScrollArea>
            </ResizablePanel>
            <ResizableHandle withHandle />
            <ResizablePanel defaultSize={hasSelection ? 67 : 0} minSize={hasSelection ? 75 : 0}>
              <BlogPostViewer />
            </ResizablePanel>
          </ResizablePanelGroup>
        </div>
      </div>
    </DashboardPageWrapper>
  )
}
