# API Reference

Base URL: `http://localhost:5000/api`
Auth: `Authorization: Bearer <token>` on protected routes.
Content type: `application/json` on all writes.

**Response envelope**

```jsonc
// success
{ "success": true, "data": { }, "meta": { "page": 1, "limit": 10, "total": 42, "pages": 5 } }

// error
{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "…", "fieldErrors": { "email": "Invalid email address" } } }
```

Enumerations used across the API:

| Field | Values |
| --- | --- |
| `role` | `user` · `admin` |
| `nominationType` | `self` · `someone` |
| `ageGroup` | `8-17` · `18-24` · `25-40` · `41+` |
| `status` | `pending` · `accepted` · `rejected` |

---

## Authentication

### POST /auth/register — Public

Creates an account. Password is stored bcrypt-hashed.

```json
{
  "name": "Asha Verma",
  "email": "asha@example.com",
  "password": "User@123",
  "confirmPassword": "User@123"
}
```

| Field | Rules |
| --- | --- |
| `name` | 2–80 chars, required |
| `email` | valid email, normalised to lowercase, unique → `409 EMAIL_IN_USE` |
| `password` | min 8 chars, must contain a letter and a number |
| `confirmPassword` | must match `password` |

**201**

```json
{
  "success": true,
  "data": {
    "user": { "id": "665f1a…", "name": "Asha Verma", "email": "asha@example.com", "role": "user" },
    "token": "eyJhbGciOiJIUzI1NiIs…"
  }
}
```

### POST /auth/login — Public

```json
{ "email": "asha@example.com", "password": "User@123" }
```

**200** — same shape as register. **401 `INVALID_CREDENTIALS`** for wrong email or password
(the message is deliberately identical for both cases).

### GET /auth/me — User

Hydrates the SPA session after a page refresh.

**200** → `{ "success": true, "data": { "user": { "id": "…", "name": "…", "email": "…", "role": "user" } } }`

