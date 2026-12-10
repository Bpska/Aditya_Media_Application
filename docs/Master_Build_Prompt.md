# MASTER BUILD & PRODUCTION COMPLETION PROMPT — ADITYA MEDIA APP

> Master specification & execution brief for completing **Aditya Media** (`e:\Aditya_Media_Application`) to **100% production readiness**.
> Verified against the monorepo state and latest stable toolchains as of **November 2026**.

---

## 0. VERIFIED STACK & PINNED VERSIONS (NOV 2026)

Confirm current stable versions before adding any new packages. Never install prerelease tooling (e.g., do **not** upgrade `prisma` to `8.0.0-rc.*`; keep `backend_nestjs` on `typescript@^6.0.3` and `prisma@^7.10.1` for full peer-dependency compatibility).

| Layer | Folder | Stack & Pinned Versions | Notes |
|---|---|---|---|
| **Mobile app** | `flutter_app/` | **Flutter 3.50.1** (Dart **3.14.0**), `material_ui ^1.11.1`, `flutter_riverpod ^3.5.0`, `go_router ^18.1.4`, `dio ^5.11.1`, `flutter_secure_storage ^11.2.0` | **Impeller** engine (default). Never import deprecated `package:flutter/material.dart`. |
| **Backend API** | `backend_nestjs/` | **Node.js 24+ / 26 LTS**, **NestJS 12.6**, **Prisma 7.10.1** (`@prisma/adapter-pg`), **TypeScript 6.0.3**, **ESLint 10** | Strict TS mode, BullMQ 6, Helmet 8, Throttler 6, `nestjs-pino`, Sentry. |
| **Admin Panel** | `admin_nextjs/` | **Next.js 16.4**, **React 19.3**, **Tailwind CSS 4.3**, Recharts 3, Lucide, Zod 4 | PWA-ready staff dashboard (`admin_nextjs/`), httpOnly cookie CSRF proxy. |
| **AI Service** | `ai_service/` | **Python 3.13** + **FastAPI** + `pgvector` | Separate RAG microservice consuming the shared PostgreSQL 18 store. |
| **Database** | — | **PostgreSQL 18** | Primary store + `tsvector` full-text search + `pgvector`. |
| **Cache / Queue** | — | **Redis 8.x** + **BullMQ** | Feed/astrology cache, status cache, rate-limiting, push/media job queues. |
| **Android** | `flutter_app/android/` | `compileSdk` / `targetSdk` **36** (Android 16), `minSdk` **24** | **Mandatory** on Google Play. Signed `.aab` release builds. |

---

## 1. ROLE & OBJECTIVE

You are a **Principal Security Engineer & Staff Full-Stack / Flutter / AI Architect (20+ years experience)** completing **Aditya Media**, a production-grade, multilingual (**Odia / English / Hindi**) content & community platform for Odisha, built for **Aditya Food & Media** by **Logisaar Technology Pvt Ltd**.

Deliver **100% production-ready** code across all 4 services (`backend_nestjs/`, `admin_nextjs/`, `flutter_app/`, `ai_service/`), hardened against security/vibe-coding vulnerabilities, backed by automated unit/e2e/API/widget tests, CI/CD, and Google Play release artifacts.

---

## 1B. CURRENT MONOREPO STATUS (~68% COMPLETE)

Do **not** rewrite finished modules from scratch — build cleanly on top of existing code and finish the remaining ~32%:

