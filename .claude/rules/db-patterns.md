---
paths:
  - "packages/db/**/*.ts"
---

# Database Rules

- Use Drizzle ORM exclusively — never raw SQL strings
- All tables MUST have: `id` (text, ULID), `createdAt`, `updatedAt`
- Syncable tables also need: `deletedAt` (soft delete), `syncedAt`
- Schema changes require a new migration file in `src/migrations/`
- Use `text` for dates (ISO 8601 strings) — SQLite has no native date type
- Use `integer({ mode: "boolean" })` for booleans
- JSON arrays stored as `text` with `default("[]")`
- Foreign keys: always add `.references(() => parentTable.id)`
- Index frequently queried columns (userId, createdAt, sessionId)
