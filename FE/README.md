# Product Catalog Admin (Front-end)

Admin web app for the Product Catalog API: browse and filter products, create and edit products with category-driven attributes and variants, adjust stock, upload images, and manage categories, brands and attribute definitions.

## Quick start

### Everything with Docker (API, database, storage and front-end)

From the `code/` folder:

```bash
docker compose up --build
```

| Service | URL |
|---|---|
| Front-end | http://localhost:3000 |
| API | http://localhost:8080/api/v1 |
| OpenAPI document | http://localhost:8080/openapi/v1.json |

The root `code/docker-compose.yml` includes `BE/docker-compose.yml` (Postgres, Redis, SeaweedFS, API) and adds the `fe` service, so the back-end configuration stays in one place.

Seeded accounts:

| Role | Email | Password |
|---|---|---|
| Admin (read and write) | `admin@productcatalog.local` | `Admin@123456` |
| Viewer (read only) | `viewer@productcatalog.local` | `Viewer@123456` |

### Local development

Requirements: Node.js 22.12 or newer.

```bash
cp .env.example .env
npm ci
npm run dev
```

The app runs on http://localhost:3000 and calls the API configured in `VITE_API_URL`. Start the back-end first (`docker compose up` in `code/BE`), or run the front-end on its own with mocked APIs:

```bash
VITE_ENABLE_API_MOCKING=true npm run dev
```

Mock mode uses MSW with an in-browser database (persisted in `localStorage`) that follows the API contract, including validation errors, `If-Match` checks, idempotency keys and business rules.

## Configuration

| Variable | Default | Description |
|---|---|---|
| `VITE_API_URL` | `http://localhost:8080/api/v1` | API base URL. Baked in at build time (Docker build argument of the same name). |
| `VITE_ENABLE_API_MOCKING` | `false` | Serve all API calls from MSW instead of the real API. |
| `FE_PORT` | `3000` | Host port of the front-end container (root compose only). |

The API must allow the front-end origin in CORS with credentials, because the refresh token is an httpOnly cookie. The back-end compose file already allows `http://localhost:3000`; if you change `FE_PORT`, set `CORS_ORIGIN` to match.

## Scripts

| Script | Description |
|---|---|
| `npm run dev` | Start the Vite dev server. |
| `npm run build` | Type-check and build for production into `dist/`. |
| `npm run preview` | Serve the production build locally. |
| `npm test` | Run unit and integration tests once (Vitest). |
| `npm run lint` | Run ESLint. |
| `npm run check-types` | Run the TypeScript compiler without emitting. |
| `npm run format` | Format sources with Prettier. |
| `npm run generate:api` | Regenerate models and Zod schemas from the API's OpenAPI document (API must be running). |

## Tech stack

| Concern | Choice |
|---|---|
| Build and dev server | Vite 8 |
| UI | React 19, TypeScript 6 (strict), MUI 9, MUI X Data Grid 9, Archivo font |
| Routing | React Router 7 data router with lazy routes and loaders |
| Server state | TanStack Query 5 |
| Client state | Zustand 5 (access token, notifications) |
| HTTP | Axios 1, one shared instance |
| Forms and validation | React Hook Form 7, Zod 4 |
| API types | orval 8 (TypeScript models and Zod schemas from OpenAPI) |
| File upload | react-dropzone with upload progress |
| Testing | Vitest 5, Testing Library, MSW 2 |
| Quality | ESLint 9 (import boundaries, no `any`, no `console`), Prettier |
| Serving | nginx (unprivileged image) |

## Project structure

