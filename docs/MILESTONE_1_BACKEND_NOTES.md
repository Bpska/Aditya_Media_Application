# Milestone 1 — backend_nestjs: what changed and what you must do

Written in a sandbox with no Flutter SDK, no Prisma engine download, and no real
SMS/storage/FCM credentials. Every file was syntax-checked (bracket/string-balance
lexer); **none of it has been compiled or run**. Run these before trusting it:

```
cd backend_nestjs
npm install                              # pulls in @aws-sdk/*, firebase-admin, nestjs-pino, @sentry/node
npx prisma generate
npx prisma migrate dev --name m1_complete
psql "$DATABASE_URL" -f prisma/sql/001_fulltext.sql   # full-text search triggers (not part of prisma migrate)
npm run typecheck && npm run lint && npm run build
```

## 1.1 Bugs fixed
- `admin.service.ts` articles query selected `category.name`, which doesn't exist
  (`Category` has `nameOd`/`nameEn`/`nameHi`) — fixed, and the admin panel's
  Articles table now reads `nameEn`.
- `adjustPoints` updated `User.points` but never wrote a `PointsLedger` row or ran
  in a transaction — fixed: now a single `$transaction` writes the user update,
  ledger entry, and audit log together, so manual adjustments show up correctly
  in the Rewards → Ledger screen.

## 1.2 New endpoints (all under `/admin`, role-guarded)
Panchang (`PUT /admin/panchang`, invalidates `panchang:today` in Redis), Events
CRUD, Troupes CRUD (blocks delete while shorts are attached), Rewards catalog
CRUD, redemption log (`GET /admin/rewards/redemptions`), village-correction
`reject` (previously only `approve` existed), category soft-deactivate.

User-facing: article/short comments (threaded, one level), article bookmarks,
troupe follows, and `POST /engagement/rewards/:id/redeem` — a transaction that
checks points, decrements stock, writes the ledger entry, and creates the
redemption row atomically.

Full-text search: `searchVector tsvector` columns were added to `Article` and
`Village` in `schema.prisma`, but **Prisma can't generate the trigger that keeps
them updated** — that's `prisma/sql/001_fulltext.sql`, which you must run once
with `psql` after migrating (it's idempotent, safe to re-run). `ArticlesService`
and `VillagesService` now use ranked `$queryRaw` search when a `search` term is
given, falling back to the existing filters otherwise.

## 1.3 Provider wiring (swappable, env-selected, OFF by default)
Nothing here talks to a real account yet — every provider no-ops or logs a
warning until you set its env vars, so dev keeps working with no keys at all.

- **SMS**: `SMS_PROVIDER=mock|msg91|twilio`. Real HTTP calls to MSG91's flow API
  and Twilio's Messages API are written; `SMS_APP_HASH` appends the Android SMS
  Retriever hash to the message so autofill keeps working.
- **Storage**: `STORAGE_PROVIDER=supabase|s3|r2` now uses `@aws-sdk/client-s3`
  with presigned PUT URLs for s3/r2 (set `STORAGE_ENDPOINT` for R2). Supabase
  still returns a placeholder URL — a real Supabase client wasn't added, since
  the S3-compatible path covers R2/S3 and Supabase Storage also speaks S3.
- **Video**: `VIDEO_CDN_PROVIDER=none|bunny|cloudflare` calls Bunny Stream's
  create-video API or Cloudflare Stream's copy API and returns the HLS URL.
- **Push**: `firebase-admin` is wired behind `FCM_PROJECT_ID/CLIENT_EMAIL/PRIVATE_KEY`.
  `POST /users/me/device-token` registers a token (call this from the Flutter
  app after `firebase_messaging` gives you one). Broadcasts go through a BullMQ
  queue (`notifications/queue/push.queue.ts`) so a slow push fan-out never blocks
  the admin panel's "Send" button; if Redis is unreachable it falls back to
  sending inline rather than silently dropping the broadcast.

Production hardening: boot refuses to start with `NODE_ENV=production` if the
JWT secrets are missing/default or `SMS_PROVIDER` is still `mock`; logging is
now structured JSON via `nestjs-pino` (pretty-printed only outside production);
every request gets an `X-Request-Id`; Sentry activates only if `SENTRY_DSN` is
set; `app.enableShutdownHooks()` lets in-flight requests and queue workers
finish on deploy/restart. None of this was exercised against a real Sentry
project or a production boot — please smoke-test it.

## What I could NOT verify here
No Flutter SDK, no Prisma engine download (sandbox proxy blocks
binaries.prisma.sh), and no real MSG91/Twilio/Bunny/Cloudflare/FCM accounts.
Run the commands above and send me whatever errors come back.
