---
applyTo: "src/**"
---

# Modularnost i organizacija koda

## Shared utilities — check before write

Prije nego napišeš BILO KOJU od ovih funkcija/konstanti, provjeri postoji li već u navedenim fajlovima:

| Tražiš...                              | Provjeri fajl             |
|----------------------------------------|---------------------------|
| `formatTime`, `formatDate`, `toDateStr`, `toLocalISOString`, `toTimeStr`, `pad` | `src/lib/date-utils.ts`   |
| `TIME_RE`, `DATE_RE`, `validateTimeRange`, `validateDateRange` | `src/lib/validation.ts`   |
| `DAY_NAMES`, `MONTH_NAMES`, `INPUT_CLS`, `SESSION_COOKIE` | `src/lib/constants.ts`    |
| `withAuth`, `requireSession`           | `src/lib/api-utils.ts`    |
| `AppointmentItem`, `RecurringOccurrence` | `src/types/index.ts`     |
| `Button`, `FormField`, `ErrorMessage`  | `src/components/ui/`      |

Ako fajl ne postoji a pišeš drugu komponentu/route koji bi koristio isti kod — **kreiraj shared fajl PRVI**, pa ga importuj na oba mjesta.

## Nema lokalnih kopija shared koda

```ts
// ZABRANJENO — u komponenti ili route-u
const pad = (n: number) => String(n).padStart(2, "0");
const DAY_NAMES = ["Sunday", "Monday", ...];
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

// ISPRAVNO
import { DAY_NAMES, TIME_RE } from "@/lib/constants";
import { pad } from "@/lib/date-utils";
```

## Discriminated union za Appointment/RecurringOccurrence

Postoji TAČNO JEDAN tip za stavke u listi i kalendaru. Diskriminator je `kind` (ne `type`, ne `isRecurring`):

```ts
// src/types/index.ts — jedina definicija
export type AppointmentItem =
  | { kind: "appointment"; data: Appointment }
  | { kind: "occurrence"; data: RecurringOccurrence };
```

Svaka komponenta koja radi sa mješanom listom (AppointmentsList, CalendarView, budući dashboardi) mora koristiti ovaj tip — NIKAD redeklarisati lokalni union.

## Form komponente za recurring polja

Recurring polja (title, customer, description, dayOfWeek, startTime, endTime, firstOccurrence, lastOccurrence) su definisana u `<RecurringRuleFields>` komponenti. NIKAD ih ne pisati inline u dvije različite forme.

## Helper konzistentnost unutar feature grupe

Ako `[id]/route.ts` definiše helper `resolveX(id, userId)`, onda svi child route-ovi istog resursa (`[id]/cancel-occurrence/route.ts`, `[id]/restore/route.ts` itd.) moraju **importovati i koristiti** taj isti helper — nikad raditi inline lookup.

## Jedan state za shared form fields

Ako forma ima više "modova" (one-time vs recurring), shared polja (title, customer, description) moraju biti u JEDNOM state objektu. Zasebni state postoji samo za mode-specifična polja. Ručna sinhronizacija između state objekata je zabranjena.

## Mrtav kod — ternary i grane koje vraćaju isti rezultat

Svaki ternarni operator mora vraćati semantički različite vrijednosti u obje grane. Ako obje grane vraćaju isti literal — to je mrtav kod koji treba biti uklonjen:

```ts
// ZABRANJENO — ternary bez efekta
{count === 1 ? "series" : "series"}

// ISPRAVNO — ili ukloni ternary, ili ispravi vrijednost
{count === 1 ? "series" : "series"} // ukloni — uvijek je "series"
// ili:
{count === 1 ? "series" : "serieses"}
```

Isto vrijedi za `if/else` blokove, switch case-ove i conditional assignments gdje su sve grane identične.

## Nema duplikata u tabeli `bilješke po fajlovima`

Pri dodavanju novog fajla u projekat, ažuriraj tabelu u `code-review.md` sekciji 5 sa novim redom. Nije obavezno, ali pomaže pri sledećem review-u.

## Stringovi umjesto tipova — zabranjena implicitna semantika

Datumi, statusi i identifikatori moraju imati tip koji opisuje semantiku, ne samo `string`:

```ts
// ZABRANJENO — goli string bez semantike
startsAt: string;
dayOfWeek: string;
occurrenceDate: string;

// ISPRAVNO — API/frontend tipovi koriste string, ali dokumentovano
startsAt: string;         // ISO 8601, uvijek iz .toISOString()
occurrenceDate: string;   // "YYYY-MM-DD" format, validirati sa DATE_RE
dayOfWeek: number;        // 0=Sun, 1=Mon, ..., 6=Sat
```

Za vrijednosti sa fiksnim setom mogućih vrijednosti (statusi, dani u sedmici) koristiti `enum` ili `union` tip, ne `string`:

```ts
// ZABRANJENO
status: string;

// ISPRAVNO
type AppointmentStatus = "scheduled" | "cancelled" | "completed";
status: AppointmentStatus;
```
