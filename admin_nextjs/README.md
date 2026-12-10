# Aditya Media – Admin Panel (Next.js)

Staff web panel for the Aditya Media app. Talks only to the NestJS API.

## Run
```
cp .env.example .env.local      # set API_BASE_URL
npm install
npm run dev                     # http://localhost:3100
```
Backend first: `cd ../backend_nestjs && npx prisma migrate dev --name admin_audit && npm run start:dev`

## Sign-in
Staff sign in with phone OTP using the existing auth. Only accounts with role
`editor`, `admin` or `superadmin` get in. Promote a user once in the database:
`UPDATE users SET role='superadmin' WHERE phone='+91...';`

## Install as an app (PWA)
Build and serve over HTTPS (`npm run build && npm start`, behind Nginx/Vercel). In Chrome or Edge an
**Install app** button appears in the sidebar; on iPhone use Share > Add to Home Screen.
The service worker caches only static files and an offline page, never API data or HTML.

## Screens
Overview, Articles (list + editor), Shorts, Polls, Quizzes, Astrology, Villages, Users,
Moderation, Rewards, Notifications, Settings (app config, staff, audit log).

## Known limits
- Point values and app flags in Settings are stored but the app and reward engine do not read them yet.
- Notifications reach in-app users; real push needs FCM in the backend.
- Shorts and article images need the media upload pipeline (still a stub).
- Staff sign in by phone OTP; add TOTP before wide launch.
