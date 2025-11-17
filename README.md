# Markdown Blog

An AI blog post generator.

> https://markdownblog.dev

## Technologies Used

This project uses `convex` for all backend-, and database operations. (see below)  
`@mendable/firecrawl-js` is used for research. (.trae\rules\firecrawl-js.md)  
`@useautumn/convex` is used for integrating with Autumn. (.trae\rules\useautumn.md)  

Netlify is used for hosting the frontend and Convex is used for hosting the backend and database.  
Cloudflare is used for DNS/SSL management and fire-walling (dDoS protection) as well as proxying requests to Convex.

### Convex

https://docs.convex.dev/understanding/zen  
https://docs.convex.dev/understanding/best-practices

## Key Features

- Hierarchy: `company → project → blog → post`
- CRUD for posts via UI and REST
- Better Auth integration (sessions, API keys) with rate limiting and permissions
- Convex validators, indexes, and audit logging
- Resource-oriented REST endpoints with standard HTTP verbs and JSON responses

## Minimal Data Model

```mermaid
erDiagram
    companies ||--o{ projects : owns
    projects  ||--o{ blogs : contains
    projects  ||--o{ projectKeywords : has

    blogs     ||--o{ blogPosts : contains
    blogs     ||--o{ blogGuidelines : has
    blogs     ||--o{ blogKeywords : has

    blogPosts ||--o{ postKeywords : tagged_with
    blogPosts ||--o{ postOutlineItems : has
    blogPosts ||--o{ postAttachments : includes
    blogPosts ||--o{ postComponents : contains
    blogPosts ||--o{ postShareAccess : shared_with
    blogPosts ||--o{ generationJobs : tracked_by

    companies ||--o{ sources : references
    projects  ||--o{ sources : references
    blogs     ||--o{ sources : references
    blogPosts ||--o{ sources : references

    companies ||--o{ inputDocuments : has
    projects  ||--o{ inputDocuments : has
    blogs     ||--o{ inputDocuments : has
    blogPosts ||--o{ inputDocuments : has

    usage }o--|| companies : by_user
    authAudit }o--|| companies : by_user
    userDataExports }o--|| companies : by_user
    entityPreferences }o--|| companies : by_user
```

## Installation

```bash
# Install dependencies
npm install

# Development (frontend + Convex backend)
npm run dev

# Production build
npm run build

# Start production server
npm start
```

## Configuration

Set environment variables via Convex CLI (local dev defaults shown):
```bash
# Required
npx convex env set SITE_URL=http://localhost:3000

# Optional: OAuth providers (enable as needed)
npx convex env set GITHUB_CLIENT_ID=your_client_id
npx convex env set GITHUB_CLIENT_SECRET=your_client_secret

# Optional: Autumn billing integration
npx convex env set AUTUMN_SECRET_KEY=your_autumn_secret
```

## Basic Usage

### Start the app

```bash
npm run dev
```
Visit `http://localhost:3000` to sign in and use the UI.

### Create an API key (server-side)

```ts
import { authComponent, createAuth } from "./convex/auth";

// inside a Convex function or server utility
const { auth } = await authComponent.getAuth(createAuth, ctx);
const apiKey = await auth.api.createApiKey({
  body: { name: "My API Key" }
});
// apiKey.key is the secret value to use in requests
```

### REST API (x-api-key header)

- Create post in a blog
```bash
curl -X POST http://localhost:3000/api/blogs/posts \
  -H "Content-Type: application/json" \
  -H "x-api-key: YOUR_API_KEY" \
  -d '{
    "blogId": "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx",
    "title": "Hello World",
    "lengthInWords": 800,
    "toneOfVoice": "conversational",
    "pointOfView": "third-person",
    "language": "en",
    "creativity": 1.0
  }'
```
- List posts by blog
```bash
curl "http://localhost:3000/api/blogs/posts?blogId=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
  -H "x-api-key: YOUR_API_KEY"
```
- List posts by project
```bash
curl "http://localhost:3000/api/projects/posts?projectId=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
  -H "x-api-key: YOUR_API_KEY"
```
- List posts by company
```bash
curl "http://localhost:3000/api/companies/posts?companyId=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
  -H "x-api-key: YOUR_API_KEY"
```
- Get a post
```bash
curl "http://localhost:3000/api/posts?id=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
  -H "x-api-key: YOUR_API_KEY"
```
- Update a post
```bash
curl -X PATCH http://localhost:3000/api/posts \
  -H "Content-Type: application/json" \
  -H "x-api-key: YOUR_API_KEY" \
  -d '{
    "id": "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx",
    "title": "New Title"
  }'
```
- Delete a post
```bash
curl -X DELETE "http://localhost:3000/api/posts?id=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \
  -H "x-api-key: YOUR_API_KEY"
```
