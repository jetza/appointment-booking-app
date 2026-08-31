<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes—APIs, conventions, and file structure may differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing code and follow all deprecation notices.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:guardrails -->

# Guardrails — required reading BEFORE writing any code

These files contain rules derived from this application's code review. Violating a rule is an error, not a recommendation.

@guardrails/security.en.instructions.md
@guardrails/api-patterns.en.instructions.md
@guardrails/frontend-patterns.en.instructions.md
@guardrails/database.en.instructions.md
@guardrails/modularity.en.instructions.md

## Quick checklist — before every PR/commit

- [ ] No plain-text passwords and no secrets outside `.env`
- [ ] Session cookie is a signed JWT, not a bare user ID
- [ ] POST/PATCH/DELETE requests verify `Origin` or use an appropriate CSRF defense
- [ ] Every API POST/PATCH validates presence → maximum length → format → semantics
- [ ] Past bookings are blocked at the API level
- [ ] `firstOccurrence < lastOccurrence` is verified at the API level
- [ ] Every client `fetch()` checks `res.ok` and displays failures, including logout
- [ ] Every `catch` block logs the error
- [ ] No `confirm()`; use inline confirmation UI
- [ ] Every new Prisma model has the necessary `userId` indexes
- [ ] After a schema change, run both `prisma migrate dev` and `prisma generate`
- [ ] Shared constants and utilities are imported, not reimplemented inline
- [ ] Mixed appointment items use the shared `AppointmentItem` union with `kind`
- [ ] API authentication uses the `withAuth` wrapper
- [ ] Expensive component calculations use `useMemo`
- [ ] Every new page under `(app)/` has an `error.tsx` boundary
- [ ] Calendar-style views do not client-filter data that the API can filter
- [ ] Every user-facing entity has complete Create, Read, Update, and Delete flows
- [ ] Delete is available from every view that displays the entity

<!-- END:guardrails -->
