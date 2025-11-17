"use client"

import PlusIcon from "~icons/lucide/plus"
import PencilIcon from "~icons/lucide/pencil"
import CheckIcon from "~icons/lucide/check"
import TrashIcon from "~icons/lucide/trash-2"
import { ActionButton } from "./actionButton"
import { useState } from "react"
import { useMutation } from "convex/react"
import { api } from "../../../../convex/_generated/api"
import type { Doc } from "../../../../convex/_generated/dataModel"
import { useEditorSelection } from "./hooks/useEditorSelection"
import { useEditorData } from "./hooks/useEditorData"
import { AddCompanyModal } from "~/components/modals/addCompanyModal"
import { AddProjectModal } from "~/components/modals/addProjectModal"
import { AddBlogModal } from "~/components/modals/addBlogModal"
import { AddPostModal } from "~/components/modals/addPostModal"
import { EditPostTabbedModal } from "~/components/modals/editPostTabbedModal"
import { ConfirmDialog } from "./confirmDialog"
import DownloadIcon from "~icons/lucide/download"
import { buildPostFileName, getHtmlForDownload, getMarkdownForDownload, downloadFile } from "~/lib/download"
import { toast } from "sonner"

export function CompanyActions({ company }: { company: Doc<"companies"> }) {
  const removeCompany = useMutation(api.companies.remove)
  const createProject = useMutation(api.projects.create)
  const updateCompany = useMutation(api.companies.update)
  const setCompanyPreferences = useMutation(api.companyPreferences.set)
  const replaceCompanySources = useMutation(api.sources.replaceCompanySources)
  const { selectProject, selectCompany, clearSelection, search } = useEditorSelection()
  const { companies, projects } = useEditorData()

  const [addProjectOpen, setAddProjectOpen] = useState(false)
  const [editCompanyOpen, setEditCompanyOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)

  const companyOption = [{ id: company._id, name: company.name }]
  const existingCompanies = companies.map((c) => ({ id: c._id, name: c.name }))
  const existingProjects = projects.map((p) => ({ id: p._id, title: p.title, companyId: p.companyId }))

  return (
    <div
      className="absolute right-2 top-1/2 -translate-y-1/2 z-10 flex items-center gap-1 opacity-0 group-hover:opacity-100"
      onClick={(e) => e.stopPropagation()}
    >
      <ActionButton title="Select company" onClick={() => selectCompany(company._id)}>
        <CheckIcon className="size-4" />
      </ActionButton>
      <ActionButton title="Add project" onClick={() => setAddProjectOpen(true)}>
        <PlusIcon className="size-4" />
      </ActionButton>
      <ActionButton title="Edit company" onClick={() => setEditCompanyOpen(true)}>
        <PencilIcon className="size-4" />
      </ActionButton>
      <ActionButton title="Delete company" onClick={() => setDeleteOpen(true)}>
        <TrashIcon className="size-4" />
      </ActionButton>

      <AddProjectModal
        open={addProjectOpen}
        onOpenChange={setAddProjectOpen}
        companies={companyOption}
        defaultParentCompanyId={company._id}
        existingProjects={existingProjects}
        onCreate={async (payload) => {
          const id = await createProject({
            companyId: company._id,
            title: payload.name,
            description: payload.description,
            url: payload.url,
          })
          selectProject(id, company._id)
        }}
      />

      <AddCompanyModal
        open={editCompanyOpen}
        onOpenChange={setEditCompanyOpen}
        existingCompanies={existingCompanies}
        existingCompany={{
          id: company._id,
          name: company.name,
          description: company.description,
          website: company.website,
        }}
        onCreate={() => { /* not used in edit */ }}
        onUpdate={async (_id, payload) => {
          await updateCompany({
            id: company._id,
            name: payload.name,
            description: payload.description,
            website: payload.website,
          })
          if (payload.preferences !== undefined) {
            await setCompanyPreferences({ companyId: company._id, ...payload.preferences })
          }
          if (payload.sources !== undefined) {
            const urls = (payload.sources || [])
              .map((s) => ({ url: s.url?.trim() || "", title: s.title?.trim() || undefined, description: s.description?.trim() || undefined }))
              .filter((s) => !!s.url)
            await replaceCompanySources({ companyId: company._id, urls })
          }
        }}
      />

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete company"
        description="This will delete the company and all projects, blogs, and posts under it."
        onConfirm={async () => {
          await removeCompany({ id: company._id })
          if (search.companyId === company._id) {
            clearSelection()
          }
          toast.success("Company deleted")
        }}
      />
    </div>
  )
}