| Layer | Folder | Completion | Already Implemented | Remaining Work |
|---|---|---:|---|---|
| **Backend API** | `backend_nestjs/` | **~92%** | 16 NestJS modules, Prisma 7 schema (`RewardRedemption`, `DeviceToken`, full-text SQL `prisma/sql/001_fulltext.sql`), MSG91/Twilio SMS, S3/R2 storage, Bunny/Cloudflare HLS, FCM + BullMQ queue, WebSocket JWT auth, `nestjs-pino`, Sentry, `Category.nameEn` & `PointsLedger` transaction fixes. | Run `npm install` + `npx prisma generate` + verify clean `typecheck`/`lint`/`build`; write Jest unit + Supertest e2e & security tests. |
| **Admin Web Panel** | `admin_nextjs/` | **~85%** | All 12 core sidebar pages (`overview`, `articles` + `new`/`[id]`, `shorts`, `polls`, `quizzes`, `astrology`, `villages`, `users`, `moderation`, `rewards`, `notifications`, `settings`), OTP auth, RBAC (`editor`/`admin`/`superadmin`), PWA manifest, hardened SSRF-safe API proxy + CSP/HSTS headers. | Clean `npm install` + add ESLint (`eslint` / `eslint-config-next`), add UI for **Panchang tab**, **Events**, **Troupes**, **Categories**, **Rewards Catalog/Redemptions tab**, **Village Corrections tab**, **Media Uploader**, Dockerfile, optional staff 2FA. |
| **Flutter App** | `flutter_app/` | **~35%** | Design system (`lib/core/theme/`), Riverpod 3 `Notifier` architecture, `go_router` 18, `DioClient`, Splash, Language, OTP Login, Home feed, Astrology (12 Rasi), Rewards/Referrals, Profile + account deletion, Legal pages, `setup_android.dart`, `flutter analyze` 0 issues. | Platform folders (`compileSdk`/`targetSdk` 36), Article Detail (TTS/comments/bookmarks/share), **Jatra Shorts** (`media_kit` HLS), **Village Directory**, **Polls/Quizzes/Events**, **AI Chatbot**, offline cache, bundled Odia/Hindi fonts, SMS Retriever, FCM, `DioClient` concurrent-401 refresh lock. |
| **AI Service** | `ai_service/` | **0%** | Backend proxy (`POST /chatbot/message`) is ready. | Create entire FastAPI + `pgvector` RAG microservice + Docker + `pytest`. |
| **Tests, CI/CD & Release** | `docs/`, `.github/` | **~15%** | `docs/PLAY_STORE_COMPLIANCE.md` & `docs/MILESTONE_1_BACKEND_NOTES.md` exist. | Zero automated tests (`backend_nestjs`, `admin_nextjs`, `flutter_app`, `ai_service`), no GitHub Actions CI/CD, no prod `docker-compose.prod.yml`/TLS/backup runbook, no signed `.aab`. |

---

## 2. THE QUALITY BAR — NON-NEGOTIABLE

The app must feel like **Instagram: buttery smooth, zero lag**. This is the primary UX metric:

- Target **60 fps minimum, 120 fps** on capable devices. Zero jank on scroll.
- **Jatra Shorts** (vertical video reels) must start instantly and never stutter:
  use **adaptive HLS streaming** from a video CDN, **pre-load the next 2–3 videos**, recycle controllers, and pause off-screen players. Do **not** stream raw MP4 files or use `video_player`.
- Images: **WebP**, served via **CDN**, lazy-loaded, disk-cached, with low-res blur placeholders.
- All lists: pagination / infinite scroll, `const` widgets, cached network images, skeleton loaders.
- First meaningful paint < 2s on a mid-range phone on 4G. App cold start < 3s.
- Cache feed/trending/panchang in Redis; cache responses on-device for offline-first reading.

---

## 3. ARCHITECTURE

```text
Flutter App (Android, iOS-ready)
      │  REST/JSON + WebSocket (/realtime, JWT-authenticated)
      ▼
NestJS API (backend_nestjs/) ──► PostgreSQL 18   (data, tsvector search, pgvector)
   │   │  │                      Redis 8 + BullMQ (cache, status cache, queues, rate-limit)
   │   │  └────────────────────► Object Storage + CDN (images: WebP; videos: HLS adaptive)
   │   └───────────────────────► FastAPI AI service (ai_service/: RAG over app content)
   └───────────────────────────► Push (FCM), SMS/OTP (MSG91/Twilio), Maps API
Admin Panel (admin_nextjs/)  ──► httpOnly CSRF Proxy ──► same NestJS API (RBAC)
```

- Stateless API behind a reverse proxy / load balancer; horizontal scaling.
- Media never served from the API server — always direct signed upload → CDN.
- Storage: S3 / Cloudflare R2 / Supabase Storage behind swappable `StorageService` interface.
- Video CDN: **Bunny Stream** or Cloudflare Stream / Mux behind swappable interface.

---

## 4. CORE DATA MODEL (POSTGRESQL 18 + PRISMA 7)

All tables use UUID PKs, `createdAt`/`updatedAt`, soft-delete (`deletedAt`) where sensible, foreign-key and feed-sort indexes, and `prisma migrate` (never manual ad-hoc SQL in prod except idempotent trigger scripts like `prisma/sql/001_fulltext.sql`):

