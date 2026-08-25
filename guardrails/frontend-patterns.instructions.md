---
applyTo: "src/components/**,src/app/**"
---

# Frontend pravila

## Error handling — svaki fetch mora prikazati grešku korisniku

```ts
// ZABRANJENO
await fetch(`/api/recurring-rules/${id}`, { method: "DELETE" });
router.push("/dashboard"); // tiho propada

// ISPRAVNO
const res = await fetch(`/api/recurring-rules/${id}`, { method: "DELETE" });
if (!res.ok) {
  const data = await res.json().catch(() => ({}));
  setError(data.error ?? "Something went wrong");
  return;
}
router.push("/dashboard");
```

## confirm() — zabranjeno za destruktivne akcije

`window.confirm()` može biti blokiran od strane browsera i nije stil konzistentan.
Umjesto toga, uvijek koristi inline potvrdni UI (npr. toggle stanje `confirmingId`):

```tsx
// ZABRANJENO
if (!confirm("Delete?")) return;

// ISPRAVNO
const [confirmingId, setConfirmingId] = useState<string | null>(null);
// ...
{confirmingId === item.id ? (
  <>
    <button onClick={handleDelete}>Confirm</button>
    <button onClick={() => setConfirmingId(null)}>Cancel</button>
  </>
) : (
  <button onClick={() => setConfirmingId(item.id)}>Delete</button>
)}
```

## Shared komponente — ne duplikovati

Prije pisanja novog `<button>`, `<input>`, ili layout bloka, provjeri postoji li već u `src/components/ui/`. Ako ne postoji a pattern se ponavlja na 2+ mjesta, kreiraj shared komponentu PRVO.

Minimalni set koji mora biti u `src/components/ui/`:
- `Button.tsx` — varijante: `primary`, `secondary`, `danger`
- `FormField.tsx` — `<label>` + `<input>` + error message
- `ErrorMessage.tsx` — red alert box

## Kontrast i čitljivost forme

Placeholder tekst i label moraju biti vizuelno razlikovani od unesenog teksta. Ne koristiti iste boje za oboje:

```tsx
// ZABRANJENO — placeholder i input isti kontrast
className="text-slate-300 placeholder:text-slate-300"

// ISPRAVNO
className="text-slate-900 placeholder:text-slate-400"
```

Input polja moraju imati `font-medium` ili `font-normal` za uneseni tekst — nikad `font-light`.

## Ikone — ne koristiti Unicode karaktere

Unicode karakteri (`‹`, `›`, `×`, `✕`, `▲`) nisu konzistentni između operativnih sistema i browsera. Koristiti SVG ikone ili ikonsku biblioteku:

```tsx
// ZABRANJENO
<button>‹</button>
<button>✕</button>

// ISPRAVNO — lucide-react ili inline SVG
import { ChevronLeft, X } from "lucide-react";
<button><ChevronLeft size={16} /></button>
<button><X size={14} /></button>
```

## Konstante i klase — ne definisati inline u komponenti

```ts
// ZABRANJENO — u komponenti
const DAY_NAMES = ["Sunday", "Monday", ...];
const INPUT_CLS = "mt-1 block w-full rounded-md border ...";

// ISPRAVNO — importovati iz shared modula
import { DAY_NAMES, INPUT_CLS } from "@/lib/constants";
```

## Date utility funkcije — samo iz `src/lib/date-utils.ts`

NIKAD ne pisati `pad`, `formatTime`, `formatDate`, `toLocalISOString`, `toDateStr`, `toTimeStr` inline u komponenti ili duplirati ih. Uvijek importovati:

```ts
import { formatTime, formatDate, toLocalISOString } from "@/lib/date-utils";
```

## Discriminated union tipovi — koristiti zajednički tip

NIKAD ne kreirati lokalni discriminated union za `Appointment | RecurringOccurrence` unutar komponente. Uvijek koristiti `AppointmentItem` iz `@/types`:

```ts
// ZABRANJENO — lokalni tip u komponenti
type ListItem = { type: "appointment"; data: Appointment } | ...
type DayItem  = { kind: "occurrence"; data: RecurringOccurrence } | ...

// ISPRAVNO
import type { AppointmentItem } from "@/types";
```

## Memoizacija skupih izračuna

Svaka funkcija koja generiše/filtrira listu stavki na osnovu props-a mora biti umotana u `useMemo`:

```ts
// ZABRANJENO
const occurrences = generateOccurrencesForWindow(recurringRules, 3); // svaki render

// ISPRAVNO
const occurrences = useMemo(
  () => generateOccurrencesForWindow(recurringRules, 3),
  [recurringRules]
);
```

## Forme sa shared fields — jedan state objekt

Ako forma ima više "modova" (one-time vs recurring), shared polja (title, customer, description) moraju biti u JEDNOM state objektu. Zasebni state postoji samo za mode-specifična polja. Ručna sinhronizacija između state objekata je zabranjena.

## Error handling — navigacija i sistemske operacije

Svaka operacija koja završava navigacijom (`router.push`) mora biti unutar `try/catch` bloka ili prethodi `res.ok` provjeri. Ovo vrijedi i za logout:

```ts
// ZABRANJENO — Navbar.tsx logout
await fetch("/api/auth/logout", { method: "POST" });
router.push("/login"); // tiho propada

// ISPRAVNO
const res = await fetch("/api/auth/logout", { method: "POST" });
if (!res.ok) {
  setError("Logout failed. Please try again.");
  return;
}
router.push("/login");
```

## Error boundary komponente

Svaka nova stranica u `src/app/(app)/` mora biti omotana `error.tsx` boundary-em u istom direktoriju:

```
src/app/(app)/
  dashboard/
    page.tsx
    error.tsx    ← obavezno za svaku rutu
```

Minimalni `error.tsx`:
```tsx
"use client";
export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="py-16 text-center">
      <p className="text-red-600">{error.message}</p>
      <button onClick={reset}>Try again</button>
    </div>
  );
}
```

## CalendarView — ne filtrirati client-side podatke koji su dostupni server-side

Kada komponenta prima `appointments` i filtrira ih po `year/month` u browseru, a API podržava `?month=&year=` parametre — koristiti server-side filtriranje. Čuvati `year/month` state u URL-u ili proslijediti ga parent-u koji refetcha:

```ts
// ZABRANJENO — CalendarView.tsx
for (const a of appointments) {
  const d = new Date(a.startsAt);
  if (d.getFullYear() === year && d.getMonth() === month) { ... } // client filter
}

// ISPRAVNO — parent fetcha po promjeni mjeseca
const appointments = await fetch(`/api/appointments?year=${year}&month=${month}`);
```


