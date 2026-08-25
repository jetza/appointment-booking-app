---
applyTo: "prisma/**,src/generated/**,src/lib/prisma.ts"
---

# Database i Prisma pravila

## Schema/Type/Migration trijada — UVIJEK sva tri koraka

Svaka promjena modela zahtijeva SVA TRI koraka u ovom redoslijedu:

```bash
# 1. Izmijeni prisma/schema.prisma
# 2. Primijeni migraciju
npx prisma migrate dev --name <opisni-naziv>
# 3. Regeneriši klijent
npx prisma generate
```

NIKAD ne skipuj `prisma generate` nakon `migrate`. TypeScript tipovi u `src/generated/prisma/` ne ažuriraju se automatski.

Ako uradiš undo promjena u shemi, OBAVEZNO ponovo pokreni oba koraka (migrate reset + migrate dev + generate) da bi generated client bio u sync.

## Indeksi — obavezni za svaki novi model

Svaki novi model koji ima `userId` i query po datumu mora imati indekse:

```prisma
// OBAVEZNO uz svaki novi model
model NoviModel {
  userId   String
  startsAt DateTime
  // ...

  @@index([userId])
  @@index([userId, startsAt])
}
```

Provjeri da li je `userId` kolona indeksirana PRIJE nego napišeš `findMany({ where: { userId } })`.

## Nema `findMany` bez limita na user podatke

```ts
// ZABRANJENO
prisma.appointment.findMany({ where: { userId } });

// ISPRAVNO — uvijek sa take/cursor ili eksplicitnim razlogom u komentaru
prisma.appointment.findMany({ where: { userId }, orderBy: { startsAt: "asc" }, take: 50 });
```

## Cascade brisanje — eksplicitno deklarisati

Svaki `@relation` koji treba kaskadno brisanje mora imati `onDelete: Cascade` ili `onDelete: SetNull` — NIKAD ne ostavljati default (`NoAction`) bez namjere.

```prisma
// OBAVEZNO navesti intent
user          User           @relation(fields: [userId], references: [id], onDelete: Cascade)
recurringRule RecurringRule? @relation(fields: [recurringRuleId], references: [id], onDelete: Cascade)
```

## Array polja i logički invalidacija

Kada se mijenja polje koje je semantički vezano za sadržaj array polja, array mora biti resetovan. Primjer: promjena `dayOfWeek` na `RecurringRule` mora resetovati `cancelledDates` jer su datum stringovi u listi vezani za stari dan.

```ts
// ISPRAVNO u PATCH handler-u
if (body.dayOfWeek !== undefined && body.dayOfWeek !== existing.dayOfWeek) {
  data.cancelledDates = []; // datum stringovi su bili vezani za stari dayOfWeek
}
```

## Tipovi vs Prisma generated tipovi

Nikad ne pišeš interfejs koji duplira Prisma generated model. Koristi Prisma generated tip direktno gdje je moguće, ili definiši samo "view" tipove koji su podskup/nadskup za API sloj.

`Date | string` union u interfejsima je zabranjeno — API uvijek vraća string, server code uvijek radi sa `Date`. Tip treba biti `string` u API/frontend tipu i `Date` u server kodu.
