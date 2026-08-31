---
applyTo: "prisma/**,src/generated/**,src/lib/prisma.ts"
---

# Database and Prisma rules

## Schema/type/migration triad — ALWAYS complete all three steps

Every model change requires ALL THREE steps, in this order:

```bash
# 1. Edit prisma/schema.prisma
# 2. Apply the migration
npx prisma migrate dev --name <descriptive-name>
# 3. Regenerate the client
npx prisma generate
```

NEVER skip `prisma generate` after `migrate`. TypeScript types in `src/generated/prisma/` are not updated automatically.

If you undo a schema change, you MUST rerun both phases (`migrate reset` + `migrate dev` + `generate`) so the generated client remains in sync.

## Indexes — mandatory for every new model

Every new model with a `userId` and date-based queries must have indexes:

```prisma
// REQUIRED on every new model
model NewModel {
  userId   String
  startsAt DateTime
  // ...

  @@index([userId])
  @@index([userId, startsAt])
}
```

Verify that `userId` is indexed BEFORE writing `findMany({ where: { userId } })`.

## No unbounded `findMany` for user data

```ts
// FORBIDDEN
prisma.appointment.findMany({ where: { userId } });

// CORRECT — always use take/cursor, or document an explicit reason
prisma.appointment.findMany({ where: { userId }, orderBy: { startsAt: "asc" }, take: 50 });
```

## Cascade deletion — declare intent explicitly

Every `@relation` that should cascade must specify `onDelete: Cascade` or `onDelete: SetNull`. NEVER leave the default (`NoAction`) unintentionally.

```prisma
// REQUIRED: state the intent
user          User           @relation(fields: [userId], references: [id], onDelete: Cascade)
recurringRule RecurringRule? @relation(fields: [recurringRuleId], references: [id], onDelete: Cascade)
```

## Array fields and semantic invalidation

When a field changes in a way that invalidates the meaning of an array field, reset that array. Example: changing `dayOfWeek` on a `RecurringRule` must reset `cancelledDates`, because those date strings belong to the old day.

```ts
// CORRECT in a PATCH handler
if (body.dayOfWeek !== undefined && body.dayOfWeek !== existing.dayOfWeek) {
  data.cancelledDates = []; // dates belonged to the old dayOfWeek
}
```

## Application types vs generated Prisma types

Never write an interface that duplicates a generated Prisma model. Use the generated type where possible, or define only view/API types that are a deliberate subset or superset.

`Date | string` unions are forbidden in interfaces. The API always returns a string; server code always works with `Date`. Use `string` in API/frontend types and `Date` in server code.

