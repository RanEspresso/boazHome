# espresso Development Guidelines

Auto-generated from all feature plans. Last updated: 2026-01-08

## Active Technologies
- Node.js LTS (v20.x) + Express.js 4.x, pg (node-postgres) 8.x, Joi 17.x (existing), csv-parse 5.x (new), multer 1.x (new for file upload) (003-search-filter-analytics)
- RDS PostgreSQL 14+ (existing from Milestone 1-2) (003-search-filter-analytics)
- TypeScript 5.x (React 18.x with Vite 5.x) + React 18, shadcn/ui, Tailwind CSS, react-hook-form, Zod, lucide-reac (004-user-interface)
- N/A (frontend consumes existing PostgreSQL via API) (004-user-interface)

- Node.js LTS (v18 or v20 recommended per constitution requirement) + Express.js (web framework), pg (PostgreSQL client), dotenv (environment configuration) (001-api-foundation)

## Project Structure

```text
src/
tests/
```

## Commands

# Add commands for Node.js LTS (v18 or v20 recommended per constitution requirement)

## Code Style

Node.js LTS (v18 or v20 recommended per constitution requirement): Follow standard conventions

## Recent Changes
- 004-user-interface: Added TypeScript 5.x (React 18.x with Vite 5.x) + React 18, shadcn/ui, Tailwind CSS, react-hook-form, Zod, lucide-reac
- 003-search-filter-analytics: Added Node.js LTS (v20.x) + Express.js 4.x, pg (node-postgres) 8.x, Joi 17.x (existing), csv-parse 5.x (new), multer 1.x (new for file upload)

- 001-api-foundation: Added Node.js LTS (v18 or v20 recommended per constitution requirement) + Express.js (web framework), pg (PostgreSQL client), dotenv (environment configuration)

<!-- MANUAL ADDITIONS START -->
<!-- MANUAL ADDITIONS END -->
