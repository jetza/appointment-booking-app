# Code Review — Next.js Appointment Booking App

**Datum:** 2026-08-25  
**Stack:** Next.js 16 · TypeScript · Prisma 7 · PostgreSQL · Tailwind CSS 4

---

## 1. Opšta ocjena arhitekture

### Prednosti

- Čista separacija odgovornosti: routes / components / lib / types
- Ispravna upotreba Next.js 16 App Router-a (Server Components + Client Components)
- Server-side fetch podataka u `DashboardPage` — siguran i efikasan pattern
- `proxy.ts` za auth routing je standardan pristup
- TypeScript kroz cijeli projekat sa jasnim tipovima
- Prisma sa `@prisma/adapter-pg` je ispravan pristup za v7

### Slabosti

- Nema validacije environment varijabli pri startu
- `RecurringRule` model postoji u shemi ali se nigdje ne koristi
- Nema logging infrastrukture
- Nema error boundary komponenti za client-side crash-eve

---

## 2. Sigurnosni nalazi

### 🔴 KRITIČNO — Hardcoded lozinka u kodu

**Fajl:** `src/app/api/auth/login/route.ts`

```ts
const DEMO_PASSWORD = "demo123"; // ← commit u version control
```

Lozinka je vidljiva u source kodu, logovima i network trace-ovima.

**Popravak:**

```ts
const DEMO_PASSWORD = process.env.DEMO_PASSWORD ?? "demo123";
```

---

### 🔴 KRITIČNO — Lozinke se čuvaju kao plain text

**Fajl:** `src/app/api/auth/login/route.ts`

```ts
password: DEMO_PASSWORD; // ← nehashovano u bazi
```

Narušava GDPR, HIPAA, PCI-DSS. Breach baze = direktan pristup svim lozinkama.

**Popravak:**

```ts
import bcrypt from "bcryptjs";
const hashedPassword = await bcrypt.hash(password, 10);
// User.create({ data: { password: hashedPassword } })
// Provjera: await bcrypt.compare(inputPassword, user.password)
```

---

### 🔴 KRITIČNO — Session cookie nije potpisan ni validiran

**Fajl:** `src/lib/auth.ts`

Cookie sadrži samo `userId` bez kriptografske provjere. Napadač koji može pisati cookije može se pretvarati da je bilo koji korisnik.

**Popravak:** Koristiti `jose` ili `iron-session` za potpisani JWT token:

```ts
import { SignJWT, jwtVerify } from "jose";
const token = await new SignJWT({ userId })
  .setProtectedHeader({ alg: "HS256" })
  .setExpirationTime("1d")
  .sign(secret);
```

---

### 🟠 MAJOR — Nema CSRF zaštite na mutacijske operacije

**Fajlovi:** `AppointmentCard.tsx`, `Navbar.tsx`, API routes

DELETE, POST i PATCH zahtjevi ne provjeravaju CSRF token. Korisnik može biti prevaren da klikne link koji briše termine.

---

### 🟠 MAJOR — Nema validacije dužine input polja

**Fajl:** `src/app/api/appointments/route.ts`

Nema provjere max dužine za `title`, `customer`, `description`. Moguć DB bloat ili ReDoS napadi.

**Popravak:**

```ts
if (title.length > 255)
  return Response.json({ error: "Title too long" }, { status: 400 });
if (description && description.length > 5000)
  return Response.json({ error: "Description too long" }, { status: 400 });
```

---

### 🟠 MAJOR — Moguće je bookirati termine u prošlosti

**Fajl:** `src/app/api/appointments/route.ts`

Nema provjere da `startsAt` nije u prošlosti.

**Popravak:**

```ts
if (start < new Date())
  return Response.json({ error: "Cannot book in past" }, { status: 400 });
```

---

### 🟡 MINOR — `confirm()` za brisanje može biti onemogućen

**Fajl:** `src/components/AppointmentCard.tsx`

Browser-ov `confirm()` može biti blokiran. Nema soft-delete ni recovery mogućnosti.

---

## 3. Performanse

### 🟠 Nema paginacije — dohvataju se SVI termini

**Fajl:** `src/app/(app)/dashboard/page.tsx`

```ts
await prisma.appointment.findMany({ where: { userId: user.id } }); // bez limita
```

Pri 1000+ termina: prenos ~100KB, renderovanje 1000 DOM čvorova.

