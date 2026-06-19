# API Reference

The backend mounts API routes from `backend/server.js`.

## Audit Routes

Base path: `/api/audit`

### `POST /api/audit/full`

Runs a full audit synchronously and returns the final report.

Request body:

```json
{
  "url": "https://example.com"
}
```

Response includes:

```json
{
  "url": "https://example.com",
  "finalUrl": "https://example.com/",
  "auditSource": {},
  "overallScore": 82,
  "seo": {},
  "aeo": {},
  "geo": {},
  "llmo": {},
  "security": {},
  "createdAt": "2026-06-18T00:00:00.000Z"
}
```

### `POST /api/audit/start`

Starts an asynchronous audit session and returns an audit ID immediately. Progress can be read through the events endpoint.

Request body:

```json
{
  "url": "https://example.com"
}
```

Response:

```json
{
  "auditId": "session-id",
  "url": "https://example.com",
  "steps": [
    "Validating URL",
    "Fetching website HTML",
    "Extracting metadata",
    "Checking SEO",
    "Checking AEO",
    "Checking GEO",
    "Checking LLMO",
    "Checking Security",
    "Calculating overall score",
    "Generating final report"
  ]
}
```

### `GET /api/audit/events/:auditId`

Streams server-sent events for an async audit session.

Events published by the backend include:

- `audit:started`
- `audit:progress`
- `audit:complete`
- `audit:error`

## Website Routes

Base path: `/api/websites`

These routes are protected by `authMiddleware`.

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/websites` | Add a website |
| GET | `/api/websites` | List websites |
| GET | `/api/websites/events` | Stream website/crawl events |
| GET | `/api/websites/:id/pages` | Get crawled pages for a website |
| GET | `/api/websites/:id/analytics` | Get website analytics |
| POST | `/api/websites/:id/crawl` | Start a crawl |
| POST | `/api/websites/:id/verify` | Verify a website |

## Auth Routes

The auth route file defines:

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/register` | Register a user |
| POST | `/login` | Log in a user |

Note: `backend/server.js` currently mounts audit and website routes. If auth routes are intended to be public API endpoints, mount `backend/routes/authRoutes.js` in `server.js`, for example under `/api/auth`.

## Error Statuses

Full audit controller errors are mapped from error messages:

- `400`: invalid URL, required URL, blocked local/private/internal/localhost/resolved/protocol issue.
- `422`: unreachable, timed out, empty, blocked, redirect, or non-HTML fetch issue.
- `500`: unexpected server error.
