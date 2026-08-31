---
applyTo: "src/components/**,src/app/**"
---

# Frontend rules

## Error handling — every fetch must show failures to the user

```ts
// FORBIDDEN
await fetch(`/api/recurring-rules/${id}`, { method: "DELETE" });
router.push("/dashboard"); // fails silently

// CORRECT
const res = await fetch(`/api/recurring-rules/${id}`, { method: "DELETE" });
if (!res.ok) {
  const data = await res.json().catch(() => ({}));
  setError(data.error ?? "Something went wrong");
  return;
}
router.push("/dashboard");
```

## `confirm()` — forbidden for destructive actions

`window.confirm()` may be blocked by the browser and is visually inconsistent. Always use inline confirmation UI, such as a `confirmingId` toggle state:

```tsx
// FORBIDDEN
if (!confirm("Delete?")) return;

// CORRECT
const [confirmingId, setConfirmingId] = useState<string | null>(null);
{confirmingId === item.id ? (
  <><button onClick={handleDelete}>Confirm</button><button onClick={() => setConfirmingId(null)}>Cancel</button></>
) : (
  <button onClick={() => setConfirmingId(item.id)}>Delete</button>
)}
```

## Shared components — do not duplicate

Before writing a new `<button>`, `<input>`, or layout block, check `src/components/ui/`. If no component exists and the pattern appears in two or more places, create the shared component FIRST.

Minimum required set in `src/components/ui/`:

- `Button.tsx` — `primary`, `secondary`, and `danger` variants
- `FormField.tsx` — `<label>` + `<input>` + error message
- `ErrorMessage.tsx` — red alert box

## Form contrast and readability

Placeholder text and entered text must be visually distinct:

```tsx
// FORBIDDEN
className="text-slate-300 placeholder:text-slate-300"

// CORRECT
className="text-slate-900 placeholder:text-slate-400"
```

Inputs must use `font-medium` or `font-normal` for entered text, never `font-light`.

## Icons — do not use Unicode characters

Unicode characters such as `‹`, `›`, `×`, `✕`, and `▲` are inconsistent across operating systems and browsers. Use SVG icons or an icon library:

```tsx
import { ChevronLeft, X } from "lucide-react";
<button><ChevronLeft size={16} /></button>
<button><X size={14} /></button>
```

## Constants and classes — do not define them inline

```ts
// FORBIDDEN — inside a component
const DAY_NAMES = ["Sunday", "Monday", ...];
const INPUT_CLS = "mt-1 block w-full rounded-md border ...";

// CORRECT
import { DAY_NAMES, INPUT_CLS } from "@/lib/constants";
```

## Date utilities — only from `src/lib/date-utils.ts`

NEVER define `pad`, `formatTime`, `formatDate`, `toLocalISOString`, `toDateStr`, or `toTimeStr` inline or duplicate them. Always import them.

## Discriminated unions — use the shared type

NEVER create a local discriminated union for `Appointment | RecurringOccurrence`. Always import `AppointmentItem` from `@/types`.

## Memoize expensive calculations

Every function that generates or filters a list from props must be wrapped in `useMemo`:

```ts
const occurrences = useMemo(
  () => generateOccurrencesForWindow(recurringRules, 3),
  [recurringRules]
);
```

## Forms with shared fields — one state object

If a form has multiple modes, common fields such as title, customer, and description must live in ONE state object. Separate state is allowed only for mode-specific fields. Manual synchronization between state objects is forbidden.

## Navigation and system operations

Every operation that ends with `router.push` must be inside `try/catch` or follow a successful `res.ok` check. This includes logout.

## Error boundary components

Every new page under `src/app/(app)/` must have an `error.tsx` boundary in the same route directory.

## CalendarView — do not client-filter data available server-side

If the API supports `?month=&year=`, fetch the relevant month on the server. Keep `year/month` in the URL or pass it to a parent that refetches; do not filter the entire appointment collection in the browser.

