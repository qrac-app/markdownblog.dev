"use client"

import FolderIcon from "~icons/lucide/folder"
import MoreHorizontalIcon from "~icons/lucide/more-horizontal"
import TrashIcon from "~icons/lucide/trash-2"
import ExternalLinkIcon from "~icons/lucide/external-link"
import type { SVGProps, ComponentType } from "react"
type LucideIcon = ComponentType<SVGProps<SVGSVGElement>>

import { Link, useNavigate, useSearch } from "@tanstack/react-router"
import { useMutation } from "convex/react"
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

export function NavProjects({
  projects,
}: {
  projects: {
    id: Id<"projects">
    name: string
    url?: string
    icon: LucideIcon
  }[]
}) {
  const { isMobile } = useSidebar()
  const removeProject = useMutation(api.projects.remove)
  const navigate = useNavigate({ from: "/dashboard" })
  const dashboardSearch = useSearch({ from: "/dashboard" })

  return (
    <SidebarGroup className="group-data-[collapsible=icon]:hidden">
      <SidebarGroupLabel>Projects</SidebarGroupLabel>
      <SidebarMenu>
        {projects.map((item) => (
          <SidebarMenuItem key={item.name}>
            <SidebarMenuButton asChild>
              <Link
                to="/dashboard"
                search={(prev) => ({ ...prev, projectId: String(item.id) })}
              >
                <item.icon />
                <span>{item.name}</span>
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
                    href={item.url ?? "#"}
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
                      await removeProject({ id: item.id })
                      if (dashboardSearch.projectId === String(item.id)) {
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
        {projects.length === 0 && (
          <SidebarMenuItem>
            <SidebarMenuButton className="text-sidebar-foreground/70">
              <FolderIcon className="text-sidebar-foreground/70" />
              <span>No projects yet</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        )}
        <SidebarMenuItem>
          <SidebarMenuButton className="text-sidebar-foreground/70">
            <MoreHorizontalIcon className="text-sidebar-foreground/70" />
            <span>More</span>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarGroup>
  )
}
