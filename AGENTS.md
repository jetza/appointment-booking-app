<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

<!-- BEGIN:guardrails -->
# Guardrails — obavezno čitati PRIJE pisanja bilo kojeg koda

Ovi fajlovi sadrže pravila izvedena iz code-review-a ove aplikacije.
Kršenje pravila iz bilo kojeg od ovih fajlova je greška — ne preporuka.

@guardrails/security.instructions.md
@guardrails/api-patterns.instructions.md
@guardrails/frontend-patterns.instructions.md
@guardrails/database.instructions.md
@guardrails/modularity.instructions.md

## Brzi checklist — prije svakog PR/commita

- [ ] Nema plain-text lozinki ni tajni van `.env`
- [ ] Session cookie je potpisan JWT (ne goli userId)
- [ ] CSRF: POST/PATCH/DELETE provjeravaju `Origin` ili koriste SameSite=lax + httpOnly
- [ ] Svaki API POST/PATCH ima: presence check → max-length → format → semantička validacija
- [ ] Booking u prošlosti je blokiran na API nivou
- [ ] `firstOccurrence < lastOccurrence` je provjereno na API nivou
- [ ] Svaki `fetch()` na klijentu provjerava `res.ok` i prikazuje grešku korisniku — uključujući logout
- [ ] Svaki `catch` blok loguje grešku (`console.error` ili logger)
- [ ] Nema `confirm()` — koristiti inline confirm UI pattern
- [ ] Svaki novi model u Prismi ima `@@index([userId])`
- [ ] Nakon izmjene sheme: `prisma migrate dev` + `prisma generate` — oba, obavezno
- [ ] `DAY_NAMES`, `TIME_RE`, `formatTime` i sl. su importovani iz shared modula — ne pisati inline
- [ ] `AppointmentItem` discriminated union koristi `kind` diskriminator iz `@/types`
- [ ] Auth provjera u API route-ovima ide kroz `withAuth` wrapper — ne inline kopija
- [ ] Skupe operacije u komponentama su umotane u `useMemo`
- [ ] Svaka nova stranica u `(app)/` ima `error.tsx` boundary
- [ ] CalendarView i slični ne filtriraju podatke client-side ako API podržava server-side filtriranje
- [ ] Svaki entitet koji se prikazuje u UI-u ima Create + Read + Update + Delete — ne samo Create i Delete
- [ ] Delete je dostupan sa svakog prikaza koji prikazuje entitet (lista, kalendar, detail)

<!-- END:guardrails -->