export function ProjectActions({ project }: { project: Doc<"projects"> }) {
  const removeProject = useMutation(api.projects.remove)
  const createBlog = useMutation(api.blogs.create)
  const setBlogKeywords = useMutation(api.blogKeywords.set)
  const setBlogGuidelines = useMutation(api.blogGuidelines.set)
  const setBlogSources = useMutation(api.sources.setBlogSources)
  const updateProject = useMutation(api.projects.update)
  const { selectBlog, selectProject, clearSelection, search } = useEditorSelection()
  const { companies, projects, blogs } = useEditorData()

  const [addBlogOpen, setAddBlogOpen] = useState(false)
  const [editProjectOpen, setEditProjectOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)

  const companyOptions = companies.map((c) => ({ id: c._id, name: c.name }))
  const existingProjects = projects.map((p) => ({ id: p._id, title: p.title, companyId: p.companyId }))
  const existingBlogs = blogs.map((b) => ({ id: b._id, title: b.title, projectId: b.projectId }))

  return (
    <div
      className="absolute right-2 top-1/2 -translate-y-1/2 z-10 flex items-center gap-1 opacity-0 group-hover:opacity-100"
      onClick={(e) => e.stopPropagation()}
    >
      <ActionButton title="Select project" onClick={() => selectProject(project._id, project.companyId)}>
        <CheckIcon className="size-4" />
      </ActionButton>
      <ActionButton title="Add blog" onClick={() => setAddBlogOpen(true)}>
        <PlusIcon className="size-4" />
      </ActionButton>
      <ActionButton title="Edit project" onClick={() => setEditProjectOpen(true)}>
        <PencilIcon className="size-4" />
      </ActionButton>
      <ActionButton title="Delete project" onClick={() => setDeleteOpen(true)}>
        <TrashIcon className="size-4" />
      </ActionButton>

      <AddBlogModal
        open={addBlogOpen}
        onOpenChange={setAddBlogOpen}
        projects={[{ id: project._id, name: project.title }]}
        defaultParentProjectId={project._id}
        existingBlogs={existingBlogs}
        onCreate={async (payload) => {
          const id = await createBlog({
            projectId: project._id,
            title: payload.name,
            description: payload.description,
            url: payload.url,
          })
          if (payload.keywords && payload.keywords.length) {
            await setBlogKeywords({ blogId: id, keywords: payload.keywords })
          }
          if (payload.guidelines && payload.guidelines.length) {
            const items = payload.guidelines.map((g, idx) => ({ guidelineType: g.guidelineType, content: g.content, selectedOptions: g.selectedOptions, order: idx + 1 }))
            await setBlogGuidelines({ blogId: id, items })
          }
          if (payload.sources && payload.sources.length) {
            await setBlogSources({ blogId: id, urls: payload.sources })
          }
          selectBlog(id, project._id, project.companyId)
        }}
      />

      <AddProjectModal
        open={editProjectOpen}
        onOpenChange={setEditProjectOpen}
        companies={companyOptions}
        existingProjects={existingProjects}
        existingProject={{
          id: project._id,
          title: project.title,
          description: project.description,
          url: project.url,
          companyId: project.companyId,
        }}
        onCreate={() => { /* not used in edit */ }}
        onUpdate={async (_id, payload) => {
          await updateProject({
            id: project._id,
            title: payload.name,
            description: payload.description,
            url: payload.url,
          })
        }}
      />

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete project"
        description="This will delete the project and all blogs and posts under it."
        onConfirm={async () => {
          await removeProject({ id: project._id })
          if (search.projectId === project._id) {
            clearSelection()
          }
          toast.success("Project deleted")
        }}
      />
    </div>
  )
}

