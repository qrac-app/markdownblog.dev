import { createFileRoute, redirect, useSearch, useNavigate } from "@tanstack/react-router"
import { useSuspenseQuery } from "@tanstack/react-query"
import { convexQuery } from "@convex-dev/react-query"
import { useMutation } from "convex/react"
import { api } from "../../convex/_generated/api"
import { AppSidebar } from "~/components/app-sidebar"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "~/components/ui/breadcrumb"
import { Button } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
import { Label } from "~/components/ui/label"
import { Separator } from "~/components/ui/separator"
import { Alert, AlertTitle, AlertDescription } from "~/components/ui/alert"
import AlertCircle from "~icons/lucide/alert-circle"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "~/components/ui/sidebar"
import { useState } from "react"
import { fetchAuth } from "~/server/auth"
import { ChartAreaInteractive } from "~/components/chart-area-interactive"
import { DataTable } from "~/components/data-table"
import { SectionCards } from "~/components/section-cards"
import data from "src/app/dashboard/data.json"

export const Route = createFileRoute("/dashboard")({
  validateSearch: (search: Record<string, unknown>) => {
    return {
      projectId:
        typeof search?.projectId === 'string' && search.projectId.length > 0
          ? (search.projectId)
          : undefined,
      companyId:
        typeof search?.companyId === 'string' && search.companyId.length > 0
          ? (search.companyId)
          : undefined,
    }
  },
  beforeLoad: async () => {
    const { userId } = await fetchAuth()
    if (!userId) {
      throw redirect({ to: "/sign-in", search: { projectId: undefined } })
    }
  },
  component: Page,
})

function Page() {
  const { data: projects } = useSuspenseQuery(
    convexQuery(api.projects.list, {})
  )
  const { data: blogs } = useSuspenseQuery(
    convexQuery(api.blogs.list, {})
  )
  const createBlog = useMutation(api.blogs.create)
  const dashboardSearch = useSearch({ from: "/dashboard" })
  const navigate = useNavigate({ from: "/dashboard" })
  const selectedProjectId = dashboardSearch.projectId
  const selectedProject = projects.find((p: any) => p._id === selectedProjectId) || null

  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    const trimmedTitle = title.trim()
    if (!trimmedTitle) {
      setError("Title is required")
      return
    }
    if (!selectedProject) {
      setError("Select a project first (use the sidebar picker)")
      return
    }
    setSubmitting(true)
    try {
      await createBlog({
        projectId: selectedProject._id,
        title: trimmedTitle,
        description: description.trim() || undefined,
      })
      setTitle("")
      setDescription("")
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
          <div className="flex items-center gap-2 px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator
              orientation="vertical"
              className="mr-2 data-[orientation=vertical]:h-4"
            />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem className="hidden md:block">
                  <BreadcrumbLink href="#">Dashboard</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hidden md:block" />
                <BreadcrumbItem>
                  <BreadcrumbPage>
                    {selectedProject ? `Blogs: ${selectedProject.title}` : "Blogs"}
                  </BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </header>
        <div className="flex flex-1 flex-col gap-6 p-4 pt-0">
          {selectedProjectId && !selectedProject && (
            <Alert variant="destructive" className="mb-2">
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
          <section className="rounded-xl border p-4">
            <h2 className="text-lg font-semibold">Create Blog</h2>
            <form onSubmit={handleCreate} className="mt-3 grid gap-3 md:grid-cols-2">
              <div className="flex flex-col gap-1">
                <Label htmlFor="title">Title</Label>
                <Input
                  id="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="My First Blog"
                  required
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label htmlFor="description">Description</Label>
                <Input
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Optional description"
                />
              </div>
              <div className="md:col-span-2 flex items-center gap-3">
                <Button type="submit" disabled={submitting}>
                  {submitting ? "Creating..." : "Create blog"}
                </Button>
                {error && <p className="text-destructive text-sm">{error}</p>}
              </div>
              {projects.length === 0 && (
                <p className="md:col-span-2 text-muted-foreground text-sm">
                  No projects yet. Use "Add project" in the sidebar to create one.
                </p>
              )}
            </form>
          </section>

          <section className="rounded-xl border p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Your Blogs</h2>
              <p className="text-muted-foreground text-sm">
                {new Intl.NumberFormat(undefined).format(
                  (selectedProjectId
                    ? blogs.filter((b: any) => b.projectId === selectedProjectId)
                    : blogs
                  ).length
                )} total
              </p>
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {(selectedProjectId ? blogs.filter((b: any) => b.projectId === selectedProjectId) : blogs).map((blog: any) => (
                <div key={blog._id} className="rounded-lg border p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-medium">{blog.title}</h3>
                    <span className="text-xs text-muted-foreground">
                      {new Intl.DateTimeFormat(undefined, {
                        year: "numeric",
                        month: "short",
                        day: "2-digit",
                      }).format(blog.createdAt)}
                    </span>
                  </div>
                  {blog.description && (
                    <p className="mt-2 text-sm text-muted-foreground">
                      {blog.description}
                    </p>
                  )}
                </div>
              ))}
              {(selectedProjectId ? blogs.filter((b: any) => b.projectId === selectedProjectId).length === 0 : blogs.length === 0) && (
                <p className="text-muted-foreground">No blogs yet.</p>
              )}
            </div>
          </section>
        </div>

        <div className="flex flex-1 flex-col">
          <div className="@container/main flex flex-1 flex-col gap-2">
            <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
              <SectionCards />
              <div className="px-4 lg:px-6">
                <ChartAreaInteractive />
              </div>
              <DataTable data={data} />
            </div>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
