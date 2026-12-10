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
cp .env.example .env            # fill secrets
docker compose up -d postgres redis
npm install
npx prisma migrate dev --name init
npm run db:seed
npm run start:dev
```

API: `http://localhost:5100/api/v1`  ·  Swagger: `http://localhost:5100/api/v1/docs`

### Run everything in Docker

```bash
docker compose up --build
```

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

## Default admin (seed)

Phone `+910000000000`, role `superadmin`. Request an OTP, then in dev the response
includes `devCode` (the mock SMS provider also logs it) to sign in.

## Notes / TODO before production

- Replace the **mock SMS** provider in `auth/sms/sms.service.ts` with MSG91 / Gupshup / Twilio.
- Implement real signed uploads and HLS transcode in `media/storage/storage.service.ts`
  (Supabase Storage / S3 / R2 + Bunny.net / Cloudflare Stream / Mux).
- Wire FCM push in `notifications`.
- Set strong `JWT_*` secrets and rotate.
