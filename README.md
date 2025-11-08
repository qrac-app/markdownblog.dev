# Markdown Blog

> https://markdownblog.dev

```mermaid
erDiagram
    companies ||--o{ projects : owns
    projects ||--o{ blogs : contains
    projects ||--o{ projectKeywords : has
    
    blogs ||--o{ blogPosts : contains
    blogs ||--o{ blogGuidelines : has
    blogs ||--o{ blogKeywords : has
    companies ||--o{ sources : references
    projects ||--o{ sources : references
    blogs ||--o{ sources : references
    blogPosts ||--o{ sources : references
    
    blogPosts ||--o{ postKeywords : tagged_with
    blogPosts ||--o{ postOutlineItems : has
    companies ||--o{ inputDocuments : has
    projects ||--o{ inputDocuments : has
    blogs ||--o{ inputDocuments : has
    blogPosts ||--o{ inputDocuments : has
    blogPosts ||--o{ postAttachments : includes
    blogPosts ||--o{ postComponents : contains
    blogPosts ||--o{ postShareAccess : shared_with
    
    apiKeys {
        id Id PK
        userId string
        keyHash string
        name string
        lastUsedAt number
        expiresAt number
        createdAt number
        updatedAt number
    }
    
    companies {
        id Id PK
        userId string
        name string
        description string
        domain string
        website string
        createdAt number
        updatedAt number
    }
    
    projects {
        id Id PK
        userId string
        companyId Id
        title string
        description string
        url string
        createdAt number
        updatedAt number
    }
    
    projectKeywords {
        id Id PK
        projectId Id FK
        keyword string
        createdAt number
    }
    
    blogs {
        id Id PK
        projectId Id FK
        title string
        description string
        createdAt number
        updatedAt number
    }
    
    blogKeywords {
        id Id PK
        blogId Id FK
        keyword string
        createdAt number
    }
    
    blogGuidelines {
        id Id PK
        blogId Id FK
        guidelineType string
        content string
        order number
        createdAt number
        updatedAt number
    }
    
    blogPosts {
        id Id PK
        blogId Id FK
        userId string
        title string
        slug string
        metaTitle string
        metaDescription string
        topicDescription string
        htmlContent string
        markdownContent string
        aiOutputContent string
        generationStatus string
        lengthInWords number
        toneOfVoice string
        pointOfView string
        targetAudience string
        language string
        creativity string
        importantNotes string
        includeTables boolean
        includeBulletPoints boolean
        includeQuotes boolean
        dontUseEmDashes boolean
        inlineSources boolean
        sharePassword string
        shareExpirationDate number
        publicationStatus string
        publishedAt number
        createdAt number
        updatedAt number
    }
    
    postKeywords {
        id Id PK
        postId Id FK
        keyword string
        createdAt number
    }
    
    postOutlineItems {
        id Id PK
        postId Id FK
        heading string
        level number
        order number
        createdAt number
    }
    
    sources {
        id Id PK
        entityType string
        entityId Id FK
        url string
        title string
        description string
        order number
        createdAt number
    }

    inputDocuments {
        id Id PK
        entityType string
        entityId Id FK
        storageId Id FK
        fileName string
        fileType string
        fileSize number
        createdAt number
    }
    
    postAttachments {
        id Id PK
        postId Id FK
        storageId Id
        fileName string
        fileType string
        fileSize number
        altText string
        caption string
        url string
        createdAt number
    }
    
    postComponents {
        id Id PK
        postId Id FK
        componentType string
        componentData string
        order number
        createdAt number
    }
    
    postShareAccess {
        id Id PK
        postId Id FK
        userId string
        createdAt number
    }
    
    
    usage {
        id Id PK
        userId string
        externalId string
        operationType string
        status string
        creditsUsed number
        tokensUsed number
        modelName string
        metadata string
        createdAt number
    }
```

## Technologies Used

This project uses `convex` for all backend-, and database operations. (see below)  
`@mendable/firecrawl-js` is used for research. (.trae\rules\firecrawl-js.md)  
`@useautumn/convex` is used for integrating with Autumn. (.trae\rules\useautumn.md)  

Netlify is used for hosting the frontend and Convex is used for hosting the backend and database.  
Cloudflare is used for DNS/SSL management and fire-walling (dDoS protection).

### Tanstack Start

=> always use `<Link>` for internal navigation.

### Convex

https://docs.convex.dev/understanding/zen  
https://docs.convex.dev/understanding/best-practices

## Scripts

```bash
npm run dev
```

```bash
npm run test
```

## Setting Env

```bash
npx convex env set XXX_KEY=xxx
```

## REST API

- `POST /api/blogPosts`
  - Authorization: `Bearer <api_key>`
  - Body (JSON):
    - `blogId` (string, Convex id of `blogs`)
    - `title` (string)
    - `topicDescription` (string, optional)
    - `lengthInWords` (number)
    - `toneOfVoice` (string)
      - Allowed: `professional`, `casual`, `technical`
    - `pointOfView` (string)
      - Allowed: `first-person`, `third-person`
    - `targetAudience` (string, optional)
    - `language` (string, ISO 639-1 e.g. `en`, `es`)
    - `creativity` (string)
      - Allowed: `low`, `medium`, `high`
  - Response: `{ "postId": "<id>" }`

### API Keys

- Create an API key via Convex mutation `apiKeys.create`:
  - Args: `{ name: string, expiresAt?: number }`
  - Returns: `{ key: string, keyId: Id<"apiKeys"> }`
  - Stores only a SHA-256 hash server-side; the plaintext key is returned once.
- Revoke an API key via `apiKeys.revoke`:
  - Args: `{ id: Id<"apiKeys"> }`
  - Sets `expiresAt` to now.

### Notes

- The endpoint validates company/project membership via `blogPosts.createForUser`.
- Slugs are made unique per blog using the `by_blog_and_slug` index.
