# Code Review — Next.js Appointment Booking App

**Date:** 2026-08-25  
**Stack:** Next.js 16 · TypeScript · Prisma 7 · PostgreSQL · Tailwind CSS 4

---

## 1. Overall architecture assessment

### Strengths

- Clean separation of responsibilities: routes / components / lib / types
- Correct use of the Next.js 16 App Router (Server Components + Client Components)
- Server-side data fetching in `DashboardPage` — a safe and efficient pattern
- `proxy.ts` for auth routing is the standard approach
- TypeScript is used throughout the project with clear types
- Prisma with `@prisma/adapter-pg` is the correct approach for v7

### Weaknesses

- Environment variables are not validated at startup
- The `RecurringRule` model exists in the schema but is not used anywhere
- There is no logging infrastructure
- There are no error boundary components for client-side crashes

---

## 2. Security findings

### 🔴 CRITICAL — Hard-coded password in source code

**File:** `src/app/api/auth/login/route.ts`

```ts
const DEMO_PASSWORD = "demo123"; // ← committed to version control
```

The password is visible in the source code, logs, and network traces.

**Fix:**

```ts
const DEMO_PASSWORD = process.env.DEMO_PASSWORD ?? "demo123";
```

---

### 🔴 CRITICAL — Passwords are stored as plain text

**File:** `src/app/api/auth/login/route.ts`

```ts
password: DEMO_PASSWORD; // ← unhashed in the database
```

This violates GDPR, HIPAA, and PCI-DSS expectations. A database breach gives direct access to every password.

**Fix:**

```ts
import bcrypt from "bcryptjs";
const hashedPassword = await bcrypt.hash(password, 10);
// User.create({ data: { password: hashedPassword } })
// Check: await bcrypt.compare(inputPassword, user.password)
```

---

### 🔴 CRITICAL — The session cookie is neither signed nor validated

**File:** `src/lib/auth.ts`

The cookie contains only a `userId`, with no cryptographic verification. An attacker who can write cookies can impersonate any user.

**Fix:** Use `jose` or `iron-session` for a signed JWT:

```ts
import { SignJWT, jwtVerify } from "jose";
const token = await new SignJWT({ userId })
  .setProtectedHeader({ alg: "HS256" })
  .setExpirationTime("1d")
  .sign(secret);
```

---

### 🟠 MAJOR — No CSRF protection on mutation operations

**Files:** `AppointmentCard.tsx`, `Navbar.tsx`, API routes

DELETE, POST, and PATCH requests do not verify a CSRF token. A user could be tricked into following a link that deletes appointments.

---

### 🟠 MAJOR — Input lengths are not validated

**File:** `src/app/api/appointments/route.ts`

There are no maximum-length checks for `title`, `customer`, or `description`. This can cause database bloat or enable ReDoS-style abuse.

**Fix:**

```ts
if (title.length > 255)
  return Response.json({ error: "Title too long" }, { status: 400 });
if (description && description.length > 5000)
  return Response.json({ error: "Description too long" }, { status: 400 });
```

---

### 🟠 MAJOR — Appointments can be booked in the past

**File:** `src/app/api/appointments/route.ts`

There is no check that `startsAt` is not in the past.

**Fix:**

```ts
if (start < new Date())
  return Response.json({ error: "Cannot book in past" }, { status: 400 });
```

---

### 🟡 MINOR — `confirm()` for deletion may be blocked

**File:** `src/components/AppointmentCard.tsx`

The browser's `confirm()` dialog may be blocked. There is no soft-delete or recovery option.

---

## 3. Performance

### 🟠 No pagination — ALL appointments are fetched

**File:** `src/app/(app)/dashboard/page.tsx`

```ts
await prisma.appointment.findMany({ where: { userId: user.id } }); // no limit
```

At 1,000+ appointments, this means roughly 100 KB transferred and 1,000 DOM nodes rendered.

**Fix:**

```ts
findMany({ where, orderBy, take: 50, cursor: lastCursor });
```

---

### 🟡 `CalendarView` filters on the client

**File:** `src/components/CalendarView.tsx`

It receives all appointments and filters them by month in the browser. The API supports month/year filtering, but that capability is not used.

**Fix:** Pass the `month`/`year` state to the parent component and fetch filtered data on the server.

---

### 🟡 Duplicate date utility functions

The `formatTime()`, `formatDate()`, and `toLocalISOString()` functions are scattered across components.

**Fix:** Extract them to `src/lib/date-utils.ts`.

---

## 4. Code quality

### 🟡 Unsafe types in the PATCH route

