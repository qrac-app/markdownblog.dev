import { createFileRoute, redirect } from "@tanstack/react-router"
import { DashboardPageWrapper } from "~/components/dashboard/base"
import { fetchAuth } from "~/server/auth"
import { ChartAreaInteractive } from "~/components/chart-area-interactive"
import { DataTable } from "~/components/data-table"
import { SectionCards } from "~/components/section-cards"
import { useSearch } from "@tanstack/react-router"
import { useQuery } from "convex/react"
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
  const companies = useQuery(api.companies.list, {}) || []
  const projects = useQuery(api.projects.list, {}) || []
  const blogs = useQuery(api.blogs.list, {}) || []
  const posts = useQuery(api.blogPosts.list, {}) || []
  const dashboardSearch = useSearch({ from: "/dashboard" })
  const selectedProjectId = dashboardSearch.projectId
  const selectedCompanyId = dashboardSearch.companyId

  // Validate selections against current data; treat invalid ids as undefined
  const validCompanyId = selectedCompanyId && companies.some((c: any) => c._id === selectedCompanyId)
    ? selectedCompanyId
    : undefined
  const validProjectId = selectedProjectId && projects.some((p: any) => p._id === selectedProjectId)
    ? selectedProjectId
    : undefined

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
      .filter((p: any) => !validCompanyId || p.companyId === validCompanyId)
      .filter((p: any) => !validProjectId || p._id === validProjectId)
      .map((p: any) => ({
        id: byId(`project:${p._id}`),
        type: "project" as const,
        name: p.title,
        parent: companies.find((c: any) => c._id === p.companyId)?.name,
        createdAt: p.createdAt ?? p._creationTime,
      }))

    const blogRows = blogs
      .filter((b: any) => !validProjectId || b.projectId === validProjectId)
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
        if (!validProjectId && !validCompanyId) return true
        const blog = blogs.find((b: any) => b._id === post.blogId)
        if (!blog) return false
        const proj = projects.find((p: any) => p._id === blog.projectId)
        if (!proj) return false
        if (validProjectId && proj._id !== validProjectId) return false
        if (validCompanyId && proj.companyId !== validCompanyId) return false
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
    projects: validCompanyId
      ? projects.filter((p: any) => p.companyId === validCompanyId).length
      : projects.length,
    blogs: validProjectId
      ? blogs.filter((b: any) => b.projectId === validProjectId).length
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

  for (const c of companies) add(toDay(c.createdAt ?? c._creationTime), "companies")
  for (const p of projects) add(toDay(p.createdAt ?? p._creationTime), "projects")
  for (const b of blogs) add(toDay(b.createdAt ?? b._creationTime), "blogs")
  for (const post of posts) add(toDay(post.createdAt ?? post._creationTime), "posts")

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
