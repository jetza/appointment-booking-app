---
applyTo: "src/app/api/**"
---

# API Route pravila

## Auth — withAuth pattern (OBAVEZNO)

NIKAD ne ponavljaj `getSession()` + 401 guard inline u svakom handleru.
Postoji (ili treba kreirati) `withAuth` wrapper u `src/lib/api-utils.ts`:

```ts
// ZABRANJENO — copy-paste u svakom handleru
export async function GET() {
  const session = await getSession();
  if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });
  // ...
}

// ISPRAVNO
export const GET = withAuth(async (request, session) => {
  // session je garantovano prisutan
});
```

Ako `withAuth` ne postoji, kreiraj ga u `src/lib/api-utils.ts` PRIJE pisanja novog route-a.

## Validacija — redoslijed provjera u svakom POST/PATCH

1. Autentifikacija (withAuth)
2. Parse body
3. Provjera obaveznih polja (presence)
4. Provjera dužine stringova (max-length)
5. Provjera formata (regex, datum, enum)
6. Semantička provjera (start < end, nije u prošlosti, firstOccurrence < lastOccurrence)
7. DB operacija

## Error handling — svaki fetch mora provjeriti res.ok

Svaka promjena stanja u bazi mora biti praćena provjerom odgovora:

```ts
// ZABRANJENO
await fetch(`/api/appointments/${id}`, { method: "DELETE" });
router.refresh(); // ← ne znamo da li je uspjelo

// ISPRAVNO
const res = await fetch(`/api/appointments/${id}`, { method: "DELETE" });
if (!res.ok) {
  const data = await res.json().catch(() => ({}));
  setError(data.error ?? "Failed to delete appointment");
  return;
}
router.refresh();
```

## PATCH tipovi — ne koristiti `Record<string, unknown>`

```ts
// ZABRANJENO
const data: Record<string, unknown> = {};

// ISPRAVNO — eksplicitna Prisma input struktura
const data: Prisma.AppointmentUpdateInput = {};
```

## Shared validation utilities

Regex i validacione funkcije koje se koriste u više route-ova moraju biti u `src/lib/validation.ts`:

```ts
// src/lib/validation.ts
export const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function validateTimeRange(startTime: string, endTime: string): string | null {
  if (!TIME_RE.test(startTime) || !TIME_RE.test(endTime))
    return "Invalid time format";
  if (startTime >= endTime)
    return "End time must be after start time";
  return null;
}
```

## resolveResource helper — konzistentnost

Svaki `[id]` route i svaki related child route (npr. `cancel-occurrence`) moraju koristiti isti helper za dohvat resursa sa ownership provjerom. Ako parent route ima `resolveX`, child route ne smije raditi inline lookup.

## Semantička validacija datumskog raspona

Svaki API koji prima `firstOccurrence` i `lastOccurrence` (ili `startsAt`/`endsAt`) mora eksplicitno provjeriti logički redoslijed:

```ts
if (firstOccurrence && lastOccurrence && firstOccurrence >= lastOccurrence)
  return Response.json({ error: "firstOccurrence must be before lastOccurrence" }, { status: 400 });
```

Nije dovoljno samo provjera formata — semantička provjera je zaseban korak (vidi redoslijed validacije gore).

## Error logging — ne gutaj greške

Svaki `catch` blok mora logovati grešku. U dev okruženju `console.error` je dovoljno; u produkciji koristiti strukturirani logger (Sentry, Pino itd.):

```ts
// ZABRANJENO
try { ... } catch { return Response.json({ error: "Failed" }, { status: 500 }); }

// ISPRAVNO
try { ... } catch (err) {
  console.error("[appointments] POST failed:", err);
  return Response.json({ error: "Internal server error" }, { status: 500 });
}
```

## Soft-delete — ne briši podatke direktno

Za resurse koje korisnik može greškom obrisati (termini), koristiti soft-delete pattern umjesto `DELETE`:

```prisma
// schema.prisma
model Appointment {
  deletedAt DateTime?
  @@index([userId, deletedAt])
}
```

```ts
// Umjesto prisma.appointment.delete()
await prisma.appointment.update({ where: { id }, data: { deletedAt: new Date() } });
// Svi findMany moraju filtrirati: where: { userId, deletedAt: null }
```
