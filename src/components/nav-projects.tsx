"use client"

import FolderIcon from "~icons/lucide/folder"
import MoreHorizontalIcon from "~icons/lucide/more-horizontal"
import TrashIcon from "~icons/lucide/trash-2"
import ExternalLinkIcon from "~icons/lucide/external-link"
import DownloadIcon from "~icons/lucide/download"
import CheckIcon from "~icons/lucide/check"
import PencilIcon from "~icons/lucide/pencil"
import IcRoundAdd from "~icons/ic/round-add"

import { useNavigate, useRouterState, useSearch } from "@tanstack/react-router"
import { useMutation, useQuery } from "convex/react"
import { api } from "../../convex/_generated/api"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "~/components/ui/collapsible"
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "~/components/ui/sidebar"
import { useSidebar } from "~/components/ui/sidebar-context"
import React from "react"
import { AddPostModal, type AddPostPayload } from "~/components/modals/addPostModal"
import { EditPostTabbedModal } from "~/components/modals/editPostTabbedModal"
import { AddBlogModal, type AddBlogPayload } from "~/components/modals/addBlogModal"
import { AddProjectModal, type AddProjectPayload } from "~/components/modals/addProjectModal"
import { toConvexId } from "~/lib/convexIds"
import { toast } from "sonner"
import { getErrorMessage } from "~/lib/utils"
import { buildPostFileName, getHtmlForDownload, getMarkdownForDownload, downloadFile } from "~/lib/download"

