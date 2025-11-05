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
import { AddCompanyModal } from "~/components/modals/addCompanyModal"
import { AddProjectModal } from "~/components/modals/addProjectModal"
import { AddBlogModal } from "~/components/modals/addBlogModal"
import { AddPostModal } from "~/components/modals/addPostModal"
import { useMutation, useQuery } from "convex/react"
import { api } from "../../convex/_generated/api"
import { toast } from "sonner"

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

  function openCreateModal(type: "company" | "project" | "blog" | "post") {
    setNewType(type)
    setNewModalOpen(true)
  }

  async function createNewItem(type: "company" | "project" | "blog" | "post", payload: any) {
    try {
      if (type === "company") {
        const { name, description, domain, website } = payload as { name: string; description?: string; domain?: string; website?: string }
        await createCompany({ name, description, domain, website })
        toast.success("Company created")
      } else if (type === "project") {
        const { name, parentCompanyId, description, url } = payload as { name: string; parentCompanyId: string; description?: string; url?: string }
        await createProject({ companyId: parentCompanyId as any, title: name, description, url })
        toast.success("Project created")
      } else if (type === "blog") {
        const { name, parentProjectId, description } = payload as { name: string; parentProjectId: string; description?: string }
        await createBlog({ projectId: parentProjectId as any, title: name, description })
        toast.success("Blog created")
      } else if (type === "post") {
        const { name, parentBlogId, topicDescription, lengthInWords, toneOfVoice, pointOfView, language, creativity } = payload as any
        await createPost({
          blogId: parentBlogId as any,
          title: name,
          topicDescription,
          lengthInWords,
          toneOfVoice,
          pointOfView,
          language,
          creativity,
        })
        toast.success("Post created")
      }
    } catch (err: any) {
      console.error(err)
      toast.error(err?.message || "Failed to create")
    }
  }

  return (
    <div className="*:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card dark:*:data-[slot=card]:bg-card grid grid-cols-1 gap-4 px-4 *:data-[slot=card]:bg-linear-to-t *:data-[slot=card]:shadow-xs lg:px-6 @xl/main:grid-cols-2 @5xl/main:grid-cols-4">
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Total Companies</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {new Intl.NumberFormat(undefined).format(stats.companies)}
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
            Companies you own or are a member of
          </div>
          <div className="text-muted-foreground">
            Company-level scope
          </div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Total Projects</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {new Intl.NumberFormat(undefined).format(stats.projects)}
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
            Projects you can access
          </div>
          <div className="text-muted-foreground">
            Project-level scope
          </div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Total Blogs</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {new Intl.NumberFormat(undefined).format(stats.blogs)}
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
            Blogs across your projects
          </div>
          <div className="text-muted-foreground">Engagement exceed targets</div>
        </CardFooter>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Total Blog Posts</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {new Intl.NumberFormat(undefined).format(stats.posts)}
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
            Total generated and draft posts
          </div>
          <div className="text-muted-foreground">Meets growth projections</div>
        </CardFooter>
      </Card>
      {newType === "company" && (
        <AddCompanyModal
          open={newModalOpen}
          onOpenChange={setNewModalOpen}
          existingCompanies={companiesQuery.map((c: any) => ({ id: c._id, name: c.name }))}
          onCreate={({ name, description, domain, website }) => {
            createNewItem("company", { name, description, domain, website })
            setNewModalOpen(false)
          }}
        />
      )}
      {newType === "project" && (
        <AddProjectModal
          open={newModalOpen}
          onOpenChange={setNewModalOpen}
          companies={companiesQuery.map((c: any) => ({ id: c._id, name: c.name }))}
          existingProjects={projectsQuery.map((p: any) => ({ id: p._id, title: p.title }))}
          onCreate={({ name, parentCompanyId, description, url }) => {
            createNewItem("project", { name, parentCompanyId, description, url })
            setNewModalOpen(false)
          }}
        />
      )}
      {newType === "blog" && (
        <AddBlogModal
          open={newModalOpen}
          onOpenChange={setNewModalOpen}
          projects={projectsQuery.map((p: any) => ({ id: p._id, name: p.title }))}
          existingBlogs={blogsQuery.map((b: any) => ({ id: b._id, title: b.title }))}
          onCreate={({ name, parentProjectId, description }) => {
            createNewItem("blog", { name, parentProjectId, description })
            setNewModalOpen(false)
          }}
        />
      )}
      {newType === "post" && (
        <AddPostModal
          open={newModalOpen}
          onOpenChange={setNewModalOpen}
          blogs={blogsQuery.map((b: any) => ({ id: b._id, name: b.title }))}
          existingPosts={postsQuery.map((p: any) => ({ id: p._id, title: p.title, blogId: p.blogId }))}
          onCreate={(payload) => {
            createNewItem("post", payload)
            setNewModalOpen(false)
          }}
        />
      )}
    </div>
  )
}