export function BlogActions({ blog }: { blog: Doc<"blogs"> }) {
  const removeBlog = useMutation(api.blogs.remove)
  const createPost = useMutation(api.blogPosts.create)
  const setPostKeywords = useMutation(api.blogPosts.setKeywords)
  const updateBlog = useMutation(api.blogs.update)
  const setBlogKeywords = useMutation(api.blogKeywords.set)
  const setBlogGuidelines = useMutation(api.blogGuidelines.set)
  const setBlogSources = useMutation(api.sources.setBlogSources)
  const { selectPost, selectBlog, clearSelection, search } = useEditorSelection()
  const { blogs, projects } = useEditorData()

  const [addPostOpen, setAddPostOpen] = useState(false)
  const [editBlogOpen, setEditBlogOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)

  const existingBlogs = blogs.map((b) => ({ id: b._id, title: b.title, projectId: b.projectId }))
  
  const parentProject = projects.find((p) => p._id === blog.projectId)

  return (
    <div
      className="absolute right-2 top-1/2 -translate-y-1/2 z-10 flex items-center gap-1 opacity-0 group-hover:opacity-100"
      onClick={(e) => e.stopPropagation()}
    >
      <ActionButton title="Select blog" onClick={() => selectBlog(blog._id, blog.projectId, parentProject?.companyId)}>
        <CheckIcon className="size-4" />
      </ActionButton>
      <ActionButton title="Add post" onClick={() => setAddPostOpen(true)}>
        <PlusIcon className="size-4" />
      </ActionButton>
      <ActionButton title="Edit blog" onClick={() => setEditBlogOpen(true)}>
        <PencilIcon className="size-4" />
      </ActionButton>
      <ActionButton title="Delete blog" onClick={() => setDeleteOpen(true)}>
        <TrashIcon className="size-4" />
      </ActionButton>

      <AddPostModal
        open={addPostOpen}
        onOpenChange={setAddPostOpen}
        blogs={[{ id: blog._id, name: blog.title }]}
        defaultParentBlogId={blog._id}
        onCreate={async (payload) => {
          const id = await createPost({
            blogId: blog._id,
            title: payload.name,
            topicDescription: payload.topicDescription,
            lengthInWords: payload.lengthInWords,
            toneOfVoice: payload.toneOfVoice,
            pointOfView: payload.pointOfView,
            language: payload.language,
            creativity: payload.creativity,
          })
          if (payload.tags !== undefined) {
            await setPostKeywords({ postId: id, keywords: payload.tags })
          }
          if (parentProject) {
            selectPost(id, blog._id, parentProject._id, parentProject.companyId)
          } else {
            selectPost(id, blog._id)
          }
          return String(id)
        }}
      />

      <AddBlogModal
        open={editBlogOpen}
        onOpenChange={setEditBlogOpen}
        projects={[{ id: blog.projectId, name: parentProject?.title || "" }]}
        existingBlogs={existingBlogs}
        existingBlog={{
          id: blog._id,
          title: blog.title,
          description: blog.description,
          url: blog.url,
          projectId: blog.projectId,
        }}
        onCreate={async () => ""}
        onUpdate={async (_id, payload) => {
          await updateBlog({
            id: blog._id,
            title: payload.name,
            description: payload.description,
            url: payload.url,
          })
          if (payload.keywords !== undefined) {
            await setBlogKeywords({ blogId: blog._id, keywords: payload.keywords })
          }
          if (payload.guidelines !== undefined) {
            const items = payload.guidelines.map((g, idx) => ({ guidelineType: g.guidelineType, content: g.content, selectedOptions: g.selectedOptions, order: idx + 1 }))
            await setBlogGuidelines({ blogId: blog._id, items })
          }
          if (payload.sources !== undefined) {
            await setBlogSources({ blogId: blog._id, urls: payload.sources })
          }
        }}
      />

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete blog"
        description="This will delete the blog and all posts under it."
        onConfirm={async () => {
          await removeBlog({ id: blog._id })
          if (search.blogId === blog._id) {
            clearSelection()
          }
          toast.success("Blog deleted")
        }}
      />
    </div>
  )
}

