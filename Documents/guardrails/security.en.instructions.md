---
applyTo: "src/**"
---

# Security rules — mandatory for every commit

## Passwords

- NEVER store a plain-text password in the database. Always use `bcrypt.hash(password, 10)` during registration and `bcrypt.compare(input, hash)` during login.
- NEVER hard-code passwords or secrets in source code. Every secret must live in `.env` and be read through `process.env.MY_SECRET`.

```ts
// FORBIDDEN
const DEMO_PASSWORD = "demo123";
password: DEMO_PASSWORD;

// CORRECT
const password = process.env.DEMO_PASSWORD;
if (!password) throw new Error("DEMO_PASSWORD is not set");
```

## Session/auth token

- A cookie may contain only a signed JWT — NEVER a bare `userId`.
- Use `jose` for signing (`SignJWT`) and verification (`jwtVerify`).
- The cookie must set `httpOnly: true`, `sameSite: "lax"`, and `secure: true` in production.

```ts
// FORBIDDEN
cookieStore.set(SESSION_COOKIE, user.id, { httpOnly: true });

// CORRECT
const token = await new SignJWT({ userId: user.id })
  .setProtectedHeader({ alg: "HS256" })
  .setExpirationTime("1d")
  .sign(secret);
cookieStore.set(SESSION_COOKIE, token, { httpOnly: true, sameSite: "lax" });
```

## Input validation — mandatory on every API route

Every string supplied by a user must be validated and bounded BEFORE it is passed to Prisma.

```ts
// Required for all string inputs
if (!title || title.length > 255)
  return Response.json({ error: "Title is required and must be ≤255 chars" }, { status: 400 });
if (description && description.length > 5000)
  return Response.json({ error: "Description must be ≤5000 chars" }, { status: 400 });
if (!customer || customer.length > 255)
  return Response.json({ error: "Customer is required and must be ≤255 chars" }, { status: 400 });
```

## Booking in the past

Every POST that creates an appointment must verify that `startsAt` is not in the past:

```ts
if (start < new Date())
  return Response.json({ error: "Cannot book appointments in the past" }, { status: 400 });
```

## CSRF protection

All browser-originated mutation requests (POST, PATCH, DELETE) must be protected. A Next.js App Router `httpOnly` cookie with `SameSite: lax` provides basic CSRF protection, but every state-changing POST must also verify the `Origin` or `Referer` header in production, or use a CSRF-token pattern:

```ts
// Minimal check — reject cross-origin POST requests
const origin = request.headers.get("origin");
if (origin && origin !== process.env.APP_URL)
  return Response.json({ error: "Forbidden" }, { status: 403 });
```

## Environment variables

Every new file that uses `process.env` must validate the variable when the module starts:

```ts
const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) throw new Error("DATABASE_URL is not set");
```

