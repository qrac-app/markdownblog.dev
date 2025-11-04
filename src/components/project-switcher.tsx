"use client"

import * as React from "react"
import IcRoundChevronRight from "~icons/ic/round-chevron-right"
import IcRoundAdd from "~icons/ic/round-add"
import FolderIcon from "~icons/lucide/folder"
import { useQuery, useMutation } from "convex/react"
import { api } from "../../convex/_generated/api"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "~/components/ui/sidebar"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog"
import { Button } from "~/components/ui/button"
import { Label } from "~/components/ui/label"
import { Input } from "~/components/ui/input"
import { useNavigate, useSearch } from "@tanstack/react-router"
import type { Id } from "../../convex/_generated/dataModel"

export function ProjectSwitcher() {
  const { isMobile } = useSidebar()
  const projects = useQuery(api.projects.list, {}) || []
  const createProject = useMutation(api.projects.create)
  const navigate = useNavigate({ from: "/dashboard" })
  const dashboardSearch = useSearch({ from: "/dashboard" })

  const [activeProjectId, setActiveProjectId] = React.useState<string | null>(dashboardSearch.projectId ?? null)
  const activeProject =
    projects.find((p: any) => p._id === activeProjectId) ||
    projects.find((p: any) => p._id === dashboardSearch.projectId) ||
    projects[0] ||
    null

  const [createOpen, setCreateOpen] = React.useState(false)
  const [title, setTitle] = React.useState("")
  const [description, setDescription] = React.useState("")
  const [url, setUrl] = React.useState("")
  const [submitting, setSubmitting] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  React.useEffect(() => {
    // Prefer the projectId from URL if present & valid
    if (dashboardSearch.projectId && projects.some((p: any) => p._id === dashboardSearch.projectId)) {
      setActiveProjectId(dashboardSearch.projectId)
      return
    }

    // Otherwise, default to first project and reflect to URL
    if (!activeProjectId && projects.length > 0) {
      const firstId = projects[0]._id
      setActiveProjectId(firstId)
      navigate({
        replace: true,
        search: (prev) => ({
          ...prev,
          projectId: firstId,
        })
      })
    }
  }, [projects, activeProjectId, dashboardSearch.projectId, navigate])

  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    const trimmedTitle = title.trim()
    if (!trimmedTitle) {
      setError("Title is required")
      return
    }
    if (!dashboardSearch.companyId) {
      setError("Select a company before creating a project")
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
      const id = await createProject({
        companyId: dashboardSearch.companyId as Id<"companies">,
        title: trimmedTitle,
        description: description.trim() || undefined,
        url: normalizedUrl,
      })
      setTitle("")
      setDescription("")
      setUrl("")
      setActiveProjectId(id)
      navigate({
        replace: true,
        search: (prev) => ({
          ...prev,
          projectId: id,
        })
      })
      setCreateOpen(false)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <SidebarMenu>
        <SidebarMenuItem>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <SidebarMenuButton
                size="lg"
                className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
              >
                <div className="bg-sidebar-primary text-sidebar-primary-foreground flex aspect-square size-8 items-center justify-center rounded-lg">
                  <FolderIcon className="size-4" />
                </div>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-medium">
                    {activeProject ? activeProject.title : "No projects"}
                  </span>
                  <span className="truncate text-xs">Project</span>
                </div>
                <IcRoundChevronRight className="ml-auto" />
              </SidebarMenuButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg"
              align="start"
              side={isMobile ? "bottom" : "right"}
              sideOffset={4}
            >
              <DropdownMenuLabel className="text-muted-foreground text-xs">
                Projects
              </DropdownMenuLabel>
              {projects.length === 0 && (
                <DropdownMenuItem disabled className="gap-2 p-2">
                  No projects yet
                </DropdownMenuItem>
              )}
              {projects.map((project: any, index: number) => (
                <DropdownMenuItem
                  key={project._id}
                  onClick={() => {
                    const nextId = project._id
                    setActiveProjectId(nextId)
                    navigate({
                      replace: true,
                      search: (prev) => ({
                        ...prev,
                        projectId: nextId,
                      })
                    })
                  }}
                  className="gap-2 p-2"
                >
                  <div className="flex size-6 items-center justify-center rounded-md border">
                    <FolderIcon className="size-3.5 shrink-0" />
                  </div>
                  {project.title}
                  <DropdownMenuShortcut>⌘{index + 1}</DropdownMenuShortcut>
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuItem className="gap-2 p-2" onClick={() => setCreateOpen(true)}>
                <div className="flex size-6 items-center justify-center rounded-md border bg-transparent">
                  <IcRoundAdd className="size-4" />
                </div>
                <div className="text-muted-foreground font-medium">Add project</div>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarMenuItem>
      </SidebarMenu>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Project</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="mt-2 grid gap-3">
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
            <DialogFooter className="mt-2">
              <Button type="submit" disabled={submitting}>
                {submitting ? "Creating..." : "Create project"}
              </Button>
              {error && <p className="text-destructive text-sm">{error}</p>}
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