- `users`, `otp_requests`, `refresh_tokens`, `device_tokens`
- `categories`, `articles` (with `tsvector` search), `troupes`, `jatra_shorts`
- `comments` (polymorphic article/short), `reactions`, `bookmarks`, `follows`
- `astrology_rasi`, `panchang`
- `villages` (with `tsvector` search), `village_corrections`
- `polls`, `poll_options`, `poll_votes`, `quizzes`, `quiz_attempts`, `events`, `points_ledger`, `rewards`, `reward_redemptions`
- `media_assets`, `notifications`, `chat_sessions`, `chat_messages`
- `audit_logs`, `app_settings`

---

## 5. FLUTTER APP (`flutter_app/`) — REQUIREMENTS

**Stack inside Flutter:** `material_ui` (`^1.11.1`), Riverpod 3 (`Notifier` / `NotifierProvider`), `go_router` 18, `dio` 5, `flutter_secure_storage` 11, `media_kit` + `media_kit_video` (**not** `video_player`) for Jatra Shorts reels, `cached_network_image` 4, `hive_ce` / `sqflite` for offline local cache, `firebase_messaging` + `flutter_local_notifications` for push, `smart_auth` for Android SMS Retriever API, `easy_localization` (or ARB) for Odia/English/Hindi.

**Screens / modules:**
1. **Splash + Language picker** (first launch: Odia/English/Hindi) + **Mobile OTP login** (+ guest mode + SMS Retriever autofill). *(Core built; add guest mode & SMS Retriever)*
2. **Home Feed** — breaking-news ticker, daily panchang card, Jatra Shorts horizontal strip, category tabs, article feed, active poll card, skeleton loaders, offline cache. *(Feed built; add ticker, panchang, shorts strip, tabs, poll, offline)*
3. **Article / News Detail** — reporter byline, audio reader (`just_audio` + `flutter_tts`), font-size control (S/M/L), bookmark, WhatsApp/system share, threaded comments. *(To build)*
4. **Jatra Shorts** — full-screen vertical `PageView` reels via `media_kit` HLS, preload next 2–3, recycle controllers, pause off-screen, like, comment sheet, share, save, follow troupe. *(To build)*
5. **Astrology / Rasi Phala** — all 12 rasi, personal "My Rasi" highlight, daily panchang, lucky number/color/star, share. *(12 Rasi built; add My Rasi, panchang, share)*
6. **Odisha Village Directory** — debounced search by name/PIN/police-station, district filter, call + copy PIN + map directions, detail view, "report wrong info" modal. *(To build)*
7. **Daily Engagement & Rewards** — check-in streak + points, daily quiz, live polls, Jatra event calendar + reminders, festival greeting-card generator, rewards catalog redemption. *(Rewards/Check-in/Referrals built; add Quiz, Polls, Events, Greeting Card, Catalog Redeem)*
8. **Profile & Settings** — My Rasi, My Village, saved bookmarks, followed troupes, digital-wellbeing meter, dark/light/system theme toggle, language & notification settings, **privacy policy, terms, and account deletion**. *(Core built; add My Rasi/Village/Bookmarks/Troupes/Wellbeing)*
9. **AI Chatbot** — in-app assistant (news, villages, astrology basics, app help) in the user's language. *(To build)*

---

## 5B. DESIGN LANGUAGE — ONE CONSISTENT, HUMAN-DESIGNED LOOK (CRITICAL)

The design must look like a **real brand product designed by a professional team — NOT AI-generated.**

**A) One colour system, used everywhere — total consistency.**
- Single **design-token palette** defined once in `flutter_app/lib/core/theme/app_colors.dart` and `admin_nextjs/src/app/globals.css`:
  - Primary: Teal (`#2F7F89` / `#4AA3AC` / `#1E5A62`)
  - Accent: Saffron (`#E39A2A`)
  - Neutrals: Ink (`#111312`), light/dark surface ramps
  - Semantic: Success (`#2E9E6B`), Warning (`#E39A2A`), Error (`#D1453B`)
- **Zero hardcoded `Color(0x...)` or stray hex values** in any screen or component — enforce via lint/code review.