**File:** `src/app/api/appointments/[id]/route.ts`

```ts
const data: Record<string, unknown> = {}; // type is too broad
```

Keys should be validated explicitly.

---

### 🟡 The `SESSION_COOKIE` constant is duplicated

It is defined in `src/lib/auth.ts` and also inlined in `src/proxy.ts`.

**Fix:** Centralize it in `src/lib/constants.ts`.

---

### 🟡 `Date | string` union types in interfaces

**File:** `src/types/index.ts`

```ts
startsAt: Date | string; // unclear which form is used when
```

The API always returns ISO strings, so this type should be only `string`.

---

### 🟡 No error handling for logout

**File:** `src/components/Navbar.tsx`

The failure is silent: if the logout API fails, the user sees no message and remains on `/dashboard` in the browser.

---

## 5. Notes by file

| File                                          | Status  | Key issues                                             |
| --------------------------------------------- | ------- | ------------------------------------------------------ |
| `src/proxy.ts`                                | ✅ Good | No API-level auth block in the proxy                   |
| `src/lib/auth.ts`                             | ⚠️      | Unsigned cookie                                        |
| `src/lib/prisma.ts`                           | ✅ Good | No `DATABASE_URL` validation                           |
| `src/types/index.ts`                          | ⚠️      | `Date \| string` union; no `RecurringRule`             |
| `src/app/(auth)/login/page.tsx`               | ⚠️      | Missing `autocomplete` attributes; confusing name field |
| `src/app/(app)/dashboard/page.tsx`            | ⚠️      | No pagination or error handling                        |
| `src/app/(app)/dashboard/DashboardClient.tsx` | ✅ Good | No memoization                                         |
| `src/app/api/auth/login/route.ts`             | 🔴      | Hard-coded password, plain text, no CSRF               |
| `src/app/api/auth/logout/route.ts`            | ✅ Good | No CSRF                                                |
| `src/app/api/appointments/route.ts`           | ⚠️      | No validation, pagination, or conflict check           |
| `src/app/api/appointments/[id]/route.ts`      | ⚠️      | Unsafe types in PATCH                                  |
| `src/components/Navbar.tsx`                   | ✅ Good | No error handling for logout                           |
| `src/components/AppointmentCard.tsx`          | ⚠️      | No delete error handling; `confirm()` issue            |
| `src/components/AppointmentsList.tsx`         | ✅ Good | No memoization                                         |
| `src/components/CalendarView.tsx`             | ⚠️      | Client-side filtering; no keyboard navigation          |
| `src/components/CreateAppointmentForm.tsx`    | ✅ Good | No timezone handling                                   |
| `prisma/schema.prisma`                        | ⚠️      | No indexes; unused `RecurringRule`                     |

---

## 6. Prioritized recommendations

### Immediate (security)

1. Move `DEMO_PASSWORD` to `.env`
2. Hash passwords with `bcryptjs`
3. Sign the session cookie with `jose` (JWT)
4. Add maximum-length validation to all string inputs
5. Block appointments in the past at the API level

### Short term

6. Add pagination to all `findMany()` queries
7. Add conflict detection when creating appointments
8. Add structured error logging, not only `console.error`
9. Add CSRF protection to mutation operations
10. Add soft-delete for appointments (`deletedAt` flag)

### Medium term

11. Extract date utilities to `src/lib/date-utils.ts`
12. Centralize constants in `src/lib/constants.ts`
13. Add error boundary components
14. Add tests (unit + E2E for critical flows)
15. Implement the `RecurringRule` model or remove it

### Long term (production)

16. Rate-limit auth and delete operations
17. Add email verification
18. Add an audit log for compliance
19. Add monitoring (Sentry or similar)
20. Add database indexes on `(userId, startsAt)` and `(userId)` in `RecurringRule`
21. Add OpenAPI documentation for API routes

---

## 7. UX/UI notes (manual review)

1. **Poor text contrast in form fields** — placeholders and entered text are barely visible; font weight and color are not strong enough
2. **No edit capability** — appointments can only be created and deleted; there is no page or modal for editing
3. **Delete does not work in Calendar view** — `AppointmentCard` is not rendered in the calendar, so deletion is unavailable
4. **Strings are used instead of semantic types throughout** — dates, statuses, and similar values travel as `string` without type-safe wrappers or branded types
5. **Chevron icons are Unicode characters** (`‹ ›`) — SVG icons or an icon library such as `lucide-react` should be used for consistent rendering
6. **There is no shared `Button` component** — the same button pattern is repeated in `Navbar`, `AppointmentCard`, `CreateAppointmentForm`, `CalendarView`, and `LoginPage`

