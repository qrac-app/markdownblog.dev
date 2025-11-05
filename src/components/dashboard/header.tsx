import { Separator } from "@radix-ui/react-separator";
import { Breadcrumb, BreadcrumbList, BreadcrumbItem, BreadcrumbLink, BreadcrumbSeparator, BreadcrumbPage } from "../ui/breadcrumb";
import { SidebarTrigger } from "../ui/sidebar";
import { useSearch } from "@tanstack/react-router";
import type { Doc } from "convex/_generated/dataModel";

interface HeaderProps {
    projects: Doc<"projects">[];
}

export function DashboardHeader({ projects }: HeaderProps) {
    const dashboardSearch = useSearch({ from: "/dashboard" })
    const selectedProjectId = dashboardSearch.projectId
    const selectedProject = projects.find((p) => p._id === selectedProjectId) || null

    return (
        <header className="flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
            <div className="flex items-center gap-2 px-4">
                <SidebarTrigger className="-ml-1" />
                <Separator
                    orientation="vertical"
                    className="mr-2 data-[orientation=vertical]:h-4"
                />
                <Breadcrumb>
                    <BreadcrumbList>
                        <BreadcrumbItem className="hidden md:block">
                        <BreadcrumbItem className="hidden md:block">
                            <BreadcrumbLink asChild>
                                <Link to="/dashboard">Dashboard</Link>
                            </BreadcrumbLink>
                        </BreadcrumbItem>
                        <BreadcrumbSeparator className="hidden md:block" />
                        <BreadcrumbItem>
                            <BreadcrumbPage>
                                {selectedProject ? `Blogs: ${selectedProject.title}` : "Blogs"}
                            </BreadcrumbPage>
                        </BreadcrumbItem>
                        </BreadcrumbItem>
                    </BreadcrumbList>
                </Breadcrumb>
            </div>
        </header>
    )
}