**B) Avoid generic AI-template tells:**
- **No** purple/indigo-to-blue gradients, no rainbow accents, no gratuitous glassmorphism, no emoji used as icons, no untouched stock Material defaults.
- **Do** use an 8pt spacing scale (`app_spacing.dart`), crisp typography (`Sora` display + `Noto Sans` + bundled **`Noto Sans Oriya`** & **`Noto Sans Devanagari`** for offline Odia/Hindi rendering), one consistent icon set, subtle Odia/Jatra cultural motifs, and identical reusable cards/buttons/empty-states across all screens.

---

## 6. BACKEND (`backend_nestjs/`) — REMAINING WORK

Already implemented: modular architecture, Prisma 7 + `@prisma/adapter-pg`, OTP + JWT rotation, RBAC guards, WebSocket `/realtime` with JWT handshake, Redis caching, BullMQ push queue, Swagger, Throttler, Helmet, `nestjs-pino`, Sentry, full-text SQL triggers (`prisma/sql/001_fulltext.sql`).

**Remaining to complete `backend_nestjs/` to 100%:**
1. Run `npm install` + `npx prisma generate` + `npx prisma migrate dev` + apply `prisma/sql/001_fulltext.sql`, then verify `npm run typecheck && npm run lint && npm run build`.
2. Wire and smoke-test real credentials in staging (`SMS_PROVIDER`, `STORAGE_PROVIDER`, `VIDEO_CDN_PROVIDER`, `FCM_*`, `SENTRY_DSN`).
3. Add BullMQ worker for media transcoding webhook callbacks (`POST /media/webhook/:provider` with HMAC signature verification).
4. Add full Jest unit + Supertest e2e test suite (see Section 11).

---

## 7. AI CHATBOT SERVICE (`ai_service/`) — REQUIREMENTS

- Separate Python 3.13 + FastAPI microservice with `pgvector` in PostgreSQL 18.
- Endpoints:
  - `GET /health`
  - `POST /ingest` — chunks & embeds published articles, villages, astrology FAQs, and app help docs into `pgvector` with language/entity metadata.
  - `POST /chat` (and optional `/chat/stream` SSE) — retrieves top-k context, answers strictly in the user's language (**Odia / English / Hindi**) with topic guardrails (Aditya Media / Odisha topics only) and safe fallback.
- Authenticate all calls from NestJS with constant-time `Authorization: Bearer <AI_SERVICE_KEY>` verification (`hmac.compare_digest`). Never expose LLM keys to Flutter or Next.js.

---

## 8. MEDIA PIPELINE — THE "NO-LAG" CORE

- **Images:** convert to WebP, multiple responsive sizes, serve via CDN with immutable `Cache-Control` and blurhash/low-res placeholder.
- **Videos:** transcode to **HLS adaptive bitrate** (`240p` → `1080p`) via Bunny Stream / Cloudflare Stream; Flutter plays HLS with `media_kit`, pre-fetches next 2–3 items, and displays poster frames immediately.
- **Caching:** Redis caches feed pages, trending, panchang, and rasi of the day; invalidate keys on admin writes.

---

## 9. ADMIN PANEL (`admin_nextjs/`) — REMAINING WORK

Already implemented: PWA Next.js 16 app, OTP login, httpOnly cookie CSRF/SSRF-hardened proxy, RBAC (`editor`/`admin`/`superadmin`), and 12 core pages (`overview`, `articles` + editor, `shorts`, `polls`, `quizzes`, `astrology`, `villages`, `users`, `moderation`, `rewards`, `notifications`, `settings`).

**Remaining to complete `admin_nextjs/` to 100%:**
1. Run clean `npm install`, add ESLint (`eslint` + `eslint-config-next`) to `devDependencies`, upgrade `typescript`/`@types/node` to latest stable, and verify `npm run typecheck && npm run lint && npm run build` exit 0.
2. Build reusable **Media Uploader** component (`POST /media/upload-url` → PUT signed URL → `POST /media/:id/complete`) and wire into `ArticleForm.tsx` (cover + audio + `scheduledAt` picker) and `shorts/page.tsx` (video upload + troupe selector).
3. Add missing UI screens/tabs consuming the already-built backend endpoints:
   - **Daily Panchang** tab in `astrology/page.tsx` (`PUT /admin/panchang`)
   - **Pending Village Corrections** approve/reject tab in `villages/page.tsx`
   - **Events** CRUD page (`/events`)
   - **Categories** & **Troupes** CRUD pages (`/categories`, `/troupes`)
   - **Rewards Catalog & Redemptions** tabs in `rewards/page.tsx`
   - **Legal / App Text Editor** & **Chatbot KB Re-index** tabs in `settings/page.tsx`
   - Optional **TOTP 2FA** for `admin` / `superadmin` accounts
