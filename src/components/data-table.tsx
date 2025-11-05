import * as React from "react"
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type UniqueIdentifier,
} from "@dnd-kit/core"
import { restrictToVerticalAxis, restrictToParentElement } from "@dnd-kit/modifiers"
import {
  arrayMove,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import IconChevronDown from "~icons/tabler/chevron-down"
import IconChevronLeft from "~icons/tabler/chevron-left"
import IconChevronRight from "~icons/tabler/chevron-right"
import IconChevronsLeft from "~icons/tabler/chevrons-left"
import IconChevronsRight from "~icons/tabler/chevrons-right"
import IconGripVertical from "~icons/tabler/grip-vertical"
import IconLayoutColumns from "~icons/tabler/layout-columns"
import IconPlus from "~icons/tabler/plus"
import IconStar from "~icons/tabler/star"
import IconStarFilled from "~icons/tabler/star-filled"
import IconTrash from "~icons/tabler/trash"
import IconPencil from "~icons/tabler/pencil"
import IconSearch from "~icons/tabler/search"
import {
  type ColumnDef,
  type ColumnFiltersState,
  flexRender,
  getCoreRowModel,
  getFacetedRowModel,
  getFacetedUniqueValues,
  getFilteredRowModel,
  getPaginationRowModel,
  type Row,
  type SortingState,
  useReactTable,
  type VisibilityState,
} from "@tanstack/react-table"
import { z } from "zod"

import { useIsMobile } from "~/hooks/use-mobile"
import { Badge } from "~/components/ui/badge"
import { Button } from "~/components/ui/button"
import { Checkbox } from "~/components/ui/checkbox"
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "~/components/ui/drawer"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "~/components/ui/alert-dialog"
import { Label } from "~/components/ui/label"
import { Input } from "~/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "~/components/ui/tabs"
import { AddCompanyModal } from "~/components/modals/addCompanyModal"
import { AddProjectModal } from "~/components/modals/addProjectModal"
import { AddBlogModal } from "~/components/modals/addBlogModal"
import { AddPostModal } from "~/components/modals/addPostModal"
import { useMutation, useQuery } from "convex/react"
import { api } from "../../convex/_generated/api"
import { toast } from "sonner"

export const schema = z.object({
  id: z.string(),
  type: z.enum(["company", "project", "blog", "post"]),
  name: z.string(),
  parent: z.string().optional(),
  createdAt: z.number(),
  status: z.string().optional(),
})

// Create a separate component for the drag handle
function DragHandle({ id }: { id: UniqueIdentifier }) {
  const { attributes, listeners } = useSortable({
    id,
  })

  return (
    <Button
      {...attributes}
      {...listeners}
      variant="ghost"
      size="icon"
      className="text-muted-foreground size-7 hover:bg-transparent"
    >
      <IconGripVertical className="text-muted-foreground size-3" />
      <span className="sr-only">Drag to reorder</span>
    </Button>
  )
}

function DraggableRow({ row }: { row: Row<z.infer<typeof schema>> }) {
  const { transform, transition, setNodeRef, isDragging, isSorting } = useSortable({
    id: row.original.id,
  })

  return (
    <TableRow
      data-state={row.getIsSelected() && "selected"}
      data-dragging={isDragging}
      data-sorting={isSorting}
      ref={setNodeRef}
      className="relative z-0 data-[dragging=true]:z-10 data-[dragging=true]:hover:bg-muted"
      style={{
        transform: CSS.Transform.toString(transform),
        transition: transition,
        opacity: isDragging || isSorting ? 1 : undefined,
      }}
    >
      {row.getVisibleCells().map((cell) => (
        <TableCell key={cell.id}>
          {flexRender(cell.column.columnDef.cell, cell.getContext())}
        </TableCell>
      ))}
    </TableRow>
  )
}

export function DataTable({
  data: initialData,
}: {
  data: z.infer<typeof schema>[]
}) {
  const [data, setData] = React.useState(() => initialData)
  // Keep table data in sync when the parent provides updated rows from queries.
  React.useEffect(() => {
    setData(initialData)
  }, [initialData])
  const [view, setView] = React.useState<"all" | "company" | "project" | "blog" | "post">("all")
  const [showFavoritesOnly, setShowFavoritesOnly] = React.useState(false)
  const [rowSelection, setRowSelection] = React.useState({})
  const [columnVisibility, setColumnVisibility] =
    React.useState<VisibilityState>({})
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>(
    []
  )
  const [sorting, setSorting] = React.useState<SortingState>([])
  const [pagination, setPagination] = React.useState({
    pageIndex: 0,
    pageSize: 10,
  })
  const [searchQuery, setSearchQuery] = React.useState("")
  const sortableId = React.useId()
  const sensors = useSensors(
    useSensor(MouseSensor, {}),
    useSensor(TouchSensor, {}),
    useSensor(KeyboardSensor, {})
  )
  const counts = React.useMemo<
    Record<"company" | "project" | "blog" | "post", number>
  >(() => {
    const acc: Record<"company" | "project" | "blog" | "post", number> = {
      company: 0,
      project: 0,
      blog: 0,
      post: 0,
    }
    for (const row of data) {
      acc[row.type]++
    }
    return acc
  }, [data])

  function useDebouncedValue<T>(value: T, delay: number) {
    const [debounced, setDebounced] = React.useState(value)
    React.useEffect(() => {
      const timer = setTimeout(() => setDebounced(value), delay)
      return () => clearTimeout(timer)
    }, [value, delay])
    return debounced
  }
  const debouncedSearchQuery = useDebouncedValue(searchQuery, 300)

  // Load per-user preferences for favorites and ordering
  const preferences = useQuery(api.preferences.listAll, {}) || []
  const prefByRowId = React.useMemo(() => {
    const map: Record<string, { favorite: boolean; order: number }> = {}
    for (const p of preferences as Array<any>) {
      map[`${p.entityType}:${p.entityId}`] = {
        favorite: !!p.favorite,
        order: typeof p.order === "number" ? p.order : Number.MAX_SAFE_INTEGER,
      }
    }
    return map
  }, [preferences])

  // Order takes priority, favorites pinned at top; fall back to createdAt
  const sortedData = React.useMemo(() => {
    const withMeta = data.map((r) => {
      const pref = prefByRowId[r.id]
      return {
        ...r,
        __favorite: pref?.favorite ?? false,
        __order: pref?.order ?? Number.MAX_SAFE_INTEGER,
      }
    })
    withMeta.sort((a: any, b: any) => {
      if (a.__favorite !== b.__favorite) return a.__favorite ? -1 : 1
      if (a.__order !== b.__order) return a.__order - b.__order
      return (a.createdAt || 0) - (b.createdAt || 0)
    })
    return withMeta.map(({ __favorite, __order, ...rest }) => rest)
  }, [data, prefByRowId])

  const tableData = React.useMemo(() => {
    const base = showFavoritesOnly
      ? sortedData.filter((r) => prefByRowId[r.id]?.favorite)
      : sortedData
    const q = debouncedSearchQuery.trim().toLowerCase()
    if (!q) return base
    return base.filter((r) => r.name.toLowerCase().includes(q))
  }, [sortedData, showFavoritesOnly, prefByRowId, debouncedSearchQuery])

  const dataIds = React.useMemo<UniqueIdentifier[]>(
    () => tableData?.map(({ id }) => id) || [],
    [tableData]
  )

  // Mutations for update/remove across entity types
  const updateCompany = useMutation(api.companies.update)
  const updateProject = useMutation(api.projects.update)
  const updateBlog = useMutation(api.blogs.update)
  const updatePost = useMutation(api.blogPosts.update)
  const batchRemove = useMutation(api.batch.removeMany)

  // Edit modal state
  const [editModalOpen, setEditModalOpen] = React.useState(false)
  const [editType, setEditType] = React.useState<"company" | "project" | "blog" | "post" | null>(null)
  const [editContext, setEditContext] = React.useState<any>(null)

  // Delete confirmation state
  const [deleteOpen, setDeleteOpen] = React.useState(false)
  const [deleteContext, setDeleteContext] = React.useState<{ type: "company" | "project" | "blog" | "post"; id: string; name: string } | null>(null)
  // Batch delete confirmation state
  const [batchDeleteOpen, setBatchDeleteOpen] = React.useState(false)
  const [batchDeleteTargets, setBatchDeleteTargets] = React.useState<Array<{ type: "company" | "project" | "blog" | "post"; id: string; name: string }>>([])

  function parseRowId(rowId: string): { type: "company" | "project" | "blog" | "post"; id: string } {
    const [type, ...rest] = rowId.split(":")
    return { type: type as any, id: rest.join(":") }
  }

  function openEdit(row: z.infer<typeof schema>) {
    const { type, id } = parseRowId(row.id)
    try {
      if (type === "company") {
        const c = companiesQuery.find((x: any) => x._id === id)
        if (!c) throw new Error("Company not found")
        setEditType("company")
        setEditContext({ id, name: c.name, description: c.description, domain: c.domain, website: c.website })
        setEditModalOpen(true)
      } else if (type === "project") {
        const p = projectsQuery.find((x: any) => x._id === id)
        if (!p) throw new Error("Project not found")
        setEditType("project")
        setEditContext({ id, title: p.title, description: p.description, url: p.url, companyId: p.companyId })
        setEditModalOpen(true)
      } else if (type === "blog") {
        const b = blogsQuery.find((x: any) => x._id === id)
        if (!b) throw new Error("Blog not found")
        setEditType("blog")
        setEditContext({ id, title: b.title, description: b.description, projectId: b.projectId })
        setEditModalOpen(true)
      } else if (type === "post") {
        const p = postsQuery.find((x: any) => x._id === id)
        if (!p) throw new Error("Post not found")
        setEditType("post")
        setEditContext({
          id,
          title: p.title,
          blogId: p.blogId,
          topicDescription: p.topicDescription || "",
          lengthInWords: p.lengthInWords,
          toneOfVoice: p.toneOfVoice,
          pointOfView: p.pointOfView,
          language: p.language,
          creativity: p.creativity,
        })
        setEditModalOpen(true)
      }
    } catch (err: any) {
      console.error(err)
      toast.error(err?.message || "Failed to open edit")
    }
  }

  function openDelete(row: z.infer<typeof schema>) {
    const { type, id } = parseRowId(row.id)
    setDeleteContext({ type, id, name: row.name })
    setDeleteOpen(true)
  }

  function openBatchDelete() {
    const rows = table.getFilteredSelectedRowModel().rows
    if (!rows.length) return
    const targets = rows.map((r) => {
      const { type, id } = parseRowId(r.original.id)
      return { type, id, name: r.original.name }
    })
    setBatchDeleteTargets(targets)
    setBatchDeleteOpen(true)
  }

  async function confirmDelete() {
    if (!deleteContext) return
    const { type, id } = deleteContext
    try {
      // Use batch delete even for single item so cascaded children are removed immediately.
      const payload = { items: [{ entityType: type as any, entityId: id as any }] }
      const result = await batchRemove(payload as any)
      const successes: Array<{ type: string; id: string }> = (result?.deleted || []).map((d: any) => ({ type: d.entityType, id: d.entityId }))
      const failures: Array<{ type: string; id: string; reason?: any }> = (result?.failed || []).map((f: any) => ({ type: f.entityType, id: f.entityId, reason: f.reason }))

      if (successes.length) {
        setData((prev) => prev.filter((r) => !successes.some((s) => r.id === `${s.type}:${s.id}`)))
        toast.success(`Deleted ${successes.length} item(s)`) // summary toast
      }
      if (failures.length) {
        toast.error(`Failed to delete ${failures.length} item(s)`) // summary error
      }
    } catch (err: any) {
      console.error(err)
      toast.error(err?.message || "Failed to delete")
    } finally {
      setDeleteOpen(false)
      setDeleteContext(null)
    }
  }

  async function confirmBatchDelete() {
    if (!batchDeleteTargets.length) return
    try {
      const payload = {
        items: batchDeleteTargets.map((t) => ({ entityType: t.type as any, entityId: t.id as any })),
      }
      const result = await batchRemove(payload as any)
      const successes: Array<{ type: string; id: string }> = (result?.deleted || []).map((d: any) => ({ type: d.entityType, id: d.entityId }))
      const failures: Array<{ type: string; id: string; reason?: any }> = (result?.failed || []).map((f: any) => ({ type: f.entityType, id: f.entityId, reason: f.reason }))

      if (successes.length) toast.success(`Deleted ${successes.length} item(s)`) // summary toast
      if (failures.length) toast.error(`Failed to delete ${failures.length} item(s)`) // summary error
      // Clear selection
      setRowSelection({})
    } catch (err: any) {
      console.error(err)
      toast.error(err?.message || "Failed to delete selected items")
    } finally {
      setBatchDeleteOpen(false)
      setBatchDeleteTargets([])
    }
  }

  async function updateCompanySubmit(id: string, payload: { name: string; description?: string; domain?: string; website?: string }) {
    try {
      await updateCompany({ id: id as any, name: payload.name, description: payload.description, domain: payload.domain, website: payload.website })
      setData((prev) => prev.map((r) => (r.id === `company:${id}` ? { ...r, name: payload.name } : r)))
      toast.success("Company updated")
    } catch (err: any) {
      console.error(err)
      toast.error(err?.message || "Failed to update company")
    }
  }

  async function updateProjectSubmit(id: string, payload: { name: string; parentCompanyId: string; description?: string; url?: string }) {
    try {
      await updateProject({ id: id as any, title: payload.name, description: payload.description, url: payload.url })
      setData((prev) => prev.map((r) => (r.id === `project:${id}` ? { ...r, name: payload.name } : r)))
      toast.success("Project updated")
    } catch (err: any) {
      console.error(err)
      toast.error(err?.message || "Failed to update project")
    }
  }

  async function updateBlogSubmit(id: string, payload: { name: string; parentProjectId: string; description?: string }) {
    try {
      await updateBlog({ id: id as any, title: payload.name, description: payload.description })
      setData((prev) => prev.map((r) => (r.id === `blog:${id}` ? { ...r, name: payload.name } : r)))
      toast.success("Blog updated")
    } catch (err: any) {
      console.error(err)
      toast.error(err?.message || "Failed to update blog")
    }
  }

  async function updatePostSubmit(id: string, payload: any) {
    try {
      await updatePost({
        id: id as any,
        title: payload.name,
        topicDescription: payload.topicDescription,
        lengthInWords: payload.lengthInWords,
        toneOfVoice: payload.toneOfVoice,
        pointOfView: payload.pointOfView,
        language: payload.language,
        creativity: payload.creativity,
      })
      setData((prev) => prev.map((r) => (r.id === `post:${id}` ? { ...r, name: payload.name } : r)))
      toast.success("Post updated")
    } catch (err: any) {
      console.error(err)
      toast.error(err?.message || "Failed to update post")
    }
  }

  const columns: ColumnDef<z.infer<typeof schema>>[] = [
    {
      id: "drag",
      header: () => null,
      cell: ({ row }) => <DragHandle id={row.original.id} />,
    },
    {
      id: "select",
      header: ({ table }) => (
        <div className="flex items-center justify-center">
          <Checkbox
            checked={
              table.getIsAllPageRowsSelected() ||
              (table.getIsSomePageRowsSelected() && "indeterminate")
            }
            onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
            aria-label="Select all"
          />
        </div>
      ),
      cell: ({ row }) => (
        <div className="flex items-center justify-center">
          <Checkbox
            checked={row.getIsSelected()}
            onCheckedChange={(value) => row.toggleSelected(!!value)}
            aria-label="Select row"
          />
        </div>
      ),
      enableSorting: false,
      enableHiding: false,
    },
    {
      accessorKey: "name",
      header: "Name",
      cell: ({ row }) => {
        return <TableCellViewer item={row.original} />
      },
      enableHiding: false,
    },
    {
      accessorKey: "type",
      header: "Type",
      cell: ({ row }) => (
        <div className="w-32">
          <Badge variant="outline" className="text-muted-foreground px-1.5">
            {row.original.type}
          </Badge>
        </div>
      ),
    },
    {
      accessorKey: "parent",
      header: "Parent",
      cell: ({ row }) => {
        const parent = row.original.parent
        return (
          <div className="text-muted-foreground max-w-xs truncate" title={parent ?? ""}>
            {parent ?? "—"}
          </div>
        )
      },
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => {
        const status = row.original.status ?? "—"
        return (
          <Badge variant="outline" className="text-muted-foreground px-1.5">
            {status}
          </Badge>
        )
      },
    },
    {
      accessorKey: "createdAt",
      header: () => <div className="w-full text-right">Created</div>,
      cell: ({ row }) => {
        const formatted = new Intl.DateTimeFormat(undefined, {
          year: "numeric",
          month: "short",
          day: "2-digit",
        }).format(row.original.createdAt)
        return <div className="text-right text-muted-foreground">{formatted}</div>
      },
    },
    {
      id: "actions",
      cell: ({ row }) => (
        <div className="flex items-center gap-1 justify-end">
          <Button
            variant="ghost"
            size="icon"
            className="text-muted-foreground size-8 hover:bg-transparent"
            onClick={() => toggleFavorite(row.original)}
            aria-pressed={!!prefByRowId[row.original.id]?.favorite}
          >
            {prefByRowId[row.original.id]?.favorite ? <IconStarFilled /> : <IconStar />}
            <span className="sr-only">{prefByRowId[row.original.id]?.favorite ? "Unfavorite" : "Favorite"}</span>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="text-muted-foreground size-8 hover:bg-transparent"
            onClick={() => openEdit(row.original)}
          >
            <IconPencil />
            <span className="sr-only">Edit</span>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="text-muted-foreground size-8 hover:bg-transparent"
            onClick={() => openDelete(row.original)}
          >
            <IconTrash />
            <span className="sr-only">Delete</span>
          </Button>
        </div>
      ),
    },
  ]

  const table = useReactTable({
    data: tableData,
    columns,
    state: {
      sorting,
      columnVisibility,
      rowSelection,
      columnFilters,
      pagination,
    },
    getRowId: (row) => row.id.toString(),
    enableRowSelection: true,
    onRowSelectionChange: setRowSelection,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    // Keep sorting manual so custom order precedence is primary
    manualSorting: true,
    getFacetedRowModel: getFacetedRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
  })

  React.useEffect(() => {
    setColumnFilters(view === "all" ? [] : [{ id: "type", value: view }])
    setPagination((p) => ({ ...p, pageIndex: 0 }))
  }, [view])

  const [newType, setNewType] = React.useState<"company" | "project" | "blog" | "post" | null>(null)
  const [newModalOpen, setNewModalOpen] = React.useState(false)

  const companiesQuery = useQuery(api.companies.list, {}) || []
  const projectsQuery = useQuery(api.projects.list, {}) || []
  const blogsQuery = useQuery(api.blogs.list, {}) || []
  const postsQuery = useQuery(api.blogPosts.list, {}) || []

  const createCompany = useMutation(api.companies.create)
  const createProject = useMutation(api.projects.create)
  const createBlog = useMutation(api.blogs.create)
  const createPost = useMutation(api.blogPosts.create)
  const setFavoriteMutation = useMutation(api.preferences.setFavorite)
  const reorderMutation = useMutation(api.preferences.reorder)

  function openCreateModal(type: "company" | "project" | "blog" | "post") {
    setNewType(type)
    setNewModalOpen(true)
  }

  async function createNewItem(type: "company" | "project" | "blog" | "post", payload: any) {
    try {
      const now = Date.now()
      if (type === "company") {
        const { name, description, domain, website } = payload as { name: string; description?: string; domain?: string; website?: string }
        const id = await createCompany({ name, description, domain, website })
        setData((prev) => [{ id: `company:${id}`, type: "company", name, parent: undefined, createdAt: now, status: undefined }, ...prev])
        toast.success("Company created")
      } else if (type === "project") {
        const { name, parentCompanyId, description, url } = payload as { name: string; parentCompanyId: string; description?: string; url?: string }
        const id = await createProject({ companyId: parentCompanyId as any, title: name, description, url })
        const parentName = companiesQuery.find((c: any) => c._id === parentCompanyId)?.name ?? parentCompanyId
        setData((prev) => [{ id: `project:${id}`, type: "project", name, parent: parentName, createdAt: now, status: undefined }, ...prev])
        toast.success("Project created")
      } else if (type === "blog") {
        const { name, parentProjectId, description } = payload as { name: string; parentProjectId: string; description?: string }
        const id = await createBlog({ projectId: parentProjectId as any, title: name, description })
        const parentName = projectsQuery.find((p: any) => p._id === parentProjectId)?.title ?? parentProjectId
        setData((prev) => [{ id: `blog:${id}`, type: "blog", name, parent: parentName, createdAt: now, status: undefined }, ...prev])
        toast.success("Blog created")
      } else if (type === "post") {
        const { name, parentBlogId, topicDescription, lengthInWords, toneOfVoice, pointOfView, language, creativity } = payload as any
        const id = await createPost({
          blogId: parentBlogId as any,
          title: name,
          topicDescription,
          lengthInWords,
          toneOfVoice,
          pointOfView,
          language,
          creativity,
        })
        const parentName = blogsQuery.find((b: any) => b._id === parentBlogId)?.title ?? parentBlogId
        setData((prev) => [{ id: `post:${id}`, type: "post", name, parent: parentName, createdAt: now, status: undefined }, ...prev])
        toast.success("Post created")
      }
    } catch (err: any) {
      console.error(err)
      toast.error(err?.message || "Failed to create")
    }
  }

  function TablePane() {
    const visibleIds: UniqueIdentifier[] = table
      .getRowModel()
      .rows.map((r) => r.original.id)

    return (
      <div className="relative flex flex-col gap-4 overflow-auto px-4 lg:px-6">
        <div className="overflow-hidden rounded-lg border">
          <DndContext
            collisionDetection={closestCenter}
            modifiers={[restrictToVerticalAxis, restrictToParentElement]}
            onDragEnd={handleDragEnd}
            onDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onDragCancel={handleDragCancel}
            sensors={sensors}
            id={sortableId}
          >
            <Table>
              <TableHeader className="bg-muted sticky top-0 z-10">
                {table.getHeaderGroups().map((headerGroup) => (
                  <TableRow key={headerGroup.id}>
                    {headerGroup.headers.map((header) => {
                      return (
                        <TableHead key={header.id} colSpan={header.colSpan}>
                          {header.isPlaceholder
                            ? null
                            : flexRender(
                                header.column.columnDef.header,
                                header.getContext()
                              )}
                        </TableHead>
                      )
                    })}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody className="**:data-[slot=table-cell]:first:w-8">
                {table.getRowModel().rows?.length ? (
                  <SortableContext
                    items={visibleIds}
                    strategy={verticalListSortingStrategy}
                  >
                    {table.getRowModel().rows.map((row) => (
                      <DraggableRow key={row.id} row={row} />
                    ))}
                  </SortableContext>
                ) : (
                  <TableRow>
                    <TableCell colSpan={columns.length} className="h-24 text-center">
                      No results.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </DndContext>
        </div>
        <div className="flex items-center justify-between px-4">
          <div className="text-muted-foreground hidden flex-1 text-sm lg:flex">
            {table.getFilteredSelectedRowModel().rows.length} of{" "}
            {table.getFilteredRowModel().rows.length} row(s) selected.
          </div>
          <div className="flex w-full items-center gap-8 lg:w-fit">
            <div className="hidden items-center gap-2 lg:flex">
              <Label htmlFor="rows-per-page" className="text-sm font-medium">
                Rows per page
              </Label>
              <Select
                value={`${table.getState().pagination.pageSize}`}
                onValueChange={(value) => {
                  table.setPageSize(Number(value))
                }}
              >
                <SelectTrigger size="sm" className="w-20" id="rows-per-page">
                  <SelectValue placeholder={table.getState().pagination.pageSize} />
                </SelectTrigger>
                <SelectContent side="top">
                  {[10, 20, 30, 40, 50].map((pageSize) => (
                    <SelectItem key={pageSize} value={`${pageSize}`}>
                      {pageSize}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex w-fit items-center justify-center text-sm font-medium">
              Page {table.getState().pagination.pageIndex + 1} of{" "}
              {table.getPageCount()}
            </div>
            <div className="ml-auto flex items-center gap-2 lg:ml-0">
              <Button
                variant="outline"
                className="hidden h-8 w-8 p-0 lg:flex"
                onClick={() => table.setPageIndex(0)}
                disabled={!table.getCanPreviousPage()}
              >
                <span className="sr-only">Go to first page</span>
                <IconChevronsLeft />
              </Button>
              <Button
                variant="outline"
                className="size-8"
                size="icon"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
              >
                <span className="sr-only">Go to previous page</span>
                <IconChevronLeft />
              </Button>
              <Button
                variant="outline"
                className="size-8"
                size="icon"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
              >
                <span className="sr-only">Go to next page</span>
                <IconChevronRight />
              </Button>
              <Button
                variant="outline"
                className="hidden size-8 lg:flex"
                size="icon"
                onClick={() => table.setPageIndex(table.getPageCount() - 1)}
                disabled={!table.getCanNextPage()}
              >
                <span className="sr-only">Go to last page</span>
                <IconChevronsRight />
              </Button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    document.body.style.cursor = ""
    if (!active || !over) return
    const activeId = String(active.id)
    const overId = String(over.id)
    if (activeId === overId) return
    const currentVisible = table.getRowModel().rows.map((r) => r.original.id)
    const oldIndex = currentVisible.indexOf(activeId)
    const newIndex = currentVisible.indexOf(overId)
    if (oldIndex < 0 || newIndex < 0) return
    const newOrderIds = arrayMove(currentVisible, oldIndex, newIndex)

    const existingOrders = newOrderIds
      .map((id) => prefByRowId[id]?.order)
      .filter((o) => typeof o === "number" && isFinite(o)) as number[]
    const base = existingOrders.length ? Math.min(...existingOrders) : 1
    const items = newOrderIds.map((rowId, idx) => {
      const { type, id } = parseRowId(rowId)
      return { entityType: type, entityId: id as any, order: base + idx }
    })
    reorderMutation({ items }).catch((err: any) => {
      console.error(err)
      toast.error(err?.message || "Failed to reorder")
    })
  }

  function handleDragStart() {}

  function handleDragOver(event: any) {
    const overId = event?.over ? String(event.over.id) : null
    const isFav = overId ? !!prefByRowId[overId]?.favorite : false
    document.body.style.cursor = isFav ? "not-allowed" : ""
  }

  function handleDragCancel() {
    document.body.style.cursor = ""
  }

  async function toggleFavorite(row: z.infer<typeof schema>) {
    const { type, id } = parseRowId(row.id)
    const current = !!prefByRowId[row.id]?.favorite
    try {
      await setFavoriteMutation({ entityType: type as any, entityId: id as any, favorite: !current })
    } catch (err: any) {
      console.error(err)
      toast.error(err?.message || "Failed to toggle favorite")
    }
  }

  return (
    <Tabs value={view} onValueChange={(v) => setView(v as any)} className="w-full flex-col justify-start gap-6">
      <div className="flex items-center justify-between px-4 lg:px-6">
        <Label htmlFor="view-selector" className="sr-only">
          View
        </Label>
        <Select value={view} onValueChange={(v) => setView(v as any)}>
          <SelectTrigger
            className="flex w-fit @4xl/main:hidden"
            size="sm"
            id="view-selector"
          >
            <SelectValue placeholder="Select a view" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All</SelectItem>
            <SelectItem value="company">Companies</SelectItem>
            <SelectItem value="project">Projects</SelectItem>
            <SelectItem value="blog">Blogs</SelectItem>
            <SelectItem value="post">Posts</SelectItem>
          </SelectContent>
        </Select>
        <TabsList className="**:data-[slot=badge]:bg-muted-foreground/30 hidden **:data-[slot=badge]:size-5 **:data-[slot=badge]:rounded-full **:data-[slot=badge]:px-1 @4xl/main:flex">
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="company">
            Companies <Badge variant="secondary">{counts.company}</Badge>
          </TabsTrigger>
          <TabsTrigger value="project">
            Projects <Badge variant="secondary">{counts.project}</Badge>
          </TabsTrigger>
          <TabsTrigger value="blog">
            Blogs <Badge variant="secondary">{counts.blog}</Badge>
          </TabsTrigger>
          <TabsTrigger value="post">
            Posts <Badge variant="secondary">{counts.post}</Badge>
          </TabsTrigger>
        </TabsList>
        <div className="flex items-center gap-2">
          <div className="w-44 sm:w-60">
            <Input
              icon={<IconSearch className="size-4 text-muted-foreground" />}
              inputSize="sm"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name"
              aria-label="Search by name"
            />
          </div>
          {/* Batch delete button appears when rows are selected */}
          {table.getFilteredSelectedRowModel().rows.length > 0 && (
            <Button
              variant="destructive"
              size="sm"
              onClick={openBatchDelete}
            >
              <IconTrash />
              <span className="hidden lg:inline">Delete Selected</span>
              <span className="lg:hidden">Delete</span>
            </Button>
          )}
          <Button
            variant={showFavoritesOnly ? "secondary" : "outline"}
            size="sm"
            onClick={() => setShowFavoritesOnly((v) => !v)}
            aria-pressed={showFavoritesOnly}
          >
            {showFavoritesOnly ? <IconStarFilled /> : <IconStar />}
            <span className="hidden lg:inline">Favorites</span>
            <span className="lg:hidden">Fav</span>
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <IconLayoutColumns />
                <span className="hidden lg:inline">Customize Columns</span>
                <span className="lg:hidden">Columns</span>
                <IconChevronDown />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              {table
                .getAllColumns()
                .filter(
                  (column) =>
                    typeof column.accessorFn !== "undefined" &&
                    column.getCanHide()
                )
                .map((column) => {
                  return (
                    <DropdownMenuCheckboxItem
                      key={column.id}
                      className="capitalize"
                      checked={column.getIsVisible()}
                      onCheckedChange={(value) =>
                        column.toggleVisibility(!!value)
                      }
                    >
                      {column.id}
                    </DropdownMenuCheckboxItem>
                  )
                })}
            </DropdownMenuContent>
          </DropdownMenu>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <IconPlus />
                <span className="hidden lg:inline">Add Element</span>
                <span className="lg:hidden">Add</span>
                <IconChevronDown />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem onClick={() => openCreateModal("company")}>Company</DropdownMenuItem>
              <DropdownMenuItem onClick={() => openCreateModal("project")}>Project</DropdownMenuItem>
              <DropdownMenuItem onClick={() => openCreateModal("blog")}>Blog</DropdownMenuItem>
              <DropdownMenuItem onClick={() => openCreateModal("post")}>Post</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      {newType === "company" && (
        <AddCompanyModal
          open={newModalOpen}
          onOpenChange={setNewModalOpen}
          existingCompanies={companiesQuery.map((c: any) => ({ id: c._id, name: c.name }))}
          onCreate={({ name, description, domain, website }) => {
            createNewItem("company", { name, description, domain, website })
            setNewModalOpen(false)
          }}
        />
      )}
      {editType === "company" && (
        <AddCompanyModal
          open={editModalOpen}
          onOpenChange={setEditModalOpen}
          existingCompanies={companiesQuery.map((c: any) => ({ id: c._id, name: c.name }))}
          existingCompany={editContext}
          onUpdate={(id, payload) => {
            updateCompanySubmit(id, payload)
            setEditModalOpen(false)
            setEditContext(null)
            setEditType(null)
          }}
          onCreate={() => {}}
        />
      )}
      {newType === "project" && (
        <AddProjectModal
          open={newModalOpen}
          onOpenChange={setNewModalOpen}
          companies={companiesQuery.map((c: any) => ({ id: c._id, name: c.name }))}
          existingProjects={projectsQuery.map((p: any) => ({ id: p._id, title: p.title }))}
          onCreate={({ name, parentCompanyId, description, url }) => {
            createNewItem("project", { name, parentCompanyId, description, url })
            setNewModalOpen(false)
          }}
        />
      )}
      {editType === "project" && (
        <AddProjectModal
          open={editModalOpen}
          onOpenChange={setEditModalOpen}
          companies={companiesQuery.map((c: any) => ({ id: c._id, name: c.name }))}
          existingProjects={projectsQuery.map((p: any) => ({ id: p._id, title: p.title }))}
          existingProject={editContext}
          onUpdate={(id, payload) => {
            updateProjectSubmit(id, payload)
            setEditModalOpen(false)
            setEditContext(null)
            setEditType(null)
          }}
          onCreate={() => {}}
        />
      )}
      {newType === "blog" && (
        <AddBlogModal
          open={newModalOpen}
          onOpenChange={setNewModalOpen}
          projects={projectsQuery.map((p: any) => ({ id: p._id, name: p.title }))}
          existingBlogs={blogsQuery.map((b: any) => ({ id: b._id, title: b.title }))}
          onCreate={({ name, parentProjectId, description }) => {
            createNewItem("blog", { name, parentProjectId, description })
            setNewModalOpen(false)
          }}
        />
      )}
      {editType === "blog" && (
        <AddBlogModal
          open={editModalOpen}
          onOpenChange={setEditModalOpen}
          projects={projectsQuery.map((p: any) => ({ id: p._id, name: p.title }))}
          existingBlogs={blogsQuery.map((b: any) => ({ id: b._id, title: b.title }))}
          existingBlog={editContext}
          onUpdate={(id, payload) => {
            updateBlogSubmit(id, payload)
            setEditModalOpen(false)
            setEditContext(null)
            setEditType(null)
          }}
          onCreate={() => {}}
        />
      )}
      {newType === "post" && (
        <AddPostModal
          open={newModalOpen}
          onOpenChange={setNewModalOpen}
          blogs={blogsQuery.map((b: any) => ({ id: b._id, name: b.title }))}
          existingPosts={postsQuery.map((p: any) => ({ id: p._id, title: p.title, blogId: p.blogId }))}
          onCreate={(payload) => {
            createNewItem("post", payload)
            setNewModalOpen(false)
          }}
        />
      )}
      {editType === "post" && (
        <AddPostModal
          open={editModalOpen}
          onOpenChange={setEditModalOpen}
          blogs={blogsQuery.map((b: any) => ({ id: b._id, name: b.title }))}
          existingPosts={postsQuery.map((p: any) => ({ id: p._id, title: p.title, blogId: p.blogId }))}
          existingPost={editContext}
          onUpdate={(id, payload) => {
            updatePostSubmit(id, payload)
            setEditModalOpen(false)
            setEditContext(null)
            setEditType(null)
          }}
          onCreate={() => {}}
        />
      )}
      <TabsContent value="all">
        <TablePane />
      </TabsContent>
      <TabsContent value="company">
        <TablePane />
      </TabsContent>
      <TabsContent value="project">
        <TablePane />
      </TabsContent>
      <TabsContent value="blog">
        <TablePane />
      </TabsContent>
      <TabsContent value="post">
        <TablePane />
      </TabsContent>
      <TabsContent
        value="outline"
        className="relative flex flex-col gap-4 overflow-auto px-4 lg:px-6"
      >
        <div className="overflow-hidden rounded-lg border">
          <DndContext
            collisionDetection={closestCenter}
            modifiers={[restrictToVerticalAxis, restrictToParentElement]}
            onDragEnd={handleDragEnd}
            onDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onDragCancel={handleDragCancel}
            sensors={sensors}
            id={sortableId}
          >
            <Table>
              <TableHeader className="bg-muted sticky top-0 z-10">
                {table.getHeaderGroups().map((headerGroup) => (
                  <TableRow key={headerGroup.id}>
                    {headerGroup.headers.map((header) => {
                      return (
                        <TableHead key={header.id} colSpan={header.colSpan}>
                          {header.isPlaceholder
                            ? null
                            : flexRender(
                              header.column.columnDef.header,
                              header.getContext()
                            )}
                        </TableHead>
                      )
                    })}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody className="**:data-[slot=table-cell]:first:w-8">
                {table.getRowModel().rows?.length ? (
                  <SortableContext
                    items={dataIds}
                    strategy={verticalListSortingStrategy}
                  >
                    {table.getRowModel().rows.map((row) => (
                      <DraggableRow key={row.id} row={row} />
                    ))}
                  </SortableContext>
                ) : (
                  <TableRow>
                    <TableCell
                      colSpan={columns.length}
                      className="h-24 text-center"
                    >
                      No results.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </DndContext>
        </div>
        <div className="flex items-center justify-between px-4">
          <div className="text-muted-foreground hidden flex-1 text-sm lg:flex">
            {table.getFilteredSelectedRowModel().rows.length} of{" "}
            {table.getFilteredRowModel().rows.length} row(s) selected.
          </div>
          <div className="flex w-full items-center gap-8 lg:w-fit">
            <div className="hidden items-center gap-2 lg:flex">
              <Label htmlFor="rows-per-page" className="text-sm font-medium">
                Rows per page
              </Label>
              <Select
                value={`${table.getState().pagination.pageSize}`}
                onValueChange={(value) => {
                  table.setPageSize(Number(value))
                }}
              >
                <SelectTrigger size="sm" className="w-20" id="rows-per-page">
                  <SelectValue
                    placeholder={table.getState().pagination.pageSize}
                  />
                </SelectTrigger>
                <SelectContent side="top">
                  {[10, 20, 30, 40, 50].map((pageSize) => (
                    <SelectItem key={pageSize} value={`${pageSize}`}>
                      {pageSize}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex w-fit items-center justify-center text-sm font-medium">
              Page {table.getState().pagination.pageIndex + 1} of{" "}
              {table.getPageCount()}
            </div>
            <div className="ml-auto flex items-center gap-2 lg:ml-0">
              <Button
                variant="outline"
                className="hidden h-8 w-8 p-0 lg:flex"
                onClick={() => table.setPageIndex(0)}
                disabled={!table.getCanPreviousPage()}
              >
                <span className="sr-only">Go to first page</span>
                <IconChevronsLeft />
              </Button>
              <Button
                variant="outline"
                className="size-8"
                size="icon"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
              >
                <span className="sr-only">Go to previous page</span>
                <IconChevronLeft />
              </Button>
              <Button
                variant="outline"
                className="size-8"
                size="icon"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
              >
                <span className="sr-only">Go to next page</span>
                <IconChevronRight />
              </Button>
              <Button
                variant="outline"
                className="hidden size-8 lg:flex"
                size="icon"
                onClick={() => table.setPageIndex(table.getPageCount() - 1)}
                disabled={!table.getCanNextPage()}
              >
                <span className="sr-only">Go to last page</span>
                <IconChevronsRight />
              </Button>
            </div>
          </div>
        </div>
      </TabsContent>
      {/* Delete confirmation dialog */}
      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {deleteContext ? `Delete ${deleteContext.type}` : "Delete"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {deleteContext
                ? `Are you sure you want to delete "${deleteContext.name}"? This will permanently remove it.`
                : "Are you sure you want to delete this item?"}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {/* Batch delete confirmation dialog */}
      <AlertDialog open={batchDeleteOpen} onOpenChange={setBatchDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {`Delete ${batchDeleteTargets.length} selected item(s)`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently remove the selected items. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmBatchDelete}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Tabs>
  )
}

function TableCellViewer({ item }: { item: z.infer<typeof schema> }) {
  const isMobile = useIsMobile()

  const created = new Intl.DateTimeFormat(undefined, {
    year: "numeric",
    month: "short",
    day: "2-digit",
  }).format(item.createdAt)

  return (
    <Drawer direction={isMobile ? "bottom" : "right"}>
      <DrawerTrigger asChild>
        <Button variant="link" className="text-foreground w-fit px-0 text-left">
          {item.name}
        </Button>
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader className="gap-1">
          <DrawerTitle>{item.name}</DrawerTitle>
          <DrawerDescription>
            {item.type}
          </DrawerDescription>
        </DrawerHeader>
        <div className="flex flex-col gap-4 overflow-y-auto px-4 text-sm">
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
              <span className="text-muted-foreground">Type</span>
              <span className="font-medium">{item.type}</span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-muted-foreground">Parent</span>
              <span className="font-medium">{item.parent ?? "—"}</span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-muted-foreground">Created</span>
              <span className="font-medium">{created}</span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-muted-foreground">Status</span>
              <span className="font-medium">{item.status ?? "—"}</span>
            </div>
          </div>
        </div>
        <DrawerFooter>
          <DrawerClose asChild>
            <Button variant="outline">Close</Button>
          </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  )
}