**Popravak:**

```ts
findMany({ where, orderBy, take: 50, cursor: lastCursor });
```

---

### 🟡 `CalendarView` filtrira client-side

**Fajl:** `src/components/CalendarView.tsx`

Prima sve termine i filtrira po mesecu u browseru. API podržava month/year filtriranje ali se ne koristi.

**Popravak:** Proslijediti `month`/`year` state u parent komponentu i dohvatiti filtrirane podatke server-side.

---

### 🟡 Duplikacija date utility funkcija

Funkcije `formatTime()`, `formatDate()`, `toLocalISOString()` su razasute po komponentama.

**Popravak:** Ekstraktovati u `src/lib/date-utils.ts`.

---

## 4. Kvalitet koda

### 🟡 Nesigurni tipovi u PATCH route-i

**Fajl:** `src/app/api/appointments/[id]/route.ts`

```ts
const data: Record<string, unknown> = {}; // previše širok tip
```

Treba validirati ključeve eksplicitno.

---

### 🟡 `SESSION_COOKIE` konstanta je duplirana

Definisana u `src/lib/auth.ts` ali i inline-ovana u `src/proxy.ts`.

**Popravak:** Centralizovati u `src/lib/constants.ts`.

---

### 🟡 `Date | string` union tipovi u interfejsima

**Fajl:** `src/types/index.ts`

```ts
startsAt: Date | string; // nejasno kada je šta
```

S API-ja uvijek dolaze ISO stringovi — tip treba biti samo `string`.

---

### 🟡 Nema error handling-a na logout

**Fajl:** `src/components/Navbar.tsx`

Tiha greška — ako logout API zakaže, korisnik ne vidi poruku a browser-om ostaje na `/dashboard`.

---

## 5. Bilješke po fajlovima

| Fajl                                          | Status   | Ključni problemi                                        |
| --------------------------------------------- | -------- | ------------------------------------------------------- |
| `src/proxy.ts`                                | ✅ Dobro | Nema API-level auth bloka u proxy-u                     |
| `src/lib/auth.ts`                             | ⚠️       | Cookie bez potpisa                                      |
| `src/lib/prisma.ts`                           | ✅ Dobro | Nema validacije `DATABASE_URL`                          |
| `src/types/index.ts`                          | ⚠️       | `Date \| string` union; `RecurringRule` ne postoji      |
| `src/app/(auth)/login/page.tsx`               | ⚠️       | `autocomplete` atributi nedostaju; ime polje zbunjujuće |
| `src/app/(app)/dashboard/page.tsx`            | ⚠️       | Nema paginacije, nema error handling-a                  |
| `src/app/(app)/dashboard/DashboardClient.tsx` | ✅ Dobro | Nema memoizacije                                        |
| `src/app/api/auth/login/route.ts`             | 🔴       | Hardcoded password, plain text, nema CSRF               |
| `src/app/api/auth/logout/route.ts`            | ✅ Dobro | Nema CSRF                                               |
| `src/app/api/appointments/route.ts`           | ⚠️       | Nema validacije, paginacije, conflict check-a           |
| `src/app/api/appointments/[id]/route.ts`      | ⚠️       | Nesigurni tipovi u PATCH                                |
| `src/components/Navbar.tsx`                   | ✅ Dobro | Nema error handling-a na logout                         |
| `src/components/AppointmentCard.tsx`          | ⚠️       | Nema error handling-a na delete, `confirm()` problem    |
| `src/components/AppointmentsList.tsx`         | ✅ Dobro | Nema memoizacije                                        |
| `src/components/CalendarView.tsx`             | ⚠️       | Client-side filtriranje, nema keyboard nav              |
| `src/components/CreateAppointmentForm.tsx`    | ✅ Dobro | Nema timezone handling-a                                |
| `prisma/schema.prisma`                        | ⚠️       | Nema indexa, `RecurringRule` neiskorišćen               |

---

## 6. Prioritizovane preporuke

### Odmah (sigurnost)

1. Premjestiti `DEMO_PASSWORD` u `.env`
2. Hashevati lozinke sa `bcryptjs`
3. Potpisati session cookie sa `jose` (JWT)
4. Dodati max-length validaciju na sve string inpute
5. Blokirati termine u prošlosti na API nivou

### Kratkoročno

