"use client"

import { useQuery } from "convex/react"
import { api } from "convex/_generated/api"
import type { Doc, Id } from "convex/_generated/dataModel"

export type GeneratorData = {
  companies: Array<Doc<"companies">>
  projects: Array<Doc<"projects">>
  blogs: Array<Doc<"blogs">>
  posts: Array<Doc<"blogPosts">>
}

export function useGeneratorData(): GeneratorData {
  const companies = useQuery(api.companies.list, {}) ?? []
  const projects = useQuery(api.projects.list, {}) ?? []
  const blogs = useQuery(api.blogs.list, {}) ?? []
  const posts = useQuery(api.blogPosts.list, {}) ?? []
  return { companies, projects, blogs, posts }
}

export function countProjectsByCompany(projects: Array<Doc<"projects">>) {
  const map = new Map<Id<"companies">, number>()
  for (const p of projects) {
    map.set(p.companyId, (map.get(p.companyId) ?? 0) + 1)
  }
  return map
}

export function countBlogsByProject(blogs: Array<Doc<"blogs">>) {
  const map = new Map<Id<"projects">, number>()
  for (const b of blogs) {
    map.set(b.projectId, (map.get(b.projectId) ?? 0) + 1)
  }
  return map
}

export function countPostsByBlog(posts: Array<Doc<"blogPosts">>) {
  const map = new Map<Id<"blogs">, number>()
  for (const p of posts) {
    map.set(p.blogId, (map.get(p.blogId) ?? 0) + 1)
  }
  return map
}
