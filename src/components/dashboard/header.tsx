import { Separator } from "@radix-ui/react-separator";
import { Breadcrumb, BreadcrumbList, BreadcrumbItem, BreadcrumbLink, BreadcrumbSeparator, BreadcrumbPage } from "../ui/breadcrumb";
import { SidebarTrigger } from "../ui/sidebar";
import { Link, useSearch, useRouterState } from "@tanstack/react-router";
import type { Doc } from "convex/_generated/dataModel";

interface HeaderProps {
    companies: Doc<"companies">[];
    projects: Doc<"projects">[];
    blogs: Doc<"blogs">[];
    posts: Doc<"blogPosts">[];
}

export function DashboardHeader({ companies, projects, blogs, posts }: HeaderProps) {
    const dashboardSearch = useSearch({ from: "/dashboard" })
    const { location } = useRouterState()
    const selectedCompany = companies.find((c) => c._id === dashboardSearch.companyId) || null
    const selectedProject = projects.find((p) => p._id === dashboardSearch.projectId) || null
    const selectedBlog = blogs.find((b) => b._id === dashboardSearch.blogId) || null
    const selectedPost = posts.find((p) => p._id === dashboardSearch.postId) || null

    const pageTitle = (() => {
        const path = location.pathname
        if (path.startsWith("/dashboard/overview")) return "Overview"
        if (path.startsWith("/dashboard/generator")) return "Generator"
        if (path.startsWith("/dashboard/documentation/rest-api")) return "REST API"
        if (path.startsWith("/dashboard/documentation/changelog")) return "Changelog"
        if (path.startsWith("/dashboard/settings/account")) return "Account"
        if (path.startsWith("/dashboard/settings/theming")) return "Theming"
        if (path.startsWith("/dashboard/settings/usage-billing")) return "Usage & Billing"
        return "Overview"
    })()

    return (
        <header className="sticky top-0 z-50 flex h-16 shrink-0 items-center gap-2 bg-background transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12">
            <div className="flex items-center gap-2 px-4">
                <SidebarTrigger className="-ml-1" />
                <Separator
                    orientation="vertical"
                    className="mr-2 data-[orientation=vertical]:h-4"
                />
                <Breadcrumb>
                    <BreadcrumbList>
                        <BreadcrumbItem className="hidden md:block">
                            <BreadcrumbLink asChild>
                                <Link
                                  to="/dashboard/overview"
                                  search={(prev) => ({
                                    companyId: prev.companyId,
                                    projectId: prev.projectId,
                                    blogId: prev.blogId,
                                    postId: prev.postId,
                                  })}
                                >
                                  Dashboard
                                </Link>
                            </BreadcrumbLink>
                        </BreadcrumbItem>
                        <BreadcrumbSeparator className="hidden md:block" />
                        <BreadcrumbItem>
                            <BreadcrumbPage>
                                {pageTitle}
                            </BreadcrumbPage>
                        </BreadcrumbItem>
                        {location.pathname.startsWith("/dashboard/generator") && (
                          <>
                            {selectedCompany && (
                              <>
                                <BreadcrumbSeparator className="hidden md:block" />
                                <BreadcrumbItem>
                                  <BreadcrumbPage>{selectedCompany.name}</BreadcrumbPage>
                                </BreadcrumbItem>
                              </>
                            )}
                            {selectedProject && (
                              <>
                                <BreadcrumbSeparator className="hidden md:block" />
                                <BreadcrumbItem>
                                  <BreadcrumbPage>{selectedProject.title}</BreadcrumbPage>
                                </BreadcrumbItem>
                              </>
                            )}
                            {selectedBlog && (
                              <>
                                <BreadcrumbSeparator className="hidden md:block" />
                                <BreadcrumbItem>
                                  <BreadcrumbPage>{selectedBlog.title}</BreadcrumbPage>
                                </BreadcrumbItem>
                              </>
                            )}
                            {selectedPost && (
                              <>
                                <BreadcrumbSeparator className="hidden md:block" />
                                <BreadcrumbItem>
                                  <BreadcrumbPage>{selectedPost.title}</BreadcrumbPage>
                                </BreadcrumbItem>
                              </>
                            )}
                          </>
                        )}
                    </BreadcrumbList>
                </Breadcrumb>
            </div>
        </header>
    )
}