6. Paginacija na svim `findMany()` upitima
7. Conflict detection pri kreiranju termina
8. Error logging (structured, ne samo `console.error`)
9. CSRF zaštita na mutacijske operacije
10. Soft-delete za termine (flag `deletedAt`)

### Srednjoročno

11. Ekstraktovati date utility funkcije u `src/lib/date-utils.ts`
12. Centralizovati konstante u `src/lib/constants.ts`
13. Error boundary komponente
14. Testovi (unit + E2E za kritične tokove)
15. Pokriti `RecurringRule` model ili ga ukloniti

### Dugoročno (produkcija)

16. Rate limiting na auth i delete operacije
17. Email verifikacija
18. Audit log za compliance
19. Monitoring (Sentry ili sl.)
20. Database indeksi na `(userId, startsAt)`, `(userId)` u RecurringRule
21. OpenAPI dokumentacija za API route-e

---

## 7. UX / UI napomene (ručni pregled)

1. **Slab kontrast teksta u poljima forme** — placeholder i uneseni tekst jedva vidljivi; `font-weight` i boja nisu dovoljno naglašeni
2. **Edit funkcionalnost ne postoji** — moguće je samo kreirati i brisati termin, nema stranice/modala za izmjenu
3. **Delete na Calendar view-u ne radi** — `AppointmentCard` se ne prikazuje u kalendarskom prikazu pa brisanje nije dostupno
4. **Svuda stringovi umjesto tipova** — datumi, statusi i sl. prenose se kao `string` bez type-safe wrappera ili branded types
5. **Ikone chevron-a su Unicode karakteri** (`‹ ›`) — trebalo bi koristiti SVG ikone ili ikonsku biblioteku (npr. `lucide-react`) za konzistentan izgled
6. **`Button` nema svoju komponentu** — isti button pattern se ponavlja u `Navbar`, `AppointmentCard`, `CreateAppointmentForm`, `CalendarView`, `LoginPage` bez zajedničke `<Button>` komponente

---

## 9. Post-implementacijski review — Recurring Appointments

**Datum:** 2026-08-25  
**Scope:** Analiza koda nakon dodavanja recurring appointments funkcionalnosti

---

### 9.1 Kritični problem — Schema/Type nesklad (runtime crash)

**Status: 🔴 KRITIČNO**

Schema je vraćena na prethodno stanje (undo), ali TypeScript tipovi i mapiranje u `dashboard/page.tsx` i dalje referenciraju polja koja ne postoje u bazi:

```ts
// src/types/index.ts — polje postoji u tipu, ne u shemi
recurringRuleId: string | null;       // Appointment
cancelledDates: string[];             // RecurringRule

// src/app/(app)/dashboard/page.tsx — mapira nepostojeće polje
recurringRuleId: a.recurringRuleId ?? null,  // Prisma nema ovo polje
```

Aplikacija se kompajlira (`tsc --noEmit` prolazi jer `generated/prisma` nije regenerisan), ali pri pokretanju Prisma baca runtime grešku jer `cancelledDates` ne postoji u bazi. Ovo je tihi neusklađenost između tri sloja: schema → generated client → TypeScript tipovi.

**Uzrok:** `prisma migrate` i `prisma generate` nisu ponovo pokrenuti nakon undoa izmena sheme.

---

### 9.2 Duplikacija konstanti — DAY_NAMES i INPUT_CLS

**Status: 🟡 MINOR**

Iste konstante definisane u dva komponenta:

```ts
// src/components/CreateAppointmentForm.tsx — linija 6
const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
const INPUT_CLS = "mt-1 block w-full rounded-md border ...";

// src/components/EditRecurringRuleForm.tsx — linije 7–15
const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
const INPUT_CLS = "mt-1 block w-full rounded-md border ...";
```

`DAY_NAMES` i `INPUT_CLS` trebaju biti u zajedničkom fajlu — npr. `src/lib/constants.ts` (koji je preporučen u sekciji 6, ali nikad nije kreiran).

---

### 9.3 Duplikacija DATE utility funkcija

**Status: 🟡 MINOR**

`pad` helper se ponavlja kao inline arrow funkcija unutar tri odvojene funkcije u istom fajlu:

```ts
// src/components/CreateAppointmentForm.tsx — identičan pad u svakoj od 3 funkcije
const toLocalISOString = (d: Date) => { const pad = (n: number) => String(n).padStart(2, "0"); ... };
const toDateStr         = (d: Date) => { const pad = (n: number) => String(n).padStart(2, "0"); ... };
const toTimeStr         = (d: Date) => { const pad = (n: number) => String(n).padStart(2, "0"); ... };
```

