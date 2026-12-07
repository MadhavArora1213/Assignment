# Architecture

## System overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                            Browser                                  │
│  React 19 SPA (Vite dev server / static build)                      │
│  ├─ Public surface   — masthead, awards catalogue, auth pages        │
│  ├─ Customer surface — nominate form, my nominations (JWT-protected)  │
│  └─ Admin surface    — side rail: dashboard, nominations, awards,     │
│                       users (JWT + role=admin)                       │
└──────────────────────────────┬──────────────────────────────────────┘
                               │ HTTPS · JSON · Bearer JWT
                               │ (axios client + interceptors)
┌──────────────────────────────▼──────────────────────────────────────┐
│                     Express 5 REST API (/api)                        │
│                                                                      │
│  routes ──► middleware chain ──► controllers ──► services ──► models  │
│             · rate limit             │            (business    │      │
│             · cors/helmet            │             rules)      │      │
│             · json + sanitize        │                        │      │
│             · authenticate           │                        ▼      │
│             · zod validation         │                   MongoDB     │
│             · require role           │                  (Mongoose 8) │
└──────────────────────────────┬───────┴──────────────────────────────┘
                               │
                        central errorHandler
                   (uniform JSON error envelope)
```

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

```
POST /api/nominations
 1. rateLimiter (general)          → 429 if exceeded
 2. cors / helmet                  → headers, origin check
 3. express.json + mongoSanitize   → body parsed, $-operators stripped
 4. requireAuth                    → 401 if JWT missing/expired
 5. validate(nominationSchema)     → 422 + fieldErrors if Zod fails
 6. controller → nomination.service.createSubmission()
       a. award must exist AND be active          → 404 / 400
       b. duplicate check (user + award)          → 409 DUPLICATE_NOMINATION
       c. distinct-category count ≥ 2             → 409 NOMINATION_LIMIT_REACHED
       d. ageGroup 8–17 → guardian fields checked  → 422 GUARDIAN_REQUIRED
       e. generate unique nominationId (retry ≤3)  → 500 on absurd collision
       f. create document (unique index as backstop)
 7. controller responds 201 { success, data }
 8. any thrown ApiError → errorHandler → uniform envelope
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
