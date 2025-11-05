import { AppSidebar } from "~/components/app-sidebar"
import {
    SidebarInset,
    SidebarProvider,
} from "~/components/ui/sidebar"
import { DashboardHeader } from "~/components/dashboard/header"
import { convexQuery } from "@convex-dev/react-query"
import { useSuspenseQuery } from "@tanstack/react-query"
import { api } from "convex/_generated/api"

export function DashboardPageWrapper({ children }: { children: React.ReactNode }) {
    const { data: projects } = useSuspenseQuery(
        convexQuery(api.projects.list, {})
    )

    return (
        <SidebarProvider>
            <AppSidebar />
            <SidebarInset>
                <DashboardHeader projects={projects} />
                {children}
            </SidebarInset>
        </SidebarProvider>
    )
}