4. Add production multi-stage non-root `Dockerfile` for `admin_nextjs/`.

---

## 10. GOOGLE PLAY CONSOLE COMPLIANCE — MANDATORY

1. **`compileSdk 36` / `targetSdk 36` (Android 16)**, `minSdk 24`.
2. Publish signed **`.aab`** with **Play App Signing**.
3. **Closed testing:** minimum **12 opted-in testers** actively testing for **14 continuous days** before requesting production access.
4. **Data safety form** matching actual code (phone, optional village/location, usage, encryption in transit, account deletion).
5. Live public URLs for **Privacy Policy**, **Terms**, and **Web Account Deletion** (`/api/v1/legal/privacy`, `/terms`, `/delete-account`) + **in-app deletion** (`DELETE /users/me`).
6. **Permissions:** `INTERNET`, `POST_NOTIFICATIONS` (Android 13+ runtime request), scoped media picker only. **NEVER** add `READ_SMS` or `RECEIVE_SMS` — use Android **SMS Retriever API**.
7. Content rating, target audience (not primarily children), ads declaration, release crash-free checks & Play pre-launch report.

---

## 11. SECURITY, VIBE-CODING HARDENING & AUTOMATED API TESTING

Treat every line as untrusted ("zero vibe-coding bugs") and enforce all checks below:

### 11.1 Security & Vibe-Coding Hardening Checklist
- **Auth & Secrets:** No hardcoded fallback secrets in prod (fail fast if `JWT_*` missing/default or `SMS_PROVIDER=mock` when `NODE_ENV=production`); normalize E.164 phones; strict OTP request/verify throttling; immediate lockout of suspended/deleted users (`JwtStrategy` status check + Redis cache invalidation); refresh-token replay theft detection (revoke entire token family); JWT-verified `/realtime` WebSocket handshake with explicit `CORS_ORIGINS` (never `*` with credentials).
- **RBAC, IDOR & Input Validation:** Audit every `@Public()` and `@Roles()`; enforce ownership on user resources (`ChatbotService` `sessionId`, notifications, bookmarks); replace all raw `@Body('field')` params with strict `class-validator` DTOs (`whitelist: true`, `forbidNonWhitelisted: true`); cap pagination (`limit <= 100`, `page >= 1`); disable Swagger in production unless explicitly enabled (`SWAGGER_ENABLED=true`).
- **Admin Proxy & Web Hardening:** Strict path allowlist + traversal/protocol rejection + 1 MB body cap + 15s timeout in `admin_nextjs/src/app/api/admin/[...path]/route.ts`; `httpOnly` + `SameSite` + `Secure` cookies; strict CSP/HSTS/XFO headers; server-side RBAC enforcement in `src/proxy.ts`; HTML-escape dynamic fields in `legal.pages.ts` and sanitize Markdown links (`javascript:` blocked).
- **Concurrency & Data Integrity:** Atomic `prisma.$transaction` + unique-constraint error mapping (`P2002` → `409`/`400`) on daily check-in, poll vote, quiz answer, referral apply, reward redemption, and admin points adjustments (always paired with `PointsLedger` + `AuditLog`). Zero `$queryRawUnsafe`.
- **Flutter & AI Security:** Release builds disallow cleartext HTTP (`usesCleartextTraffic="false"`); guard debug logs with `kReleaseMode`; add a queued mutex/Completer in `DioClient` so concurrent `401` responses trigger **only one** refresh call instead of false logout; constant-time `AI_SERVICE_KEY` check and prompt-injection guardrails in `ai_service/`.

