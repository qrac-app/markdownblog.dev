"use client"

import * as React from "react"
import IcRoundChevronRight from "~icons/ic/round-chevron-right"
import IcRoundAdd from "~icons/ic/round-add"
import BuildingIcon from "~icons/lucide/building-2"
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
} from "~/components/ui/sidebar"
import { useSidebar } from "~/components/ui/sidebar-context"
import { AddCompanyModal, type AddCompanyPayload } from "~/components/modals/addCompanyModal"
import { useNavigate, useRouterState, useSearch } from "@tanstack/react-router"

export function CompanySwitcher() {
  const { isMobile } = useSidebar()
  const companies = useQuery(api.companies.list, {}) || []
  const createCompany = useMutation(api.companies.create)
  const navigate = useNavigate({ from: "/dashboard" })
  const dashboardSearch = useSearch({ from: "/dashboard" })
  const { location } = useRouterState()

  const [activeCompanyId, setActiveCompanyId] = React.useState<string | null>(dashboardSearch.companyId ?? null)
  const activeCompany =
    companies.find((c) => c._id === activeCompanyId) ||
    companies.find((c) => c._id === dashboardSearch.companyId) ||
    companies[0] ||
    null

  const [createOpen, setCreateOpen] = React.useState(false)

  React.useEffect(() => {
    // Prefer the companyId from URL if present & valid
    if (dashboardSearch.companyId && companies.some((c) => c._id === dashboardSearch.companyId)) {
      setActiveCompanyId(dashboardSearch.companyId)
      return
    }

    // Otherwise, default to first company and reflect to URL
    if (!activeCompanyId && companies.length > 0) {
      const firstId = companies[0]._id
      setActiveCompanyId(firstId)
      navigate({
        to: location.pathname,
        replace: true,
        search: (prev) => ({
          ...prev,
          companyId: firstId,
          // Clear project selection when company changes implicitly
          projectId: undefined,
        })
      })
    }
  }, [companies, activeCompanyId, dashboardSearch.companyId, navigate, location.pathname])

  async function createCompanyFromModal(payload: AddCompanyPayload) {
    const id = await createCompany({
      name: payload.name,
      description: payload.description,
      website: payload.website,
    })
    setActiveCompanyId(id)
    navigate({
      to: location.pathname,
      replace: true,
      search: (prev) => ({
        ...prev,
        companyId: id,
        projectId: undefined,
      })
    })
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
                  <BuildingIcon className="size-4" />
                </div>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-medium">
                    {activeCompany ? activeCompany.name : "No companies"}
                  </span>
                  <span className="truncate text-xs">Company</span>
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
                Companies
              </DropdownMenuLabel>
              {companies.length === 0 && (
                <DropdownMenuItem disabled className="gap-2 p-2">
                  No companies yet
                </DropdownMenuItem>
              )}
              {companies.map((company, index) => (
                <DropdownMenuItem
                  key={company._id}
                  onClick={() => {
                    const nextId = company._id
                    setActiveCompanyId(nextId)
                    navigate({
                      to: location.pathname,
                      replace: true,
                      search: (prev) => ({
                        ...prev,
                        companyId: nextId,
                        projectId: undefined,
                      })
                    })
                  }}
                  className="gap-2 p-2"
                >
                  <div className="flex size-6 items-center justify-center rounded-md border">
                    <BuildingIcon className="size-3.5 shrink-0" />
                  </div>
                  {company.name}
                  <DropdownMenuShortcut>⌘{index + 1}</DropdownMenuShortcut>
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuItem className="gap-2 p-2" onClick={() => setCreateOpen(true)}>
                <div className="flex size-6 items-center justify-center rounded-md border bg-transparent">
                  <IcRoundAdd className="size-4" />
                </div>
                <div className="text-muted-foreground font-medium">Add company</div>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarMenuItem>
      </SidebarMenu>

      <AddCompanyModal
        open={createOpen}
        onOpenChange={setCreateOpen}
        existingCompanies={companies.map((c) => ({ id: c._id, name: c.name }))}
        onCreate={async ({ name, description, website }) => {
          await createCompanyFromModal({ name, description, website })
        }}
      />
    </>
  )
}
