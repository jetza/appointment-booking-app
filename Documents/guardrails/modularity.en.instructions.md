---
applyTo: "src/**"
---

# Modularity and code organization

## Shared utilities — check before writing

Before writing ANY of these functions or constants, check the listed location:

| You need... | Check... |
| --- | --- |
| `formatTime`, `formatDate`, `toDateStr`, `toLocalISOString`, `toTimeStr`, `pad` | `src/lib/date-utils.ts` |
| `TIME_RE`, `DATE_RE`, `validateTimeRange`, `validateDateRange` | `src/lib/validation.ts` |
| `DAY_NAMES`, `MONTH_NAMES`, `INPUT_CLS`, `SESSION_COOKIE` | `src/lib/constants.ts` |
| `withAuth`, `requireSession` | `src/lib/api-utils.ts` |
| `AppointmentItem`, `RecurringOccurrence` | `src/types/index.ts` |
| `Button`, `FormField`, `ErrorMessage` | `src/components/ui/` |

If the file does not exist and another component or route would use the same code, create the shared file FIRST, then import it in both places.

## No local copies of shared code

```ts
// FORBIDDEN
const pad = (n: number) => String(n).padStart(2, "0");
const DAY_NAMES = ["Sunday", "Monday", ...];
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

// CORRECT
import { DAY_NAMES, TIME_RE } from "@/lib/constants";
import { pad } from "@/lib/date-utils";
```

## Discriminated union for Appointment/RecurringOccurrence

There is EXACTLY ONE type for items shown in lists and calendars. Its discriminator is `kind`, never `type` or `isRecurring`:

```ts
export type AppointmentItem =
  | { kind: "appointment"; data: Appointment }
  | { kind: "occurrence"; data: RecurringOccurrence };
```

Every component that handles a mixed list must use this type and must NEVER redeclare a local union.

## Form component for recurring fields

Recurring fields are defined in `<RecurringRuleFields>`. NEVER repeat them inline in two forms.

## Helper consistency within a feature group

If `[id]/route.ts` defines `resolveX(id, userId)`, every child route for the same resource must import and use that helper rather than performing an inline lookup.

## One state object for shared form fields

For forms with multiple modes, keep shared fields in ONE state object. Use separate state only for mode-specific fields. Manual synchronization is forbidden.

## Dead code — ternaries and branches with identical results

Every ternary must return semantically different values. If both branches return the same literal, remove or correct it. The same rule applies to `if/else`, switch cases, and conditional assignments.

## No duplicates in the “notes by file” table

When a new file is added, update section 5 of `code-review.md`. This is optional, but helps the next review.

## Strings instead of types — implicit semantics are forbidden

Dates, statuses, and identifiers must document or encode their meaning, rather than being unexplained strings:

```ts
startsAt: string;       // ISO 8601, always from .toISOString()
occurrenceDate: string; // YYYY-MM-DD, validated with DATE_RE
dayOfWeek: number;      // 0=Sun, 1=Mon, ..., 6=Sat
```

For fixed sets such as statuses, use an enum or union instead of `string`:

```ts
type AppointmentStatus = "scheduled" | "cancelled" | "completed";
```
