import type { Doc } from "convex/_generated/dataModel"
import { Editor } from "@tiptap/react"
import StarterKit from "@tiptap/starter-kit"
import { TaskList } from "@tiptap/extension-task-list"
import { TaskItem } from "@tiptap/extension-task-item"
import Placeholder from "@tiptap/extension-placeholder"
import { Markdown } from "tiptap-markdown"

export function sanitizeFileBase(input: string): string {
  return (input || "post")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

export function formatDateForFilename(ts?: number): string {
  try {
    const d = ts ? new Date(ts) : new Date()
    // en-CA yields YYYY-MM-DD
    return new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit" }).format(d)
  } catch {
    const d = ts ? new Date(ts) : new Date()
    return d.toISOString().slice(0, 10)
  }
}

export function downloadFile(fileName: string, content: string, mimeType: string): void {
  const blob = new Blob([content ?? ""], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = fileName || "download.txt"
  document.body.appendChild(a)
  a.click()
  a.remove()
  // Delay revocation to avoid 0-byte downloads in some browsers
  setTimeout(() => {
    URL.revokeObjectURL(url)
  }, 2000)
}

export function buildPostFileName(post: Doc<"blogPosts">, ext: "html" | "md"): string {
  const base = sanitizeFileBase(post.slug || post.title)
  const stamp = formatDateForFilename(post.updatedAt || post.createdAt)
  return `${base}-${stamp}.${ext}`
}

export function convertMarkdownToHTML(content: string): string {
  const tempEditor = new Editor({
    extensions: [
      StarterKit,
      TaskList,
      TaskItem.configure({ nested: true }),
      Placeholder.configure({ placeholder: "Start typing..." }),
      Markdown.configure({ html: true, transformCopiedText: true, transformPastedText: true, linkify: true, breaks: true }),
    ],
  })
  tempEditor.commands.setContent(content)
  const html = tempEditor.getHTML()
  tempEditor.destroy()
  return html
}

export function getHtmlForDownload(post: Doc<"blogPosts">): string {
  const html = (post.htmlContent ?? "").trim()
  if (html) return html
  const md = (post.markdownContent ?? post.aiOutputContent ?? "").trim()
  if (!md) return ""
  return convertMarkdownToHTML(md)
}

export function getMarkdownForDownload(post: Doc<"blogPosts">): string {
  const md = (post.markdownContent ?? post.aiOutputContent ?? "").trim()
  return md
}