---

## 9. Post-implementation review — Recurring Appointments

**Date:** 2026-08-25  
**Scope:** Code analysis after adding recurring appointments

---

### 9.1 Critical issue — Schema/type mismatch (runtime crash)

**Status: 🔴 CRITICAL**

The schema was reverted, but TypeScript types and the mapping in `dashboard/page.tsx` still reference fields that do not exist in the database:

```ts
// src/types/index.ts — field exists in the type, not in the schema
recurringRuleId: string | null;       // Appointment
cancelledDates: string[];             // RecurringRule

// src/app/(app)/dashboard/page.tsx — maps a nonexistent field
recurringRuleId: a.recurringRuleId ?? null,  // Prisma does not have this field
```

The application compiles (`tsc --noEmit` passes because `generated/prisma` was not regenerated), but Prisma throws a runtime error because `cancelledDates` does not exist in the database. This is a silent mismatch among three layers: schema → generated client → TypeScript types.

**Cause:** `prisma migrate` and `prisma generate` were not rerun after the schema changes were reverted.

---

### 9.2 Duplicate constants — `DAY_NAMES` and `INPUT_CLS`

**Status: 🟡 MINOR**

The same constants are defined in two components:

```ts
// src/components/CreateAppointmentForm.tsx — line 6
const DAY_NAMES = [
  "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday",
];
const INPUT_CLS = "mt-1 block w-full rounded-md border ...";

// src/components/EditRecurringRuleForm.tsx — lines 7–15
const DAY_NAMES = [
  "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday",
];
const INPUT_CLS = "mt-1 block w-full rounded-md border ...";
```

`DAY_NAMES` and `INPUT_CLS` belong in a shared file such as `src/lib/constants.ts`, which was recommended in section 6 but was never created.

---

### 9.3 Duplicate date utility functions

**Status: 🟡 MINOR**

The `pad` helper is repeated as an inline arrow function inside three separate functions in the same file:

```ts
// src/components/CreateAppointmentForm.tsx — identical pad in all three functions
const toLocalISOString = (d: Date) => { const pad = (n: number) => String(n).padStart(2, "0"); ... };
const toDateStr         = (d: Date) => { const pad = (n: number) => String(n).padStart(2, "0"); ... };
const toTimeStr         = (d: Date) => { const pad = (n: number) => String(n).padStart(2, "0"); ... };
```

Identical `toDateStr` logic also exists as a private function in `src/lib/recurring.ts`. Date utilities are scattered without a central module:

| Function             | Files                                                      |
| -------------------- | ---------------------------------------------------------- |
| `toDateStr`          | `CreateAppointmentForm.tsx`, `lib/recurring.ts` (private)  |
| `toLocalISOString`   | `CreateAppointmentForm.tsx`                                |
| `toTimeStr`          | `CreateAppointmentForm.tsx`                                |
| `formatTime`         | `AppointmentCard.tsx`                                      |
| `formatDate`         | `AppointmentCard.tsx`                                      |

The recommended `src/lib/date-utils.ts` module from section 6 still does not exist.

---

### 9.4 Duplicate `TIME_RE` regex in API routes

**Status: 🟡 MINOR**

The identical time-validation regex is defined in two files:

```ts
// src/app/api/recurring-rules/route.ts — line 5
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

// src/app/api/recurring-rules/[id]/route.ts — line 5
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
```

The validation logic (`TIME_RE` check plus the `startTime >= endTime` guard) is identical and should live in a shared utility such as `src/lib/validation.ts`.

---

### 9.5 Auth boilerplate is repeated in every API handler

**Status: 🟠 MAJOR**

```ts
const session = await getSession();
if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });
```

This pattern appears in every one of roughly ten API handlers. There is no shared `withAuth` wrapper or middleware that centralizes API-route authentication:

- `src/app/api/appointments/route.ts` — 2× (GET, POST)
- `src/app/api/appointments/[id]/route.ts` — 3× (GET, PATCH, DELETE)
- `src/app/api/recurring-rules/route.ts` — 2× (GET, POST)
- `src/app/api/recurring-rules/[id]/route.ts` — 3× (GET, PATCH, DELETE)
- `src/app/api/recurring-rules/[id]/cancel-occurrence/route.ts` — 1×

There are 11 identical repetitions in total. A `withAuth(handler)` higher-order function or a shared `requireSession()` helper that throws or returns a redirect would eliminate this pattern.

---

### 9.6 Discriminated unions for the same conceptual entity use different keys

