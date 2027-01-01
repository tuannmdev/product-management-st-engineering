# Product Management

Product catalog management for a fashion e-commerce shop, built for the .NET Developer home test:

- **[BE/](BE/)**: Part 4, the back-end. A .NET 10 REST API with PostgreSQL, Redis and S3-compatible image storage, designed for strong consistency and horizontal scalability.
- **[FE/](FE/)**: Part 5, the front-end. A React 19 + TypeScript admin app built with Material UI and TanStack Query on top of that API.

Admins manage products with size/colour variants, stock, images, categories, brands and category-specific attributes; viewers get read-only access.

## Architecture

```mermaid
flowchart LR
    Browser["Browser"] -->|"static files"| FE["FE: React app (nginx)"]
    Browser -->|"REST /api/v1, JWT"| API["BE: ASP.NET Core API"]
    Browser -->|"image URLs"| S3[("SeaweedFS (S3 API)")]
    API --> Postgres[("PostgreSQL 16")]
    API --> Redis[("Redis 7")]
    API --> S3
```

## Quick start

Prerequisites: Docker Desktop, with ports 3000, 8080, 8333, 5432 and 6379 free.

From the repository root:

```bash
docker compose up -d --build
```

The root `docker-compose.yml` includes `BE/docker-compose.yml` (PostgreSQL, Redis, SeaweedFS, API) and adds the front-end. Every setting has a working default. Back-end settings are changed by copying `BE/.env.example` to `BE/.env`; the front-end port and API URL (`FE_PORT`, `VITE_API_URL`) are changed by copying the root `.env.example` to `.env`.

| What | URL |
|---|---|
| Front-end | http://localhost:3000 |
| API (Swagger UI) | http://localhost:8080/swagger |
| OpenAPI document | http://localhost:8080/openapi/v1.json |
| API health | http://localhost:8080/health |

On first start the API applies its migrations and seeds sample categories, brands, attributes and products.

| Role | Email | Password |
|---|---|---|
| Admin (read and write) | `admin@productcatalog.local` | `Admin@123456` |
| Viewer (read only) | `viewer@productcatalog.local` | `Viewer@123456` |

Stop with `docker compose down`; add `-v` to also delete the data.

## Repository layout

```
.
├── BE/                  Back-end (Part 4)
│   ├── src/             Domain, Application, Infrastructure, Api projects
│   ├── tests/           Unit and integration tests
│   ├── postman/         Postman collection and environment
│   ├── docs/            Database design
│   └── README.md
├── FE/                  Front-end (Part 5)
│   ├── src/
│   └── README.md
├── docker-compose.yml   Runs the whole system
├── .env.example         Front-end port and API URL for the root compose
└── LICENSE
```

## Where to find each deliverable

### Part 4: back-end

| Requirement | Location |
|---|---|
| Approach | [BE/README.md – Approach](BE/README.md#approach), [Architecture](BE/README.md#architecture) |
| Database design | [BE/docs/database.md](BE/docs/database.md) (ERD, tables, indexes, why PostgreSQL with JSONB) |
| Technology stack | [BE/README.md – Tech stack](BE/README.md#tech-stack) |
| Scalability and strong consistency | [Consistency and concurrency](BE/README.md#consistency-and-concurrency), [Performance and scalability](BE/README.md#performance-and-scalability) |
| Edge cases | [Edge cases covered](BE/README.md#edge-cases-covered), [Error handling](BE/README.md#error-handling) |
| Postman collection | [BE/postman/](BE/postman/), how to run it in [Postman collection](BE/README.md#postman-collection) |
| Environment variables | [BE/README.md – Environment variables](BE/README.md#environment-variables) |
| Limitations and future improvements | [BE/README.md – Limitations and future improvements](BE/README.md#limitations-and-future-improvements) |
| Code | [BE/src/](BE/src/), tests in [BE/tests/](BE/tests/) |

### Part 5: front-end

All items are documented in [FE/README.md](FE/README.md):

| Requirement | Location |
|---|---|
| Project structure | [FE/README.md – Project structure](FE/README.md#project-structure) |
| UI layout | [FE/README.md – UI layout](FE/README.md#ui-layout) |
| Technology stack and versions (state management, API client, file uploader, UI framework) | [FE/README.md – Technology stack](FE/README.md#technology-stack) |
| API and data handling (input validation, response validation, API integration) | [FE/README.md – API and data handling](FE/README.md#api-and-data-handling) |
| Performance (error handling, lazy loading, code splitting) | [FE/README.md – Performance](FE/README.md#performance) |
| Limitations and future improvements | [FE/README.md – Limitations and future improvements](FE/README.md#limitations-and-future-improvements) |
| Code | [FE/src/](FE/src/), tests next to the routes in `__tests__/` folders |

## Verification

| Suite | Command | Result |
|---|---|---|
| BE unit tests | `dotnet test BE/tests/ProductCatalog.UnitTests` | 102 tests |
| BE integration tests (real PostgreSQL and Redis via Testcontainers, needs Docker) | `dotnet test BE/tests/ProductCatalog.IntegrationTests` | 48 tests |
| API end-to-end (with the stack running) | `postman collection run BE/postman/ProductCatalog.postman_collection.json -e BE/postman/local.postman_environment.json --working-dir BE/postman` | 50 requests, 79 assertions |
| FE tests | `npm ci && npm test` in `FE/` | 32 tests |
| FE lint and type-check | `npm run lint && npm run check-types` in `FE/` | no errors |

Running the BE tests requires the .NET 10 SDK; running the FE tools requires Node.js 22.12 or newer.
