# Project Overview

## Repository Layout

```text
backend/
  config/              MongoDB connection
  controllers/         Express request handlers
  middleware/          Auth middleware
  models/              Mongoose models
  routes/              Express route definitions
  services/            Audit, crawl, scoring, and event services
  utils/               URL normalization, HTML extraction, status helpers
  server.js            Backend entry point

frontend/
  src/
    pages/             Dashboard, websites, login, register views
    services/          Axios API and auth helpers
    components/        Shared UI components
  vite.config.js       Frontend dev/build config

docs/                  Project and scoring documentation
```

## Backend Flow

The full audit flow starts from `POST /api/audit/full` or `POST /api/audit/start`.

1. The submitted URL is normalized.
2. The backend fetches the website HTML and response headers.
3. Cheerio parses the HTML into an audit context.
4. Individual audit services calculate category results:
   - SEO: `backend/services/seoAuditService.js`
   - AEO: `backend/services/aeoAuditService.js`
   - GEO: `backend/services/geoAuditService.js`
   - LLMO: `backend/services/llmoAuditService.js`
   - Security: `backend/services/securityAuditService.js`
5. The overall score is calculated as the average of the five category scores.
6. The final report is returned immediately or streamed through server-sent events.

## Extracted Page Data

`backend/utils/extractPageData.js` builds the shared audit context used by all scoring services. It extracts:

- URL data: input URL, final URL, origin.
- Response data: status code, headers, content type.
- HTML metadata: title, meta description, canonical URL, viewport, robots, Open Graph, Twitter metadata.
- Content structure: H1/H2/H3 headings, paragraphs, body text, word count.
- Links: internal links and external links.
- Images: source and alt text.
- Structured data: JSON-LD objects and schema `@type` values.
- HTML language and extraction timestamp.

## Frontend Flow

The frontend uses Axios from `frontend/src/services/api.js` with the base URL `http://localhost:5000/api`. Pages in `frontend/src/pages` call backend endpoints for auth, website management, crawl/audit data, and dashboards.

## Running Locally

Install dependencies separately:

```bash
cd backend
npm install

cd ../frontend
npm install
```

Run the backend:

```bash
cd backend
npm run dev
```

Run the frontend:

```bash
cd frontend
npm run dev
```

The backend defaults to port `5000`. The frontend is served by Vite.

## Environment

The backend loads environment variables from `.env`. At minimum, the MongoDB connection setting used by `backend/config/db.js` must be configured for database-backed features such as users, websites, crawl runs, and pages.
