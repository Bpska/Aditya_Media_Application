# Aditya Media — Flutter App

Android app (iOS-ready) for **Aditya Media**, wired to the NestJS backend in `../backend_nestjs`.

> Flutter 3.44+, Dart 3.5+. State: Riverpod. Routing: go_router. HTTP: dio.

## Design system (single source of truth)

All colours, type and spacing come from `lib/core/theme/`:
- `app_colors.dart` — the ONE brand palette (black + teal + a saffron accent) as tokens.
- `app_typography.dart` — display + body type scale.
- `app_spacing.dart` — 8pt spacing + radii.
- `app_theme.dart` — light + dark `ThemeData` built only from those tokens.

Never hardcode a `Color(0x...)` in a screen — add/choose a token instead.

## Connect to the backend

The API base URL is in `lib/core/config/env.dart`.
Defaults to `http://10.0.2.2:5100/api/v1` (Android emulator → your PC's localhost).

- Real device on the same Wi‑Fi: pass your PC IP at run time:
  ```
  flutter run --dart-define=API_BASE_URL=http://192.168.1.50:5100/api/v1
  ```

## Run

This package ships `lib/` + `pubspec.yaml`. Generate the Android/iOS platform
folders once (this does NOT overwrite `lib/`), then run:

```bash
flutter create .          # scaffolds android/ ios/ for this project
dart run tool/setup_android.dart   # API 36, predictive back, large screens (Play rules)
flutter pub get
flutter run --dart-define=API_BASE_URL=http://10.0.2.2:5100/api/v1
```

Run the backend first (see `../backend_nestjs`). On an Android emulator,
`10.0.2.2` reaches your PC's localhost; on a real device use your PC's LAN IP.
Also add the INTERNET permission (Android adds it by default for debug) and, for
production, allow cleartext only to your dev host.

Login flow: enter phone → request OTP → in dev the backend returns/logs the code → verify → home.

## Structure

```
lib/
  core/       theme, config, network (dio + auth refresh), storage, router
  data/       models, repositories (call the backend)
  providers/  Riverpod providers (dio, repos, auth controller, feed, rasi)
  features/   splash, language, auth(login/otp), home, astrology, profile, shell
  widgets/    shared UI (buttons, fields, cards, states)
```

## To bundle for Odia/Hindi (production)

`google_fonts` fetches Latin faces at runtime. For crisp Odia/Devanagari, bundle
**Noto Sans Oriya** and **Noto Sans Devanagari** and point `app_typography.dart` at them.


websit mobile view .
ques section in the admin panel shildyl ,notification .remove insurance , website full re design 

acdition  t page relode is not off it a relode a long time ,
appled is showing in the profile page , 
save optunity not workin .i savw it show in my profile page of the application , 
events are not show in the application 
in notification is show new used register in the application , before notification show .
Send mail option is not 100 % working .
audion part , not 100 % working .
automatical reword clame 
website auto scrlo hero image .
 