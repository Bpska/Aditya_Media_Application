# Aditya Media — Google Play compliance, performance & device support

Last reviewed: 27 Nov 2026. Rules change often; re-check the Play Console **Policy status** page before each release.

## 1. Technical requirements (done in code)

| Requirement | Rule | Where it's handled |
|---|---|---|
| Target API 36 (Android 16) | Mandatory for new apps & updates since 31 Aug 2026 | `flutter_app/tool/setup_android.dart` sets compileSdk/targetSdk 36, minSdk 24 |
| 16 KB memory page size | Required for apps targeting Android 15+ (since 1 Nov 2025) | Recent Flutter versions build 16 KB-aligned binaries; the setup tool warns if the Android Gradle Plugin is older than 8.5.1 |
| Edge-to-edge | Enforced for targetSdk 35+; opt-out removed in 36 | `main.dart` (edge-to-edge, transparent bars), theme `systemOverlayStyle`, Scaffold/SafeArea insets |
| Predictive back | On by default for targetSdk 36 | Manifest `enableOnBackInvokedCallback` (setup tool) + `PredictiveBackPageTransitionsBuilder` in theme |
| Large screens / foldables | Android 16 ignores orientation & resize locks on screens >= 600dp | No orientation lock; `resizeableActivity`; NavigationRail on wide screens; centred readable width; scrollable forms |
| HTTPS only in release | Network security | Release = HTTPS only (Android default); plain HTTP allowed **only** in the debug manifest |
| No SMS permissions | SMS/Call Log policy | OTP uses the backend + SMS Retriever API pattern; app never requests `READ_SMS` |
| Minimal permissions | Permissions policy | Only `INTERNET`. Add `POST_NOTIFICATIONS` (runtime request) only when push is wired |
| Account deletion | In-app + web link required | In-app: Profile → Delete my account (`DELETE /users/me` wipes personal data). Web: `/api/v1/legal/delete-account` |
| Privacy policy | Required, in-app + in Console | Backend `/api/v1/legal/privacy`; in-app "Privacy & legal" screen (Login + Profile) |
| AI feature disclosure | July 2026 User Data update: disclose third-party AI | Privacy policy "Third-party services" + in-app AI notice; declare in Data safety |

## 2. Smoothness & any-device support (done in code)

- **90 / 120 / 144 Hz**: `flutter_displaymode` asks for the panel's highest refresh rate (some OEMs start apps at 60 Hz). Flutter's Impeller renderer (default on Android) keeps frames consistent.
- **Jank-free lists**: lazy `ListView.builder`, `cacheExtent` pre-building, images decoded at display size (`memCacheWidth`) and disk-cached, skeleton/loading states, pagination.
- **Every screen size & density**: Material 3 window-size classes (`core/responsive/responsive.dart`): compact (phones) → bottom bar; medium/expanded (foldables, tablets, Chromebooks) → navigation rail, content capped at 720dp, forms at 480dp. All sizes use logical pixels, so any DPI/pixel density scales correctly.
- **Landscape / split-screen / large fonts**: form screens scroll instead of overflowing; system font size respected up to 150%.
- **Dark mode** follows the system.

Before release, verify on real hardware in **profile mode**: `flutter run --profile` → DevTools → Performance (target: no red frames while scrolling Home and Shorts).

## 3. Play Console — what to fill in

**App content → Privacy policy:** `https://<your-api-host>/api/v1/legal/privacy`

**Data safety** (must match the code):

| Data type | Collected | Shared | Purpose | Optional? |
|---|---|---|---|---|
| Phone number | Yes | No (processed by SMS provider on our behalf) | Account management, login | Required |
| Name, profile photo | Yes | No | Personalisation | Optional |
| App interactions (reads, likes, polls, points) | Yes | No | App functionality, analytics | Required |
| User-generated content (comments, AI chat messages) | Yes | No* | App functionality | Optional |
| Crash logs / diagnostics | Yes | No | App stability | Required |
| Device IDs (push token) | Yes | No | Notifications | Required |

\*AI chat messages are processed by a third-party AI provider acting on our behalf (service provider). Declare it under **AI** questions where Console asks.
Also answer: data encrypted in transit **Yes**; users can request deletion **Yes** (give the delete-account URL).

**Other declarations**
- **News apps declaration**: Aditya Media publishes news, so complete the News & Magazines self-declaration (publisher contact, editorial info).
- **Content rating** questionnaire (IARC). Answer truthfully about user comments/chat (user interaction = yes).
- **Target audience**: 13+ (not designed for children), so no Families policy obligations.
- **Ads**: "No ads" (update if ads are added later).
- **App access**: give reviewers a test phone number + fixed OTP (create a test account on the backend).

## 4. Release steps

1. `flutter create .` (once) → `dart run tool/setup_android.dart`.
2. Upload key + **Play App Signing** on.
3. Build **`flutter build appbundle --release`** (AAB, not APK).
4. New personal developer account: **closed test with >= 12 testers for 14 continuous days** before production access.
5. Pass the **pre-launch report** (crashes, accessibility, large-screen screenshots).
6. Host the legal pages on the real **HTTPS** domain and update `LEGAL_BASE_URL` in the app build.

## 5. Still to do before launch

- Replace the mock SMS provider; add the reviewer test account.
- Have the privacy policy / terms text reviewed (the backend pages are a solid template, not legal advice).
- Bundle Noto Sans Oriya + Devanagari fonts in `assets/` (no runtime font download = no first-launch text jump).
- When push notifications are added: declare `POST_NOTIFICATIONS` and request it at runtime after explaining why.