**Status: 🟡 MINOR**

The same pattern—an object that may be an appointment or an occurrence—is modeled differently in two files:

```ts
// src/components/AppointmentsList.tsx
type ListItem =
  | { type: "appointment"; data: Appointment }
  | { type: "occurrence"; data: RecurringOccurrence };

// src/components/CalendarView.tsx
type DayItem =
  | { kind: "appointment"; data: Appointment }
  | { kind: "occurrence"; data: RecurringOccurrence };
```

`type` and `kind` are different keys for the same semantic discriminator. This should be one shared type in `src/types/index.ts`, for example `AppointmentItem`.

---

### 9.7 No fetch error handling in `AppointmentCard` and `EditRecurringRuleForm`

**Status: 🟠 MAJOR**

```ts
// src/components/AppointmentCard.tsx — handleDelete
await fetch(`/api/recurring-rules/${occurrence!.ruleId}/cancel-occurrence`, { ... });
// ↑ res.ok is not checked; router.refresh() runs even when the server returns 500

// src/components/EditRecurringRuleForm.tsx — handleDelete
await fetch(`/api/recurring-rules/${rule.id}`, { method: "DELETE" });
router.push("/dashboard"); // ↑ navigates even when deletion fails
```

Server errors are silent to the user. The original review recorded the same omission for deletion in `AppointmentCard`, and it reappeared in the new components.

---

### 9.8 No maximum-length validation for recurring-rule inputs

**Status: 🟠 MAJOR**

Section 2 of the original review found no maximum-length validation for `title`, `customer`, or `description`. This remains unresolved for `src/app/api/appointments/route.ts`, and the same omission now exists in:

- `src/app/api/recurring-rules/route.ts` — POST handler
- `src/app/api/recurring-rules/[id]/route.ts` — PATCH handler

The new feature was added without carrying over validation patterns.

---

### 9.9 The `resolveRule` helper is used inconsistently

**Status: 🟡 MINOR**

The helper exists in `recurring-rules/[id]/route.ts`, while `cancel-occurrence/route.ts` performs the same work inline:

```ts
// recurring-rules/[id]/route.ts — uses helper
async function resolveRule(id: string, userId: string) { ... }

// cancel-occurrence/route.ts — copy-paste without helper
const rule = await prisma.recurringRule.findFirst({ where: { id, userId: session.id } });
```

A principle applied in one file was not applied consistently in another file in the same feature group.

---

### 9.10 `generateOccurrencesForWindow` — no memoization and computes history

**Status: 🟠 MAJOR**

```ts
// src/components/AppointmentsList.tsx
const occurrences = generateOccurrencesForWindow(recurringRules, 3);
```

There are two problems:

1. **No memoization** — the function runs on every `AppointmentsList` render and generates every occurrence for four months around the current date for every rule. With ten rules active for two years, this means thousands of iterations per render.

2. **Starts at “now”** — the list shows only future occurrences, while Calendar view can display earlier months for which recurring occurrences do not exist at all, either in `AppointmentsList` or in server-fetched historical data.

---

### 9.11 PATCH on a recurring rule does not clear `cancelledDates`

**Status: 🟠 MAJOR**

When a user changes `dayOfWeek` in a PATCH request, `cancelledDates` remains unchanged. Example:

- Rule: Monday at 10:00, `cancelledDates: ["2024-09-02"]` (2024-09-02 was a Monday)
- User changes it to Tuesday → PATCH does not clear cancelled dates
- `"2024-09-02"` remains and may incorrectly block a Tuesday occurrence if date strings happen to match

`cancelledDates` is tied to a particular `dayOfWeek`; changing the day should reset the list.

---

### 9.12 `firstOccurrence`/`lastOccurrence` have no semantic validation

**Status: 🟡 MINOR**

The API accepts both fields but does not check:

- `firstOccurrence < lastOccurrence` — a rule can be saved with its end before its start
- Whether `firstOccurrence` matches the requested `dayOfWeek` — a user can enter a date that never falls on the chosen day, silently generating zero occurrences

---

### 9.13 Dead ternary operator in `DashboardClient`

**Status: 🟡 MINOR**

```ts
// src/app/(app)/dashboard/DashboardClient.tsx
{
  recurringRules.length === 1 ? "series" : "series";
}
```

Both branches return the identical string `"series"`. The ternary has no effect. The word is already both singular and plural in English, but the extra code suggests an intended pluralization that was never implemented.

---

### 9.14 Inline form fields were not extracted into a separate component

**Status: 🟡 MINOR**

