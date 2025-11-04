import { createFileRoute, redirect } from "@tanstack/react-router"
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
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "~/components/ui/sidebar"
import { useState } from "react"
import { fetchAuth } from "~/server/auth"

export const Route = createFileRoute("/dashboard")({
  beforeLoad: async () => {
    const { userId } = await fetchAuth()
    if (!userId) {
      throw redirect({ to: "/sign-in" })
    }
  },
  component: Page,
})

function Page() {
  const { data: projects } = useSuspenseQuery(
    convexQuery(api.projects.list, {})
  )
  const createProject = useMutation(api.projects.create)

  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [url, setUrl] = useState("")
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
    let normalizedUrl: string | undefined = undefined
    const candidate = url.trim()
    if (candidate) {
      try {
        const parsed = new URL(candidate)
        normalizedUrl = parsed.toString()
      } catch {
        setError("URL must be a valid URL")
        return
      }
    }
    setSubmitting(true)
    try {
      await createProject({
        title: trimmedTitle,
        description: description.trim() || undefined,
        url: normalizedUrl,
      })
      setTitle("")
      setDescription("")
      setUrl("")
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
                  <BreadcrumbPage>Projects</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </header>
        <div className="flex flex-1 flex-col gap-6 p-4 pt-0">
          <section className="rounded-xl border p-4">
            <h2 className="text-lg font-semibold">Add Project</h2>
            <form onSubmit={handleCreate} className="mt-3 grid gap-3 md:grid-cols-3">
              <div className="flex flex-col gap-1">
                <Label htmlFor="title">Title</Label>
                <Input
                  id="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="My Website"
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
              <div className="flex flex-col gap-1">
                <Label htmlFor="url">Website URL</Label>
                <Input
                  id="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://example.com"
                  type="url"
                />
              </div>
              <div className="md:col-span-3 flex items-center gap-3">
                <Button type="submit" disabled={submitting}>
                  {submitting ? "Creating..." : "Create project"}
                </Button>
                {error && <p className="text-destructive text-sm">{error}</p>}
              </div>
            </form>
          </section>

          <section className="rounded-xl border p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Your Projects</h2>
              <p className="text-muted-foreground text-sm">
                {new Intl.NumberFormat(undefined).format(projects.length)} total
              </p>
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {projects.map((project) => (
                <div key={project._id} className="rounded-lg border p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-medium">{project.title}</h3>
                    <span className="text-xs text-muted-foreground">
                      {new Intl.DateTimeFormat(undefined, {
                        year: "numeric",
                        month: "short",
                        day: "2-digit",
                      }).format(project.createdAt)}
                    </span>
                  </div>
                  {project.description && (
                    <p className="mt-2 text-sm text-muted-foreground">
                      {project.description}
                    </p>
                  )}
                  {project.url && (
                    <a
                      href={project.url}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-2 inline-block text-sm text-primary underline"
                    >
                      {project.url}
                    </a>
                  )}
                </div>
              ))}
              {projects.length === 0 && (
                <p className="text-muted-foreground">No projects yet.</p>
              )}
            </div>
          </section>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