Identična `toDateStr` logika postoji i kao privatna funkcija u `src/lib/recurring.ts`. Sve date utility funkcije su rasute bez centralnog modula:

| Funkcija           | Fajlovi                                                    |
| ------------------ | ---------------------------------------------------------- |
| `toDateStr`        | `CreateAppointmentForm.tsx`, `lib/recurring.ts` (privatna) |
| `toLocalISOString` | `CreateAppointmentForm.tsx`                                |
| `toTimeStr`        | `CreateAppointmentForm.tsx`                                |
| `formatTime`       | `AppointmentCard.tsx`                                      |
| `formatDate`       | `AppointmentCard.tsx`                                      |

Preporučen modul `src/lib/date-utils.ts` (stavka iz sekcije 6) i dalje ne postoji.

---

### 9.4 Duplikacija TIME_RE regeksa u API route-ovima

**Status: 🟡 MINOR**

Identičan regex za validaciju vremena definisan u dva odvojena fajla:

```ts
// src/app/api/recurring-rules/route.ts — linija 5
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

// src/app/api/recurring-rules/[id]/route.ts — linija 5
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
```

Validacijska logika (TIME_RE provjera + `startTime >= endTime` guard) je identična u oba fajla i treba biti u zajedničkoj validation utility funkciji, npr. `src/lib/validation.ts`.

---

### 9.5 Auth boilerplate se ponavlja u svakom API handleru

**Status: 🟠 MAJOR**

```ts
const session = await getSession();
if (!session) return Response.json({ error: "Unauthorized" }, { status: 401 });
```

Ovaj pattern se ponavlja u svakom od ~10 API handlera. Nema zajedničkog `withAuth` wrappera niti middleware-a koji bi centralizovao auth provjeru za API route-ove:

- `src/app/api/appointments/route.ts` — 2× (GET, POST)
- `src/app/api/appointments/[id]/route.ts` — 3× (GET, PATCH, DELETE)
- `src/app/api/recurring-rules/route.ts` — 2× (GET, POST)
- `src/app/api/recurring-rules/[id]/route.ts` — 3× (GET, PATCH, DELETE)
- `src/app/api/recurring-rules/[id]/cancel-occurrence/route.ts` — 1×

Ukupno 11 identičnih ponavljanja. `withAuth(handler)` higher-order funkcija ili zajednički `requireSession()` helper koji baca ili vraća redirect bi eliminisao ovaj pattern.

---

### 9.6 Diskriminisani union tipovi za isti konceptualni entitet koriste različite ključeve

**Status: 🟡 MINOR**

Isti pattern (objekat koji može biti appointment ili occurrence) modelovan je na dva načina u dva fajla:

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

`type` vs `kind` su različiti ključevi za isti semantički diskriminator. Ovo treba biti jedan zajednički tip u `src/types/index.ts`, npr. `AppointmentItem`.

---

### 9.7 Nema error handling-a na fetch u AppointmentCard i EditRecurringRuleForm

**Status: 🟠 MAJOR**

```ts
// src/components/AppointmentCard.tsx — handleDelete
await fetch(`/api/recurring-rules/${occurrence!.ruleId}/cancel-occurrence`, { ... });
// ↑ res.ok se ne provjerava — router.refresh() se poziva čak i ako server vrati 500

// src/components/EditRecurringRuleForm.tsx — handleDelete
await fetch(`/api/recurring-rules/${rule.id}`, { method: "DELETE" });
router.push("/dashboard");  // ↑ navigira na dashboard i ako delete nije uspjeo
```

Greška servera je tiha za korisnika. Originalnim review-om je isti propust zabilježen za `AppointmentCard` delete, a isti problem se pojavio i u novim komponentama.

---

### 9.8 Nema validacije dužine input polja za recurring rule

**Status: 🟠 MAJOR**

Iz sekcije 2 originalnog review-a: nema max-length validacije na `title`, `customer`, `description`. Ovo je ispravno za `src/app/api/appointments/route.ts` ali nije riješeno, i sada isti propust postoji i u:

- `src/app/api/recurring-rules/route.ts` — POST handler
- `src/app/api/recurring-rules/[id]/route.ts` — PATCH handler

