# Database Design

MongoDB via Mongoose 9. Three collections: `users`, `awards`, `nominations`.

## Entity relationships

```mermaid
erDiagram
    users {
        objectId _id PK
        string name "2-80 chars, trimmed"
        string email UK "lowercased, unique"
        string password "bcrypt hash - never returned"
        string role "user | admin, default user"
    }
    awards {
        objectId _id PK
        string title "required, slugged"
        string slug UK "stable reference / URL"
        string description "20-2000 chars"
        string eligibilityCriteria "required, 10-2000 chars"
        array ageGroups "non-empty subset of the four groups"
        boolean isActive "false hides from public listing"
        objectId createdBy FK "admin who created it"
    }
    nominations {
        objectId _id PK
        string nominationId UK "OCAI-26-XXXXXX, generated"
        objectId user FK "submitter"
        objectId award FK "nominated category"
        string nominationType "self | someone"
        string nomineeName "2-100 chars"
        string ageGroup "8-17 | 18-24 | 25-40 | 41+"
        string mobile "8-15 digits"
        string email "nominee contact"
        string socialUrl "optional http(s)"
        string bio "20-1500 chars"
        object guardian "required iff ageGroup 8-17"
        string status "pending | accepted | rejected"
        string remarks "required with a decision"
        objectId reviewedBy FK "admin who decided"
        date reviewedAt "decision timestamp"
    }

    users ||--o{ nominations : "submits (max 2 distinct awards)"
    awards ||--o{ nominations : "receives"
    users ||--o{ nominations : "reviews (admin)"
```

- A **user** submits 0–2 nominations (business rule) and may review many nominations (admin).
- A **nomination** belongs to exactly one user and one award.
- An **award** holds many nominations; `isActive=false` hides it from the public listing
  without deleting its nominations (audit safety).

## Schemas

### users

| Field | Type | Rules |
| --- | --- | --- |
| `name` | String | required, trimmed, 2–80 chars |
| `email` | String | required, lowercase, unique |
| `password` | String | bcrypt hash — `select: false`, never returned by queries |
| `role` | String enum | `user` · `admin`, default `user` |

Indexes: `{ email: 1 }` unique (case-safe because emails are lowercased on save).

Instance helper: `comparePassword(candidate)` → bcrypt compare.
Pre-save hook: hashes the password **only when the field changed** (so re-saving an
unmodified admin record never re-hashes the hash).
`toJSON` transform strips `password` and `__v` — the field cannot leak even if code
forgets to deselect it.

### awards

| Field | Type | Rules |
| --- | --- | --- |
| `title` | String | required, unique with slug derivation, trimmed |
| `slug` | String | kebab-case, unique — used for stable references/URLs |
| `description` | String | required, 20–2000 chars |
| `eligibilityCriteria` | String | required — rendered verbatim on the listing card |
| `ageGroups` | [String enum] | non-empty subset of `8-17 · 18-24 · 25-40 · 41+` |
| `isActive` | Boolean | default `true`; `false` removes it from the public catalogue |
| `createdBy` | ObjectId ref User | audit trail for the admin who created it |

Indexes: `{ slug: 1 }` unique · `{ isActive: 1, title: 1 }` for the public listing.

### nominations

| Field | Type | Rules |
| --- | --- | --- |
| `nominationId` | String | **unique, generated**: `OCAI-26-` + 6 chars from a 32-letter unambiguous alphabet |
| `user` | ObjectId ref User | submitter |
| `award` | ObjectId ref Award | nominated category |
| `nominationType` | String enum | `self` · `someone` |
| `nomineeName` | String | 2–100 chars |
| `ageGroup` | String enum | `8-17 · 18-24 · 25-40 · 41+` |
| `mobile` | String | normalised to digits/`+`, 8–15 chars |
| `email` | String | valid email |
| `socialUrl` | String | optional `http(s)` URL |
| `bio` | String | 20–1500 chars |
| `guardian` | Subdoc | `{ name, relation, mobile, email? }` — required iff `ageGroup==='8-17'` |
| `status` | String enum | `pending` · `accepted` · `rejected`, default `pending` |
| `remarks` | String | admin justification, required with a decision, 2–500 chars |
| `reviewedBy` | ObjectId ref User | admin who decided |
| `reviewedAt` | Date | decision timestamp |

Indexes:

| Index | Why |
| --- | --- |
| `{ user: 1, award: 1 }` **unique** | database-level guarantee of the “no duplicate nominations” rule — two concurrent requests cannot slip past the service check |
| `{ nominationId: 1 }` unique | the public tracking reference |
| `{ status: 1, createdAt: -1 }` | admin status-filtered, newest-first listing |
| `{ award: 1 }` | per-category drill-down |

## Design decisions

1. **Denormalise nothing that can drift.** Award titles are populated from the `awards`
   collection at read time, so renaming a category instantly reflects in every
   nomination view.
2. **`nominationId` is a separate human-facing key.** MongoDB `_id`s are unreadable;
   the assessment requires a memorable tracking ID, and it doubles as the admin search
   key. Generated with `crypto.randomBytes` from an unambiguous alphabet
   (no `0/O/1/I`) and retried on (astronomically rare) collisions, with the unique
   index as the final backstop.
3. **The unique compound index is the real duplicate guard.** The service check gives a
   friendly, specific error; the index makes the guarantee atomic even under concurrent
   writes. Duplicate-key errors are caught and re-mapped to `409 DUPLICATE_NOMINATION`.
4. **Guardian as a subdocument, not a collection** — it has no life outside its
   nomination. Conditional necessity (only for `8-17`) lives in one place: the service
   layer, mirrored by the schema’s `min`-length validation.
5. **Soft deactivation over deletion.** Awards are deactivated, never deleted, so
   historical nominations keep a valid reference.
6. **Age groups as an enum shared with awards.** An award declares which age groups it
   accepts; the nomination form filters categories accordingly, and the server rejects
   mismatches.

## Sample documents

```jsonc
// award
{
  "_id": ObjectId("…"),
  "title": "Young Innovator of the Year",
  "slug": "young-innovator-of-the-year",
  "description": "Honours original thinking and inventive problem-solving in builders aged 8 to 24.",
  "eligibilityCriteria": "Open to ages 8–24 with a documented project, prototype or published work from 2025–2026.",
  "ageGroups": ["8-17", "18-24"],
  "isActive": true,
  "createdAt": ISODate("2026-01-04T09:12:00Z")
}

// nomination
{
  "nominationId": "OCAI-26-K7M4QA",
  "user": ObjectId("…asha"),
  "award": ObjectId("…young-innovator"),
  "nominationType": "someone",
  "nomineeName": "Meera Nair",
  "ageGroup": "8-17",
  "mobile": "9876543210",
  "email": "meera.nair@example.com",
  "socialUrl": "https://instagram.com/meera.makes",
  "bio": "Meera, 15, built a low-cost water-quality sensor deployed at three village wells…",
  "guardian": { "name": "Ravi Nair", "relation": "father", "mobile": "9812345678", "email": "ravi.nair@example.com" },
  "status": "pending",
  "createdAt": ISODate("2026-01-05T10:00:00Z")
}
```

Sample data is loaded by `server/seed/seed.js` (`npm run seed`): 6 fictional awards,
3 accounts (1 admin + 2 users) and 5 nominations covering every status. **All data is
fictional; no production system is connected.**
