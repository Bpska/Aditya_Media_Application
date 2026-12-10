# Supplied Stitch designs — mobile implementation

The 16 `code.html` pages in `stitch_aditya_media_app_dashboard_development` were reviewed against the existing Flutter application. The supplied design system is the current visual reference; the older `DESIGN_SPEC_18_SCREENS.md` differs in navigation and screen structure.

| Reference page | Mobile route | Implementation |
| --- | --- | --- |
| splash | `/splash` | Deep maroon canvas, supplied logo, amber wordmark, progress bar |
| otp_login_welcome | `/login`, `/otp` | Branded header, cream form, six OTP boxes, resend countdown, guest access; existing authentication API |
| home_modern_bento | `/home` | Cinematic hero with admin-managed copy and artwork URL, open audition count, feature cards, shorts strip and news row |
| acting_opportunities | `/opportunities` | Published casting catalog, category filters, account saves, opportunity details and applications |
| astrology_rasi_phal | `/astrology` | Sign spotlight, lucky information, selectable 12-sign grid; predictions and user preference API |
| services_engagement | `/services` | Streak and rewards panel, seven-day strip, daily claim, artist tool rows |
| daily_jatra_quiz | `/quiz` | Ordered daily questions, server scoring, progress and completion totals |
| community_poll | `/polls` | Topic card, live vote percentages, submission, share |
| jatra_event_calendar | `/events` | District filters, date cards, persistent saved show reminders, empty state |
| greeting_card_studio | `/greeting-card` | Live preview, published greeting templates, sender/message edits, reset, PNG sharing |
| insurance_benefit | `/insurance` | Coverage hero, application status, three plans, existing KYC flow, conditional policy card |
| profile_settings | `/profile` | Profile card, preference groups, language, night/notification settings, support, legal, sign out |
| search | `/search` | Popular terms, suggested destinations, debounced published-article search, empty/error states |
| notifications | `/notifications` | Today/Earlier groups, backend notifications, read actions, server-persisted per-user broadcast read state |
| shorts_blogs | `/shorts`, `/blogs` | Existing native reel playback and interaction providers, Shorts/Blogs navigation, category-filtered editorial feed |
| article_detail | `/article/:id` | Full article fetch by slug, editorial layout, account bookmarks, actual narration playback when supplied, font controls, comments, sharing |

The floating pill dock appears on Home, Rasi, and Services. Shorts and Blogs use the solid maroon navigation bar in their supplied reference. Contextual pages use their back header without the dock. Long-pressing the Services profile avatar opens the existing Village Directory and Rewards shortcuts. The missing Rewards route and guest-to-login navigation were repaired.

## Shared styling and assets

- Brand tokens: brown `#45180C`, deep maroon `#2B0E06`, amber `#FE9A00`, crimson `#A81C1C`, cream `#FFFDF3`, cards `#FDF8EC`, outline `#E6D7C3`.
- Bundled Sora, Noto Sans, and Noto Sans Oriya variable fonts with their OFL licenses; typography no longer requires font downloads.
- Native shared headers, cards, pill buttons/tabs, images, section headings, and empty states in `flutter_app/lib/widgets/design_widgets.dart`.
- The 20 remote image URLs in the HTML return Google sign-in HTML, not image files. They are **not** valid downloadable image assets. `assets/design/manifest.json` retains their intended asset names and descriptions for later replacement.
- The two actual supplied JPEGs are bundled as `brand_logo.jpeg` and `brand_reference.jpeg`. The image component draws source regions from the composite reference as a temporary substitute for unavailable standalone images. These enlarged regions have limited resolution. Replacing them with the original exported assets is necessary for a pixel-accurate image match.

## Data and service limits

- Existing backend data replaces fixed reference names, dates, totals, and predictions. A real user must not see the reference user's private profile or policy details.
- The quiz API supplies published questions for the Asia/Kolkata business date. Progress shows the actual number of questions.
- Casting listings, applications and applicant statuses are read from the API. Staff publish and review records from Acting Opportunities in the dashboard.
- Saved event reminders are local saved shows; this change does not add OS notification scheduling.
- Insurance uses the existing NestJS `/insurance/me` and `/insurance/kyc` endpoints. The service records applications with a pending status. The frontend shows server-returned status and identifiers; it does not represent a pending application as approved coverage. Failed KYC submissions now keep the form open and show the error instead of showing a false success message.
- WhatsApp support uses `--dart-define=SUPPORT_WHATSAPP=<country-code-and-number>` when configured; otherwise the existing support email is used.
- Article and casting saves use authenticated API endpoints. Previously saved device-only items are outside the server catalog.
- Screen render fixtures are test-only; runtime feeds use their existing repositories.

## Validation

`flutter_app/test/design_screens_test.dart` covers 18 rendered views, nine narrow-phone/large-text layouts, source-measured geometry assertions, search, opportunity filters, greeting reset, article captions, redesigned startup, and rejected KYC handling. PNG previews of all 18 views are in `flutter_app/test/previews/`; these are implementation snapshots for review, not automated proof of equivalence to the HTML.

Commands:

```powershell
cd flutter_app
flutter analyze --no-pub
flutter test --no-pub
flutter test --no-pub --update-goldens --dart-define=CAPTURE_DESIGNS=true test/design_screens_test.dart
flutter build apk --debug --no-pub
```

A 100% pixel-match claim is not made: original standalone images are unavailable, real backend content differs from static reference examples, and an actual device comparison is still needed.

Verified on December 6, 2026: all 34 widget/layout/interaction tests passed; Flutter analysis reported no issues; Android debug APK built successfully at `flutter_app/build/app/outputs/flutter-apk/app-debug.apk`. Current verification results are recorded below.


## Source-measured refinement

Every original HTML page was rendered in local Chrome using a local Tailwind 3 renderer and the bundled Sora/Noto Sans/Material Symbols fonts. Computed component bounds are saved in `flutter_app/reference_review/measurements.json`. The optional comparison report is `flutter_app/reference_review/comparison.html`; it shows the original and Flutter previews side by side or as an opacity overlay.

The follow-up refinement corrects the cream contextual headers, 57px header height, 170px home hero, grouped Services/Search/Notifications rows, 160px rewards panel, 240px horoscope spotlight, contiguous zodiac grid, separate dark quiz question block, fixed quiz action, 144px OTP header and 48px verification row, insurance coverage layout and plan selection, compact grouped profile settings, full-width article cover and narration pill, Shorts/Blogs pane selector, and the original bottom-bar variants. The supplied HTML uses floating glass navigation on Home/Rasi/Services and a solid maroon bar on Shorts/Blogs. This replaces the earlier approximation of one dock style everywhere.

The original icons are now bundled as Material Symbols Outlined with their license. Dynamic fields still reflect real data rather than the reference user's sample account. Missing original standalone imagery remains an explicit limitation; there is no substantiated 100% pixel-identity claim.

Article figures/captions and the compact reaction/text-size toolbar now follow the reference. Article reaction toggling is local UI state; a server reaction endpoint is not connected. Startup now opens the redesigned welcome directly rather than the older language-selection panel. Android build settings bound Gradle/Kotlin memory; a corrupted generated `flutter_build.d` was regenerated to restore packaging.

KYC rejection handling was checked with an isolated failed-response fixture: the sheet remains open, the failure is visible, and no success message is shown. No real insurance application was submitted by these tests.
