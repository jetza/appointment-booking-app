---
applyTo: "src/app/api/**"
---

# API route rules

## Authentication — `withAuth` pattern (MANDATORY)

NEVER repeat `getSession()` plus an inline 401 guard in every handler. A `withAuth` wrapper exists—or must be created—in `src/lib/api-utils.ts`:

```ts
// FORBIDDEN — copy-pasted in every handler
export async function GET() {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });
  // ...
}

// CORRECT
export const GET = withAuth(async (request, session) => {
  // session is guaranteed to exist
});
```

If `withAuth` does not exist, create it in `src/lib/api-utils.ts` BEFORE writing a new route.

## Validation — check order for every POST/PATCH

1. Authentication (`withAuth`)
2. Parse the body
3. Check required fields (presence)
4. Check string lengths (maximum length)
5. Check formats (regex, date, enum)
6. Check semantics (start < end, not in the past, firstOccurrence < lastOccurrence)
7. Perform the database operation

## Error handling — every fetch must check `res.ok`

Every state change must verify the response:

```ts
// FORBIDDEN
await fetch(`/api/appointments/${id}`, { method: "DELETE" });
router.refresh(); // ← success is unknown

// CORRECT
const res = await fetch(`/api/appointments/${id}`, { method: "DELETE" });
if (!res.ok) {
  const data = await res.json().catch(() => ({}));
  setError(data.error ?? "Failed to delete appointment");
  return;
}
router.refresh();
```

## PATCH types — do not use `Record<string, unknown>`

```ts
// FORBIDDEN
const data: Record<string, unknown> = {};

// CORRECT — explicit Prisma input structure
const data: Prisma.AppointmentUpdateInput = {};
```

## Shared validation utilities

Regexes and validation functions used by multiple routes belong in `src/lib/validation.ts`:

```ts
export const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function validateTimeRange(startTime: string, endTime: string): string | null {
  if (!TIME_RE.test(startTime) || !TIME_RE.test(endTime)) return "Invalid time format";
  if (startTime >= endTime) return "End time must be after start time";
  return null;
}
```

## `resolveResource` helper — consistency

Every `[id]` route and related child route, such as `cancel-occurrence`, must use the same helper to fetch a resource and verify ownership. If the parent route has `resolveX`, the child route must not perform an inline lookup.

## Semantic date-range validation

Every API that accepts `firstOccurrence` and `lastOccurrence` (or `startsAt`/`endsAt`) must explicitly verify their logical order:

```ts
if (firstOccurrence && lastOccurrence && firstOccurrence >= lastOccurrence)
  return Response.json({ error: "firstOccurrence must be before lastOccurrence" }, { status: 400 });
```

Format validation alone is not enough. Semantic validation is a separate step.

## Error logging — do not swallow errors

Every `catch` block must log the error. `console.error` is enough in development; use a structured logger such as Sentry or Pino in production:

```ts
// FORBIDDEN
try { ... } catch { return Response.json({ error: "Failed" }, { status: 500 }); }

// CORRECT
try { ... } catch (err) {
  console.error("[appointments] POST failed:", err);
  return Response.json({ error: "Internal server error" }, { status: 500 });
}
```

## Soft-delete — do not delete recoverable data directly

Use soft-delete for resources that users may remove accidentally:

```prisma
model Appointment {
  deletedAt DateTime?
  @@index([userId, deletedAt])
}
```

```ts
// Instead of prisma.appointment.delete()
await prisma.appointment.update({ where: { id }, data: { deletedAt: new Date() } });
// Every findMany must filter: where: { userId, deletedAt: null }
```

