---
applyTo: "src/**"
---

# Sigurnosna pravila — obavezna za svaki commit

## Lozinke

- NIKAD ne čuvaj plain-text lozinku u bazi. Uvijek `bcrypt.hash(password, 10)` pri registraciji i `bcrypt.compare(input, hash)` pri prijavi.
- NIKAD ne hard-koduj lozinke ili tajne direktno u kod. Svaka tajna mora biti u `.env` i čitana kao `process.env.MY_SECRET`.

```ts
// ZABRANJENO
const DEMO_PASSWORD = "demo123";
password: DEMO_PASSWORD;

// ISPRAVNO
const password = process.env.DEMO_PASSWORD;
if (!password) throw new Error("DEMO_PASSWORD is not set");
```

## Session / Auth token

- Cookie smije sadržavati samo potpisani JWT token — NIKAD goli `userId`.
- Koristiti `jose` za potpisivanje (`SignJWT`) i verifikaciju (`jwtVerify`).
- Cookie mora imati: `httpOnly: true`, `sameSite: "lax"`, `secure: true` u produkciji.

```ts
// ZABRANJENO
cookieStore.set(SESSION_COOKIE, user.id, { httpOnly: true });

// ISPRAVNO
const token = await new SignJWT({ userId: user.id })
  .setProtectedHeader({ alg: "HS256" })
  .setExpirationTime("1d")
  .sign(secret);
cookieStore.set(SESSION_COOKIE, token, { httpOnly: true, sameSite: "lax" });
```

## Input validacija — obavezna na svakom API route-u

Svaki string koji dolazi od korisnika mora biti validiran i ograničen PRIJE nego se proslijedi Prismi.

```ts
// Obavezno za sve string inpute
if (!title || title.length > 255)
  return Response.json({ error: "Title is required and must be ≤255 chars" }, { status: 400 });
if (description && description.length > 5000)
  return Response.json({ error: "Description must be ≤5000 chars" }, { status: 400 });
if (!customer || customer.length > 255)
  return Response.json({ error: "Customer is required and must be ≤255 chars" }, { status: 400 });
```

## Booking u prošlosti

Svaki POST koji kreira termin mora provjeriti da `startsAt` nije u prošlosti:

```ts
if (start < new Date())
  return Response.json({ error: "Cannot book appointments in the past" }, { status: 400 });
```

## CSRF zaštita

Svi mutacijski zahtjevi (POST, PATCH, DELETE) koji dolaze iz browsera moraju biti zaštićeni. Next.js App Router `httpOnly` cookie + `SameSite: lax` pruža osnovnu CSRF zaštitu, ali svaki POST koji menja stanje mora provjeti `Origin` ili `Referer` header u produkciji, ili koristiti CSRF token pattern:

```ts
// Minimalna provjera — odbij cross-origin POST zahtjeve
const origin = request.headers.get("origin");
if (origin && origin !== process.env.APP_URL)
  return Response.json({ error: "Forbidden" }, { status: 403 });
```

## Environment varijable

Svaki novi fajl koji koristi `process.env` mora validirati varijablu pri startu modula:

```ts
const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) throw new Error("DATABASE_URL is not set");
```
