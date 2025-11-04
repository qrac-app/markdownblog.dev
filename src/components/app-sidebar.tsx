"use client"

import * as React from "react"
import BookOpen from "~icons/lucide/book-open"
import GalleryVerticalEnd from "~icons/lucide/gallery-vertical-end"
import Settings2 from "~icons/lucide/settings-2"
import SquareTerminal from "~icons/lucide/square-terminal"

import { NavMain } from "~/components/nav-main"
import { NavProjects } from "~/components/nav-projects"
import { NavUser } from "~/components/nav-user"
import { ProjectSwitcher } from "~/components/project-switcher"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from "~/components/ui/sidebar"
import { useSession } from "~/lib/auth-client"
import { useQuery } from "convex/react"
import { api } from "../../convex/_generated/api"
import FolderIcon from "~icons/lucide/folder"
import type { Id } from "../../convex/_generated/dataModel"

// This is sample data for navigation content.
const data = {
  user: {
    name: "name",
    email: "name@domain.tld",
    avatar: "/favicon.png",
  },
  navMain: [
    {
      title: "Dashboard",
      url: "#",
      icon: GalleryVerticalEnd,
      isActive: true,
      items: [
        {
          title: "Companies",
          url: "/dashboard/companies",
        },
        {
          title: "Projects",
          url: "/dashboard/projects",
        },
        {
          title: "Blogs",
          url: "/dashboard/blogs",
        },
        {
          title: "Posts",
          url: "/dashboard/posts",
        }
      ],
    },
    {
      title: "Documentation",
      url: "#",
      icon: BookOpen,
      items: [
        {
          title: "REST API",
          url: "/dashboard/documentation/rest-api",
        },
        {
          title: "Changelog",
          url: "/dashboard/documentation/changelog",
        },
      ],
    },
    {
      title: "Settings",
      url: "#",
      icon: Settings2,
      items: [
        {
          title: "Account",
          url: "/dashboard/settings/account",
        },
        {
          title: "Theming",
          url: "/dashboard/settings/theming",
        },
        {
          title: "Usage & Billing",
          url: "/dashboard/settings/usage-billing",
        },
      ],
    },
  ],
}

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { data: session } = useSession()
  const sessionUser = session?.user
  const user = {
    name: sessionUser?.name ?? data.user.name,
    email: sessionUser?.email ?? data.user.email,
    avatar: sessionUser?.image ?? data.user.avatar,
  }
  const projects = useQuery(api.projects.list, {}) || []
  const navProjects = projects.map((p: any) => ({
    id: p._id as Id<"projects">,
    name: p.title as string,
    url: (p.url as string | undefined) ?? "#",
    icon: FolderIcon,
  }))
  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <ProjectSwitcher />
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={data.navMain.map(item => ({
          ...item,
          icon: item.icon ? React.createElement(item.icon) : undefined,
        }))} />
        <NavProjects projects={navProjects} />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={user} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
