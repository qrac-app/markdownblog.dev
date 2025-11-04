"use client"

import * as React from "react"
import BookOpen from "~icons/lucide/book-open"
import Bot from "~icons/lucide/bot"
import Settings2 from "~icons/lucide/settings-2"
import SquareTerminal from "~icons/lucide/square-terminal"
// import AudioWaveform from "~icons/lucide/audio-waveform"
// import Command from "~icons/lucide/command"
// import Frame from "~icons/lucide/frame"
// import GalleryVerticalEnd from "~icons/lucide/gallery-vertical-end"
// import Map from "~icons/lucide/map"
// import PieChart from "~icons/lucide/pie-chart"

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
      title: "Playground",
      url: "#",
      icon: SquareTerminal,
      isActive: true,
      items: [
        {
          title: "History",
          url: "#",
        },
        {
          title: "Starred",
          url: "#",
        },
        {
          title: "Settings",
          url: "#",
        },
      ],
    },
    {
      title: "Models",
      url: "#",
      icon: Bot,
      items: [
        {
          title: "Genesis",
          url: "#",
        },
        {
          title: "Explorer",
          url: "#",
        },
        {
          title: "Quantum",
          url: "#",
        },
      ],
    },
    {
      title: "Documentation",
      url: "#",
      icon: BookOpen,
      items: [
        {
          title: "Introduction",
          url: "#",
        },
        {
          title: "Get Started",
          url: "#",
        },
        {
          title: "Tutorials",
          url: "#",
        },
        {
          title: "Changelog",
          url: "#",
        },
      ],
    },
    {
      title: "Settings",
      url: "#",
      icon: Settings2,
      items: [
        {
          title: "General",
          url: "#",
        },
        {
          title: "Team",
          url: "#",
        },
        {
          title: "Billing",
          url: "#",
        },
        {
          title: "Limits",
          url: "#",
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