The layout follows [bulletproof-react](https://github.com/alan2207/bulletproof-react):

```
src/
├── app/            App shell: providers, router, theme, route modules
│   └── routes/     Thin route components: read params, prefetch, compose features
├── components/     Shared UI: layouts, form fields, dialogs, notifications, states
├── config/         Environment parsing and typed paths
├── features/       products, categories, brands, attributes, auth
│   └── <feature>/  api/ (one file per request), components/, hooks/, utils/
├── hooks/          Shared hooks (debounce, disclosure, unsaved-changes guard)
├── lib/            API client, auth, authorization, React Query config, error parsing
├── testing/        Test setup, render helpers, MSW handlers and mock database
├── types/          Shared types; generated/ is produced by orval
└── utils/          Formatting and HTTP header helpers
```

Import rules are enforced by ESLint: shared code → features → app, and features never import from each other. When a screen needs data from two features (for example the product form needs categories and brands), the route combines them.

## How it works

### Data fetching

- Each request lives in its own file with a fetcher, query options and a hook, so loaders, prefetching and components share the same query keys.
- Every response is parsed with the Zod schemas generated from the OpenAPI document. A contract mismatch shows an error state instead of rendering bad data.
- Queries use a 60 second stale time, no refetch on window focus, and one retry for network and server errors only. Mutations are never retried automatically.
- Product filters, sorting and pagination live in the URL, so links can be shared and the back button restores the list.

### Authentication

- The access token is kept in memory only. The refresh token is an httpOnly cookie set by the API.
- On page load the app restores the session with `POST /auth/refresh`.
- A `401` triggers one shared refresh call, and the original requests are retried after it. Only a rejected refresh (`401`) signs the user out. Network errors, rate limiting and server errors keep the session.
- Requests time out after 20 seconds, so a stalled API shows an error with a retry button instead of an endless spinner.
- Viewer users see the same screens without write actions. Routes that only admins may use show an access message.

### Concurrency and idempotency

- Updates and deletes send `If-Match` with the resource version. On `412`, `428` or a `409 concurrency_conflict`, the user can reload the latest data.
- The edit form keeps the version it started from. If someone else saves meanwhile, a warning appears and the unsaved input is kept until the user saves (and gets the conflict dialog) or reloads.
- Product creation and stock adjustments send an `Idempotency-Key` that is created once per form and reused on retries and double clicks. A `409 idempotency_in_progress` keeps the key so the user can retry safely.

### Forms and errors

- Category attributes drive the product form: required flags, data types and enum values become Zod rules, so client validation matches the API.
- Server validation errors (`ValidationProblemDetails`) are mapped onto the matching fields, including nested ones such as `attributes.material` and `variants[0].sku`.
- Changing a category after entering attributes asks for confirmation. Leaving a form with unsaved changes asks before navigating away.
- Image uploads are checked for type, size and count before sending, show progress per file, and failed files can be retried.

### Performance

- Each route is a lazy chunk, and vendor code is split into React, MUI, MUI X and TanStack groups.
- Loaders prefetch route data, and product details are prefetched when a row is hovered.
- Search input is debounced, previous list data stays visible while the next page loads, and thumbnails load lazily.

## Testing

```bash
npm test
```

Integration tests render the real router and providers against MSW handlers (`src/testing/mocks`), which share one mock database with the browser mock mode. They cover:

- Sign-in, session refresh, and which failures keep or end the session.
- Product list filtering from the URL, search by SKU, viewer permissions, and deletion.
- Creating a product, including the idempotency key and a server-side slug conflict shown on the field.
- Product details: stock adjustment with an idempotency key, status rules and archiving.
- The edit form: dirty-state guard, version conflicts and reloading.
- Brands: creation and server validation errors.
- The dashboard summary, plus unit tests for error parsing.

## Docker image

`Dockerfile` builds the app with Node 22 and serves `dist/` with `nginxinc/nginx-unprivileged` on port 8080. `nginx.conf` adds:

- SPA fallback to `index.html`.
- Gzip compression.
- Long-term caching for hashed assets under `/assets/`, and `no-cache` for `index.html`.
- Basic security headers and a `/healthz` endpoint used by the container health check.

Build it on its own:

```bash
docker build --build-arg VITE_API_URL=http://localhost:8080/api/v1 -t product-catalog-fe .
docker run -p 3000:8080 product-catalog-fe
```

## Limitations and future improvements

- No end-to-end tests yet. Playwright against the compose stack would cover full user flows.
- English only. `react-i18next` would add translations.
- No production error monitoring. Sentry with uploaded source maps would fill this gap.
- Large catalogs rely on server-side pagination. Virtualized lists or infinite scrolling could be added if needed.
- No Storybook for the shared components.
- orval generates models and Zod schemas only. It could also generate React Query hooks, at the cost of less control over headers such as `If-Match` and `Idempotency-Key`.
- The API supports filtering products by attribute values (`attributes[code]=value`). The list page does not expose this filter yet.
- No offline support, and no responsive images (`srcset`, resized WebP), because the API stores images as uploaded.
