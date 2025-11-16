import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

// https://docs.convex.dev/database/schemas
export default defineSchema({
  // Company Management (top-level context)
  companies: defineTable({
    userId: v.string(),
    name: v.string(),
    description: v.optional(v.string()),
    website: v.optional(v.string()), // Canonical website URL for Firecrawl scraping
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_user", ["userId"]),

  // API Keys for REST API Access (replace with https://better-auth.vercel.app/docs/plugins/api-key)
  apiKeys: defineTable({
    userId: v.string(),
    keyHash: v.string(), // Hashed version of the API key for security
    name: v.string(), // User-friendly name for the key
    lastUsedAt: v.optional(v.number()),
    expiresAt: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_keyHash", ["keyHash"]),

  // Project (Website/Brand) Management
  projects: defineTable({
    userId: v.string(),
    companyId: v.id("companies"),
    title: v.string(),
    description: v.optional(v.string()),
    url: v.optional(v.string()), // Website URL for Firecrawl scraping
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_company", ["companyId"]),

  projectKeywords: defineTable({
    projectId: v.id("projects"),
    keyword: v.string(),
    createdAt: v.number(),
  }).index("by_project", ["projectId"]),

  // Blog (Major Topic) Management
  blogs: defineTable({
    projectId: v.id("projects"),
    title: v.string(),
    description: v.optional(v.string()),
    url: v.optional(v.string()), // Website URL for Firecrawl scraping
    slug: v.optional(v.string()),
    metaDescription: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_project", ["projectId"]) 
    .index("by_slug", ["slug"]),

  // Blog Keywords
  blogKeywords: defineTable({
    blogId: v.id("blogs"),
    keyword: v.string(),
    createdAt: v.number(),
  })
    .index("by_blog", ["blogId"])
    .index("by_keyword", ["keyword"]),

  blogGuidelines: defineTable({
    blogId: v.id("blogs"),
    guidelineType: v.union(
      v.literal("important"),
      v.literal("formatting"),
      v.literal("style"),
      v.literal("tone")
    ),
    content: v.optional(v.string()),
    selectedOptions: v.optional(v.array(v.string())),
    order: v.number(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_blog", ["blogId"])
    .index("by_blog_and_order", ["blogId", "order"]),

  // Company Memberships (RBAC)
  companyMembers: defineTable({
    companyId: v.id("companies"),
    userId: v.string(),
    role: v.union(
      v.literal("owner"),
      v.literal("admin"),
      v.literal("editor"),
      v.literal("viewer")
    ),
    createdAt: v.number(),
  })
    .index("by_company", ["companyId"])
    .index("by_user", ["userId"])
    .index("by_company_and_user", ["companyId", "userId"]),

  // Company-level default generation preferences for the prompt itself, not in the frontend!
  companyPreferences: defineTable({
    companyId: v.id("companies"),
    language: v.optional(v.string()),
    length: v.optional(v.number()), // 1-5k in frontend
    toneOfVoice: v.optional(
      v.union(
        v.literal("authoritative"),
        v.literal("conversational"),
        v.literal("educational"),
        v.literal("technical"),
        v.literal("analytical"),
        v.literal("inspirational"),
        v.literal("empathetic")
      )
    ),
    pointOfView: v.optional(
      v.union(
        v.literal("second-person"),
        v.literal("first-person-plural"),
        v.literal("third-person")
      )
    ),
    creativity: v.optional(v.number()), // 0.0-2.0 (validate in mutations)
    includeTables: v.optional(v.boolean()),
    includeBulletPoints: v.optional(v.boolean()),
    includeQuotes: v.optional(v.boolean()),
    dontUseEmDashes: v.optional(v.boolean()),
    inlineSources: v.optional(v.boolean()),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_company", ["companyId"]),

  // Unified Sources (references across company, project, blog, post)
  sources: defineTable({
    entityType: v.union(
      v.literal("company"),
      v.literal("project"),
      v.literal("blog"),
      v.literal("post")
    ),
    entityId: v.union(
      v.id("companies"),
      v.id("projects"),
      v.id("blogs"),
      v.id("blogPosts")
    ),
    url: v.string(),
    title: v.optional(v.string()),
    description: v.optional(v.string()),
    order: v.number(),
    createdAt: v.number(),
  })
    .index("by_entityType_and_entityId", ["entityType", "entityId"])
    .index("by_entityType_and_entityId_and_order", ["entityType", "entityId", "order"])
    .searchIndex("search_title", { searchField: "title", filterFields: ["entityType", "entityId"] })
    .searchIndex("search_description", { searchField: "description", filterFields: ["entityType", "entityId"] }),

  // Blog Post Management (Core Entity)
  blogPosts: defineTable({
    blogId: v.id("blogs"),
    userId: v.string(), // (author)

    // Post Identity
    title: v.string(),
    url: v.optional(v.string()), // Website URL for visiting generated posts created via plugin
    slug: v.string(),

    // SEO Metadata
    metaTitle: v.optional(v.string()),
    metaDescription: v.optional(v.string()),
    featuredImageId: v.optional(v.id("postAttachments")),

    // Content
    topicDescription: v.optional(v.string()),
    htmlContent: v.string(), // TipTap HTML (editable version)
    markdownContent: v.string(), // Generated from HTML (read-only export version)
    aiOutputContent: v.optional(v.string()), // AI Markdown output

    // Generation Status Enum
    generationStatus: v.union(
      v.literal("initialized"),
      v.literal("gathering_information"),
      v.literal("outlining"),
      v.literal("generating_content"),
      v.literal("done"),
      v.literal("failed")
    ),

    // Generation Settings
    lengthInWords: v.number(), // 1-5k in frontend
    toneOfVoice: v.union(
      v.literal("authoritative"),
      v.literal("conversational"),
      v.literal("educational"),
      v.literal("technical"),
      v.literal("analytical"),
      v.literal("inspirational"),
      v.literal("empathetic")
    ),
    pointOfView: v.union(
      v.literal("second-person"),
      v.literal("first-person-plural"),
      v.literal("third-person")
    ),
    targetAudience: v.optional(v.string()),
    language: v.string(), // ISO 639-1 code (e.g., "en", "es", "de")
    creativity: v.number(), // 0.0-2.0 (validate in mutations)

    // Additional Settings
    importantNotes: v.optional(v.string()),
    includeTables: v.boolean(),
    includeBulletPoints: v.boolean(),
    includeQuotes: v.boolean(),
    dontUseEmDashes: v.boolean(), // Reduce AI-like writing
    inlineSources: v.boolean(), // Inline vs. end section sources

    // Sharing Settings
    sharePassword: v.optional(v.string()), // Hashed password for preview access
    shareExpirationDate: v.optional(v.number()), // Unix timestamp when share expires

    // Timestamps
    publishedAt: v.optional(v.number()),
    publicationStatus: v.union(
      v.literal("draft"),
      v.literal("scheduled"),
      v.literal("published"),
      v.literal("archived")
    ),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_blog", ["blogId"])
    .index("by_user", ["userId"])
    .index("by_user_and_status", ["userId", "generationStatus"]) 
    .index("by_generation_status", ["generationStatus"])
    .index("by_slug", ["slug"])
    .index("by_blog_and_slug", ["blogId", "slug"])
    .index("by_publication_status", ["publicationStatus"])
    .index("by_blog_and_created", ["blogId", "createdAt"])
    .searchIndex("search_title", { searchField: "title", filterFields: ["blogId", "userId", "generationStatus", "publicationStatus"] })
    .searchIndex("search_content", { searchField: "markdownContent", filterFields: ["blogId", "userId", "generationStatus", "publicationStatus"] }),

  // Post Keywords
  postKeywords: defineTable({
    postId: v.id("blogPosts"),
    keyword: v.string(),
    createdAt: v.number(),
  })
    .index("by_post", ["postId"])
    .index("by_keyword", ["keyword"]),

  // Post Outline (Hierarchical Structure)
  postOutlineItems: defineTable({
    postId: v.id("blogPosts"),
    heading: v.string(),
    level: v.number(), // 1 for H1, 2 for H2, etc.
    order: v.number(),
    createdAt: v.number(),
  })
    .index("by_post", ["postId"])
    .index("by_post_and_order", ["postId", "order"]),

  // Input Documents (global stash linked to any entity)
  inputDocuments: defineTable({
    entityType: v.union(
      v.literal("company"),
      v.literal("project"),
      v.literal("blog"),
      v.literal("post")
    ),
    entityId: v.union(
      v.id("companies"),
      v.id("projects"),
      v.id("blogs"),
      v.id("blogPosts")
    ),
    storageId: v.id("_storage"),
    fileName: v.string(),
    fileType: v.string(), // MIME type (e.g., "application/pdf", "text/plain")
    fileSize: v.number(), // bytes
    createdAt: v.number(),
  })
    .index("by_entityType_and_entityId", ["entityType", "entityId"])
    .index("by_storage", ["storageId"]),

  // Post Attachments (Output images, assets generated/used in the post)
  postAttachments: defineTable({
    postId: v.id("blogPosts"),
    storageId: v.id("_storage"),
    fileName: v.string(),
    fileType: v.string(), // MIME type
    fileSize: v.number(), // bytes
    altText: v.optional(v.string()), // Alt text for images (accessibility & SEO)
    caption: v.optional(v.string()), // Image caption
    url: v.optional(v.string()), // Public URL if applicable
    createdAt: v.number(),
  })
    .index("by_post", ["postId"])
    .index("by_storage", ["storageId"]),

  // Post Components (Interactive Statistics, etc. data)
  postComponents: defineTable({
    postId: v.id("blogPosts"),
    componentType: v.string(), // "chart", "video", "embed", "interactive"
    componentData: v.string(), // JSON string containing component configuration
    order: v.number(),
    createdAt: v.number(),
  })
    .index("by_post", ["postId"])
    .index("by_post_and_order", ["postId", "order"]),

  // Post Share Access List (Users who can view shared preview)
  postShareAccess: defineTable({
    postId: v.id("blogPosts"),
    userId: v.string(),
    createdAt: v.number(),
  })
    .index("by_post", ["postId"])
    .index("by_user", ["userId"])
    .index("by_post_and_user", ["postId", "userId"]),

  // Usage Tracking (Credits, Tokens, Billing)
  usage: defineTable({
    userId: v.string(),
    externalId: v.optional(v.string()), // Autumn payment processor ID or similar
    operationType: v.string(), // e.g., "research", "content_generation", "outline_creation"
    status: v.union(
      v.literal("pending"),
      v.literal("completed"),
      v.literal("failed")
    ),
    creditsUsed: v.number(),
    tokensUsed: v.optional(v.number()),
    modelName: v.optional(v.string()), // e.g., "Firecrawl REST API", "Google Document AI", "Vertex AI Search", "Google GenAI Grounded Generation API", "Google GenAI Ranking API"
    metadata: v.optional(v.string()), // JSON string for additional context
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_status", ["status"])
    .index("by_external_id", ["externalId"])
    .index("by_user_and_created", ["userId", "createdAt"]),

  authAudit: defineTable({
    userId: v.optional(v.string()),
    eventType: v.string(),
    path: v.optional(v.string()),
    status: v.optional(v.union(v.literal("success"), v.literal("failure"))),
    details: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_user_and_created", ["userId", "createdAt"]) 
    .index("by_eventType", ["eventType"]),

  // GDPR User Data Exports (rate-limited every 3 hours)
  userDataExports: defineTable({
    userId: v.string(),
    status: v.union(
      v.literal("pending"),
      v.literal("completed"),
      v.literal("failed")
    ),
    fileId: v.optional(v.id("_storage")),
    errorMessage: v.optional(v.string()),
    createdAt: v.number(),
    completedAt: v.optional(v.number()),
    metadata: v.optional(v.string()), // JSON string for additional context
  })
    .index("by_user", ["userId"])
    .index("by_user_and_status", ["userId", "status"])
    .index("by_status", ["status"])
    .index("by_user_and_created", ["userId", "createdAt"]),

  // Generation Jobs (pipeline tracking)
  generationJobs: defineTable({
    postId: v.id("blogPosts"),
    jobType: v.union(
      v.literal("outline"),
      v.literal("research"),
      v.literal("draft"),
      v.literal("revise")
    ),
    status: v.union(
      v.literal("pending"),
      v.literal("running"),
      v.literal("completed"),
      v.literal("failed")
    ),
    startedAt: v.optional(v.number()),
    completedAt: v.optional(v.number()),
    errorMessage: v.optional(v.string()),
    metadata: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_post", ["postId"])
    .index("by_status", ["status"]),

  // Per-user preferences for any entity (favorites + order for reordering)
  entityPreferences: defineTable({
    userId: v.string(),
    entityType: v.union(
      v.literal("company"),
      v.literal("project"),
      v.literal("blog"),
      v.literal("post")
    ),
    entityId: v.union(
      v.id("companies"),
      v.id("projects"),
      v.id("blogs"),
      v.id("blogPosts")
    ),
    favorite: v.boolean(),
    order: v.number(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_user_and_entityType_and_entityId", ["userId", "entityType", "entityId"])
    .index("by_entityType_and_entityId", ["entityType", "entityId"])
    .index("by_user_and_order", ["userId", "order"])
    .index("by_user_and_favorite", ["userId", "favorite"]),
});
