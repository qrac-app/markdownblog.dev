# Markdown Blog

> https://markdownblog.dev

```mermaid
erDiagram
    users ||--o{ projects : creates
    users ||--o{ apiKeys : owns
    
    projects ||--o{ blogs : contains
    projects ||--o{ projectKeywords : has
    
    blogs ||--o{ blogPosts : contains
    blogs ||--o{ blogGuidelines : has
    
    blogPosts ||--o{ postKeywords : tagged_with
    blogPosts ||--o{ postOutlineItems : has
    blogPosts ||--o{ postSources : references
    blogPosts ||--o{ postAttachments : includes
    blogPosts ||--o{ postModels : uses
    blogPosts ||--o{ postComponents : contains
    blogPosts ||--o{ postExports : exported_to
    
    users {
        id Id PK
        email string
        name string
        createdAt number
        updatedAt number
    }
    
    projects {
        id Id PK
        userId Id FK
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
        userId Id FK
        title string
        slug string
        metaTitle string
        metaDescription string
        topicDescription string
        htmlContent string
        markdownContent string
        status string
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
    
    postSources {
        id Id PK
        postId Id FK
        url string
        title string
        description string
        order number
        createdAt number
    }
    
    postAttachments {
        id Id PK
        postId Id FK
        storageId Id
        fileName string
        fileType string
        fileSize number
        url string
        createdAt number
    }
    
    postModels {
        id Id PK
        postId Id FK
        modelName string
        purpose string
        tokensUsed number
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
    
    postExports {
        id Id PK
        postId Id FK
        exportType string
        destination string
        status string
        exportedAt number
        createdAt number
    }
    
    apiKeys {
        id Id PK
        userId Id FK
        keyHash string
        name string
        lastUsedAt number
        expiresAt number
        createdAt number
    }
```

## Technologies Used

This project uses `convex` for all backend-, and database operations. (see below)  
`@mendable/firecrawl-js` is used for research. (.trae\rules\firecrawl-js.md)  
`@useautumn/convex` is used for integrating with Autumn. (.trae\rules\useautumn.md)  

Netlify is used for hosting the frontend and Convex is used for hosting the backend and database.  
Cloudflare is used for DNS/SSL management and fire-walling (dDoS protection).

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