Nova funkcionalnost je dodana bez prenošenja validacijskih pattern-a.

---

### 9.9 resolveRule helper nije konzistentan

**Status: 🟡 MINOR**

`resolveRule` helper postoji u `recurring-rules/[id]/route.ts`, ali `cancel-occurrence/route.ts` radi istu stvar inline:

```ts
// recurring-rules/[id]/route.ts — koristi helper
async function resolveRule(id: string, userId: string) { ... }

// cancel-occurrence/route.ts — copy-paste bez helpera
const rule = await prisma.recurringRule.findFirst({ where: { id, userId: session.id } });
```

Isti princip koji je primijenjen u jednom fajlu nije konzistentno primijenjen u drugom, koji je dio iste feature grupe.

---

### 9.10 generateOccurrencesForWindow — nema memoizacije, računa i prošlost

**Status: 🟠 MAJOR**

```ts
// src/components/AppointmentsList.tsx
const occurrences = generateOccurrencesForWindow(recurringRules, 3);
```

Dva problema:

1. **Nema memoizacije** — funkcija se poziva na svakom renderu `AppointmentsList`-a, generišući sve occurrence-e za 4 mjeseca unazad/napred za svako pravilo. Kod 10 pravila aktyvnih 2 godine = hiljade iteracija po renderu.

2. **Počinje od "sada"** — lista prikazuje samo buduće occurrence-e, a calendar view može prikazivati prošle mesece gdje recurring occurrence-i uopće ne postoje (nema ih u `AppointmentsList` ni u server-fetchovanim podacima za prošlost).

---

### 9.11 PATCH na recurring rule ne čisti cancelledDates

**Status: 🟠 MAJOR**

Kada korisnik promijeni `dayOfWeek` u PATCH zahtjevu, `cancelledDates` ostaje netaknut. Primjer:

- Pravilo: ponedeljak 10:00, `cancelledDates: ["2024-09-02"]` (2024-09-02 je bio ponedeljak)
- Korisnik promijeni na utorak → PATCH ne briše cancelled dates
- String `"2024-09-02"` ostaje u `cancelledDates` i može neispravno blokirati occurrence utorka ako datum stringovi slučajno odgovaraju

`cancelledDates` su vezani za specifičan `dayOfWeek`; promjena dana treba da resetuje listu.

---

### 9.12 firstOccurrence/lastOccurrence nemaju semantičku validaciju

**Status: 🟡 MINOR**

API prima oba polja ali ne provjerava:

- `firstOccurrence < lastOccurrence` — moguće je sačuvati pravilo gdje kraj dolazi pre početka
- Da li `firstOccurrence` odgovara traženom `dayOfWeek` — korisnik može unijeti datum koji nikad ne pada na traženi dan (npr. dayOfWeek=1 ali firstOccurrence je nedjelja), što tiho generise nula occurrence-a

---

### 9.13 Mrtav ternarni operator u DashboardClient

**Status: 🟡 MINOR**

```ts
// src/app/(app)/dashboard/DashboardClient.tsx
{
  recurringRules.length === 1 ? "series" : "series";
}
```

Obje grane ternarnog operatora vraćaju identičan string `"series"`. Ternary nema efekta — vjerovatno treba biti `"series"` vs `"series"` (što je ispravno za engleski, ali ternary je viška koda koji sugeriše namjeravanu pluralizaciju koja nije implementirana).

---

### 9.14 Inline form fields nisu izvučeni u zasebnu komponentu

**Status: 🟡 MINOR**

`CreateAppointmentForm` i `EditRecurringRuleForm` sadrže identičan JSX blok za recurring polja (Title, Customer, Description, Day of week, Start time, End time, First occurrence, Last occurrence). Sekcija za recurring polja je copy-paste između dva fajla:

- `CreateAppointmentForm.tsx` linije ~170–290 (recurring section)
- `EditRecurringRuleForm.tsx` linije ~110–220 (gotovo identično)

Ovo treba biti `<RecurringRuleFields>` komponenta koja prima `values` i `onChange` props.

---

### 9.15 Schema nema indekse na kritinim kolonama

**Status: 🟠 MAJOR**

Iz sekcije 6 originalnog review-a, i dalje nije riješeno:

