# Architecture

## System overview

```mermaid
---
id: 786b18a2-b4b9-4023-bb39-e0275441b694
---
flowchart TB
    subgraph SPA["Browser — React 19 SPA (Vite dev server / static build)"]
        direction TB
        P["Public surface<br />masthead · awards catalogue · auth pages"]
        C["Customer surface<br />nominate form · my nominations — JWT-protected"]
        A["Admin surface<br />dashboard · nominations · awards · users<br />JWT + role = admin"]
    end

    SPA -- "HTTPS · JSON · Bearer JWT<br />(axios client + interceptors)" --> API

    subgraph API["Express 5 REST API — /api"]
        direction TB
        R["routes"] --> MW["middleware chain<br />rate limit · cors / helmet · json + sanitize<br />authenticate · zod validation · require role"]
        MW --> K["controllers"]
        K --> S["services<br />(business rules)"]
        S --> M["models (Mongoose 9)"]
        M --> DB[("MongoDB")]
    end

    API -. "central errorHandler<br />uniform JSON error envelope" .-> SPA
```

*Rendered on GitHub; view as source in plain-text editors.*

## Layered responsibilities

| Layer | Directory | Responsibility |
| --- | --- | --- |
| **Entry** | `src/index.js` | Boots config → connects DB → mounts `app` → listens. Nothing else. |
| **App assembly** | `src/app.js` | Builds the Express app: security middleware, parsers, sanitisation, routers, 404 + central error handler. Exported separately from the listener so tests can import it without opening a port. |
| **Config** | `src/config/` | `env.js` loads and Zod-validates environment variables once at boot; `db.js` owns the Mongoose connection with error events wired to process exit. |
| **Routes** | `src/routes/` | Thin: path + method → middleware chain → controller. Rate limiters are attached here (tight on `/auth`, relaxed elsewhere). |
| **Middleware** | `src/middleware/` | `auth` (JWT verify → attach `req.user` → `requireAdmin`), `validate` (Zod schema → 422 with field errors), `errorHandler` (single exit point for every failure). |
| **Controllers** | `src/controllers/` | Parse request, call service/model, wrap result in the response envelope. No business rules live here. |
| **Services** | `src/services/` | Business logic with a lifecycle: `nomination.service.js` owns the four nomination rules (two-category limit, duplicate prevention, guardian requirement, ID generation). |
| **Models** | `src/models/` | Mongoose schemas, indexes, transforms (password never serialised), instance helpers (`comparePassword`). |
| **Utils** | `src/utils/` | `ApiError` (typed errors with status + code), `asyncHandler`, `generateNominationId`, `tokens` (sign/verify JWT). |

## Request lifecycle

Example: `POST /api/nominations` — the most rule-dense endpoint.

```mermaid
flowchart TD
    REQ["POST /api/nominations"] --> RL["rate limiter"]
    RL -- "exceeded" --> R429["429 RATE_LIMITED"]
    RL -- "ok" --> SEC["cors · helmet · json + operator sanitizer"]
    SEC --> AUTH{"requireAuth<br />JWT present and valid?"}
    AUTH -- "missing / expired" --> R401["401 UNAUTHENTICATED"]
    AUTH -- "valid" --> VAL{"Zod validation<br />nominationSchema"}
    VAL -- "fails" --> R422["422 VALIDATION_ERROR<br />+ fieldErrors"]
    VAL -- "passes" --> SVC["nomination.service.createSubmission()"]
    SVC --> C1{"award exists<br />and is active?"}
    C1 -- "not found" --> R404["404 AWARD_NOT_FOUND"]
    C1 -- "inactive" --> R400["400 AWARD_INACTIVE"]
    C1 -- "ok" --> C2{"same user + award<br />already nominated?"}
    C2 -- "yes" --> R409A["409 DUPLICATE_NOMINATION"]
    C2 -- "no" --> C3{"2 distinct categories<br />already used?"}
    C3 -- "yes" --> R409B["409 NOMINATION_LIMIT_REACHED"]
    C3 -- "no" --> C4{"ageGroup 8–17 —<br />guardian fields?"}
    C4 -- "missing" --> R422B["422 GUARDIAN_REQUIRED"]
    C4 -- "present" --> GEN["generate unique nominationId<br />OCAI-26-XXXXXX · retry ≤ 3"]
    GEN --> SAVE["create document<br />unique index as backstop"]
    SAVE --> R201["201 · success envelope"]

    R429 --> EH["central errorHandler —<br />typed JSON error envelope"]
    R401 --> EH
    R422 --> EH
    R404 --> EH
    R400 --> EH
    R409A --> EH
    R409B --> EH
    R422B --> EH
```

Every failure anywhere in the chain funnels to the **central error handler** —
controllers never build their own error responses.

## Response envelope

Success:

```json
{ "success": true, "data": { … }, "meta": { "page": 1, "limit": 10, "total": 42, "pages": 5 } }
```

Error (any status):

```json
{ "success": false, "error": { "code": "DUPLICATE_NOMINATION", "message": "…", "fieldErrors": { "award": "…" } } }
```

`fieldErrors` is present only for validation failures (422).

## Error taxonomy

| Code | Status | Raised by |
| --- | --- | --- |
| `VALIDATION_ERROR` | 422 | Zod middleware |
| `INVALID_CREDENTIALS` | 401 | login |
| `EMAIL_IN_USE` | 409 | register |
| `UNAUTHENTICATED` | 401 | missing/expired JWT |
| `FORBIDDEN` | 403 | `requireAdmin` |
| `AWARD_NOT_FOUND` / `NOT_FOUND` | 404 | missing award / nomination / user |
| `AWARD_INACTIVE` | 400 | nominating a deactivated award |
| `DUPLICATE_NOMINATION` | 409 | same user + same award twice |
| `NOMINATION_LIMIT_REACHED` | 409 | third distinct category |
| `GUARDIAN_REQUIRED` | 422 | age group 8–17 without guardian |
| `INVALID_STATUS_TRANSITION` | 400 | e.g. re-deciding a final nomination |
| `RATE_LIMITED` | 429 | rate limiters |
| `INTERNAL_ERROR` | 500 | anything unexpected (no stack leak in prod) |

## Frontend architecture

- **Routing** — React Router v7. `ProtectedRoute` (user) and `AdminRoute` (role) guards redirect unauthenticated visitors to `/login` with a `state.from` return path.
- **State** — Two small contexts: `AuthContext` (token + user, hydrated from `GET /auth/me` on boot) and `ToastContext`. Server data is fetched per-page; no global cache needed at this scale.
- **API client** — one axios instance, `Authorization` header injected from storage, response interceptor unwraps `data`, normalises errors to `{ message, fieldErrors }`, and signs out on 401.
- **Design system** — `src/styles/tokens.css` (single source of colour/typography/spacing truth) + `global.css` (component styles referencing tokens by name only).

## Why this shape

- **Services layer exists because the assessment’s business rules are the product.** Two-category limits and guardian logic would rot if sprinkled across controllers; one service file keeps them testable in isolation.
- **Zod over per-route `if` checks** — one validation schema per endpoint, uniform 422 `fieldErrors` shape the React forms render field-by-field.
- **`app.js` split from `index.js`** so Supertest imports the app without binding a port or a real database.
- **No ORM magic in routes** — every query the client can influence (pagination, filters) is whitelisted through explicit Zod schemas, never taken raw from `req.query`.
