"use client"

import { useNavigate, useSearch } from "@tanstack/react-router"

type SelectionSearch = {
  companyId?: string
  projectId?: string
  blogId?: string
  postId?: string
}

export function useGeneratorSelection() {
  const search = useSearch({ from: "/dashboard/generator" }) as SelectionSearch
  const navigate = useNavigate({ from: "/dashboard/generator" })

  const setSearch = (next: Partial<SelectionSearch>) => {
    navigate({
      search: (prev) => ({ ...prev, ...next }),
      replace: true,
    })
  }

  const selectCompany = (companyId: string) => {
    setSearch({ companyId, projectId: undefined, blogId: undefined, postId: undefined })
  }

  const selectProject = (projectId: string, companyId?: string) => {
    setSearch({ companyId: companyId ?? search.companyId, projectId, blogId: undefined, postId: undefined })
  }

  const selectBlog = (blogId: string, projectId?: string, companyId?: string) => {
    setSearch({
      companyId: companyId ?? search.companyId,
      projectId: projectId ?? search.projectId,
      blogId,
      postId: undefined,
    })
  }

  const selectPost = (postId: string, blogId?: string, projectId?: string, companyId?: string) => {
    setSearch({
      companyId: companyId ?? search.companyId,
      projectId: projectId ?? search.projectId,
      blogId: blogId ?? search.blogId,
      postId,
    })
  }

  const clearSelection = () => {
    setSearch({ postId: undefined, blogId: undefined, projectId: undefined, companyId: undefined })
  }

  const clearPostSelection = () => {
    setSearch({ postId: undefined })
  }

  return {
    search,
    selectCompany,
    selectProject,
    selectBlog,
    selectPost,
    clearSelection,
    clearPostSelection,
  }
}
