import { createFileRoute, redirect } from "@tanstack/react-router"
import { DashboardPageWrapper } from "~/components/dashboard/base"
import { fetchAuth } from "~/server/auth"
import { ChartAreaInteractive } from "~/components/chart-area-interactive"
import { DataTable } from "~/components/data-table"
import { SectionCards } from "~/components/section-cards"
import { useSearch } from "@tanstack/react-router"
import { useSuspenseQuery } from "@tanstack/react-query"
import { convexQuery } from "@convex-dev/react-query"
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
  const dashboardSearch = useSearch({ from: "/dashboard" })
  const selectedProjectId = dashboardSearch.projectId
  const selectedCompanyId = dashboardSearch.companyId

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
