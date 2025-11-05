import { createFileRoute, redirect } from "@tanstack/react-router"
import { DashboardPageWrapper } from "~/components/dashboard/base"
import { fetchAuth } from "~/server/auth"
import { Button } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
import { Label } from "~/components/ui/label"
import { ChartAreaInteractive } from "~/components/chart-area-interactive"
import { DataTable } from "~/components/data-table"
import { SectionCards } from "~/components/section-cards"
import { useState } from "react"
import { useSearch } from "@tanstack/react-router"
import { useSuspenseQuery } from "@tanstack/react-query"
import { convexQuery } from "@convex-dev/react-query"
import { useMutation } from "convex/react"
import { api } from "convex/_generated/api"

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
  const { data: companies } = useSuspenseQuery(
    convexQuery(api.companies.list, {})
  )
  const { data: projects } = useSuspenseQuery(
    convexQuery(api.projects.list, {})
  )
  const { data: blogs } = useSuspenseQuery(
    convexQuery(api.blogs.list, {})
  )
  const { data: posts } = useSuspenseQuery(
    convexQuery(api.blogPosts.list, {})
  )
  const createBlog = useMutation(api.blogs.create)
  const dashboardSearch = useSearch({ from: "/dashboard" })
  const selectedProjectId = dashboardSearch.projectId
  const selectedCompanyId = dashboardSearch.companyId
  const selectedProject = projects.find((p: any) => p._id === selectedProjectId) || null

  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const tableRows = ((): Array<{
    id: string
    type: "company" | "project" | "blog" | "post"
    name: string
    parent?: string
    createdAt: number
    status?: string
  }> => {
    const byId = (id: string) => id

    // Show all companies regardless of selectedCompanyId to ensure new companies are visible.
    const companyRows = companies.map((c: any) => ({
      id: byId(`company:${c._id}`),
      type: "company" as const,
      name: c.name,
      parent: undefined,
      createdAt: c.createdAt ?? c._creationTime,
    }))

    const projectRows = projects
      .filter((p: any) => !selectedCompanyId || p.companyId === selectedCompanyId)
      .filter((p: any) => !selectedProjectId || p._id === selectedProjectId)
      .map((p: any) => ({
        id: byId(`project:${p._id}`),
        type: "project" as const,
        name: p.title,
        parent: companies.find((c: any) => c._id === p.companyId)?.name,
        createdAt: p.createdAt ?? p._creationTime,
      }))

    const blogRows = blogs
      .filter((b: any) => !selectedProjectId || b.projectId === selectedProjectId)
      .map((b: any) => {
        const proj = projects.find((p: any) => p._id === b.projectId)
        const compName = proj ? companies.find((c: any) => c._id === proj.companyId)?.name : undefined
        return {
          id: byId(`blog:${b._id}`),
          type: "blog" as const,
          name: b.title,
          parent: proj ? `${compName ?? ""} › ${proj.title}`.trim() : undefined,
          createdAt: b.createdAt ?? b._creationTime,
        }
      })

    const postRows = posts
      .filter((post: any) => {
        if (!selectedProjectId && !selectedCompanyId) return true
        const blog = blogs.find((b: any) => b._id === post.blogId)
        if (!blog) return false
        const proj = projects.find((p: any) => p._id === blog.projectId)
        if (!proj) return false
        if (selectedProjectId && proj._id !== selectedProjectId) return false
        if (selectedCompanyId && proj.companyId !== selectedCompanyId) return false
        return true
      })
      .map((post: any) => {
        const blog = blogs.find((b: any) => b._id === post.blogId)
        const proj = blog ? projects.find((p: any) => p._id === blog.projectId) : null
        const compName = proj ? companies.find((c: any) => c._id === proj.companyId)?.name : undefined
        return {
          id: byId(`post:${post._id}`),
          type: "post" as const,
          name: post.title,
          parent: proj ? `${compName ?? ""} › ${proj.title} › ${blog?.title ?? ""}`.trim() : undefined,
          createdAt: post.createdAt ?? post._creationTime,
          status: post.publicationStatus ?? post.generationStatus,
        }
      })

    const rows = [...companyRows, ...projectRows, ...blogRows, ...postRows]
    rows.sort((a, b) => b.createdAt - a.createdAt)
    return rows
  })()

  // Summary stats for section cards
  const stats = {
    companies: companies.length,
    projects: selectedCompanyId
      ? projects.filter((p: any) => p.companyId === selectedCompanyId).length
      : projects.length,
    blogs: selectedProjectId
      ? blogs.filter((b: any) => b.projectId === selectedProjectId).length
      : blogs.length,
    posts: posts.length,
  }

  // Activity series for chart (counts per day for last ~120 days)
  function toDay(ts: number) {
    const d = new Date(ts)
    const y = d.getUTCFullYear()
    const m = `${d.getUTCMonth() + 1}`.padStart(2, "0")
    const day = `${d.getUTCDate()}`.padStart(2, "0")
    return `${y}-${m}-${day}`
  }

  const activityMap: Record<string, { companies: number; projects: number; blogs: number; posts: number }> = {}
  const add = (day: string, key: keyof typeof activityMap[string]) => {
    activityMap[day] ||= { companies: 0, projects: 0, blogs: 0, posts: 0 }
    activityMap[day][key]++
  }

  for (const c of companies) add(toDay(c.createdAt), "companies")
  for (const p of projects) add(toDay(p.createdAt), "projects")
  for (const b of blogs) add(toDay(b.createdAt), "blogs")
  for (const post of posts) add(toDay(post.createdAt), "posts")

  // Build a sorted list of dates and pad missing days
  const end = new Date()
  const start = new Date(end)
  start.setDate(start.getDate() - 120)
  const activityData: Array<{ date: string; companies: number; projects: number; blogs: number; posts: number }> = []
  for (let dt = new Date(start); dt <= end; dt.setDate(dt.getDate() + 1)) {
    const day = toDay(dt.getTime())
    const entry = activityMap[day] || { companies: 0, projects: 0, blogs: 0, posts: 0 }
    activityData.push({ date: day, ...entry })
  }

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
    <DashboardPageWrapper>
      <div className="flex flex-1 flex-col gap-6 p-4 pt-0">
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
            <SectionCards stats={stats} />
            <div className="px-4 lg:px-6">
              <ChartAreaInteractive activity={activityData} />
            </div>
            <DataTable data={tableRows} />
          </div>
        </div>
      </div>
    </DashboardPageWrapper>
  )
}
