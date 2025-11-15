import * as React from "react"
import IconPlus from "~icons/tabler/plus"

import { Button } from "~/components/ui/button"
import {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "~/components/ui/card"
import { AddCompanyModal, type AddCompanyPayload } from "~/components/modals/addCompanyModal"
import { AddProjectModal, type AddProjectPayload } from "~/components/modals/addProjectModal"
import { AddBlogModal, type AddBlogPayload } from "~/components/modals/addBlogModal"
import { AddPostModal, type AddPostPayload } from "~/components/modals/addPostModal"
import { useMutation, useQuery } from "convex/react"
import { api } from "../../convex/_generated/api"
import { toast } from "sonner"
import CountUp from "~/components/count-up"
import { useNavigate, useRouterState } from "@tanstack/react-router"
import { getErrorMessage } from "~/lib/utils"

type StatsProps = {
  stats: {
    companies: number
    projects: number
    blogs: number
    posts: number
  }
}

export function SectionCards({ stats }: StatsProps) {
  const [newType, setNewType] = React.useState<"company" | "project" | "blog" | "post" | null>(null)
  const [newModalOpen, setNewModalOpen] = React.useState(false)

  const companiesQuery = useQuery(api.companies.list, {}) || []
  const projectsQuery = useQuery(api.projects.list, {}) || []
  const blogsQuery = useQuery(api.blogs.list, {}) || []
  const postsQuery = useQuery(api.blogPosts.list, {}) || []

  const createCompany = useMutation(api.companies.create)
  const createProject = useMutation(api.projects.create)
  const createBlog = useMutation(api.blogs.create)
  const createPost = useMutation(api.blogPosts.create)
  const setPostKeywords = useMutation(api.blogPosts.setKeywords)
  const setCompanyPreferences = useMutation(api.companyPreferences.set)
  const setProjectKeywords = useMutation(api.projectKeywords.set)
  const setBlogKeywords = useMutation(api.blogKeywords.set)
  const setBlogGuidelines = useMutation(api.blogGuidelines.set)
  const createSource = useMutation(api.sources.create)
  const navigate = useNavigate({ from: "/dashboard" })
  const { location } = useRouterState()

  function openCreateModal(type: "company" | "project" | "blog" | "post") {
    setNewType(type)
    setNewModalOpen(true)
  }

  async function createNewItem(
    type: "company" | "project" | "blog" | "post",
    payload: AddCompanyPayload | AddProjectPayload | AddBlogPayload | AddPostPayload,
  ): Promise<boolean> {
    try {
      if (type === "company") {
        const { name, description, website, preferences, sources } = payload as AddCompanyPayload
        const newCompanyId = await createCompany({ name, description, website })
        if (preferences) {
          await setCompanyPreferences({ companyId: newCompanyId, ...preferences })
        }
        if (sources && sources.length) {
          for (const s of sources) {
            const urlStr = s.url?.trim()
            if (!urlStr) continue
            await createSource({ entityType: "company", entityId: newCompanyId, url: urlStr, title: s.title?.trim() || undefined, description: s.description?.trim() || undefined })
          }
        }
        navigate({
          to: location.pathname,
          replace: true,
          search: (prev) => ({
            ...prev,
            companyId: newCompanyId,
            projectId: undefined,
          }),
        })
        toast.success("Company created")
        return true
      } else if (type === "project") {
        const { name, parentCompanyId, description, url, keywords, sources } = payload as AddProjectPayload
        const companyDoc = companiesQuery.find((c) => String(c._id) === String(parentCompanyId))
        if (!companyDoc) throw new Error("Company not found")
        const newProjectId = await createProject({ companyId: companyDoc._id, title: name, description, url })
        if (keywords && keywords.length) {
          await setProjectKeywords({ projectId: newProjectId, keywords })
        }
        if (sources && sources.length) {
          for (const s of sources) {
            const urlStr = s.url?.trim()
            if (!urlStr) continue
            await createSource({ entityType: "project", entityId: newProjectId, url: urlStr, title: s.title?.trim() || undefined, description: s.description?.trim() || undefined })
          }
        }
        navigate({
          to: location.pathname,
          replace: true,
          search: (prev) => ({
            ...prev,
            companyId: parentCompanyId,
            projectId: newProjectId,
          }),
        })
        toast.success("Project created")
        return true
      } else if (type === "blog") {
        const { name, parentProjectId, description, keywords, guidelines, sources } = payload as AddBlogPayload
        const projectDoc = projectsQuery.find((p) => String(p._id) === String(parentProjectId))
        if (!projectDoc) throw new Error("Project not found")
        const blogId = await createBlog({ projectId: projectDoc._id, title: name, description })
        if (keywords && keywords.length) {
          await setBlogKeywords({ blogId, keywords })
        }
        if (guidelines && guidelines.length) {
          const items = guidelines.map((g, idx) => ({ guidelineType: g.guidelineType, content: g.content, order: idx + 1 }))
          await setBlogGuidelines({ blogId, items })
        }
        if (sources && sources.length) {
          for (const s of sources) {
            const urlStr = s.url?.trim()
            if (!urlStr) continue
            await createSource({ entityType: "blog", entityId: blogId, url: urlStr, title: s.title?.trim() || undefined, description: s.description?.trim() || undefined })
          }
        }
        navigate({
          to: location.pathname,
          replace: true,
          search: (prev) => ({
            ...prev,
            projectId: parentProjectId,
          }),
        })
        toast.success("Blog created")
        return true
      } else if (type === "post") {
        const { name, parentBlogId, topicDescription, lengthInWords, toneOfVoice, pointOfView, language, creativity, tags } = payload as AddPostPayload
        const blogDoc = blogsQuery.find((b) => String(b._id) === String(parentBlogId))
        if (!blogDoc) throw new Error("Blog not found")
        const newPostId = await createPost({ blogId: blogDoc._id, title: name, topicDescription, lengthInWords, toneOfVoice, pointOfView, language, creativity })
        if (tags && tags.length) {
          await setPostKeywords({ postId: newPostId, keywords: tags })
        }
        const blog = blogsQuery.find((b) => String(b._id) === String(parentBlogId))
        const parentProjectId = blog?.projectId
        if (parentProjectId) {
          navigate({
            to: location.pathname,
            replace: true,
            search: (prev) => ({
              ...prev,
              projectId: parentProjectId,
            }),
          })
        }
        toast.success("Post created")
        return true
      }
    } catch (err: unknown) {
      console.error(err)
      toast.error(getErrorMessage(err) || "Failed to create")
      return false
    }
    return false
  }

  return (
    <div className="*:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card dark:*:data-[slot=card]:bg-card grid grid-cols-1 gap-4 px-4 *:data-[slot=card]:bg-linear-to-t *:data-[slot=card]:shadow-xs lg:px-6 @xl/main:grid-cols-2 @5xl/main:grid-cols-4">
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Total Companies</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            <CountUp to={stats.companies} />
          </CardTitle>
          <CardAction>
            <Button variant="outline" onClick={() => openCreateModal("company")}>
              <IconPlus />
              Add Company
            </Button>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            Companies
          </div>
          <div className="text-muted-foreground">
            Companies you own or are a member of
          </div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Total Projects</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            <CountUp to={stats.projects} />
          </CardTitle>
          <CardAction>
            <Button variant="outline" onClick={() => openCreateModal("project")}>
              <IconPlus />
              Add Project
            </Button>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            Projects
          </div>
          <div className="text-muted-foreground">
            Projects you can access
          </div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Total Blogs</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            <CountUp to={stats.blogs} />
          </CardTitle>
          <CardAction>
            <Button variant="outline" onClick={() => openCreateModal("blog")}>
              <IconPlus />
              Add Blog
            </Button>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            Blogs
          </div>
          <div className="text-muted-foreground">Blogs across your projects</div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Total Blog Posts</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            <CountUp to={stats.posts} />
          </CardTitle>
          <CardAction>
            <Button variant="outline" onClick={() => openCreateModal("post")}>
              <IconPlus />
              Add Post
            </Button>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1.5 text-sm">
          <div className="line-clamp-1 flex gap-2 font-medium">
            Posts
          </div>
          <div className="text-muted-foreground">Total generated and draft blog posts</div>
        </CardFooter>
      </Card>
      {newType === "company" && (
        <AddCompanyModal
          open={newModalOpen}
          onOpenChange={setNewModalOpen}
        existingCompanies={companiesQuery.map((c) => ({ id: c._id, name: c.name }))}
        onCreate={async ({ name, description, website }) => {
          if (await createNewItem("company", { name, description, website })) {
            setNewModalOpen(false)
          }
        }}
      />
      )}
      {newType === "project" && (
        <AddProjectModal
          open={newModalOpen}
          onOpenChange={setNewModalOpen}
          companies={companiesQuery.map((c) => ({ id: c._id, name: c.name }))}
          existingProjects={projectsQuery.map((p) => ({ id: p._id, title: p.title, companyId: p.companyId }))}
          onCreate={async ({ name, parentCompanyId, description, url }) => {
            if (await createNewItem("project", { name, parentCompanyId, description, url })) {
              setNewModalOpen(false)
            }
          }}
        />
      )}
      {newType === "blog" && (
        <AddBlogModal
          open={newModalOpen}
          onOpenChange={setNewModalOpen}
          projects={projectsQuery.map((p) => ({ id: p._id, name: p.title }))}
          existingBlogs={blogsQuery.map((b) => ({ id: b._id, title: b.title, projectId: b.projectId }))}
          onCreate={async ({ name, parentProjectId, description }) => {
            if (await createNewItem("blog", { name, parentProjectId, description })) {
              setNewModalOpen(false)
            }
          }}
        />
      )}
      {newType === "post" && (
        <AddPostModal
          open={newModalOpen}
          onOpenChange={setNewModalOpen}
          blogs={blogsQuery.map((b) => ({ id: b._id, name: b.title }))}
          existingPosts={postsQuery.map((p) => ({ id: p._id, title: p.title, blogId: p.blogId }))}
          onCreate={async (payload) => {
            const { name, parentBlogId, topicDescription, lengthInWords, toneOfVoice, pointOfView, language, creativity } = payload as AddPostPayload
            const blogDoc = blogsQuery.find((b) => String(b._id) === String(parentBlogId))
            if (!blogDoc) throw new Error("Blog not found")
            const newPostId = await createPost({ blogId: blogDoc._id, title: name, topicDescription, lengthInWords, toneOfVoice, pointOfView, language, creativity })
            const blog = blogsQuery.find((b) => String(b._id) === String(parentBlogId))
            const parentProjectId = blog?.projectId
            if (parentProjectId) {
              navigate({
                to: location.pathname,
                replace: true,
                search: (prev) => ({
                  ...prev,
                  projectId: parentProjectId,
                }),
              })
            }
            toast.success("Post created")
            return String(newPostId)
          }}
        />
      )}
    </div>
  )
}