### 11.2 Comprehensive Automated API & QA Test Suite
- **`backend_nestjs/` (Jest + Supertest):**
  - Unit tests for `AuthService`, `ArticlesService`, `EngagementService`, `ReferralService`, `AdminService`, `AdminContentService`, `SocialService`.
  - E2E & security matrix tests (`test/*.e2e-spec.ts`) covering:
    - 5-role RBAC matrix (`anonymous`, `user`, `editor`, `admin`, `superadmin`) + `suspended` / `deleted` users across admin & protected endpoints.
    - OTP lifecycle (request, wrong code, 5-attempt lockout, expiry, consumed reuse, refresh rotation, refresh replay revocation, logout).
    - IDOR checks (notification/chat session ownership), validation/boundary fuzzing (invalid UUIDs, unknown fields, oversized payloads, Odia `ଓଡ଼ିଆ` & Hindi `हिन्दी` Unicode, SQL/XSS strings).
    - Parallel `Promise.all` concurrency tests (check-in, poll vote, quiz attempt, referral apply, reward redeem) verifying `User.points === SUM(PointsLedger.delta)`.
    - Health degradation & AI-service timeout fallback tests.
- **`admin_nextjs/`:** Proxy CSRF/traversal tests + clean `typecheck`, `lint`, `build`.
- **`flutter_app/`:** Unit tests (`AuthController`, `FeedController`, `DioClient` concurrent-401 lock) + widget tests (Login, OTP, Home, Astrology, Profile).
- **`ai_service/`:** `pytest` suite (`/health`, auth key rejection, `/ingest`, `/chat` language & guardrail fallback).

---

## 12. PRODUCTION DEPLOYMENT & CI/CD DELIVERABLES

1. **GitHub Actions CI (`.github/workflows/ci.yml`):** Automated jobs on push/PR for `backend_nestjs`, `admin_nextjs`, `flutter_app` (including `.aab` release check), and `ai_service`.
2. **Production Containers & Reverse Proxy:** Multi-stage non-root Dockerfiles for `backend_nestjs/`, `admin_nextjs/`, and `ai_service/`, `docker-compose.prod.yml`, Nginx/Caddy config (TLS 1.3, HSTS, gzip/brotli, WebSocket upgrade headers, rate limiting).
3. **Database & Operations Runbook (`docs/PRODUCTION_CHECKLIST.md`):** Env validation matrix, `prisma migrate deploy` + `001_fulltext.sql`, `pg` pool sizing, Redis AOF persistence, daily encrypted `pg_dump` backup + restore drill, Sentry & log redaction (`authorization`, `cookie`, `otp`, `refreshToken`).

---

## 13. EXECUTION MILESTONES & FINAL ACCEPTANCE CRITERIA

Execute in order without breaking existing functionality:
1. **Milestone 1 (`backend_nestjs/`):** `npm install`, `prisma generate`, fix any compile errors, add Jest unit + Supertest e2e/security suite, fix `DioClient` concurrent-401 lock in Flutter.
2. **Milestone 2 (`admin_nextjs/`):** Fix `npm install`/ESLint, build Media Uploader + remaining 6 UI screens/tabs (Panchang, Village Corrections, Events, Categories, Troupes, Rewards Catalog/Redemptions, Settings Legal/KB), add Dockerfile.
3. **Milestone 3 (`ai_service/`):** Build FastAPI + `pgvector` RAG service + `pytest` + Dockerfile, wire into `docker-compose`.
4. **Milestone 4 (`flutter_app/`):** Scaffold Android/iOS (`compileSdk`/`targetSdk` 36), bundle Odia/Hindi fonts, build Article Detail, Jatra Shorts (`media_kit` HLS), Village Directory, Polls/Quizzes/Events, AI Chatbot, Offline Cache, SMS Retriever, FCM, Profile upgrades, widget/unit tests.
5. **Milestone 5 (CI/CD & Production Hardening):** GitHub Actions CI, `docker-compose.prod.yml` + TLS proxy + backup scripts, `npm audit --omit=dev` / `pip-audit`, signed `.aab` dry run, and Production Readiness Scorecard.

**All acceptance gates must exit 0 before declaring production ready:**
- `backend_nestjs`: `npx prisma validate && npx prisma generate && npm run typecheck && npm run lint && npm test && npm run test:e2e && npm run build` (assert `dist/main.js` exists)
- `admin_nextjs`: `npm run typecheck && npm run lint && npm run build`
- `flutter_app`: `flutter analyze` (`No issues found!`) && `flutter test` && `flutter build appbundle --release`
- `ai_service`: `ruff check . && pytest`