Sign-out is stateless: the client discards the token. See [SECURITY.md](SECURITY.md#session-lifecycle).

---

## Awards

### GET /awards — Public

Active award categories, dynamic from the database. Query parameters:

| Param | Type | Effect |
| --- | --- | --- |
| `search` | string | case-insensitive match on title / description / eligibility |
| `ageGroup` | string | only categories whose `ageGroups` include the value |
| `page`, `limit` | int | server-side pagination (default `limit=50`) |

**200**

```json
{
  "success": true,
  "data": [
    {
      "_id": "665f0b…",
      "title": "Young Innovator of the Year",
      "slug": "young-innovator-of-the-year",
      "description": "Honours original thinking and inventive problem-solving…",
      "eligibilityCriteria": "Open to ages 8–24 with a documented project…",
      "ageGroups": ["8-17", "18-24"],
      "isActive": true,
      "createdAt": "2026-01-04T09:12:00.000Z"
    }
  ],
  "meta": { "page": 1, "limit": 50, "total": 6, "pages": 1 }
}
```

---

## Nominations

### POST /nominations — User

Submit a nomination. All business rules are enforced here (see below).

```json
{
  "awardId": "665f0b…",
  "nominationType": "someone",
  "nomineeName": "Meera Nair",
  "ageGroup": "8-17",
  "mobile": "9876543210",
  "email": "meera.nair@example.com",
  "socialUrl": "https://instagram.com/meera.makes",
  "bio": "Meera built a low-cost water-quality sensor…",
  "guardian": {
    "name": "Ravi Nair",
    "relation": "father",
    "mobile": "9812345678",
    "email": "ravi.nair@example.com"
  }
}
```

| Field | Rules |
| --- | --- |
| `awardId` | must reference an **active** award → `404 AWARD_NOT_FOUND` / `400 AWARD_INACTIVE` |
| `nominationType` | `self` or `someone` |
| `nomineeName` | 2–100 chars |
| `ageGroup` | one of the four enum values; must be included in the award’s `ageGroups` |
| `mobile` | 8–15 digits (digits/`+`/spaces allowed, stored normalised) |
| `email` | valid email |
| `socialUrl` | optional; must be an `http(s)` URL |
| `bio` | 20–1500 chars |
| `guardian` | **required when `ageGroup` is `8-17`** (name, relation, mobile; email optional) → `422 GUARDIAN_REQUIRED`. Forbidden for adult groups (silently stripped). |

Business-rule failures return `409` with a specific code:

| Code | Condition |
| --- | --- |
| `DUPLICATE_NOMINATION` | user has already nominated in this award category |
| `NOMINATION_LIMIT_REACHED` | user has already used both allowed categories |

**201**

```json
{
  "success": true,
  "data": {
    "_id": "665f2c…",
    "nominationId": "OCAI-26-K7M4QA",
    "status": "pending",
    "award": { "_id": "665f0b…", "title": "Young Innovator of the Year", "slug": "…" },
    "nominationType": "someone",
    "nomineeName": "Meera Nair",
    "ageGroup": "8-17",
    "guardian": { "name": "Ravi Nair", "relation": "father", "mobile": "9812345678", "email": "ravi.nair@example.com" },
    "mobile": "9876543210",
    "email": "meera.nair@example.com",
    "socialUrl": "https://instagram.com/meera.makes",
    "bio": "…",
    "submittedBy": { "name": "Asha Verma", "email": "asha@example.com" },
    "createdAt": "2026-01-05T10:00:00.000Z"
  }
}
```

### GET /nominations/me — User

All nominations submitted by the authenticated user, newest first, with the award title
populated and admin remarks included. Unpaginated (a user can hold at most two).

---

## Admin

All admin routes require a JWT **and** `role=admin`, otherwise `401` / `403 FORBIDDEN`.

### GET /admin/dashboard

**200**

```json
{
  "success": true,
  "data": {
    "totalUsers": 128,
    "totalNominations": 96,
    "pendingNominations": 41,
    "acceptedNominations": 38,
    "rejectedNominations": 17
  }
}
```

### GET /admin/nominations

Server-side pagination, search and status filtering.

| Param | Type | Effect |
| --- | --- | --- |
| `search` | string | matches nominee name, email, mobile or nominationId |
| `status` | string | `pending` · `accepted` · `rejected` |
| `awardId` | string | single category |
| `page` | int | 1-based, default 1 |
| `limit` | int | 1–50, default 10 |

**200** → `data` is an array of full nominations (award populated, submitter summary populated) + `meta` pagination.

### GET /admin/nominations/:id

Full detail for the admin review view, including `guardian` and any prior remarks.

### PATCH /admin/nominations/:id/status

```json
{ "status": "accepted", "remarks": "Verified project documentation; strong evidence of impact." }
```

| Rule | Failure |
| --- | --- |
| `status` must be `accepted` or `rejected` | `422 VALIDATION_ERROR` |
| `remarks` **required** (2–500 chars) — the admin must justify the decision | `422 VALIDATION_ERROR` |
| nomination must currently be `pending` — final decisions are immutable | `400 INVALID_STATUS_TRANSITION` |

**200** → updated nomination with `status`, `remarks`, `reviewedBy` (admin) and `reviewedAt`.

### POST /admin/awards

```json
{
  "title": "Educator of the Year",
  "description": "Recognises teaching that changes what students believe they can do.",
  "eligibilityCriteria": "Open to full-time educators in recognised institutions…",
  "ageGroups": ["18-24", "25-40", "41+"]
}
```

`ageGroups` must be a non-empty subset of the enum. `slug` is derived from the title
(unique, retry-safe). `isActive` defaults to `true`. **201** → created award.

### GET /admin/awards

All awards **including inactive**, paginated (`page`, `limit`, optional `search`),
used by the award-management table.

### PATCH /admin/awards/:id

Partial update — any of `title`, `description`, `eligibilityCriteria`, `ageGroups`,
`isActive`. Used by both the edit form and the activate/deactivate toggle.

**200** → updated award. `404 AWARD_NOT_FOUND` otherwise.

### GET /admin/users

Paginated registered users. `search` matches name or email; `page` / `limit` as above.

**200** → array of `{ _id, name, email, role, createdAt, nominationCount }` + `meta`.

### GET /admin/users/:id

**200** → `{ user, nominations }` — the user record plus every nomination they
submitted (award titles populated), powering the user-detail view.

---

## Error status summary

| Status | Meaning |
| --- | --- |
| 400 | semantically invalid request (inactive award, illegal status transition) |
| 401 | missing/expired token, bad credentials |
| 403 | authenticated but not an admin |
| 404 | resource does not exist |
| 409 | business-rule conflict (email in use, duplicate, limit reached) |
| 422 | request-shape validation failure, with `fieldErrors` |
| 429 | rate limit exceeded |
| 500 | unexpected server error (details hidden in production) |
