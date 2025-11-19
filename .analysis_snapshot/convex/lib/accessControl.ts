import type { MutationCtx, QueryCtx } from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";

type AnyCtx = MutationCtx | QueryCtx;
type Role = "owner" | "admin" | "editor" | "viewer";

async function getMembership(ctx: AnyCtx, companyId: Id<"companies">, userId: string) {
  return await ctx.db
    .query("companyMembers")
    .withIndex("by_company_and_user", (q) => q.eq("companyId", companyId).eq("userId", userId))
    .unique();
}

function hasRole(role: Role | undefined, allowed: ReadonlyArray<Role>): boolean {
  return role !== undefined && allowed.includes(role);
}

export async function canAdminCompany(ctx: AnyCtx, userId: string, companyId: Id<"companies">): Promise<boolean> {
  const m = await getMembership(ctx, companyId, userId);
  return hasRole(m?.role as Role | undefined, ["owner", "admin"]);
}

export async function canEditCompany(ctx: AnyCtx, userId: string, companyId: Id<"companies">): Promise<boolean> {
  const m = await getMembership(ctx, companyId, userId);
  return hasRole(m?.role as Role | undefined, ["owner", "admin", "editor"]);
}

export async function canEditProject(ctx: AnyCtx, userId: string, project: Doc<"projects">): Promise<boolean> {
  const m = await getMembership(ctx, project.companyId, userId);
  const isOwner = project.userId === userId;
  return isOwner || hasRole(m?.role as Role | undefined, ["owner", "admin", "editor"]);
}

export async function canEditBlog(ctx: AnyCtx, userId: string, blog: Doc<"blogs">): Promise<boolean> {
  const project = await ctx.db.get(blog.projectId);
  if (!project) return false;
  return await canEditProject(ctx, userId, project);
}

export async function canEditPost(ctx: AnyCtx, userId: string, post: Doc<"blogPosts">): Promise<boolean> {
  const blog = await ctx.db.get(post.blogId);
  if (!blog) return false;
  const project = await ctx.db.get(blog.projectId);
  if (!project) return false;
  const m = await getMembership(ctx, project.companyId, userId);
  const isAuthor = post.userId === userId;
  const isProjectOwner = project.userId === userId;
  return isAuthor || isProjectOwner || hasRole(m?.role as Role | undefined, ["owner", "admin", "editor"]);
}

export async function canViewPost(ctx: AnyCtx, userId: string, post: Doc<"blogPosts">): Promise<boolean> {
  const blog = await ctx.db.get(post.blogId);
  if (!blog) return false;
  const project = await ctx.db.get(blog.projectId);
  if (!project) return false;
  const m = await getMembership(ctx, project.companyId, userId);
  const isAuthor = post.userId === userId;
  const isProjectOwner = project.userId === userId;
  return Boolean(m) || isAuthor || isProjectOwner;
}