export function PostActions({ post }: { post: Doc<"blogPosts"> }) {
  const removePost = useMutation(api.blogPosts.remove)
  const updatePost = useMutation(api.blogPosts.update)
  const { blogs, projects } = useEditorData()
  const { selectPost, clearPostSelection, search } = useEditorSelection()
  const [editPostOpen, setEditPostOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const blogTitle = blogs.find((b) => b._id === post.blogId)?.title || ""
  const setPostKeywords = useMutation(api.blogPosts.setKeywords)

  return (
    <div
      className="absolute right-2 top-1/2 -translate-y-1/2 z-10 flex items-center gap-1 opacity-0 group-hover:opacity-100"
      onClick={(e) => e.stopPropagation()}
    >
      <ActionButton
        title="Select post"
        onClick={() => {
          const parentBlog = blogs.find((b) => b._id === post.blogId)
          const parentProject = parentBlog ? projects.find((p) => p._id === parentBlog.projectId) : undefined
          selectPost(post._id, post.blogId, parentProject?._id, parentProject?.companyId)
        }}
      >
        <CheckIcon className="size-4" />
      </ActionButton>
      <ActionButton title="Edit post" onClick={() => setEditPostOpen(true)}>
        <PencilIcon className="size-4" />
      </ActionButton>
      <ActionButton
        title="Download HTML"
        onClick={() => {
          try {
            const fileName = buildPostFileName(post, "html")
            const html = getHtmlForDownload(post)
            downloadFile(fileName, html, "text/html;charset=utf-8")
          } catch (error) {
            console.error(error)
            toast.error("Failed to generate download")
          }
        }}
      >
        <DownloadIcon className="size-4" />
      </ActionButton>
      <ActionButton
        title="Download Markdown"
        onClick={() => {
          try {
            const fileName = buildPostFileName(post, "md")
            const md = getMarkdownForDownload(post)
            downloadFile(fileName, md, "text/markdown;charset=utf-8")
          } catch (error) {
            console.error(error)
            toast.error("Failed to generate download")
          }
        }}
      >
        <DownloadIcon className="size-4" />
      </ActionButton>
      <ActionButton title="Delete post" onClick={() => setDeleteOpen(true)}>
        <TrashIcon className="size-4" />
      </ActionButton>

      <EditPostTabbedModal
        open={editPostOpen}
        onOpenChange={setEditPostOpen}
        blogs={[{ id: post.blogId, name: blogTitle }]}
        existingPost={{
          id: String(post._id),
          title: post.title,
          blogId: String(post.blogId),
          topicDescription: post.topicDescription,
          lengthInWords: post.lengthInWords,
          toneOfVoice: post.toneOfVoice,
          pointOfView: post.pointOfView,
          language: post.language,
          creativity: post.creativity,
        }}
        onUpdate={async (_id, payload) => {
          await updatePost({
            id: post._id,
            title: payload.name,
            topicDescription: payload.topicDescription,
            lengthInWords: payload.lengthInWords,
            toneOfVoice: payload.toneOfVoice,
            pointOfView: payload.pointOfView,
            language: payload.language,
            creativity: payload.creativity,
          })
          if (payload.tags !== undefined) {
            await setPostKeywords({ postId: post._id, keywords: payload.tags })
          }
        }}
      />

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete post"
        description="This will delete the post and its content."
        onConfirm={async () => {
          await removePost({ id: post._id })
          if (search.postId === post._id) {
            clearPostSelection()
          }
          toast.success("Post deleted")
        }}
      />
    </div>
  )
}
