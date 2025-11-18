import { AppSidebar } from "~/components/app-sidebar"
import {
    SidebarInset,
    SidebarProvider,
} from "~/components/ui/sidebar"
import { DashboardHeader } from "~/components/dashboard/header"
import { convexQuery } from "@convex-dev/react-query"
import { useSuspenseQuery } from "@tanstack/react-query"
import { api } from "convex/_generated/api"
import { Alert, AlertTitle, AlertDescription } from "~/components/ui/alert"
import AlertCircle from "~icons/lucide/alert-circle"
import { useNavigate, useRouterState, useSearch } from "@tanstack/react-router"
import { Button } from "../ui/button"

export function DashboardPageWrapper({ children }: { children: React.ReactNode }) {
    const dashboardSearch = useSearch({ from: "/dashboard" })
    const navigate = useNavigate({ from: "/dashboard" })
    const { location } = useRouterState()
    const { data: projects } = useSuspenseQuery(convexQuery(api.projects.list, {}))
    const { data: companies } = useSuspenseQuery(convexQuery(api.companies.list, {}))
    const { data: blogs } = useSuspenseQuery(convexQuery(api.blogs.list, {}))
    const { data: posts } = useSuspenseQuery(convexQuery(api.blogPosts.list, {}))
    const selectedProjectId = dashboardSearch.projectId
    const selectedProject = projects.find((p) => p._id === selectedProjectId) || null

    return (
        <SidebarProvider>
            <AppSidebar />
            <SidebarInset className="min-h-0 overflow-hidden">
                <DashboardHeader companies={companies} projects={projects} blogs={blogs} posts={posts} />

                <div className="px-4 pb-4 flex flex-col flex-1 min-h-0 overflow-hidden gap-2">
                    {selectedProjectId && !selectedProject && (
                        <Alert variant="destructive" className="mb-2 w-full h-fit">
                            <AlertCircle />
                            <AlertTitle>Project not found</AlertTitle>
                            <AlertDescription>
                                <div className="flex items-center justify-between w-full gap-3">
                                    <span>Selected project does not exist.</span>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() =>
                                            navigate({
                                                to: location.pathname,
                                                replace: true,
                                                search: (prev) => ({ ...prev, projectId: undefined }),
                                            })
                                        }
                                    >
                                        Clear selection
                                    </Button>
                                </div>
                            </AlertDescription>
                        </Alert>
                    )}

                    {children}
                </div>
            </SidebarInset>
        </SidebarProvider>
    )
}
