import { createFileRoute } from "@tanstack/react-router"
import { DashboardPageWrapper } from "~/components/dashboard/base"
import { requireAuth } from "~/server/auth"
import { ChartAreaInteractive } from "~/components/chart-area-interactive"
import { DataTable } from "~/components/data-table"
import { SectionCards } from "~/components/section-cards"
import { useQuery } from "convex/react"
import { api } from "convex/_generated/api"
import { ScrollArea } from "~/components/ui/scroll-area"

export const Route = createFileRoute("/dashboard/overview")({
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
    await requireAuth()
  },
  component: Page,
})

function Page() {
  const companies = useQuery(api.companies.list, {}) || []
  const projects = useQuery(api.projects.list, {}) || []
  const blogs = useQuery(api.blogs.list, {}) || []
  const posts = useQuery(api.blogPosts.list, {}) || []

  const getCreatedAt = (ts?: number, fallback?: number) => (typeof ts === "number" ? ts : (fallback ?? 0))

  const tableRows = ((): Array<{
    id: string
    type: "company" | "project" | "blog" | "post"
    name: string
    parent?: string
    createdAt: number
    status?: string
  }> => {
    const byId = (id: string) => id

    // Companies: honor filter scope
    const companyRows = companies.map((c) => ({
      id: byId(`company:${c._id}`),
      type: "company" as const,
      name: c.name,
      parent: undefined,
      createdAt: getCreatedAt(c.createdAt, c._creationTime),
    }))

    const projectRows = projects.map((p) => ({
      id: byId(`project:${p._id}`),
      type: "project" as const,
      name: p.title,
      parent: companies.find((c) => c._id === p.companyId)?.name,
      createdAt: getCreatedAt(p.createdAt, p._creationTime),
    }))

    const blogRows = blogs.map((b) => {
      const proj = projects.find((p) => p._id === b.projectId)
      const compName = proj ? companies.find((c) => c._id === proj.companyId)?.name : undefined
      return {
        id: byId(`blog:${b._id}`),
        type: "blog" as const,
        name: b.title,
        parent: proj ? `${compName ?? ""} › ${proj?.title ?? ""}`.trim() : undefined,
        createdAt: getCreatedAt(b.createdAt, b._creationTime),
      }
    })

    const postRows = posts.map((post) => {
      const blog = blogs.find((b) => b._id === post.blogId)
      const proj = blog ? projects.find((p) => p._id === blog.projectId) : null
      const compName = proj ? companies.find((c) => c._id === proj.companyId)?.name : undefined
      return {
        id: byId(`post:${post._id}`),
        type: "post" as const,
        name: post.title,
        parent: proj ? `${compName ?? ""} › ${proj?.title ?? ""} › ${blog?.title ?? ""}`.trim() : undefined,
        createdAt: getCreatedAt(post.createdAt, post._creationTime),
        status: post.publicationStatus ?? post.generationStatus,
      }
    })

    const rows = [...companyRows, ...projectRows, ...blogRows, ...postRows]
    rows.sort((a, b) => b.createdAt - a.createdAt)
    return rows
  })()

  // Summary stats for section cards (aligned with unified filtering)
  const stats = {
    companies: companies.length,
    projects: projects.length,
    blogs: blogs.length,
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

  for (const c of companies) add(toDay(getCreatedAt(c.createdAt, c._creationTime)), "companies")
  for (const p of projects) add(toDay(getCreatedAt(p.createdAt, p._creationTime)), "projects")
  for (const b of blogs) add(toDay(getCreatedAt(b.createdAt, b._creationTime)), "blogs")
  for (const post of posts) add(toDay(getCreatedAt(post.createdAt, post._creationTime)), "posts")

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

  return (
    <DashboardPageWrapper>
      <ScrollArea className="flex-1 min-h-0 w-full">
        <div className="flex flex-1 flex-col">
          <div className="@container/main flex flex-1 flex-col gap-2">
            <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">

              <SectionCards stats={stats} companies={companies} projects={projects} blogs={blogs} posts={posts} />
              <div className="px-4 lg:px-6">
                <ChartAreaInteractive activity={activityData} />
              </div>
              <DataTable data={tableRows} companies={companies} projects={projects} blogs={blogs} posts={posts} />
            </div>
          </div>
        </div>
      </ScrollArea>
    </DashboardPageWrapper>
  )
}
