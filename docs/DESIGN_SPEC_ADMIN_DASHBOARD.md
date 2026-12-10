# Aditya Media Admin Dashboard — Design Spec (matches adityafoodsandmedia.com exactly)

Source of truth: live-inspected computed styles from https://adityafoodsandmedia.com (Tailwind v4,
stock amber/emerald/slate scale — confirmed via devtools, not guessed). This is the ONLY palette for
`admin_nextjs/` from now on — it replaces the brown/amber app-theme used in `flutter_app/` (the admin
dashboard is a separate, professional "software" product and must look like one, not like the consumer
app and not like a generic AI-generated admin template).

## EXACT COLOUR TOKENS (hex, Tailwind v4 defaults as used live on the real site)
- Primary / CTA: Amber 500 `#F59E0B`, hover/active Amber 600 `#D97706`, deep text-on-light Amber 800 `#92400E`
- Secondary / success / WhatsApp-style actions: Emerald 600 `#059669`, light surface Emerald 50 `#ECFDF5`
- Neutrals (the real backbone of a professional dashboard — most of the UI is this, not amber):
  Slate 900 `#0F172A` (headings/primary text), Slate 600 `#475569` (secondary text), Slate 400 `#94A3B8` (placeholders/disabled),
  Slate 200 `#E2E8F0` (borders/dividers), Slate 100 `#F1F5F9` (subtle fills, hover states), Slate 50 `#F8FAFC` (card surfaces)
- Page background: `#FAFAF9` (warm off-white, matches the live site's body bg exactly, NOT pure white — this is a deliberate warmth cue)
- Error/destructive: Red 600 `#DC2626`, light surface Red 50 `#FEF2F2`
- Warning: Amber 500 (same as primary — reuse, don't invent a second orange)
- Card surfaces: white `#FFFFFF` on the `#FAFAF9` page bg, with a 1px `#E2E8F0` border and a soft shadow (`shadow-sm`), never a hard drop shadow
- Font: `"Plus Jakarta Sans"` for all UI text (body/labels/buttons/tables), with `"Noto Sans Oriya"` fallback for any Odia strings;
  `"Cinzel"` serif ONLY for the Aditya Media wordmark/logo lockup in the sidebar header, nowhere else.

## Why this matters
The live site is NOT brown/maroon — that palette belongs to the mobile app's own brand (from the
18-screen PDF spec) and is irrelevant here. The admin dashboard must look like it was built by the same
team that built adityafoodsandmedia.com: amber as a confident, sparingly-used accent color (primary
buttons, active nav item, key stat highlights) over a neutral slate/white "backbone," not amber
everywhere. Emerald signals success/positive/WhatsApp-adjacent actions. This is what separates a
professional SaaS-grade dashboard from an "AI-generated" one — the AI-generated tell is overusing the
accent color for every element instead of reserving it for the 10% of elements that need to stand out.

## Professional dashboard conventions to apply everywhere (zero tolerance for generic AI-template look)
- Persistent left sidebar (collapsible on smaller viewports) with the Aditya Media logo + "Cinzel" wordmark
  at top, grouped nav sections with small uppercase slate-400 section labels, active item = amber-50 background
  + amber-800 text + a 3px amber-500 left accent bar (not a full amber fill — that's the generic-template tell).
  Top bar: page title + breadcrumb, global search, notification bell, admin avatar/menu.
- NO purple/indigo gradients, no glassmorphism, no rainbow accents, no emoji-as-icons (use a real icon set
  already in the project, e.g. lucide-react/heroicons — check `admin_nextjs/package.json` first).
- Every data table: sticky header, zebra-free (use border-bottom row dividers in slate-200, not alternating
  fills), right-aligned numeric columns, a consistent row-action pattern (icon buttons, not text links),
  pagination footer, empty-state illustration/message when a table has zero rows, loading skeletons matching
  final row height (never a generic spinner blocking the whole table).
- Every form: labeled fields with slate-600 labels, slate-200 borders that turn amber-500 on focus (with a
  subtle amber-100 focus ring), inline validation errors in red-600 below the field, a sticky/visible primary
  action bar (Save/Cancel) rather than a button lost at the bottom of a long scroll.
- Dashboard/overview page: a row of KPI stat cards (white card, slate-200 border, big slate-900 number, small
  slate-600 label, a tiny up/down trend chip in emerald/red), then 1-2 charts (reuse whatever charting lib is
  already a dependency), then a recent-activity list.
- Consistent spacing scale (Tailwind's default 4px-based scale is fine — just use it CONSISTENTLY: don't mix
  px-3/py-2.5/p-5 arbitrarily across similar components).
- Dark mode is NOT required for the admin dashboard unless already implemented — don't add scope.

## Pages to bring to this standard (cover ALL of them — this is the whole admin app)
Login, Dashboard/Overview, Articles (list + editor), Categories, Villages (list + correction-review queue),
Astrology/Panchang management, Engagement (Polls, Quizzes, Events/Jatra Calendar), Rewards & Redemptions,
Notifications/Broadcast, Media Uploader/Library, Users & RBAC, Legal & Settings (incl. the legal.pages.ts-backed
privacy/terms/delete pages admin editor if one exists). Check `admin_nextjs/src/app/(panel)/` for the authoritative
current page list and do not skip any directory found there.