export function NavProjects() {
  const { isMobile } = useSidebar()
  const removeProject = useMutation(api.projects.remove)
  const removeBlog = useMutation(api.blogs.remove)
  const removePost = useMutation(api.blogPosts.remove)
  const createPost = useMutation(api.blogPosts.create)
  const setPostKeywords = useMutation(api.blogPosts.setKeywords)
  const updatePost = useMutation(api.blogPosts.update)
  const createBlog = useMutation(api.blogs.create)
  const updateBlog = useMutation(api.blogs.update)
  const setBlogKeywords = useMutation(api.blogKeywords.set)
  const setBlogGuidelines = useMutation(api.blogGuidelines.set)
  const setBlogSources = useMutation(api.sources.setBlogSources)
  const updateProject = useMutation(api.projects.update)
  const navigate = useNavigate({ from: "/dashboard" })
  const dashboardSearch = useSearch({ from: "/dashboard" })
  const { location } = useRouterState()
  const projects = useQuery(api.projects.list, {}) || []
  const blogs = useQuery(api.blogs.list, {}) || []
  const posts = useQuery(api.blogPosts.list, {}) || []
  const companies = useQuery(api.companies.list, {}) || []


  const filtered = React.useMemo(() => {
    if (!dashboardSearch.companyId) return []
    return (projects).filter((p) => p.companyId === dashboardSearch.companyId)
  }, [projects, dashboardSearch.companyId])

  const [createPostOpen, setCreatePostOpen] = React.useState(false)
  const [createPostDefaultParentBlogId, setCreatePostDefaultParentBlogId] = React.useState<string | undefined>(dashboardSearch.blogId ? String(dashboardSearch.blogId) : undefined)
  const [editPostOpen, setEditPostOpen] = React.useState(false)
  const [editPostExisting, setEditPostExisting] = React.useState<{
    id: string
    title: string
    blogId: string
    topicDescription?: string
    lengthInWords: number
    toneOfVoice: "authoritative" | "conversational" | "educational" | "technical" | "analytical" | "inspirational" | "empathetic"
    pointOfView: "second-person" | "first-person-plural" | "third-person"
    language: string
    creativity: number
    tags?: string[]
  } | undefined>(undefined)
  const [blogModalOpen, setBlogModalOpen] = React.useState(false)
  const [blogModalExistingBlog, setBlogModalExistingBlog] = React.useState<{ id: string; title: string; description?: string; projectId: string } | undefined>(undefined)
  const [blogModalDefaultParentProjectId, setBlogModalDefaultParentProjectId] = React.useState<string | undefined>(undefined)
  const [projectModalOpen, setProjectModalOpen] = React.useState(false)
  const [projectModalExistingProject, setProjectModalExistingProject] = React.useState<{ id: string; title: string; description?: string; url?: string; companyId: string } | undefined>(undefined)
  const canCreate = !!dashboardSearch.companyId && !!dashboardSearch.projectId && !!dashboardSearch.blogId
  // Build option lists once for modals
  const existingPostsOptions = posts.map((p) => ({ id: String(p._id), title: p.title, blogId: p.blogId ? String(p.blogId) : undefined }))
  const projectsOptions = projects.map((p) => ({ id: String(p._id), name: p.title }))
  const existingBlogsOptions = blogs.map((b) => ({ id: String(b._id), title: b.title, projectId: String(b.projectId) }))
  const existingProjectsOptions = projects.map((p) => ({ id: String(p._id), title: p.title, companyId: String(p.companyId) }))
  const companiesOptions = companies.map((c) => ({ id: String(c._id), name: c.name }))

  async function handleCreatePost(payload: AddPostPayload): Promise<string> {
    try {
      const selectedBlog = blogs.find((b) => String(b._id) === payload.parentBlogId)
      if (!selectedBlog) throw new Error("Blog not found")
      const selectedProject = projects.find((p) => p._id === selectedBlog.projectId)
      if (!selectedProject) throw new Error("Project not found")

      const id = await createPost({
        blogId: toConvexId(payload.parentBlogId, blogs, "blog"),
        title: payload.name,
        topicDescription: payload.topicDescription,
        lengthInWords: payload.lengthInWords,
        toneOfVoice: payload.toneOfVoice,
        pointOfView: payload.pointOfView,
        language: payload.language,
        creativity: payload.creativity,
      })
      if (payload.tags && payload.tags.length) {
        await setPostKeywords({ postId: id, keywords: payload.tags })
      }
      navigate({
        to: location.pathname,
        replace: true,
        search: (prev) => ({
          ...prev,
          companyId: String(selectedProject.companyId),
          projectId: String(selectedProject._id),
          blogId: payload.parentBlogId,
          postId: id,
        }),
      })
      toast.success("Post created")
      return String(id)
    } catch (err: unknown) {
      console.error(err)
      toast.error(getErrorMessage(err) || "Failed to create post")
      return ""
    }
  }

  async function handleUpdatePost(id: string, payload: AddPostPayload) {
    try {
      await updatePost({
        id: toConvexId(id, posts, "post"),
        title: payload.name,
        topicDescription: payload.topicDescription,
        lengthInWords: payload.lengthInWords,
        toneOfVoice: payload.toneOfVoice,
        pointOfView: payload.pointOfView,
        language: payload.language,
        creativity: payload.creativity,
      })
      if (payload.tags) {
        await setPostKeywords({ postId: toConvexId(id, posts, "post"), keywords: payload.tags })
      }
      toast.success("Post updated")
      setEditPostOpen(false)
      setEditPostExisting(undefined)
    } catch (err: unknown) {
      console.error(err)
      toast.error(getErrorMessage(err) || "Failed to update post")
    }
  }

  async function handleCreateBlog(payload: AddBlogPayload) {
    try {
      const selectedProject = projects.find((p) => String(p._id) === payload.parentProjectId)
      if (!selectedProject) throw new Error("Project not found")
      const id = await createBlog({
        projectId: toConvexId(payload.parentProjectId, projects, "project"),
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
      navigate({
        to: location.pathname,
        replace: true,
        search: (prev) => ({
          ...prev,
          companyId: String(selectedProject.companyId),
          projectId: String(selectedProject._id),
          blogId: id,
          postId: undefined,
        }),
      })
      toast.success("Blog created")
      setBlogModalOpen(false)
      setBlogModalExistingBlog(undefined)
      setBlogModalDefaultParentProjectId(undefined)
    } catch (err: unknown) {
      console.error(err)
      toast.error(getErrorMessage(err) || "Failed to create blog")
    }
  }

  async function handleUpdateBlog(id: string, payload: AddBlogPayload) {
    try {
      await updateBlog({
        id: toConvexId(id, blogs, "blog"),
        title: payload.name,
        description: payload.description,
        url: payload.url,
      })
      if (payload.keywords) {
        await setBlogKeywords({ blogId: toConvexId(id, blogs, "blog"), keywords: payload.keywords })
      }
      if (payload.guidelines) {
        const items = payload.guidelines.map((g, idx) => ({ guidelineType: g.guidelineType, content: g.content, selectedOptions: g.selectedOptions, order: idx + 1 }))
        await setBlogGuidelines({ blogId: toConvexId(id, blogs, "blog"), items })
      }
      if (payload.sources) {
        await setBlogSources({ blogId: toConvexId(id, blogs, "blog"), urls: payload.sources })
      }
      toast.success("Blog updated")
      setBlogModalOpen(false)
      setBlogModalExistingBlog(undefined)
      setBlogModalDefaultParentProjectId(undefined)
    } catch (err: unknown) {
      console.error(err)
      toast.error(getErrorMessage(err) || "Failed to update blog")
    }
  }

  async function handleUpdateProject(id: string, payload: AddProjectPayload) {
    try {
      await updateProject({
        id: toConvexId(id, projects, "project"),
        title: payload.name,
        description: payload.description,
        url: payload.url,
      })
      toast.success("Project updated")
      setProjectModalOpen(false)
      setProjectModalExistingProject(undefined)
    } catch (err: unknown) {
      console.error(err)
      toast.error(getErrorMessage(err) || "Failed to update project")
    }
  }

  return (
    <SidebarGroup className="group-data-[collapsible=icon]:hidden">
      <SidebarGroupLabel>Projects</SidebarGroupLabel>
      <SidebarMenu>
        {filtered.map((item) => {
          const projectBlogs = blogs.filter((b) => b.projectId === item._id)
          const defaultOpen = dashboardSearch.projectId === String(item._id) ||
            (!!dashboardSearch.blogId && projectBlogs.some((b) => String(b._id) === dashboardSearch.blogId)) ||
            (!!dashboardSearch.postId && posts.some((p) => p.blogId && projectBlogs.some((b) => b._id === p.blogId)))

          return (
            <Collapsible key={String(item._id)} asChild defaultOpen={!!defaultOpen} className="group/collapsible">
              <SidebarMenuItem>
                <CollapsibleTrigger asChild>
                  <SidebarMenuButton
                    className={dashboardSearch.projectId === String(item._id) ? "bg-secondary" : ""}
                  >
                    <FolderIcon />
                    <span>{item.title}</span>
                  </SidebarMenuButton>
                </CollapsibleTrigger>

                <CollapsibleContent>
                  <SidebarMenuSub>
                    {projectBlogs.map((blog) => {
                      const blogPosts = posts.filter((p) => p.blogId === blog._id)
                      const blogOpen = dashboardSearch.blogId === String(blog._id) ||
                        (!!dashboardSearch.postId && blogPosts.some((p) => String(p._id) === dashboardSearch.postId))
                      return (
                        <Collapsible key={String(blog._id)} asChild defaultOpen={!!blogOpen} className="group/collapsible">
                          <SidebarMenuSubItem>
                            <CollapsibleTrigger asChild>
                              <SidebarMenuSubButton
                                className={dashboardSearch.blogId === String(blog._id) ? "bg-secondary" : ""}
                              >
                                <span>{blog.title}</span>
                              </SidebarMenuSubButton>
                            </CollapsibleTrigger>

                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <SidebarMenuAction showOnHover>
                                  <MoreHorizontalIcon />
                                  <span className="sr-only">More</span>
                                </SidebarMenuAction>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent
                                className="w-44 rounded-lg"
                                side={isMobile ? "bottom" : "right"}
                                align={isMobile ? "end" : "start"}
                              >
                                <DropdownMenuItem
                                  onClick={() =>
                                    navigate({
                                      to: location.pathname,
                                      replace: true,
                                      search: (prev) => ({
                                        ...prev,
                                        companyId: String(item.companyId),
                                        projectId: String(item._id),
                                        blogId: String(blog._id),
                                        postId: undefined,
                                      }),
                                    })
                                  }
                                >
                                  <CheckIcon className="text-muted-foreground" />
                                  <span>Select Blog</span>
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onClick={() => {
                                    setCreatePostDefaultParentBlogId(String(blog._id))
                                    setCreatePostOpen(true)
                                  }}
                                >
                                  <IcRoundAdd className="text-muted-foreground" />
                                  <span>Add Post</span>
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => {
                                    setBlogModalExistingBlog({
                                      id: String(blog._id),
                                      title: blog.title,
                                      description: blog.description,
                                      projectId: String(blog.projectId),
                                    })
                                    setBlogModalDefaultParentProjectId(undefined)
                                    setBlogModalOpen(true)
                                  }}
                                >
                                  <PencilIcon className="text-muted-foreground" />
                                  <span>Edit Blog</span>
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onClick={async () => {
                                    try {
                                      await removeBlog({ id: blog._id })
                                      if (dashboardSearch.blogId === String(blog._id)) {
                                        navigate({
                                          to: location.pathname,
                                          replace: true,
                                          search: (prev) => ({ ...prev, blogId: undefined, postId: undefined }),
                                        })
                                      }
                                      toast.success("Blog deleted")
                                    } catch (err: unknown) {
                                      console.error(err)
                                      toast.error(getErrorMessage(err) || "Failed to delete blog")
                                    }
                                  }}
                                >
                                  <TrashIcon className="text-muted-foreground" />
                                  <span>Delete Blog</span>
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>

                            <CollapsibleContent>
                              <SidebarMenuSub>
                                {blogPosts.map((post) => (
                                  <SidebarMenuSubItem key={String(post._id)}>
                                    <SidebarMenuSubButton
                                      className={dashboardSearch.postId === String(post._id) ? "bg-secondary" : ""}
                                    >
                                      <span>{post.title}</span>
                                    </SidebarMenuSubButton>

                                    <DropdownMenu>
                                      <DropdownMenuTrigger asChild>
                                        <SidebarMenuAction showOnHover>
                                          <MoreHorizontalIcon />
                                          <span className="sr-only">More</span>
                                        </SidebarMenuAction>
                                      </DropdownMenuTrigger>
                                      <DropdownMenuContent
                                        className="w-44 rounded-lg"
                                        side={isMobile ? "bottom" : "right"}
                                        align={isMobile ? "end" : "start"}
                                      >
                                        <DropdownMenuItem
                                          onClick={() =>
                                            navigate({
                                              to: location.pathname,
                                              replace: true,
                                              search: (prev) => ({
                                                ...prev,
                                                companyId: String(item.companyId),
                                                projectId: String(item._id),
                                                blogId: String(blog._id),
                                                postId: String(post._id),
                                              }),
                                            })
                                          }
                                        >
                                          <CheckIcon className="text-muted-foreground" />
                                          <span>Select Post</span>
                                        </DropdownMenuItem>
                                        <DropdownMenuSeparator />
                                        <DropdownMenuItem
                                          onClick={() => {
                                            const fileName = buildPostFileName(post as any, "html")
                                            const html = getHtmlForDownload(post as any)
                                            downloadFile(fileName, html, "text/html;charset=utf-8")
                                          }}
                                        >
                                          <DownloadIcon className="text-muted-foreground" />
                                          <span>HTML</span>
                                        </DropdownMenuItem>
                                        <DropdownMenuItem
                                          onClick={() => {
                                            const fileName = buildPostFileName(post as any, "md")
                                            const md = getMarkdownForDownload(post as any)
                                            downloadFile(fileName, md, "text/markdown;charset=utf-8")
                                          }}
                                        >
                                          <DownloadIcon className="text-muted-foreground" />
                                          <span>Markdown</span>
                                        </DropdownMenuItem>
                                        <DropdownMenuSeparator />
                                        <DropdownMenuItem
                                          onClick={async () => {
                                            try {
                                              await removePost({ id: post._id })
                                              if (dashboardSearch.postId === String(post._id)) {
                                                navigate({
                                                  to: location.pathname,
                                                  replace: true,
                                                  search: (prev) => ({ ...prev, postId: undefined }),
                                                })
                                              }
                                              toast.success("Post deleted")
                                            } catch (err: unknown) {
                                              console.error(err)
                                              toast.error(getErrorMessage(err) || "Failed to delete post")
                                            }
                                          }}
                                        >
                                          <TrashIcon className="text-muted-foreground" />
                                          <span>Delete Post</span>
                                        </DropdownMenuItem>
                                        <DropdownMenuItem
                                          onClick={() => {
                                            setEditPostExisting({
                                              id: String(post._id),
                                              title: post.title,
                                              blogId: String(post.blogId),
                                              topicDescription: post.topicDescription,
                                              lengthInWords: post.lengthInWords,
                                              toneOfVoice: post.toneOfVoice,
                                              pointOfView: post.pointOfView,
                                              language: post.language,
                                              creativity: post.creativity,
                                            })
                                            setEditPostOpen(true)
                                          }}
                                        >
                                          <PencilIcon className="text-muted-foreground" />
                                          <span>Edit Post</span>
                                        </DropdownMenuItem>
                                      </DropdownMenuContent>
                                    </DropdownMenu>
                                  </SidebarMenuSubItem>
                                ))}
                                {blogPosts.length === 0 && (
                                  <SidebarMenuSubItem>
                                    <SidebarMenuSubButton aria-disabled>
                                      <span className="text-sidebar-foreground/70">No posts</span>
                                    </SidebarMenuSubButton>
                                  </SidebarMenuSubItem>
                                )}
                              </SidebarMenuSub>
                            </CollapsibleContent>
                          </SidebarMenuSubItem>
                        </Collapsible>
                      )
                    })}
                    {projectBlogs.length === 0 && (
                      <SidebarMenuSubItem>
                        <SidebarMenuSubButton aria-disabled>
                          <span className="text-sidebar-foreground/70">No blogs</span>
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>
                    )}
                  </SidebarMenuSub>
                </CollapsibleContent>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <SidebarMenuAction showOnHover>
                      <MoreHorizontalIcon />
                      <span className="sr-only">More</span>
                    </SidebarMenuAction>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    className="w-48 rounded-lg"
                    side={isMobile ? "bottom" : "right"}
                    align={isMobile ? "end" : "start"}
                  >
                    <DropdownMenuItem
                      onClick={() =>
                        navigate({
                          to: location.pathname,
                          replace: true,
                          search: (prev) => ({
                            ...prev,
                            companyId: String(item.companyId),
                            projectId: String(item._id),
                            blogId: undefined,
                            postId: undefined,
                          }),
                        })
                      }
                    >
                      <CheckIcon className="text-muted-foreground" />
                      <span>Select Project</span>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={() => {
                        setBlogModalExistingBlog(undefined)
                        setBlogModalDefaultParentProjectId(String(item._id))
                        setBlogModalOpen(true)
                      }}
                    >
                      <IcRoundAdd className="text-muted-foreground" />
                      <span>Add Blog</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => {
                        setProjectModalExistingProject({
                          id: String(item._id),
                          title: item.title,
                          description: item.description,
                          url: (item.url as string | undefined) ?? undefined,
                          companyId: String(item.companyId),
                        })
                        setProjectModalOpen(true)
                      }}
                    >
                      <PencilIcon className="text-muted-foreground" />
                      <span>Edit Project</span>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild>
                      <a
                        href={(item.url as string | undefined) ?? "#"}
                        target={item.url ? "_blank" : undefined}
                        rel={item.url ? "noopener noreferrer" : undefined}
                      >
                        <ExternalLinkIcon className="text-muted-foreground" />
                        <span>View Project</span>
                      </a>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onClick={async () => {
                        try {
                          await removeProject({ id: item._id })
                          if (dashboardSearch.projectId === String(item._id)) {
                            navigate({
                              to: location.pathname,
                              replace: true,
                              search: (prev) => ({ ...prev, projectId: undefined, blogId: undefined, postId: undefined }),
                            })
                          }
                          toast.success("Project deleted")
                        } catch (err: unknown) {
                          console.error(err)
                          toast.error(getErrorMessage(err) || "Failed to delete project")
                        }
                      }}
                    >
                      <TrashIcon className="text-muted-foreground" />
                      <span>Delete Project</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </SidebarMenuItem>
            </Collapsible>
          )
        })}
        {dashboardSearch.companyId && filtered.length === 0 && (
          <SidebarMenuItem>
            <SidebarMenuButton className="text-sidebar-foreground/70">
              <FolderIcon className="text-sidebar-foreground/70" />
              <span>No projects yet</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        )}
        {!dashboardSearch.companyId && (
          <SidebarMenuItem>
            <SidebarMenuButton className="text-sidebar-foreground/70">
              <FolderIcon className="text-sidebar-foreground/70" />
              <span>Select a company</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        )}
        <SidebarMenuItem>
          <SidebarMenuButton
            className="text-sidebar-foreground/90"
            aria-disabled={!canCreate}
            onClick={() => {
              if (!canCreate) return
              setCreatePostDefaultParentBlogId(dashboardSearch.blogId ? String(dashboardSearch.blogId) : undefined)
              setCreatePostOpen(true)
            }}
          >
            <IcRoundAdd />
            <span>Create Blog Post</span>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>

      <AddPostModal
        open={createPostOpen}
        onOpenChange={setCreatePostOpen}
        blogs={blogs.map((b) => ({ id: String(b._id), name: b.title }))}
        defaultParentBlogId={createPostDefaultParentBlogId}
        onCreate={handleCreatePost}
        existingPosts={existingPostsOptions}
      />

      <AddBlogModal
        open={blogModalOpen}
        onOpenChange={(open) => {
          setBlogModalOpen(open)
          if (!open) {
            setBlogModalExistingBlog(undefined)
            setBlogModalDefaultParentProjectId(undefined)
          }
        }}
        projects={projectsOptions}
        onCreate={handleCreateBlog}
        existingBlogs={existingBlogsOptions}
        existingBlog={blogModalExistingBlog}
        onUpdate={handleUpdateBlog}
        defaultParentProjectId={blogModalDefaultParentProjectId}
      />

      <AddProjectModal
        open={projectModalOpen}
        onOpenChange={(open) => {
          setProjectModalOpen(open)
          if (!open) setProjectModalExistingProject(undefined)
        }}
        companies={companiesOptions}
        onCreate={() => { /* not used in edit from sidebar */ }}
        existingProjects={existingProjectsOptions}
        existingProject={projectModalExistingProject}
        onUpdate={handleUpdateProject}
      />

      <EditPostTabbedModal
        open={editPostOpen}
        onOpenChange={(open) => {
          setEditPostOpen(open)
          if (!open) setEditPostExisting(undefined)
        }}
        blogs={blogs.map((b) => ({ id: String(b._id), name: b.title }))}
        existingPost={editPostExisting as any}
        onUpdate={handleUpdatePost}
      />
    </SidebarGroup>
  )
}
