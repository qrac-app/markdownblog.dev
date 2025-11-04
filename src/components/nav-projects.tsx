"use client"

import FolderIcon from "~icons/lucide/folder"
import MoreHorizontalIcon from "~icons/lucide/more-horizontal"
import TrashIcon from "~icons/lucide/trash-2"
import ExternalLinkIcon from "~icons/lucide/external-link"
import IcRoundAdd from "~icons/ic/round-add"

import { Link, useNavigate, useSearch } from "@tanstack/react-router"
import { useMutation, useQuery } from "convex/react"
import { api } from "../../convex/_generated/api"
import type { Id } from "../../convex/_generated/dataModel"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu"
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuAction,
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
import React from "react"

export function NavProjects() {
  const { isMobile } = useSidebar()
  const removeProject = useMutation(api.projects.remove)
  const createProject = useMutation(api.projects.create)
  const navigate = useNavigate({ from: "/dashboard" })
  const dashboardSearch = useSearch({ from: "/dashboard" })
  const projects = useQuery(api.projects.list, {}) || []

  const filtered = React.useMemo(() => {
    if (!dashboardSearch.companyId) return []
    return (projects as any[]).filter((p) => p.companyId === dashboardSearch.companyId)
  }, [projects, dashboardSearch.companyId])

  const [createOpen, setCreateOpen] = React.useState(false)
  const [title, setTitle] = React.useState("")
  const [description, setDescription] = React.useState("")
  const [url, setUrl] = React.useState("")
  const [submitting, setSubmitting] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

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
      navigate({
        replace: true,
        search: (prev) => ({
          ...prev,
          projectId: id,
        }),
      })
      setCreateOpen(false)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <SidebarGroup className="group-data-[collapsible=icon]:hidden">
      <SidebarGroupLabel>Projects</SidebarGroupLabel>
      <SidebarMenu>
        {filtered.map((item: any) => (
          <SidebarMenuItem key={String(item._id)}>
            <SidebarMenuButton asChild>
              <Link
                to="/dashboard"
                search={(prev) => ({ ...prev, projectId: String(item._id), companyId: dashboardSearch.companyId })}
              >
                <FolderIcon />
                <span>{item.title}</span>
              </Link>
            </SidebarMenuButton>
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
                      await removeProject({ id: item._id as Id<"projects"> })
                      if (dashboardSearch.projectId === String(item._id)) {
                        navigate({
                          replace: true,
                          search: (prev) => ({ ...prev, projectId: undefined }),
                        })
                      }
                    } catch (err) {
                      console.error(err)
                    }
                  }}
                >
                  <TrashIcon className="text-muted-foreground" />
                  <span>Delete Project</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        ))}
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
          <SidebarMenuButton className="text-sidebar-foreground/90" onClick={() => setCreateOpen(true)}>
            <IcRoundAdd />
            <span>Create project</span>
          </SidebarMenuButton>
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
              <Button type="submit" disabled={submitting || !dashboardSearch.companyId}>
                {submitting ? "Creating..." : "Create project"}
              </Button>
              {!dashboardSearch.companyId && (
                <p className="text-destructive text-sm">Select a company first</p>
              )}
              {error && <p className="text-destructive text-sm">{error}</p>}
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </SidebarGroup>
  )
}
