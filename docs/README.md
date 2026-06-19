# Auditfy Project Documentation

Auditfy is a website audit application with a React/Vite frontend and an Express/MongoDB backend. It audits a submitted URL for SEO, AEO, GEO, LLMO, and security signals, then returns category scores, suggestions, and an overall score.

## Documentation Index

- [Project Overview](./project-overview.md) explains the app structure, runtime flow, and main backend/frontend responsibilities.
- [Scoring Methodology](./scoring-methodology.md) documents how SEO, AEO, GEO, LLMO, security, statuses, and the overall score are calculated.
- [API Reference](./api-reference.md) lists the main backend endpoints used by the frontend.

## Main Technologies

- Frontend: React, Vite, React Router, Axios, Recharts, Lucide React.
- Backend: Node.js, Express, Mongoose, Axios, Cheerio, JWT, bcrypt.
- Database: MongoDB through Mongoose models.

## Audit Limitation

Audit results are based on fetched server HTML and response headers. JavaScript-rendered content that is not present in the raw HTML response cannot be verified by the current audit pipeline.
