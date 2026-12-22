# Aditya Media — Backend API

Production-grade **NestJS + PostgreSQL + Redis** backend for the Aditya Media app.
Built by **Logisaar Technology Pvt Ltd** for **Aditya Food & Media**.

> Pinned to latest stable (Nov 2026): NestJS 12, Prisma 7, PostgreSQL 18, Redis 8, Node 26 LTS.

## Features

- **Phone OTP auth** (JWT access + refresh, rotation, role-based access: user / editor / admin / superadmin)
- **Content**: articles + categories (draft/scheduled/published), breaking-news flag, full feed with pagination & search
- **Jatra Shorts** reels feed returning **HLS urls + poster** for smooth playback, likes
- **Astrology** (12 rasi/day, panchang) with Redis caching
- **Odisha Village Directory** search (name / PIN / police station / district) + "report wrong info" corrections
- **Engagement**: daily check-in streak + points, polls, daily quiz, events, points ledger
- **Media** pipeline: signed upload → CDN → **HLS adaptive transcode** for video
- **Notifications**: REST + WebSocket gateway + broadcast (FCM-ready)
- **AI Chatbot** proxy to the FastAPI RAG service
- Swagger docs, Helmet, rate limiting (Throttler), global validation, structured errors
- Google Play ready: in-app **account deletion** endpoint (`DELETE /users/me`)

## Quick start

```bash
cp .env.example .env
```

Set `POSTGRES_USER`, `POSTGRES_PASSWORD`, `REDIS_USERNAME`, and `REDIS_PASSWORD` in `.env`. Use a Redis ACL username other than `default`. Set `DATABASE_URL` with host `127.0.0.1` for host-based commands and `COMPOSE_DATABASE_URL` with host `postgres` for containers. URL-encode any reserved characters in the database URI credentials.

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d --wait postgres redis
npm install
npm run prisma:deploy
npm run db:seed
npm run start:dev
```

API: `http://localhost:5100/api/v1`  ·  Swagger: `http://localhost:5100/api/v1/docs`

### Run everything in Docker

Use the base Compose file and set `NODE_ENV=production` in the deployment `.env`. PostgreSQL and Redis stay on the internal data network, and the API is published to host loopback for Nginx. Run the migration job before starting the API on each release.

```bash
docker compose run --rm --build migrate
docker compose up --build
```

For the full stack from the repository root, run both commands with `docker compose --env-file backend_nestjs/.env`. If the existing database was created using `prisma db push`, compare its schema and migration history and establish the correct baseline before using the migration job. Take a backup before changing an existing deployment.

## Project structure

```
src/
  common/      prisma, redis, guards, decorators, filters, interceptors, dto
  config/      env configuration
  modules/
    auth/        OTP + JWT + SMS (SMS Retriever on app side)
    users/       profile, account deletion
    articles/    + categories
    shorts/      Jatra reels (HLS)
    villages/    directory + corrections
    astrology/   rasi + panchang
    engagement/  check-in, polls, quiz, events
    media/       upload + storage/CDN + HLS
    notifications/ REST + WebSocket gateway
    chatbot/     FastAPI RAG proxy
    health/
prisma/
  schema.prisma  full PostgreSQL schema
  seed.ts
```

## Initial superadmin (seed)

Set `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` before running `npm run db:seed`. For the first superadmin, also set `SEED_ADMIN_PHONE` to the account's international phone number. Repeat runs preserve any existing superadmin's credentials.

## Staff sign-in and session rollout

Apply the session migration before deploying the API and admin panel. Configure separate `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` values. Existing tokens require a fresh sign-in. Staff need an email address, password, and an SMS-capable phone number on their account. Production staff sign-in also requires a configured SMS provider. Staff sessions expire after eight hours, including sessions refreshed during that period.

Use the updated Flutter client for OTP onboarding that sets an initial password through `POST /users/me/password/setup`. An existing password can be changed through `POST /users/me/password/change` with the current password. Password changes revoke all sessions.

## Media upload rollout

Apply the media transcode migration before starting the API. The admin direct upload continues to use local FFmpeg. Nginx allows 1 GiB plus multipart overhead on the two video upload routes. Update the exact API location if you use a custom API prefix.

For production signed uploads, set `STORAGE_STAGING_BUCKET` to a private bucket and use `STORAGE_BUCKET` and `STORAGE_PUBLIC_URL` for published media. The storage credentials need to read, write, copy, and delete the relevant objects. Configure a lifecycle rule for abandoned objects under `staging/`. Signed video uploads require a configured Cloudflare Stream or Bunny Stream provider. After completion, staff can poll `GET /media/:id/upload-status`. The worker makes a single submission per asset, so a failed asset requires a new upload.

## WhatsApp OTP with Renflair

For Flutter sign-up and sign-in, set `WHATSAPP_PROVIDER=renflair` and `RENFLAIR_WHATSAPP_API_KEY` in the backend environment, then restart the API. The branded `V2.php` endpoint sends to Indian (+91) mobile numbers and uses the brand name configured in Renflair. Keep the key in the backend's secret configuration. `OTP_LENGTH` accepts 4–6 digits and defaults to 6. Keep any separately configured SMS provider for SMS delivery.

The backend generates and verifies the code and enforces the 60-second resend cooldown. Use a consenting test number to check message delivery and the displayed brand in WhatsApp before rollout.

## Notes / TODO before production

- Replace the **mock SMS** provider in `auth/sms/sms.service.ts` with MSG91 / Gupshup / Twilio.
- Implement real signed uploads and HLS transcode in `media/storage/storage.service.ts`
  (Supabase Storage / S3 / R2 + Bunny.net / Cloudflare Stream / Mux).
- Wire FCM push in `notifications`.
- Set strong `JWT_*` secrets and rotate.
