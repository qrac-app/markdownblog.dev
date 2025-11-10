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
  const [name, setName] = React.useState("")
  const [description, setDescription] = React.useState("")
  const [domain, setDomain] = React.useState("")
  const [website, setWebsite] = React.useState("")
  const [submitting, setSubmitting] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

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

  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    const trimmedName = name.trim()
    if (!trimmedName) {
      setError("Name is required")
      return
    }
    let normalizedWebsite: string | undefined = undefined
    const websiteCandidate = website.trim()
    if (websiteCandidate) {
      try {
        const parsed = new URL(websiteCandidate)
        normalizedWebsite = parsed.toString()
      } catch {
        setError("Website must be a valid URL")
        return
      }
    }
    const domainCandidate = domain.trim() || undefined
    setSubmitting(true)
    try {
      const id = await createCompany({
        name: trimmedName,
        description: description.trim() || undefined,
        domain: domainCandidate,
        website: normalizedWebsite,
      })
      setName("")
      setDescription("")
      setDomain("")
      setWebsite("")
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

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Company</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="mt-2 grid gap-3">
            <div className="flex flex-col gap-1">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Acme Inc."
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
              <Label htmlFor="domain">Primary domain</Label>
              <Input
                id="domain"
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                placeholder="example.com"
              />
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor="website">Website URL</Label>
              <Input
                id="website"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://example.com"
                type="url"
              />
            </div>
            <DialogFooter className="mt-2">
              <Button type="submit" disabled={submitting}>
                {submitting ? "Creating..." : "Create company"}
              </Button>
              {error && <p className="text-destructive text-sm">{error}</p>}
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}
