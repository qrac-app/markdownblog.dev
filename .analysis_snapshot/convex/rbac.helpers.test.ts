import { convexTest } from "convex-test";
import { expect, test } from "vitest";
import schema from "./schema";
import { canAdminCompany, canEditCompany, canEditProject, canEditBlog, canEditPost, canViewPost } from "./lib/accessControl";

test("RBAC helpers enforce roles across entities", async () => {
  const t = convexTest(schema);
  await t.run(async (ctx) => {
    const userOwner = "u_owner";
    const userAdmin = "u_admin";
    const userEditor = "u_editor";
    const userViewer = "u_viewer";
    const userOther = "u_other";

    const now = Date.now();
    const companyId = await ctx.db.insert("companies", { userId: userOwner, name: "C", createdAt: now, updatedAt: now, description: undefined, website: undefined });
    await ctx.db.insert("companyMembers", { companyId, userId: userOwner, role: "owner", createdAt: now });
    await ctx.db.insert("companyMembers", { companyId, userId: userAdmin, role: "admin", createdAt: now });
    await ctx.db.insert("companyMembers", { companyId, userId: userEditor, role: "editor", createdAt: now });
    await ctx.db.insert("companyMembers", { companyId, userId: userViewer, role: "viewer", createdAt: now });

    const projectId = await ctx.db.insert("projects", { userId: userOwner, companyId, title: "P", description: undefined, url: undefined, createdAt: now, updatedAt: now });
    const blogId = await ctx.db.insert("blogs", { projectId, title: "B", description: undefined, url: undefined, slug: "b", createdAt: now, updatedAt: now, metaDescription: undefined });
    const postId = await ctx.db.insert("blogPosts", {
      blogId,
      userId: userOwner,
      title: "Post",
      url: undefined,
      slug: "post",
      metaTitle: undefined,
      metaDescription: undefined,
      featuredImageId: undefined,
      topicDescription: undefined,
      htmlContent: "",
      markdownContent: "",
      aiOutputContent: undefined,
      generationStatus: "initialized",
      lengthInWords: 1000,
      toneOfVoice: "authoritative",
      pointOfView: "second-person",
      targetAudience: undefined,
      language: "en",
      creativity: 1,
      importantNotes: undefined,
      includeTables: false,
      includeBulletPoints: true,
      includeQuotes: false,
      dontUseEmDashes: true,
      inlineSources: false,
      sharePassword: undefined,
      shareExpirationDate: undefined,
      publishedAt: undefined,
      publicationStatus: "draft",
      createdAt: now,
      updatedAt: now,
    });

    const company = await ctx.db.get(companyId);
    if (!company) throw new Error("missing company");
    const project = await ctx.db.get(projectId);
    if (!project) throw new Error("missing project");
    const blog = await ctx.db.get(blogId);
    if (!blog) throw new Error("missing blog");
    const post = await ctx.db.get(postId);
    if (!post) throw new Error("missing post");

    expect(await canAdminCompany(ctx, userOwner, companyId)).toBe(true);
    expect(await canAdminCompany(ctx, userAdmin, companyId)).toBe(true);
    expect(await canAdminCompany(ctx, userEditor, companyId)).toBe(false);
    expect(await canAdminCompany(ctx, userViewer, companyId)).toBe(false);
    expect(await canAdminCompany(ctx, userOther, companyId)).toBe(false);

    expect(await canEditCompany(ctx, userOwner, companyId)).toBe(true);
    expect(await canEditCompany(ctx, userAdmin, companyId)).toBe(true);
    expect(await canEditCompany(ctx, userEditor, companyId)).toBe(true);
    expect(await canEditCompany(ctx, userViewer, companyId)).toBe(false);
    expect(await canEditCompany(ctx, userOther, companyId)).toBe(false);

    expect(await canEditProject(ctx, userOwner, project)).toBe(true);
    expect(await canEditProject(ctx, userAdmin, project)).toBe(true);
    expect(await canEditProject(ctx, userEditor, project)).toBe(true);
    expect(await canEditProject(ctx, userViewer, project)).toBe(false);
    expect(await canEditProject(ctx, userOther, project)).toBe(false);

    expect(await canEditBlog(ctx, userOwner, blog)).toBe(true);
    expect(await canEditBlog(ctx, userAdmin, blog)).toBe(true);
    expect(await canEditBlog(ctx, userEditor, blog)).toBe(true);
    expect(await canEditBlog(ctx, userViewer, blog)).toBe(false);
    expect(await canEditBlog(ctx, userOther, blog)).toBe(false);

    expect(await canViewPost(ctx, userOwner, post)).toBe(true);
    expect(await canViewPost(ctx, userAdmin, post)).toBe(true);
    expect(await canViewPost(ctx, userEditor, post)).toBe(true);
    expect(await canViewPost(ctx, userViewer, post)).toBe(true);
    expect(await canViewPost(ctx, userOther, post)).toBe(false);

    expect(await canEditPost(ctx, userOwner, post)).toBe(true);
    expect(await canEditPost(ctx, userAdmin, post)).toBe(true);
    expect(await canEditPost(ctx, userEditor, post)).toBe(true);
    expect(await canEditPost(ctx, userViewer, post)).toBe(false);
    expect(await canEditPost(ctx, userOther, post)).toBe(false);
  });
});
