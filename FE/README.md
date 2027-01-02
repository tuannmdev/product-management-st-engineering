# Product Catalog Admin (Front-end)

Admin web app for the Product Catalog API: browse and filter products, create and edit products with category-driven attributes and variants, adjust stock, upload images, and manage categories, brands and attribute definitions.

- [Quick start](#quick-start)
- [Configuration](#configuration)
- [Scripts](#scripts)
- [Project structure](#project-structure)
- [UI layout](#ui-layout)
- [Technology stack](#technology-stack)
- [API and data handling](#api-and-data-handling)
- [Performance](#performance)
- [Testing](#testing)
- [Docker image](#docker-image)
- [Limitations and future improvements](#limitations-and-future-improvements)

## Quick start

### Everything with Docker (API, database, storage and front-end)

From the repository root:

```bash
docker compose up --build
```

| Service | URL |
|---|---|
| Front-end | http://localhost:3000 |
| API | http://localhost:8080/api/v1 |
| OpenAPI document | http://localhost:8080/openapi/v1.json |

The root `docker-compose.yml` includes `BE/docker-compose.yml` (Postgres, Redis, SeaweedFS, API) and adds the `fe` service, so the back-end configuration stays in one place.

Seeded accounts:

| Role | Email | Password |
|---|---|---|
| Admin (read and write) | `admin@productcatalog.local` | `Admin@123456` |
| Viewer (read only) | `viewer@productcatalog.local` | `Viewer@123456` |

### Local development

Requirements: Node.js 22.12 or newer.

```bash
cd FE
cp .env.example .env
npm ci
npm run dev
```

The app runs on http://localhost:3000 and calls the API configured in `VITE_API_URL`. Start the back-end first (`docker compose up` in `BE/`), or run the front-end on its own with mocked APIs:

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

## Project structure

The code is organised by feature, with shared code kept separate from feature code:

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

- Import rules are enforced by ESLint: shared code → features → app, and features never import from each other. When a screen needs data from two features (for example the product form needs categories and brands), the route combines them.
- Routes stay thin: they read URL params, prefetch data in a loader and compose feature components.
- Components only render. Data access lives in each feature's `api/` folder, and logic lives in hooks and utils.
- Files and folders use kebab-case, and internal imports use the `@/` alias.

## UI layout

### App shell

- **Header**: brand tile linking to the dashboard, a search button that opens a product search popover, and the user menu (name, role, sign out).
- **Navigation rail** on the left with icon buttons and tooltips for Dashboard, Products, Categories, Brands and Attributes. Below 900 px the rail is replaced by a menu button that opens a drawer with labels.
- **Content area**: every page has breadcrumbs, a title and page actions (for example "New product"), followed by flat, rounded cards.
- The MUI theme defines the palette (orange accent, ink, stone grey on a light grey canvas), the Archivo font and component styles in one place (`src/app/theme.ts`), so pages contain no ad-hoc styling.

### Screens

| Screen | Content |
|---|---|
| Sign in | Email and password form with server error messages. |
| Dashboard | Product counts by status (total, active, draft and archived) and catalog setup counts, each linking to the filtered list. |
| Products | Server-side data grid with thumbnail, price range, stock, status and row actions; filters for search, category, brand, status and price range, plus attribute filters for the selected category; sorting and pagination kept in the URL. |
| Product details | Overview, attributes, variants with quick stock adjustment, image gallery, status changes and deletion. |
| Create and edit product | General information, attribute fields generated from the category, variants editor (create), image uploader with drag and drop, reorder and per-file progress (edit). |
| Categories | Category tree with create, edit, move, delete and attribute assignment dialogs. |
| Brands | Searchable table with create, edit and delete dialogs. |
| Attributes | Attribute definitions (data type, allowed values, variant axis) with create, edit and delete dialogs. |
| Not found | Shown for unknown routes and for products that no longer exist. |

### Loading, empty and error states

- **Loading**: skeleton rows in tables and the data grid, skeleton numbers on the dashboard, and a spinner only while a route's main content loads.
- **Empty**: an empty state explains what is missing and offers the next action, such as "Clear filters" when filters match no product.
- **Error**: failed queries show an error state with a retry button inside the affected card, and each route has its own error boundary, so one failing section does not break the whole app. Global problems (network errors, 403, 429, 5xx) appear as toasts.
- Write actions are hidden for viewers, and pages that only admins may use show an access message.

## Technology stack

| Concern | Choice | Version |
|---|---|---|
| Runtime for build and development | Node.js | 22.12 |
| Build and dev server | Vite | 8.4.6 |
| UI library | React | 19.3.1 |
| Language | TypeScript (strict) | 6.0.3 |
| UI framework | MUI (Material UI) | 9.6.0 |
| Data grid | MUI X Data Grid (free) | 9.20.0 |
| Icons | MUI Icons | 9.6.0 |
| Font | Archivo (`@fontsource-variable/archivo`) | 6.0.3 |
| Routing | React Router (data router, lazy routes, loaders) | 7.18.8 |
| Server state | TanStack Query | 5.109.0 |
| Client state | Zustand (access token, notifications) | 5.1.1 |
| API client | Axios (one shared instance) | 1.23.0 |
| Forms | React Hook Form | 7.95.0 |
| Validation | Zod, with `@hookform/resolvers` 7.1.2 | 4.6.7 |
| API types | orval (models and Zod schemas from OpenAPI) | 8.57.0 |
| File uploader | react-dropzone, with Axios upload progress | 21.0.0 |
| Error boundaries | react-error-boundary | 6.1.7 |
| Testing | Vitest, Testing Library 16.3.3, MSW 2.15.0 | 5.1.2 |
| Quality | ESLint (import boundaries, no `any`, no `console`), Prettier 3.10.3 | 9.39.5 |
| Serving | nginx (`nginxinc/nginx-unprivileged`) | 1.27 |

## API and data handling

### Integrating with the API

- A single Axios instance (`src/lib/api-client.ts`) sets the base URL, sends cookies, attaches the bearer token and applies a 20 second timeout.
- Each request lives in its own file with a fetcher, query options and a hook, so loaders, prefetching and components share the same query keys. Mutations update or invalidate the affected cache entries.
- Models and Zod schemas are generated from the API's OpenAPI document with orval, so types follow the back-end contract. Hooks are written by hand to control headers such as `If-Match` and `Idempotency-Key`.
- Queries use a 60 second stale time, no refetch on window focus, and one retry for network and server errors only. Mutations are never retried automatically.
- Product filters, sorting and pagination live in the URL, so links can be shared and the back button restores the list. Attribute filters are sent as `attributes[code]=value` (up to 10) and are cleared when the category changes.

### Validating input

- Every form is validated with Zod before it is sent.
- Category attributes drive the product form: required flags, data types and enum values become Zod rules, so client validation matches the API.
- Server validation errors (`ValidationProblemDetails`) are mapped onto the matching fields, including nested ones such as `attributes.material` and `variants[0].sku`. Errors that match no field appear above the form.
- Changing a category after entering attributes asks for confirmation. Leaving a form with unsaved changes asks before navigating away.
- Image uploads are checked for type, size and count before sending, show progress per file, and failed files can be retried.

### Validating responses

- Every response is parsed with the generated Zod schemas. A contract mismatch shows an error state instead of rendering bad data.
- Errors are normalized from RFC 7807 problem details into one `ApiError` type with status, code, message and field errors.

### Authentication

- The access token is kept in memory only. The refresh token is an httpOnly cookie set by the API.
- On page load the app restores the session with `POST /auth/refresh`.
- A `401` triggers one shared refresh call, and the original requests are retried after it. Only a rejected refresh (`401`) signs the user out. Network errors, rate limiting and server errors keep the session.
- A request that exceeds the timeout shows an error with a retry button instead of an endless spinner.

### Concurrency and idempotency

- Updates and deletes send `If-Match` with the resource version. On `412`, `428` or a `409 concurrency_conflict`, the user can reload the latest data.
- The edit form keeps the version it started from. If someone else saves meanwhile, a warning appears and the unsaved input is kept until the user saves (and gets the conflict dialog) or reloads.
- Product creation and stock adjustments send an `Idempotency-Key` that is created once per form and reused on retries and double clicks. A `409 idempotency_in_progress` keeps the key so the user can retry safely.

## Performance

- **Code splitting**: each route is a lazy chunk, and vendor code is split into React, MUI, MUI X Data Grid and TanStack Query groups, so a change in app code does not invalidate the cached vendor files.
- The `mui-data-grid` chunk is the largest one (about 776 kB, 234 kB gzipped). It is split into its own chunk and only loads when the Products page opens, so sign-in, the dashboard and the catalog pages never download it. Likewise, the MSW chunk (`browser-*.js`) only loads in mock mode.
- **Prefetching**: route loaders prefetch the data a page needs, and product details are prefetched when a row is hovered.
- **Rendering**: search input is debounced (400 ms), previous list data stays visible while the next page loads, data grid columns are memoized, and thumbnails load lazily.
- **Caching**: the 60 second stale time avoids refetching lookups such as categories and brands on every page, and nginx serves hashed assets with long-term caching.
- **Error handling**: route-level error boundaries, retry buttons, a request timeout and limited query retries keep one failure from blocking the rest of the app.

## Testing

```bash
npm test
```

Integration tests render the real router and providers against MSW handlers (`src/testing/mocks`), which share one mock database with the browser mock mode. They cover:

- Sign-in, session refresh, and which failures keep or end the session.
- Product list filtering from the URL, attribute filters, search by SKU, viewer permissions, and deletion.
- Creating a product, including the idempotency key and a server-side slug conflict shown on the field.
- Product details: stock adjustment with an idempotency key, status rules and archiving.
- The edit form: dirty-state guard, version conflicts and reloading.
- Brands: creation and server validation errors.
- The dashboard summary.

Unit tests cover error parsing, URL filter parsing, the attribute schema builder, variant combinations, the debounce hook and the confirmation dialog.

## Docker image

`Dockerfile` builds the app with Node 22.12 and serves `dist/` with `nginxinc/nginx-unprivileged` on port 8080. `nginx.conf` adds:

- SPA fallback to `index.html`.
- Gzip compression.
- Long-term caching for hashed assets under `/assets/`, and `no-cache` for `index.html`.
- Basic security headers and a `/healthz` endpoint used by the container health check.

Build it on its own from `FE/`:

```bash
docker build --build-arg VITE_API_URL=http://localhost:8080/api/v1 -t product-catalog-fe .
docker run -p 3000:8080 product-catalog-fe
```

## Limitations and future improvements

| Limitation | Future improvement |
|---|---|
| **No end-to-end tests.** Integration tests run against MSW, not the real API. | Playwright tests against the Docker Compose stack for the main user flows. |
| **English only.** All labels and messages are hard-coded in English. | Translations with `react-i18next`. |
| **Server-side pagination only.** Very large catalogs are browsed page by page. | Virtualized lists or infinite scrolling where it helps. |
| **Generated models only.** orval produces types and Zod schemas; query hooks are written by hand. | Generate React Query hooks with orval, keeping custom wrappers for `If-Match` and `Idempotency-Key`. |
| **Attribute filters use exact values.** Text and number attributes match the whole value, as the API does. | Range and partial-match filters once the API supports them. |
| **Images are shown as uploaded**, without `srcset` or resized formats. | Responsive images once the API generates thumbnails and WebP variants. |
| **No offline support.** | A service worker for caching the app shell and lookups (PWA). |
