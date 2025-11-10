"use client"

import FolderIcon from "~icons/lucide/folder"
import MoreHorizontalIcon from "~icons/lucide/more-horizontal"
import TrashIcon from "~icons/lucide/trash-2"
import ExternalLinkIcon from "~icons/lucide/external-link"
import IcRoundAdd from "~icons/ic/round-add"

import { Link, useNavigate, useRouterState, useSearch } from "@tanstack/react-router"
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
} from "~/components/ui/sidebar"
import { useSidebar } from "~/components/ui/sidebar-context"
import React from "react"
import { AddProjectModal, type AddProjectPayload, type CompanyOption } from "~/components/modals/addProjectModal"

export function NavProjects() {
  const { isMobile } = useSidebar()
  const removeProject = useMutation(api.projects.remove)
  const createProject = useMutation(api.projects.create)
  const navigate = useNavigate({ from: "/dashboard" })
  const dashboardSearch = useSearch({ from: "/dashboard" })
  const { location } = useRouterState()
  const projects = useQuery(api.projects.list, {}) || []
  const companies = useQuery(api.companies.list, {}) || []

  const filtered = React.useMemo(() => {
    if (!dashboardSearch.companyId) return []
    return (projects).filter((p) => p.companyId === dashboardSearch.companyId)
  }, [projects, dashboardSearch.companyId])

  const [createOpen, setCreateOpen] = React.useState(false)
  const companyOptions: Array<CompanyOption> = companies.map((c) => ({ id: String(c._id), name: c.name }))
  const existingProjects = (projects).map((p) => ({ id: String(p._id), title: p.title }))

  async function handleCreate(payload: AddProjectPayload) {
    try {
      const id = await createProject({
        companyId: payload.parentCompanyId as Id<"companies">,
        title: payload.name,
        description: payload.description,
        url: payload.url,
      })
      navigate({
        to: location.pathname,
        replace: true,
        search: (prev) => ({
          ...prev,
          companyId: payload.parentCompanyId,
          projectId: id,
        }),
      })
      setCreateOpen(false)
    } catch (err) {
      console.error(err)
    }
  }

  return (
    <SidebarGroup className="group-data-[collapsible=icon]:hidden">
      <SidebarGroupLabel>Projects</SidebarGroupLabel>
      <SidebarMenu>
        {filtered.map((item) => (
          <SidebarMenuItem key={String(item._id)}>
            <SidebarMenuButton asChild>
              <Link
                to={location.pathname}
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
                          to: location.pathname,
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

      <AddProjectModal
        open={createOpen}
        onOpenChange={setCreateOpen}
        companies={companyOptions}
        onCreate={handleCreate}
        existingProjects={existingProjects}
      />
    </SidebarGroup>
  )
}
