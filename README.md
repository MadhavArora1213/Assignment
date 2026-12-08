# OCAI Awards 2026 — Nomination & Management System

A full-stack MERN application for the **OCAI Awards 2026** programme: a public-facing
nomination portal where registered users browse award categories and submit nominations,
plus an admin console for reviewing, accepting and rejecting nominations, managing award
categories and viewing registered users.

Built for the IdiaOne Network internal assessment (MERN Stack Developer, Round 02).
All sample data is fictional.

```mermaid
flowchart LR
    subgraph Client["React 19 SPA"]
        P["Customer portal<br />browse · nominate · track"]
        A["Admin console<br />review · awards · users"]
    end
    Client -- "REST · JSON · JWT" --> S["Express 5 API<br />Zod validation · RBAC"]
    S --> D[("MongoDB / Mongoose 9<br />users · awards · nominations")]
```

---

## Contents

- [Features](#features)
- [Technology stack](#technology-stack)
- [Repository layout](#repository-layout)
- [Quick start](#quick-start)
- [Environment variables](#environment-variables)
- [Sample data (seed)](#sample-data-seed)
- [Demo accounts](#demo-accounts)
- [Testing](#testing)
- [API overview](#api-overview)
- [Documentation index](#documentation-index)
- [Design system](#design-system)
- [Business rules](#business-rules)
- [Submission checklist](#submission-checklist)

---

## Features

### Customer application

| Area | What it does |
| --- | --- |
| Authentication | Register, sign in, sign out. Server-side validation, hashed passwords, protected dashboard routes. |
| Award listing | Award categories served dynamically from MongoDB — title, description, eligibility — with live search and age-group filtering, and a **Nominate now** action per category. |
| Nomination form | Nominate **yourself or someone else**: nominee name, award category, age group, mobile, email, social profile URL, short biography. |
| My nominations | Every submission with its unique Nomination ID, award title, nominee details, submission date and status (Pending / Accepted / Rejected), including admin remarks. |

### Admin console

| Area | What it does |
| --- | --- |
| Dashboard | Total registered users, total nominations, and pending / accepted / rejected counts. |
| Nomination management | Server-side paginated, searchable, status-filterable list; full nominee detail; accept or reject with mandatory admin remarks. |
| Award management | Create and edit award categories, manage eligibility criteria, activate / deactivate categories (inactive awards disappear from the public listing). |
| User management | Paginated list of registered users with search; per-user detail with all of that user’s nominations. |

### Business logic (enforced on the backend)

1. A registered user may nominate in **at most two distinct award categories**.
2. **Duplicate nominations are prevented** — one nomination per user per category, enforced by a unique compound index.
3. **Parent / legal guardian information is required** when the age group is `8–17`; the server rejects the submission otherwise.
4. Every submission receives an automatically generated, **unique Nomination ID** (`OCAI-26-XXXXXX`).
5. All rules are validated server-side; the client cannot bypass them.

---

## Technology stack

| Layer | Technology | Version |
| --- | --- | --- |
| Frontend | React (Vite, JavaScript) | React 19 · Vite 7 |
| Routing | React Router | v7 |
| HTTP client | Axios | 1.x |
| Backend | Node.js + Express | Node 24 · Express 5 |
| Database | MongoDB + Mongoose | Mongoose 9.x |
| Auth | JWT (HS256) + bcrypt password hashing | jsonwebtoken 9 · bcryptjs 3 |
| Validation | Zod schemas on every write endpoint | Zod 4 |
| Security | helmet, cors, express-rate-limit, operator-key sanitizer | latest |
| Testing | Vitest + Supertest + mongodb-memory-server | latest |

---

## Repository layout

```
.
├── README.md                  ← you are here
├── docs/                      ← architecture, API, database, security, testing, UI
├── postman/                   ← importable Postman collection
├── docker-compose.yml         ← local MongoDB for development
├── server/                    ← Express API (Node.js)
│   ├── src/
│   │   ├── config/            ← env loading + validation, DB connection
│   │   ├── models/            ← User, Award, Nomination (Mongoose)
│   │   ├── validators/       ← Zod request schemas
│   │   ├── services/          ← business rules (nomination limits, guardian check)
│   │   ├── controllers/       ← request handlers
│   │   ├── routes/            ← route mounting + rate limiting
│   │   ├── middleware/        ← auth/RBAC, validation, central error handler
│   │   └── utils/             ← ApiError, asyncHandler, tokens, nomination IDs
│   ├── tests/                 ← automated API tests (Jest + Supertest)
│   └── seed/seed.js           ← fictional sample data
└── client/                    ← React SPA
    └── src/
        ├── api/               ← axios client with interceptors
        ├── context/           ← AuthContext, ToastContext
        ├── components/        ← masthead, footer, fields, badges, pagination…
        └── pages/             ← customer pages + admin console pages
```

---

## Quick start

### Prerequisites

- **Node.js ≥ 20** (built and tested on Node 24)
- **MongoDB** — any of:
  - Docker (`docker compose up -d` from the repo root — easiest), or
  - a local `mongod` on the default port, or
  - a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster

### 1 — Database

```bash
# Option A: Docker (recommended — docker-compose.yml is included)
docker compose up -d

# Option B: local mongod already running on 27017 — nothing to do.
# Option C: Atlas — copy your connection string into server/.env (see below).
```

### 2 — Backend API

```bash
cd server
npm install
cp .env.example .env        # Windows: copy .env.example .env
npm run seed               # optional: load fictional sample data
npm run dev                # → http://localhost:5000
```

### 3 — Frontend

```bash
cd client
npm install
npm run dev                # → http://localhost:5173
```

The client expects the API at `http://localhost:5000` by default — override with
`VITE_API_URL` in `client/.env` if you deploy the API elsewhere.

### 4 — Verify

```bash
cd server && npm test      # runs the full automated API suite
```

---

## Environment variables

`server/.env` (see `server/.env.example`):

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `5000` | API port |
| `NODE_ENV` | `development` | `test` disables rate limits and morgan noise |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/ocai-awards` | MongoDB connection string |
| `JWT_SECRET` | — | HS256 signing secret (required in production; a dev fallback is used otherwise) |
| `JWT_EXPIRES_IN` | `2h` | Token lifetime |
| `CORS_ORIGIN` | `http://localhost:5173` | Allowed browser origin |

`client/.env` (optional):

| Variable | Default | Purpose |
| --- | --- | --- |
| `VITE_API_URL` | `http://localhost:5000` | Base URL of the API |

---

## Sample data (seed)

```bash
cd server && npm run seed
```

Seeds **6 fictional award categories**, an admin, two demo users and a handful of
nominations in every status so the dashboard, filters and admin flows have data to show.
Safe to re-run — it clears and re-creates the collections.

## Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@ocai.example` | `Admin@123` |
| User | `asha@example.com` | `User@123` |

> Fictional sample credentials for evaluation only.

---

## Testing

```bash
cd server
npm test              # 34 automated API tests (in-memory MongoDB — no local DB needed)
npm run test:coverage  # with coverage table
node scripts/smoke.mjs # optional: 24-check live walkthrough (API running + seeded DB)
```

**34 automated API tests** cover: authentication and validation, RBAC (401/403 paths),
award listing/search/filter, every nomination business rule (duplicate prevention,
two-category limit, guardian requirement, unique ID generation), admin dashboard
statistics, nomination status transitions and remarks, award create/update/toggle, and
user management. See [docs/TESTING.md](docs/TESTING.md).

---

## API overview

Base URL: `http://localhost:5000/api` · Auth: `Authorization: Bearer <token>`

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/auth/register` | Public | Register user |
| POST | `/auth/login` | Public | Authenticate user, returns JWT |
| GET | `/auth/me` | User | Hydrate session from token |
| GET | `/awards` | Public | Award categories (search + age-group filter, server-side) |
| POST | `/nominations` | User | Submit nomination (all business rules enforced) |
| GET | `/nominations/me` | User | Current user's nominations |
| GET | `/admin/dashboard` | Admin | Dashboard statistics |
| GET | `/admin/nominations` | Admin | All nominations (server-side pagination, search, status filter) |
| GET | `/admin/nominations/:id` | Admin | Nomination detail |
| PATCH | `/admin/nominations/:id/status` | Admin | Accept / reject with remarks |
| POST | `/admin/awards` | Admin | Create award category |
| GET | `/admin/awards` | Admin | All categories incl. inactive, paginated |
| PATCH | `/admin/awards/:id` | Admin | Update category / eligibility / active flag |
| GET | `/admin/users` | Admin | Registered users (paginated, searchable) |
| GET | `/admin/users/:id` | Admin | User detail with associated nominations |

Full request/response contracts with examples: **[docs/API.md](docs/API.md)** ·
Importable Postman collection: **[postman/OCAI-Awards.postman_collection.json](postman/OCAI-Awards.postman_collection.json)**

---

## Documentation index

| Document | Contents |
| --- | --- |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | System layers, request lifecycle, module responsibilities, error-handling flow |
| [docs/API.md](docs/API.md) | Every endpoint: contract, validation rules, example requests/responses, status codes |
| [docs/DATABASE.md](docs/DATABASE.md) | Schema design, indexes and their rationale, relationships, sample documents |
| [docs/SECURITY.md](docs/SECURITY.md) | Authentication, password hashing, RBAC, rate limiting, input sanitisation, headers |
| [docs/TESTING.md](docs/TESTING.md) | Test strategy, what is covered, how to run and extend |
| [docs/UI-DESIGN.md](docs/UI-DESIGN.md) | Design system: tokens, typography, motion, accessibility, responsive behaviour |

---

## Design system

The interface follows a **ceremonial editorial** design language — a warm off-white
“programme paper”, high-contrast serif display type (Fraunces), a disciplined gold
accent reserved for actions and status, hairline rules, and a broadsheet masthead.
No stock imagery, no decorative gradients; typography and structure carry the brand.
Full token reference and rationale: [docs/UI-DESIGN.md](docs/UI-DESIGN.md).

---

## Submission checklist (assessment mapping)

| Requirement | Where |
| --- | --- |
| Complete frontend + backend source code | `client/` · `server/` |
| Database schema + sample data | [docs/DATABASE.md](docs/DATABASE.md) · `server/seed/seed.js` |
| Postman collection / API documentation | `postman/` · [docs/API.md](docs/API.md) |
| README with installation instructions | this file |
| Automated testing | `server/tests/` · [docs/TESTING.md](docs/TESTING.md) |
| REST API architecture | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) |
| Auth + role-based access control | [docs/SECURITY.md](docs/SECURITY.md) |
| Server-side pagination & filtering | admin users/nominations/awards endpoints |
| Responsive, professional UI/UX | [docs/UI-DESIGN.md](docs/UI-DESIGN.md) |