```prisma
model Appointment {
  userId   String
  startsAt DateTime
  // ↑ nema @@index([userId, startsAt]) ni @@index([userId])
}

model RecurringRule {
  userId    String
  dayOfWeek Int
  // ↑ nema @@index([userId]) ni @@index([userId, dayOfWeek])
}
```

Svaki upit koji filtrira po `userId` radi full table scan. Sa novim recurring feature-om koji dodaje `RecurringRule` tabelu s identičnim pattern-om, propust se ponavlja.

---

### 9.16 Dvije forme sa dva state objekta u jednoj komponenti

**Status: 🟡 MINOR**

`CreateAppointmentForm` čuva dva odvojena state objekta (`form` za one-time, `recurring` za recurring) koji dijele polja `title`, `customer`, `description`. Sinhronizacija se radi ručno u `switchMode`:

```ts
setRecurring((prev) => ({
  ...prev,
  title: form.title || prev.title, // ručna sinhronizacija
  customer: form.customer || prev.customer,
  description: form.description ?? prev.description,
}));
```

Ovo je fragilan pristup — dodavanje novog zajedničkog polja zahtijeva izmjenu `switchMode` funkcije. Trebalo bi koristiti jedan zajednički state za shared polja i zasebni state samo za mode-specifična polja.

---

### 9.17 Sažetak novih nalaza

| #    | Fajl(ovi)                                                | Opis                                               | Prioritet |
| ---- | -------------------------------------------------------- | -------------------------------------------------- | --------- |
| 9.1  | `schema.prisma`, `types/index.ts`, `dashboard/page.tsx`  | Schema/Type nesklad → runtime crash                | 🔴 Odmah  |
| 9.7  | `AppointmentCard.tsx`, `EditRecurringRuleForm.tsx`       | Fetch bez `res.ok` provjere                        | 🟠 Major  |
| 9.8  | `recurring-rules/route.ts`, `[id]/route.ts`              | Nema max-length validacije                         | 🟠 Major  |
| 9.10 | `AppointmentsList.tsx`                                   | Nema memoizacije, occurrence-i počinju od "sada"   | 🟠 Major  |
| 9.11 | `recurring-rules/[id]/route.ts`                          | PATCH ne resetuje `cancelledDates`                 | 🟠 Major  |
| 9.15 | `schema.prisma`                                          | Nema DB indeksa ni na novoj tabeli                 | 🟠 Major  |
| 9.5  | svi API route-ovi                                        | Auth boilerplate 11× bez wrappera                  | 🟠 Major  |
| 9.2  | `CreateAppointmentForm.tsx`, `EditRecurringRuleForm.tsx` | `DAY_NAMES`, `INPUT_CLS` duplikati                 | 🟡 Minor  |
| 9.3  | `CreateAppointmentForm.tsx`, `lib/recurring.ts`          | Date utility funkcije rasute, `pad` 3× inline      | 🟡 Minor  |
| 9.4  | `recurring-rules/route.ts`, `[id]/route.ts`              | `TIME_RE` duplikat                                 | 🟡 Minor  |
| 9.6  | `AppointmentsList.tsx`, `CalendarView.tsx`               | Union diskriminator `type` vs `kind`               | 🟡 Minor  |
| 9.9  | `cancel-occurrence/route.ts`                             | `resolveRule` pattern ignorisan                    | 🟡 Minor  |
| 9.12 | `recurring-rules/route.ts`                               | Nema semantičke validacije datumskog raspona       | 🟡 Minor  |
| 9.13 | `DashboardClient.tsx`                                    | Mrtav ternary operator                             | 🟡 Minor  |
| 9.14 | `CreateAppointmentForm.tsx`, `EditRecurringRuleForm.tsx` | Recurring fields JSX copy-paste                    | 🟡 Minor  |
| 9.16 | `CreateAppointmentForm.tsx`                              | Dva state-a sa ručnom sinhronizacijom shared polja | 🟡 Minor  |

Ovo je **dobro strukturirana demo aplikacija** koja demonstrira solidan rad sa Next.js 16 pattern-ima. Arhitektura je zdrava i skalabilna.

**Nije production-ready** zbog kritičnih sigurnosnih propusta — posebno plain-text lozinke i nepotpisani session token. Za pravi booking sistem, tačke 1–5 iz "Odmah" sekcije moraju biti riješene prije deploymenta.

Kod je čitljiv, TypeScript je konzistentan, i UX je kvalitetan za demo aplikaciju.
