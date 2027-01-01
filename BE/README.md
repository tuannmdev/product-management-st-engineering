# Product Catalog API (Back-end)

REST API for managing the product catalog of a fashion e-commerce shop: products with size/colour variants, stock, images, categories, brands and category-specific attributes. This folder is the answer to **Part 4** of the .NET Developer home test.

The main design goals were **strong consistency** (prices, stock and SKUs can never end up in an invalid state, even under concurrent requests), **horizontal scalability** (stateless API, shared cache) and **explicit handling of edge cases** (every failure has a defined status code and a machine-readable error code).

## Contents

- [Quick start](#quick-start)
- [Approach](#approach)
- [Architecture](#architecture)
- [Database design](#database-design)
- [Tech stack](#tech-stack)
- [API overview](#api-overview)
- [Consistency and concurrency](#consistency-and-concurrency)
- [Performance and scalability](#performance-and-scalability)
- [Security](#security)
- [Error handling](#error-handling)
- [Edge cases covered](#edge-cases-covered)
- [Testing](#testing)
- [Postman collection](#postman-collection)
- [Environment variables](#environment-variables)
- [Limitations and future improvements](#limitations-and-future-improvements)

## Quick start

Prerequisites: Docker Desktop. For running the API or tests outside Docker you also need the .NET 10 SDK.

```bash
cd BE
cp .env.example .env
docker compose up -d --build
```

| Service | URL |
|---|---|
| Swagger UI | http://localhost:8080/swagger |
| OpenAPI document | http://localhost:8080/openapi/v1.json |
| Health check | http://localhost:8080/health |
| Image storage (S3 API, public read) | http://localhost:8333 |

On startup the API applies the EF Core migrations, creates the storage bucket and seeds sample data (categories, brands, attribute definitions and a few products). Seeded accounts:

| Role | Email | Password | Can |
|---|---|---|---|
| Admin | `admin@productcatalog.local` | `Admin@123456` | read and write |
| Viewer | `viewer@productcatalog.local` | `Viewer@123456` | read only |

In Swagger, call `POST /api/v1/auth/login`, copy `accessToken` and paste it into **Authorize**.

Reset all data: `docker compose down -v`.

### Running the API from the IDE

```bash
docker compose up -d postgres redis seaweedfs
dotnet run --project src/ProductCatalog.Api
```

`appsettings.Development.json` already points to the containers on `localhost`, and the API listens on http://localhost:8080 (stop the `api` container first if it is running).

## Approach

1. **Requirements to domain.** The catalog of a fashion shop revolves around a product that is sold in several variants (size × colour), each with its own SKU, price and stock. Product attributes differ by category (a T-shirt has material and fit, a sneaker has a shoe size), so the attribute set had to be data-driven instead of hard-coded.
2. **Database first.** Money and inventory need database-enforced guarantees, descriptive attributes need flexibility. This led to PostgreSQL with a hybrid relational + JSONB model governed by metadata tables (see [Database design](#database-design)).
3. **API contract.** Resource-oriented REST under `/api/v1`, RFC 7807 errors with stable `code` values, `ETag`/`If-Match` for concurrency and `Idempotency-Key` for safe retries. The OpenAPI document is accurate enough for the front-end to generate its types from it.
4. **Layered implementation.** Domain → Application → Infrastructure → Api, with business rules in the domain entities and application services, and database-specific details kept in Infrastructure.
5. **Verification.** Unit tests for rules and validators, integration tests against real PostgreSQL and Redis containers (including concurrent-request tests), and a Postman collection that runs the full flow end to end.

## Architecture

```mermaid
flowchart LR
    Client["Client (React FE, Postman)"] -->|HTTPS / JSON| Api

    subgraph Api["ProductCatalog.Api"]
        direction TB
        Controllers --> Services["Application services"]
    end

    Services --> Postgres[("PostgreSQL 16")]
    Services --> Redis[("Redis 7 cache")]
    Services --> S3[("SeaweedFS (S3 API)")]
    Client -->|image URLs| S3
```

Clean Architecture, one solution (`ProductCatalog.slnx`):

```
BE/
├── src/
│   ├── ProductCatalog.Domain            Entities, enums, domain rules (no dependencies)
│   ├── ProductCatalog.Application       Use-case services, request/response DTOs, FluentValidation validators,
│   │                                    attribute schema validation, idempotency, caching policy, abstractions
│   ├── ProductCatalog.Infrastructure    EF Core DbContext, configurations, migrations, seeding, Redis cache,
│   │                                    S3 storage, JWT, BCrypt, background cleanup
│   └── ProductCatalog.Api               Controllers, ETag handling, ProblemDetails mapping, auth, CORS,
│                                        rate limiting, OpenAPI, composition root
├── tests/
│   ├── ProductCatalog.UnitTests
│   └── ProductCatalog.IntegrationTests
├── postman/                             Collection, environment and upload fixtures
├── docs/database.md                     ERD and table reference
├── docker/seaweedfs/entrypoint.sh       Object storage credentials and public-read bucket policy
└── docker-compose.yml, .env.example
```

Dependencies point inwards: `Api → Application ← Infrastructure`, `Application → Domain`. Application depends only on interfaces (`IAppDbContext`, `ICacheService`, `IFileStorage`, `ITokenService`, `ICurrentUser`, `IPasswordHasher`, `IProductQueryFilters`) and on .NET's `TimeProvider`. MediatR was deliberately not used: plain services are enough at this size and keep the call flow easy to follow.

## Database design

PostgreSQL 16 with three layers of data:

1. **Relational**: data that needs constraints and transactions: `products`, `product_variants`, `product_images`, `categories`, `brands`, `users`, `refresh_tokens`, `idempotency_records`.
2. **Metadata**: the "schema" of dynamic attributes: `attribute_definitions` (code, data type, allowed values, whether it is a variant axis) and `category_attributes` (which attributes a category uses and which are required).
3. **JSONB values**: `products.attributes` (descriptive attributes such as material or season) and `product_variants.options` (variant axes such as `{"size":"M","color":"Black"}`), validated against the metadata on every write.

A new attribute is added through the API (`POST /attribute-definitions`, then `PUT /categories/{id}/attributes`) without a migration or deployment.

```mermaid
erDiagram
    categories ||--o{ categories : "parent of"
    categories ||--o{ products : "classifies"
    brands |o--o{ products : "makes"
    products ||--o{ product_variants : "has"
    products ||--o{ product_images : "has"
    categories ||--o{ category_attributes : "declares"
    attribute_definitions ||--o{ category_attributes : "used by"
    users ||--o{ refresh_tokens : "owns"
```

Key guarantees enforced by the database:

- `CHECK` constraints: `base_price >= 0`, `price >= 0`, `stock_quantity >= 0`.
- Unique SKU and unique product/category/brand slugs among non-deleted rows (partial unique indexes).
- No two variants of the same product with the same option combination: a unique index on `(product_id, options_signature)`, where `options_signature` is a stored generated column `options::text`.
- Foreign keys with `RESTRICT` on categories and brands, so catalog metadata cannot be removed from under existing products.

Full ERD with columns, table descriptions and the index list: **[docs/database.md](docs/database.md)**.

## Tech stack

| Concern | Choice | Reason |
|---|---|---|
| Runtime | .NET 10 (LTS), ASP.NET Core controllers | Current LTS release |
| Database | PostgreSQL 16 | ACID, JSONB with GIN indexes, `xmin` row versions, trigram search |
| ORM | EF Core 10 + Npgsql, EFCore.NamingConventions | Migrations, LINQ, concurrency tokens, snake_case schema |
| Validation | FluentValidation 12 | Rules separated from DTOs and easy to unit test |
| Cache | Redis 7 via `IDistributedCache` (StackExchange.Redis) | Shared across API instances |
| File storage | SeaweedFS (S3-compatible, Apache-2.0) via AWSSDK.S3 | Standard S3 API: switching to AWS S3, Cloudflare R2 or MinIO only changes configuration |
| Auth | JWT bearer access tokens, rotating refresh tokens in an httpOnly cookie, BCrypt | Stateless API, safe token storage in the browser |
| API docs | `Microsoft.AspNetCore.OpenApi` + Swagger UI | Built-in generator; the FE generates TypeScript types from it |
| Errors | ProblemDetails (RFC 7807) | One error format for every failure |
| Logging | Serilog (request logging, structured output) | |
| Protection | Built-in rate limiter, CORS, health checks | |
| Tests | xUnit, FluentAssertions 7, Testcontainers, `WebApplicationFactory` | Real PostgreSQL and Redis in integration tests |

Package versions are managed centrally in `Directory.Packages.props`. The build runs with `TreatWarningsAsErrors` and code-style rules enforced from `.editorconfig`.

## API overview

Base path `/api/v1`, JSON in camelCase, enums as strings. Every endpoint requires a valid access token except login, refresh, logout and `/health`. Write operations require the **Admin** role. The complete contract, with request and response schemas, is in Swagger.

### Auth

| Method | Path | Notes |
|---|---|---|
| POST | `/auth/login` | Returns the access token in the body and sets the refresh token cookie |
| POST | `/auth/refresh` | Rotates the refresh token and returns a new access token |
| POST | `/auth/logout` | Revokes the refresh token and clears the cookie |
| GET | `/auth/me` | Current user |

### Products

| Method | Path | Notes |
|---|---|---|
| GET | `/products` | Paged list. Query: `page`, `pageSize` (max 100), `search` (name or exact SKU), `categoryId`, `brandId`, `status`, `minPrice`, `maxPrice`, `sort` (`name`, `price`, `createdAt`, prefix `-` for descending), attribute filters `attributes[material]=Cotton` (also matches variant options, e.g. `attributes[size]=M`) |
| GET | `/products/{id}` | Product with variants and images. Returns `ETag`, supports `If-None-Match` → `304` |
| GET | `/products/by-slug/{slug}` | Same payload, looked up by slug |
| POST | `/products` | Create with optional variants. Optional `Idempotency-Key`. Returns `201`, `Location`, `ETag` |
| PUT | `/products/{id}` | Update details. Requires `If-Match` |
| PATCH | `/products/{id}/status` | `Draft` / `Active` / `Archived`. Requires `If-Match` |
| DELETE | `/products/{id}` | Soft delete. Requires `If-Match` |

### Variants, stock and images

| Method | Path | Notes |
|---|---|---|
| POST | `/products/{productId}/variants` | Add a variant; options validated against the category's variant axes |
| PUT | `/products/{productId}/variants/{variantId}` | Update SKU, price, options. Requires `If-Match` |
| DELETE | `/products/{productId}/variants/{variantId}` | Soft delete. Requires `If-Match` |
| POST | `/products/{productId}/variants/{variantId}/stock-adjustments` | `{ "delta": -3, "reason": "..." }`, atomic. Optional `Idempotency-Key` |
| POST | `/products/{productId}/images` | `multipart/form-data` field `file`; JPEG, PNG or WebP, max 5 MB, max 10 images per product |
| PUT | `/products/{productId}/images/order` | `{ "imageIds": [...] }`; the first image becomes the primary image |
| DELETE | `/products/{productId}/images/{imageId}` | Removes the record and the stored file |

### Catalog metadata

| Resource | Endpoints |
|---|---|
| Categories | `GET /categories` (tree), `GET /categories/{id}`, `POST`, `PUT /{id}`, `DELETE /{id}` |
| Category attributes | `GET /categories/{id}/attributes`, `PUT /categories/{id}/attributes` |
| Brands | `GET /brands`, `GET /brands/{id}`, `POST`, `PUT /{id}`, `DELETE /{id}` |
| Attribute definitions | `GET /attribute-definitions`, `GET /attribute-definitions/{id}`, `POST`, `PUT /{id}`, `DELETE /{id}` |

Updates and deletes of categories, brands and attribute definitions also use `ETag` / `If-Match`.

### Product lifecycle rules

- A new product starts as `Draft`.
- It can become `Active` only when it has at least one variant (`409 product.no_variants`).
- An `Archived` product must go back to `Draft` before it can be activated again.
- The last variant of an `Active` product cannot be deleted (`409 product.last_variant`).

## Consistency and concurrency

| Problem | Solution |
|---|---|
| Lost updates (two admins edit the same product) | Optimistic concurrency on PostgreSQL's `xmin` system column, exposed as `ETag`. `PUT`/`PATCH`/`DELETE` must send `If-Match`: missing → **428**, stale → **412**. A conflict detected while saving (`DbUpdateConcurrencyException`) → **409 `concurrency_conflict`** |
| Overselling / negative stock | Stock changes are a single atomic statement: `UPDATE ... SET stock_quantity = stock_quantity + @delta WHERE id = @id AND stock_quantity + @delta >= 0`. Zero affected rows → **409 `variant.insufficient_stock`**. The `CHECK (stock_quantity >= 0)` constraint is the last line of defence. No read-modify-write, no lock held across requests |
| Duplicate SKU or slug created at the same moment | The partial unique index rejects the second insert. SQLSTATE `23505` is mapped by constraint name to **409 `unique_violation`** with the offending field (e.g. `errors.sku`) |
| Duplicate variant options | Checked within the request (**400**) and enforced by the `(product_id, options_signature)` unique index across requests (**409 `variant.duplicate_options`**) |
| Client retries after a timeout create duplicates | `Idempotency-Key` on product creation and stock adjustments. The key is reserved inside the same transaction as the business write; a replay returns the stored response with `Idempotent-Replayed: true`. Same key with a different body → **422 `idempotency_key_reused`**; same key while the first request is still running → **409 `idempotency_in_progress`**. Records expire after 24 hours |
| Product and its variants saved partially | A product with its variants is saved in one transaction |
| Image uploaded but database write fails (or vice versa) | Upload the object first, then save the row; if saving fails the object is deleted. On delete the row is removed first, then the object |
| Stale cache after a write | Cache entries are invalidated only after the database commit succeeds (see below) |

The integration tests prove these under real concurrency, for example: 6 parallel `PUT`s with the same `ETag` produce exactly one success; 25 parallel `-1` adjustments on a stock of 10 produce exactly 10 successes and a final stock of 0; 8 parallel creates with the same SKU produce exactly one `201`.

## Performance and scalability

- **Stateless API.** Authentication is JWT-based and all shared state lives in PostgreSQL and Redis, so the API can run as many instances as needed behind a load balancer.
- **Redis cache-aside** for product details (10 min), product list pages (60 s) and lookup data: category tree, brands, attribute definitions, category attribute schemas (1 h). TTLs get up to 10% random jitter to avoid synchronised expiry.
- **Version-stamp invalidation.** List keys contain a group version (`products:list:{version}:...`). A write bumps the version, which makes every cached list page obsolete in O(1) with no key scans.
- **Cache is never a point of failure.** Redis errors are logged as warnings and the request falls back to the database.
- **Query efficiency.** Read queries use `AsNoTracking` and projections straight into response DTOs. Indexes back every filter and sort: GIN `jsonb_path_ops` for attribute filters, trigram GIN for name search, btree for category/status, brand, price and creation date.
- **Conditional GET.** Product details honour `If-None-Match` and return `304 Not Modified`.
- **Bounded input.** Page size max 100, max 10 attribute filters, max 100 variants per request, 5 MB per image.
- **Background cleanup.** A hosted service deletes expired idempotency records and refresh tokens every hour.

## Security

- Passwords hashed with BCrypt.
- Short-lived access token (15 min) returned in the response body, meant to be kept in memory by the client.
- Refresh token (7 days) in an `httpOnly`, `SameSite=Strict` cookie scoped to `/api/v1/auth`; `Secure` is configurable and must be on in production. Only its SHA-256 hash is stored. Every refresh rotates it; reusing an already rotated token is treated as theft and revokes the whole token family.
- Role-based authorization: Admin writes, Viewer reads. All endpoints require authentication by default (fallback policy).
- Rate limiting: a global fixed window per user (or per IP when anonymous), plus a stricter 10 requests/min per IP on login and refresh. Exceeding it returns `429`.
- CORS limited to the configured front-end origins, with credentials for the refresh cookie.
- Uploads are validated by file signature (magic bytes), not by the declared content type or extension. Stored object keys are generated by the server.
- Errors never expose stack traces; 5xx responses carry only a `traceId`.

## Error handling

Every error is `application/problem+json` with a stable `code` and a `traceId`:

```json
{
  "type": "https://tools.ietf.org/html/rfc9110#section-15.5.10",
  "title": "Conflict",
  "status": 409,
  "detail": "The adjustment would make the stock quantity negative.",
  "code": "variant.insufficient_stock",
  "traceId": "00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01"
}
```

Validation errors (`400`) add an `errors` object keyed by the camelCase field path, e.g. `variants[1].options.size`, so a client can map them straight onto form fields.

| Status | When | Example `code` |
|---|---|---|
| 400 | Invalid input, unknown or invalid attribute, referenced category/brand missing | none, see `errors` |
| 401 | Missing, invalid or expired token; invalid refresh token | `unauthorized` |
| 403 | Viewer calls a write endpoint | |
| 404 | Resource missing or soft-deleted | `not_found` |
| 409 | Unique violation, business rule, concurrency conflict | `unique_violation`, `variant.insufficient_stock`, `product.no_variants`, `product.too_many_images`, `category.in_use`, `concurrency_conflict` |
| 412 | `If-Match` does not match the current version | `precondition_failed` |
| 413 | Upload larger than the limit | `payload_too_large` |
| 422 | Idempotency key reused with a different body | `idempotency_key_reused` |
| 428 | `If-Match` missing on an update or delete | `precondition_required` |
| 429 | Rate limit exceeded | |

## Edge cases covered

| Area | Case | Result |
|---|---|---|
| Input | Missing name, negative or excessive price or stock, invalid SKU format, `pageSize > 100`, unknown sort | 400 with field errors |
| | Strings where numbers are expected (`"price": "10"`) | 400 (strict number handling) |
| | Category or brand does not exist or is deleted | 400 on the field |
| Attributes | Required attribute missing, wrong type, value outside the allowed list, attribute not declared for the category | 400 on `attributes.<code>` |
| | Variant missing a variant axis or using a non-axis attribute | 400 on `variants[i].options.<code>` |
| | Changing category when existing variants do not fit the new axes | 409 `product.variants_incompatible` |
| Uniqueness | Duplicate SKU or slug, including simultaneous requests | 409 `unique_violation` |
| | Duplicate variant options within a request / against existing variants | 400 / 409 `variant.duplicate_options` |
| Concurrency | `If-Match` missing / stale | 428 / 412 |
| | Stock adjustment that would go below zero, including concurrent ones | 409 `variant.insufficient_stock` |
| Idempotency | Retry with the same key | Original response replayed, no duplicate |
| | Same key, different body | 422 |
| Files | Empty file, no file, fake image (wrong magic bytes) | 400 |
| | File over 5 MB | 413 |
| | 11th image on a product | 409 `product.too_many_images` |
| Deletes | Category with children or products, brand with products, attribute in use | 409 |
| | Any operation on a soft-deleted product | 404 |
| Lifecycle | Activating a product without variants, activating an archived product, deleting the last variant of an active product | 409 |
| Auth | No token / expired token | 401 |
| | Viewer writes | 403 |
| | Reused refresh token | 401 and the token family is revoked |
| | Brute-force login | 429 after 10 attempts per minute |

## Testing

```bash
cd BE
dotnet test tests/ProductCatalog.UnitTests          # no external dependencies
dotnet test tests/ProductCatalog.IntegrationTests   # requires Docker (Testcontainers)
dotnet test                                         # everything
```

| Suite | Tests | Scope |
|---|---|---|
| Unit | 102 | Domain rules (status transitions, variant and image rules, attribute definitions), attribute schema validation, request validators, slug generation, image format detection |
| Integration | 48 | The real API (`WebApplicationFactory`) against PostgreSQL 16 and Redis 7 containers, with migrations applied: product lifecycle, ETag/If-Match, concurrent updates and stock adjustments, unique races, idempotency, validation, search and filters, images, authorization, refresh token rotation and reuse detection, catalog lookups |

Integration tests replace only the object storage with an in-memory implementation; the database and cache are real.

## Postman collection

`postman/ProductCatalog.postman_collection.json` with the environment `postman/local.postman_environment.json`: 50 requests in 9 folders (health, auth, catalog lookups, products, variants and stock, images, authorization, lookup management, cleanup) with 79 test assertions, covering the happy paths and the main error cases (400, 401, 403, 409, 412, 422, 428). Requests chain their own data (tokens, ids, ETags), and each run uses unique SKUs, so the collection can be run repeatedly against the same database.

With the stack running:

```bash
postman collection run postman/ProductCatalog.postman_collection.json \
  -e postman/local.postman_environment.json \
  --working-dir postman
```

Or import both files into the Postman app and run the collection with the Collection Runner. `--working-dir` (or the Postman working directory setting) is needed for the image upload requests, which read files from `postman/assets`.

## Environment variables

`docker-compose.yml` reads `.env` (copy `.env.example`); every variable has a default, so the stack also starts without a `.env` file.

| `.env` variable | Maps to API setting | Default | Description |
|---|---|---|---|
| `ASPNETCORE_ENVIRONMENT` | | `Development` | ASP.NET Core environment |
| `API_PORT` | | `8080` | Host port of the API |
| `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` | `ConnectionStrings__Postgres` | `product_catalog` | Database name and credentials |
| `POSTGRES_PORT` | | `5432` | Host port of PostgreSQL |
| `REDIS_PORT` | `ConnectionStrings__Redis` | `6379` | Host port of Redis |
| `S3_ACCESS_KEY`, `S3_SECRET_KEY` | `Storage__AccessKey`, `Storage__SecretKey` | `product-catalog`, `product-catalog-secret` | Object storage credentials |
| `S3_BUCKET` | `Storage__Bucket` | `product-images` | Bucket for product images (public read) |
| `S3_PORT` | | `8333` | Host port of the S3 endpoint |
| `S3_PUBLIC_BASE_URL` | `Storage__PublicBaseUrl` | `http://localhost:8333` | Base URL used in image URLs returned to clients |
| `JWT_SIGNING_KEY` | `Jwt__SigningKey` | development key | HMAC key, at least 32 characters |
| `JWT_ACCESS_TOKEN_MINUTES` | `Jwt__AccessTokenMinutes` | `15` | Access token lifetime |
| `JWT_REFRESH_TOKEN_DAYS` | `Jwt__RefreshTokenDays` | `7` | Refresh token lifetime |
| `REFRESH_COOKIE_SECURE` | `Auth__RefreshCookie__Secure` | `false` | Set `true` behind HTTPS |
| `SEED_ENABLED` | `Seed__Enabled` | `true` | Create the seed accounts and catalog metadata |
| `SEED_SAMPLE_PRODUCTS` | `Seed__IncludeSampleProducts` | `true` | Also create sample products |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` | `Seed__AdminEmail`, `Seed__AdminPassword` | see Quick start | Seed admin account |
| `SEED_VIEWER_EMAIL`, `SEED_VIEWER_PASSWORD` | `Seed__ViewerEmail`, `Seed__ViewerPassword` | see Quick start | Seed viewer account |
| `CORS_ORIGIN` | `Cors__AllowedOrigins__0` | `http://localhost:3000` | Front-end origin (`http://localhost:5173` is also allowed for the Vite dev server) |
| `OPENAPI_ENABLED` | `OpenApi__Enabled` | `true` | Expose `/openapi/v1.json` and `/swagger` |

Other settings, configurable with the same `Section__Key` convention:

| Setting | Default | Description |
|---|---|---|
| `Database__ApplyMigrationsOnStartup` | `true` in compose | Apply EF Core migrations on startup |
| `Jwt__Issuer`, `Jwt__Audience` | `product-catalog-api`, `product-catalog-clients` | Token issuer and audience |
| `Storage__ServiceUrl` | `http://seaweedfs:8333` in compose | S3 endpoint used by the API |
| `Storage__Region` | `us-east-1` | S3 region |
| `RateLimiting__PermitLimit`, `RateLimiting__WindowSeconds` | `300`, `60` | Global limit per user or IP |
| `RateLimiting__AuthPermitLimit` | `10` | Login and refresh limit per IP per window |

## Limitations and future improvements

| Limitation | Future improvement |
|---|---|
| **Offset pagination.** Deep pages get slower as `OFFSET` grows; fine for an admin catalog, not for very large public listings. | Keyset (cursor) pagination for product lists. |
| **Basic search.** `ILIKE` with a trigram index on the product name plus exact SKU match; no relevance ranking, stemming, typo tolerance or facet counts. | A dedicated search engine (OpenSearch/Elasticsearch) for full-text search, typo tolerance and facets, fed by domain events. |
| **Synchronous cache invalidation** in the request that made the change. If Redis is unavailable at that moment, a stale entry can live until its TTL expires (at most 10 minutes for details, 60 seconds for lists). | A transactional outbox with a message broker (RabbitMQ or Kafka) publishing `ProductChanged` events for cache invalidation, the search index and downstream services, so no change is ever lost. |
| **Images are served directly from object storage** at their original size, through a public-read bucket; no CDN, no thumbnails, no virus scanning. | Direct-to-storage uploads with presigned URLs, asynchronous thumbnail generation and malware scanning, a CDN in front of the bucket. |
| **Stock is a single number per variant**: no warehouses, reservations or movement history. | An inventory module: per-warehouse stock, reservations with expiry for checkout, a stock movement ledger. |
| **No audit trail** beyond `created_by` / `updated_by` and timestamps. | An audit log of price and stock changes, with price history. |
| **Rate limits are kept in memory per API instance**, so with several instances the effective limit is multiplied by the instance count. | Distributed rate limiting (Redis-backed) or rate limiting at the API gateway. |
| **Single currency per product.** | Per-currency prices for each variant, with a default currency per sales channel. |
| **No localisation** of names, descriptions or attribute labels. | Translation tables keyed by product and locale, selected from the `Accept-Language` header. |
| **Self-managed authentication** with two fixed roles; no user management or password reset. | An external identity provider (Keycloak, Entra ID) with fine-grained permissions. |
| **Single database instance**; read scaling relies on the cache only. | PostgreSQL read replicas for read-heavy traffic; table partitioning as the catalog grows. |