`CreateAppointmentForm` and `EditRecurringRuleForm` contain identical JSX for recurring fields: Title, Customer, Description, Day of week, Start time, End time, First occurrence, and Last occurrence. The section is copied between two files:

- `CreateAppointmentForm.tsx` lines ~170–290
- `EditRecurringRuleForm.tsx` lines ~110–220 (almost identical)

This should be a `<RecurringRuleFields>` component that accepts `values` and `onChange` props.

---

### 9.15 The schema has no indexes on critical columns

**Status: 🟠 MAJOR**

This issue from section 6 of the original review remains unresolved:

```prisma
model Appointment {
  userId   String
  startsAt DateTime
  // ↑ no @@index([userId, startsAt]) or @@index([userId])
}

model RecurringRule {
  userId    String
  dayOfWeek Int
  // ↑ no @@index([userId]) or @@index([userId, dayOfWeek])
}
```

Every query filtered by `userId` performs a full table scan. The new recurring feature adds a `RecurringRule` table with the same pattern, repeating the omission.

---

### 9.16 Two forms and two state objects in one component

**Status: 🟡 MINOR**

`CreateAppointmentForm` keeps two separate state objects—`form` for one-time appointments and `recurring` for recurring appointments—that share `title`, `customer`, and `description`. They are synchronized manually in `switchMode`:

```ts
setRecurring((prev) => ({
  ...prev,
  title: form.title || prev.title, // manual synchronization
  customer: form.customer || prev.customer,
  description: form.description ?? prev.description,
}));
```

This is fragile: adding another shared field requires changing `switchMode`. There should be one shared state object for common fields and separate state only for mode-specific fields.

---

### 9.17 Summary of new findings

| #    | File(s)                                                  | Description                                             | Priority     |
| ---- | -------------------------------------------------------- | ------------------------------------------------------- | ------------ |
| 9.1  | `schema.prisma`, `types/index.ts`, `dashboard/page.tsx`  | Schema/type mismatch → runtime crash                    | 🔴 Immediate |
| 9.7  | `AppointmentCard.tsx`, `EditRecurringRuleForm.tsx`       | Fetch without checking `res.ok`                         | 🟠 Major     |
| 9.8  | `recurring-rules/route.ts`, `[id]/route.ts`              | No maximum-length validation                            | 🟠 Major     |
| 9.10 | `AppointmentsList.tsx`                                   | No memoization; occurrences start at “now”              | 🟠 Major     |
| 9.11 | `recurring-rules/[id]/route.ts`                          | PATCH does not reset `cancelledDates`                   | 🟠 Major     |
| 9.15 | `schema.prisma`                                          | No database indexes on the new table                    | 🟠 Major     |
| 9.5  | All API routes                                           | Auth boilerplate repeated 11× with no wrapper           | 🟠 Major     |
| 9.2  | `CreateAppointmentForm.tsx`, `EditRecurringRuleForm.tsx` | Duplicate `DAY_NAMES` and `INPUT_CLS`                   | 🟡 Minor     |
| 9.3  | `CreateAppointmentForm.tsx`, `lib/recurring.ts`          | Scattered date utilities; `pad` inlined 3×              | 🟡 Minor     |
| 9.4  | `recurring-rules/route.ts`, `[id]/route.ts`              | Duplicate `TIME_RE`                                     | 🟡 Minor     |
| 9.6  | `AppointmentsList.tsx`, `CalendarView.tsx`               | Union discriminator `type` vs `kind`                    | 🟡 Minor     |
| 9.9  | `cancel-occurrence/route.ts`                             | `resolveRule` pattern ignored                           | 🟡 Minor     |
| 9.12 | `recurring-rules/route.ts`                               | No semantic date-range validation                       | 🟡 Minor     |
| 9.13 | `DashboardClient.tsx`                                    | Dead ternary operator                                   | 🟡 Minor     |
| 9.14 | `CreateAppointmentForm.tsx`, `EditRecurringRuleForm.tsx` | Recurring-fields JSX copy-paste                         | 🟡 Minor     |
| 9.16 | `CreateAppointmentForm.tsx`                              | Two states with manual synchronization of shared fields | 🟡 Minor     |

This is a **well-structured demo application** that demonstrates solid use of Next.js 16 patterns. The architecture is healthy and scalable.

It is **not production-ready** because of critical security issues, especially plain-text passwords and an unsigned session token. For a real booking system, items 1–5 in the “Immediate” section must be resolved before deployment.

The code is readable, TypeScript is consistent, and the UX is strong for a demo application.
