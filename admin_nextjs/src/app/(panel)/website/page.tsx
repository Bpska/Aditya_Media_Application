'use client';
import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  ExternalLink,
  FileText,
  Globe,
  LayoutGrid,
  Link2,
  Plus,
  Save,
  Trash2,
  Trophy,
  Video,
} from 'lucide-react';
import { PageHeader, Card } from '@/components/ui';
import {
  Field,
  Notice,
  Tabs,
  engBtnGhost,
  engBtnPrimary,
  engInput,
} from '@/components/engagement';
import { ImagePicker, imagePreviewUrl } from '@/components/ImageLibrary';
import { api } from '@/lib/client';
import WebsitePageImages, { type PageImages } from './page-images';
import MediaBranches, { initialBranches, type MediaBranch } from './media-branches';

type TabKey = 'hero' | 'images' | 'achievements' | 'services' | 'videos' | 'branches' | 'links' | 'content';

type BannerSlide = { image: string; link: string };
type StatItem = { value: string; label: string };
type AchievementItem = {
  title: string;
  subtitle: string;
  year: string;
  image: string;
  link: string;
};
type ServiceItem = { title: string; badge: string; desc: string; icon: string };
type FeaturedVideoItem = {
  title: string;
  category: string;
  meta: string;
  url: string;
  thumb: string;
};
type NavLinkItem = { label: string; href: string };
type LinksConfig = {
  appDownloadUrl: string;
  youtube: string;
  instagram: string;
  facebook: string;
  whatsapp: string;
  heroSecondaryLabel: string;
  heroSecondaryUrl: string;
  navLinks: NavLinkItem[];
  footerLinks: NavLinkItem[];
};
type FaqItem = { q: string; a: string };
type SectionsConfig = {
  showHero: boolean;
  showStats: boolean;
  showAchievements: boolean;
  showHighlights: boolean;
  showServices: boolean;
  showBlogs: boolean;
  showVideos: boolean;
  showAppShowcase: boolean;
  showFaqs: boolean;
};
type AboutConfig = {
  headline: string;
  description: string;
  gstin: string;
  address: string;
  email: string;
  phone: string;
};

const ICON_OPTIONS = [
  { value: 'stethoscope', label: 'Health / Medical' },
  { value: 'clapperboard', label: 'Auditions / Casting' },
  { value: 'help', label: 'Daily Quiz' },
  { value: 'image', label: 'Greeting Studio' },
  { value: 'gift', label: 'Rewards / Wallet' },
  { value: 'badge', label: 'Subscriptions / Plus' },
  { value: 'award', label: 'Community / Videos' },
  { value: 'sun', label: 'Rasi Phal / Panchang' },
  { value: 'sparkles', label: 'Featured / General' },
];

const DEFAULT_SERVICES: ServiceItem[] = [
  {
    icon: 'stethoscope',
    badge: 'Health & Care',
    title: 'Medical & Doctor Consultancy',
    desc: 'Read verified Ama Sarira health guides, body parts & disease awareness for free; subscribed members get direct doctor consultancy in the app.',
  },
  {
    icon: 'clapperboard',
    badge: 'Casting',
    title: 'Acting Auditions',
    desc: 'Browse verified film and stage calls across Odisha and submit applications directly in the app with live status tracking.',
  },
  {
    icon: 'help',
    badge: 'Free Daily',
    title: 'Daily Quiz & Leaderboard',
    desc: '100% free daily trivia quiz on Odisha cinema, Jatra, and culture with points and live community leaderboard rankings.',
  },
  {
    icon: 'image',
    badge: 'Festival Studio',
    title: 'Greeting Card Studio',
    desc: 'Personalize and share Rath Yatra and Odisha festival posters published directly from our official studio.',
  },
  {
    icon: 'gift',
    badge: 'Puraskara',
    title: 'Rewards Wallet, Streak & Refer',
    desc: 'Earn daily login streak points, unlock Puraskara rewards, and invite friends with your personal referral code.',
  },
  {
    icon: 'sun',
    badge: 'Astrology',
    title: 'Daily Rasi Phal & Panchang',
    desc: 'Daily Odia, English & Hindi horoscope across all 12 Rasi signs alongside Bhubaneswar sunrise, sunset, and Panchang timings.',
  },
];

const DEFAULT_FAQS: FaqItem[] = [
  {
    q: 'How do I apply for acting auditions on Aditya Media?',
    a: 'Download the Aditya Media Android app, sign in with your WhatsApp number, open Acting Calls, and submit the Audition Application form. You immediately receive a unique Audition Serial Number on screen and by email.',
  },
  {
    q: 'How do I track my audition application status?',
    a: 'Open Acting Calls -> My Applications inside the Aditya Media app to view your Audition Pass Card, Serial Number, and real-time review status from the casting team.',
  },
  {
    q: 'Is Dainika Quiz free for all users?',
    a: 'Yes, Dainika Quiz and the daily leaderboard are 100% free for all users, with Puraskara streak rewards and category-wise questions.',
  },
  {
    q: 'What is Ama Sarira Medical & Doctor Consultancy?',
    a: 'Ama Sarira provides verified Odia-language body parts guides, preventive health tips, and disease awareness for free, along with direct doctor consultancy inside the app.',
  },
  {
    q: 'Where can I watch Aditya Media songs, comedy, and Jatra videos?',
    a: 'Visit the Media page on adityamedia.in or open the Community tab in the Android app to watch official Sambalpuri songs, Odia comedy episodes, Jatra stage highlights, and studio releases category-wise.',
  },
  {
    q: 'Does Aditya Media support Odia, English, and Hindi?',
    a: 'Yes. Both the website and the Android app let you switch seamlessly between Odia (ଓଡ଼ିଆ), English, and Hindi (हिन्दी), including daily Rasi Phal and local news.',
  },
  {
    q: 'How do I check upcoming Jatra and community events?',
    a: 'Open Our Events in the Aditya Media app or website to see upcoming Jatra shows, district cultural programs, and special Aditya Media events with dates and venues.',
  },
  {
    q: 'How is my personal data protected and can I delete my account?',
    a: 'Aditya Media complies with India’s DPDP Act, 2023. All traffic is encrypted via HTTPS, we never sell personal data, and you can delete your account and data anytime from Profile -> Account Deletion in the app.',
  },
];

const DEFAULT_SECTIONS: SectionsConfig = {
  showHero: true,
  showStats: true,
  showAchievements: true,
  showHighlights: true,
  showServices: true,
  showBlogs: true,
  showVideos: true,
  showAppShowcase: true,
  showFaqs: true,
};

const DEFAULT_STATS: StatItem[] = [
  { value: '30', label: 'Odisha Districts Covered' },
  { value: '50K+', label: 'Active Community Readers' },
  { value: '500+', label: 'Auditions & Casting Calls' },
  { value: '3 Languages', label: 'Odia · English · Hindi' },
];

const DEFAULT_LINKS: LinksConfig = {
  appDownloadUrl:
    'https://play.google.com/store/apps/details?id=com.logisaar.adityamedia.aditya_media',
  youtube: 'https://youtube.com/@ss17523',
  instagram: '',
  facebook: '',
  whatsapp: '',
  heroSecondaryLabel: 'Explore Media',
  heroSecondaryUrl: '/media',
  navLinks: [
    { label: 'Home', href: '/' },
    { label: 'Services', href: '/services' },
    { label: 'Media', href: '/media' },
    { label: 'Blog', href: '/blog' },
    { label: 'About & App', href: '/about' },
    { label: 'Terms', href: '/terms' },
  ],
  footerLinks: [
    { label: 'About Aditya Media', href: '/about' },
    { label: 'Acting Auditions & Calls', href: '/about#download' },
    { label: 'Privacy Policy (DPDP)', href: '/privacy' },
    { label: 'Terms & Conditions', href: '/terms' },
  ],
};

const DEFAULT_ABOUT: AboutConfig = {
  headline: "Odisha's Regional News, Acting Auditions & Cultural Hub",
  description:
    "Aditya Media brings together hyper-local news in Odia, English, and Hindi, open acting auditions, community updates, Ama Sarira health guides, Odisha's 30-district village PIN directory, and daily Vedic Panchang & Rasi Phal.",
  gstin: '21AANCR5316E1ZN',
  address: 'Aditya Media, Bhubaneswar, Khordha, Odisha — 751001',
  email: 'adityaentertainment.media@gmail.com',
  phone: '+91 80186 40398',
};

function parseBanners(raw: unknown): BannerSlide[] {
  if (!Array.isArray(raw)) return [];
  const out: BannerSlide[] = [];
  for (const item of raw) {
    if (typeof item === 'string' && item.trim()) {
      out.push({ image: item.trim(), link: '' });
    } else if (
      item &&
      typeof item === 'object' &&
      typeof (item as { image?: unknown }).image === 'string'
    ) {
      const img = (item as { image: string }).image.trim();
      const lnk =
        typeof (item as { link?: unknown }).link === 'string'
          ? (item as { link: string }).link.trim()
          : '';
      if (img) out.push({ image: img, link: lnk });
    }
  }
  return out;
}

function WebsiteCmsInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawTab = searchParams.get('tab');
  const activeTab: TabKey =
    rawTab === 'images' ||
    rawTab === 'achievements' ||
    rawTab === 'services' ||
    rawTab === 'videos' ||
    rawTab === 'branches' ||
    rawTab === 'links' ||
    rawTab === 'content'
      ? rawTab
      : 'hero';

  const [loading, setLoading] = useState(true);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [pageImages, setPageImages] = useState<PageImages>({});
  const [branches, setBranches] = useState<MediaBranch[]>(initialBranches);
  const [saving, setSaving] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ k: 'ok' | 'error'; t: string } | null>(null);

  // Hero & Sections state
  const [desktopBanners, setDesktopBanners] = useState<BannerSlide[]>([]);
  const [mobileBanners, setMobileBanners] = useState<BannerSlide[]>([]);
  const [heroTitle, setHeroTitle] = useState('');
  const [heroSubtitle, setHeroSubtitle] = useState('');
  const [sections, setSections] = useState<SectionsConfig>(DEFAULT_SECTIONS);
  const [stats, setStats] = useState<StatItem[]>(DEFAULT_STATS);

  // Achievements state
  const [achievements, setAchievements] = useState<AchievementItem[]>([]);

  // Services state
  const [services, setServices] = useState<ServiceItem[]>(DEFAULT_SERVICES);

  // Featured Videos state
  const [videos, setVideos] = useState<FeaturedVideoItem[]>([]);
  const [logoUrl, setLogoUrl] = useState('');

  // Links & Navigation state
  const [links, setLinks] = useState<LinksConfig>(DEFAULT_LINKS);

  // About & FAQs state
  const [about, setAbout] = useState<AboutConfig>(DEFAULT_ABOUT);
  const [faqs, setFaqs] = useState<FaqItem[]>(DEFAULT_FAQS);
  const [pageCopy, setPageCopy] = useState({
    heroKicker: 'Aditya Media · Odisha',
    heroAccent: 'Made for you.',
    servicesBadge: 'Aditya Media Ecosystem',
    servicesTitle: 'All Platform Services',
    servicesSubtitle:
      'Every feature of the Aditya Media Android application in one place — from Medical Consultancy and Acting Auditions to daily quizzes, Rasi Phal, and Puraskara rewards.',
    mediaBadge: 'Aditya Media · Quality and Creativity',
    mediaTitle: 'Media',
    mediaSubtitle:
      'Explore all official Aditya Media videos, Sambalpuri music, comedy episodes, Jatra stage highlights, and community uploads organized category-wise.',
    blogBadge: 'Aditya Media Editorial',
    blogTitle: 'Blog',
    blogSubtitle: 'Stories and updates from Aditya Media.',
  });

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const s = await api<Record<string, unknown>>('admin/settings');
        if (!mounted) return;
        const savedImages = s['website.pageImages'];
        if (Array.isArray(s['website.mediaBranches'])) {
          setBranches(s['website.mediaBranches'] as MediaBranch[]);
        }
        if (savedImages && typeof savedImages === 'object' && !Array.isArray(savedImages)) {
          setPageImages(savedImages as PageImages);
        }
        setSettingsLoaded(true);
        setDesktopBanners(parseBanners(s['website.heroDesktopImages']));
        setMobileBanners(parseBanners(s['website.heroMobileImages']));
        if (typeof s['website.heroTitle'] === 'string') setHeroTitle(s['website.heroTitle']);
        if (typeof s['website.heroSubtitle'] === 'string') {
          setHeroSubtitle(s['website.heroSubtitle']);
        }
        if (s['website.sections'] && typeof s['website.sections'] === 'object') {
          setSections({
            ...DEFAULT_SECTIONS,
            ...(s['website.sections'] as Partial<SectionsConfig>),
          });
        }
        if (Array.isArray(s['website.stats']) && s['website.stats'].length > 0) {
          setStats(s['website.stats'] as StatItem[]);
        }
        if (Array.isArray(s['website.achievements'])) {
          setAchievements(s['website.achievements'] as AchievementItem[]);
        }
        if (Array.isArray(s['website.services']) && s['website.services'].length > 0) {
          setServices(s['website.services'] as ServiceItem[]);
        }
        if (typeof s['website.logoUrl'] === 'string') {
          setLogoUrl(s['website.logoUrl']);
        }
        if (Array.isArray(s['website.featuredVideos'])) {
          setVideos(
            (s['website.featuredVideos'] as Partial<FeaturedVideoItem>[]).map((v) => ({
              title: v.title ?? '',
              category: v.category ?? 'Entertainment',
              meta: v.meta ?? '',
              url: v.url ?? '',
              thumb: v.thumb ?? '',
            })),
          );
        }
        if (s['website.links'] && typeof s['website.links'] === 'object') {
          const rawL = s['website.links'] as Partial<LinksConfig>;
          setLinks({
            ...DEFAULT_LINKS,
            ...rawL,
            navLinks:
              Array.isArray(rawL.navLinks) && rawL.navLinks.length > 0
                ? rawL.navLinks
                : DEFAULT_LINKS.navLinks,
            footerLinks:
              Array.isArray(rawL.footerLinks) && rawL.footerLinks.length > 0
                ? rawL.footerLinks
                : DEFAULT_LINKS.footerLinks,
          });
        }
        if (s['website.about'] && typeof s['website.about'] === 'object') {
          setAbout({ ...DEFAULT_ABOUT, ...(s['website.about'] as Partial<AboutConfig>) });
        }
        if (s['website.pageCopy'] && typeof s['website.pageCopy'] === 'object') {
          setPageCopy((prev) => ({
            ...prev,
            ...(s['website.pageCopy'] as Partial<typeof prev>),
          }));
        }
        if (Array.isArray(s['website.faqs']) && s['website.faqs'].length > 0) {
          setFaqs(s['website.faqs'] as FaqItem[]);
        }
      } catch (e) {
        if (mounted) setNotice({ k: 'error', t: (e as Error).message });
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  function switchTab(next: string) {
    router.replace(`/website?tab=${next}`);
  }

  async function saveKey(key: string, value: unknown, successMsg: string) {
    setSaving(key);
    setNotice(null);
    try {
      await api(`admin/settings/${encodeURIComponent(key)}`, {
        method: 'PUT',
        body: JSON.stringify({ value }),
      });
      setNotice({ k: 'ok', t: successMsg });
    } catch (e) {
      setNotice({ k: 'error', t: (e as Error).message });
    } finally {
      setSaving(null);
    }
  }

  function moveItem<T>(list: T[], idx: number, dir: -1 | 1): T[] {
    const next = [...list];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return next;
    [next[idx], next[target]] = [next[target], next[idx]];
    return next;
  }

  return (
    <>
      <PageHeader
        title="Website Management (adityamedia.in)"
        sub="Fully control every section of the public website — Hero sliders, Services, Blogs, Video Gallery, About & FAQs — live from one place."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/articles?kind=blog" className={engBtnGhost}>
              <FileText size={15} />
              Manage Website Blogs
            </Link>
            <a
              href="https://adityamedia.in"
              target="_blank"
              rel="noreferrer"
              className={engBtnPrimary}
            >
              <ExternalLink size={15} />
              View Live Website
            </a>
          </div>
        }
      />

      {notice && (
        <div className="mb-4">
          <Notice kind={notice.k}>{notice.t}</Notice>
        </div>
      )}

      <Tabs
        tabs={[
          { key: 'hero', label: 'Hero & Sections' },
          { key: 'images', label: 'Page Images' },
          { key: 'achievements', label: `Achievements (${achievements.length})` },
          { key: 'services', label: `Services (${services.length})` },
          { key: 'videos', label: `Media (${videos.length})` },
          { key: 'branches', label: `Media Branches (${branches.length})` },
          { key: 'links', label: 'Links & Nav' },
          { key: 'content', label: `About & FAQs (${faqs.length})` },
        ]}
        active={activeTab}
        onChange={switchTab}
      />

      {loading ? (
        <Card className="p-8 text-center text-sm text-muted">Loading website configuration…</Card>
      ) : activeTab === 'branches' ? (
        <MediaBranches branches={branches} setBranches={setBranches} canSave={settingsLoaded}
          saving={saving === 'website.mediaBranches'}
          onSave={() => saveKey('website.mediaBranches', branches, 'Saved media branches and posts.')} />
      ) : activeTab === 'images' ? (
        <WebsitePageImages
          images={pageImages}
          onChange={setPageImages}
          canSave={settingsLoaded}
          saving={saving === 'website.pageImages'}
          onSave={() => saveKey('website.pageImages', pageImages, 'Published website page images.')}
        />
      ) : activeTab === 'hero' ? (
        <div className="space-y-6">
          {/* Section Visibility Toggles */}
          <Card className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <Globe size={16} className="text-amber" />
                  Homepage Section Visibility
                </h2>
                <p className="mt-0.5 text-xs text-muted">
                  Turn any website section On or Off instantly without code changes.
                </p>
              </div>
              <button
                type="button"
                disabled={saving === 'website.sections'}
                onClick={() =>
                  saveKey('website.sections', sections, 'Saved website section visibility.')
                }
                className={engBtnPrimary}
              >
                <Save size={14} />
                {saving === 'website.sections' ? 'Saving…' : 'Save Visibility'}
              </button>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {(
                [
                  ['showHero', 'Hero Banner Slider'],
                  ['showStats', 'Impact Stats Bar'],
                  ['showAchievements', 'Achievements Gallery'],
                  ['showHighlights', 'Health & Audition Split'],
                  ['showServices', 'Services Bento Grid'],
                  ['showBlogs', 'Latest Blogs (4-5)'],
                  ['showVideos', 'Media Showcase'],
                  ['showAppShowcase', 'Android App Mockup'],
                  ['showFaqs', 'FAQ Section'],
                ] as const
              ).map(([k, label]) => (
                <label
                  key={k}
                  className="flex cursor-pointer items-center justify-between rounded-lg border border-line bg-subtle/40 px-3.5 py-2.5 text-xs font-medium text-ink"
                >
                  <span>{label}</span>
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-amber-500"
                    checked={sections[k]}
                    onChange={(e) =>
                      setSections((prev) => ({ ...prev, [k]: e.target.checked }))
                    }
                  />
                </label>
              ))}
            </div>
          </Card>

          {/* Hero Headline & Subtitle */}
          <Card className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-ink">Hero Headline &amp; Subtitle</h2>
                <p className="mt-0.5 text-xs text-muted">
                  Leave empty to use default bilingual Odia/English/Hindi text.
                </p>
              </div>
              <button
                type="button"
                disabled={saving === 'heroText'}
                onClick={async () => {
                  setSaving('heroText');
                  setNotice(null);
                  try {
                    await Promise.all([
                      api('admin/settings/website.heroTitle', {
                        method: 'PUT',
                        body: JSON.stringify({ value: heroTitle }),
                      }),
                      api('admin/settings/website.heroSubtitle', {
                        method: 'PUT',
                        body: JSON.stringify({ value: heroSubtitle }),
                      }),
                      api('admin/settings/website.pageCopy', {
                        method: 'PUT',
                        body: JSON.stringify({ value: pageCopy }),
                      }),
                    ]);
                    setNotice({ k: 'ok', t: 'Saved Website Hero text.' });
                  } catch (e) {
                    setNotice({ k: 'error', t: (e as Error).message });
                  } finally {
                    setSaving(null);
                  }
                }}
                className={engBtnPrimary}
              >
                <Save size={14} />
                {saving === 'heroText' ? 'Saving…' : 'Save Hero Text'}
              </button>
            </div>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <Field label="Hero Top Tag (Kicker)">
                <input
                  className={engInput}
                  placeholder="Aditya Media · Odisha"
                  value={pageCopy.heroKicker}
                  onChange={(e) => setPageCopy({ ...pageCopy, heroKicker: e.target.value })}
                />
              </Field>
              <Field label="Hero Main Headline">
                <input
                  className={engInput}
                  placeholder="Stories from Odisha."
                  value={heroTitle}
                  onChange={(e) => setHeroTitle(e.target.value)}
                />
              </Field>
              <Field label="Hero Highlighted Accent Line">
                <input
                  className={engInput}
                  placeholder="Made for you."
                  value={pageCopy.heroAccent}
                  onChange={(e) => setPageCopy({ ...pageCopy, heroAccent: e.target.value })}
                />
              </Field>
              <Field label="Hero Subtitle">
                <input
                  className={engInput}
                  placeholder="Watch Odia entertainment, follow local news..."
                  value={heroSubtitle}
                  onChange={(e) => setHeroSubtitle(e.target.value)}
                />
              </Field>
            </div>
          </Card>

          {/* Impact Stats Bar Editor */}
          <Card className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-ink">Impact Stats Bar</h2>
                <p className="mt-0.5 text-xs text-muted">
                  Key numbers displayed right below the Hero banner (e.g. 30 Districts, 50K+ Readers).
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStats([...stats, { value: '', label: '' }])}
                  className={engBtnGhost}
                >
                  <Plus size={14} /> Add Stat
                </button>
                <button
                  type="button"
                  disabled={saving === 'website.stats'}
                  onClick={() => saveKey('website.stats', stats, 'Saved Impact Stats.')}
                  className={engBtnPrimary}
                >
                  <Save size={14} />
                  {saving === 'website.stats' ? 'Saving…' : 'Save Stats'}
                </button>
              </div>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {stats.map((st, idx) => (
                <div key={idx} className="rounded-lg border border-line bg-subtle/30 p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-muted">Stat #{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() => setStats(stats.filter((_, i) => i !== idx))}
                      className="text-danger hover:opacity-80"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                  <input
                    className={engInput}
                    placeholder="50K+"
                    value={st.value}
                    onChange={(e) =>
                      setStats(
                        stats.map((s, i) => (i === idx ? { ...s, value: e.target.value } : s)),
                      )
                    }
                  />
                  <input
                    className={engInput}
                    placeholder="Active Readers"
                    value={st.label}
                    onChange={(e) =>
                      setStats(
                        stats.map((s, i) => (i === idx ? { ...s, label: e.target.value } : s)),
                      )
                    }
                  />
                </div>
              ))}
            </div>
          </Card>

          {/* Desktop & Mobile Hero Sliders */}
          <div className="grid gap-6 lg:grid-cols-2">
            {(
              [
                {
                  key: 'website.heroDesktopImages',
                  title: 'Desktop Hero Banners',
                  ratio: 'Recommended ratio: 8:3 widescreen (1600×600px)',
                  list: desktopBanners,
                  setList: setDesktopBanners,
                },
                {
                  key: 'website.heroMobileImages',
                  title: 'Mobile Hero Banners',
                  ratio: 'Recommended ratio: 4:3 card (800×600px)',
                  list: mobileBanners,
                  setList: setMobileBanners,
                },
              ] as const
            ).map((block) => (
              <Card key={block.key} className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-ink">
                      {block.title} ({block.list.length})
                    </h3>
                    <p className="text-xs text-muted">{block.ratio}</p>
                  </div>
                  <button
                    type="button"
                    disabled={saving === block.key}
                    onClick={() =>
                      saveKey(
                        block.key,
                        block.list.map((b) =>
                          b.link.trim() ? { image: b.image, link: b.link.trim() } : b.image,
                        ),
                        `Saved ${block.title}.`,
                      )
                    }
                    className={engBtnPrimary}
                  >
                    <Save size={14} />
                    {saving === block.key ? 'Saving…' : 'Save'}
                  </button>
                </div>

                <div className="mt-4 space-y-3">
                  {block.list.map((slide, idx) => (
                    <div
                      key={`${slide.image}-${idx}`}
                      className="rounded-lg border border-line bg-subtle/30 p-3"
                    >
                      <div className="flex items-center gap-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={imagePreviewUrl(slide.image)}
                          alt={`Banner ${idx + 1}`}
                          className="h-14 w-24 shrink-0 rounded object-cover ring-1 ring-line"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-ink">Banner #{idx + 1}</p>
                          <p className="truncate text-[11px] text-muted">{slide.image}</p>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => block.setList(moveItem(block.list, idx, -1))}
                            className="rounded border border-line bg-surface p-1 text-muted hover:text-ink"
                            title="Move up"
                          >
                            <ArrowUp size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => block.setList(moveItem(block.list, idx, 1))}
                            className="rounded border border-line bg-surface p-1 text-muted hover:text-ink"
                            title="Move down"
                          >
                            <ArrowDown size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              block.setList(block.list.filter((_, i) => i !== idx))
                            }
                            className="rounded border border-line bg-surface p-1 text-danger hover:bg-danger-50"
                            title="Remove"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                      <input
                        className={`${engInput} mt-2 text-xs`}
                        placeholder="Custom click link (optional, e.g. /services or https://...)"
                        value={slide.link}
                        onChange={(e) =>
                          block.setList(
                            block.list.map((item, i) =>
                              i === idx ? { ...item, link: e.target.value } : item,
                            ),
                          )
                        }
                      />
                    </div>
                  ))}

                  <ImagePicker
                    ratioHint={block.ratio}
                    onChoose={(img) =>
                      block.setList([...block.list, { image: img.cdnUrl, link: '' }])
                    }
                    onClear={() => {}}
                  />
                </div>
              </Card>
            ))}
          </div>
        </div>
      ) : activeTab === 'achievements' ? (
        <Card className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
                <Trophy size={16} className="text-amber" />
                Website Achievements &amp; Awards Gallery
              </h2>
              <p className="mt-0.5 text-xs text-muted">
                Upload award photos, milestones, and recognition cards shown in the Achievements section on the website (recommended photo ratio: 4:3 or 16:9).
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setAchievements([
                    ...achievements,
                    { title: '', subtitle: '', year: String(new Date().getFullYear()), image: '', link: '' },
                  ])
                }
                className={engBtnGhost}
              >
                <Plus size={14} /> Add Achievement
              </button>
              <button
                type="button"
                disabled={saving === 'website.achievements'}
                onClick={() =>
                  saveKey(
                    'website.achievements',
                    achievements,
                    'Saved Website Achievements Gallery.',
                  )
                }
                className={engBtnPrimary}
              >
                <Save size={14} />
                {saving === 'website.achievements' ? 'Saving…' : 'Save Achievements'}
              </button>
            </div>
          </div>

          <div className="mt-4 space-y-4">
            {achievements.length === 0 && (
              <p className="rounded-lg border border-dashed border-line p-8 text-center text-xs text-muted">
                No achievement photos uploaded yet. Click &quot;Add Achievement&quot; to upload award photos, stage honors, or press milestones.
              </p>
            )}
            {achievements.map((ach, idx) => (
              <div
                key={idx}
                className="rounded-lg border border-line bg-subtle/30 p-4"
              >
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-semibold text-ink">
                    Achievement #{idx + 1}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setAchievements(moveItem(achievements, idx, -1))}
                      className="rounded border border-line bg-surface p-1 text-muted hover:text-ink"
                    >
                      <ArrowUp size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setAchievements(moveItem(achievements, idx, 1))}
                      className="rounded border border-line bg-surface p-1 text-muted hover:text-ink"
                    >
                      <ArrowDown size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setAchievements(achievements.filter((_, i) => i !== idx))
                      }
                      className="rounded border border-line bg-surface p-1 text-danger hover:bg-danger-50"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>

                <div className="grid gap-4 md:grid-cols-12">
                  <div className="md:col-span-4">
                    {ach.image ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={imagePreviewUrl(ach.image)}
                        alt={ach.title || `Achievement ${idx + 1}`}
                        className="mb-2 aspect-[4/3] w-full rounded-lg object-cover ring-1 ring-line"
                      />
                    ) : (
                      <div className="mb-2 flex aspect-[4/3] w-full items-center justify-center rounded-lg border border-dashed border-line bg-surface text-xs text-muted">
                        4:3 Achievement Photo
                      </div>
                    )}
                    <ImagePicker
                      value={ach.image}
                      ratioHint="4:3 or 16:9 photo"
                      onChoose={(img) =>
                        setAchievements(
                          achievements.map((item, i) =>
                            i === idx ? { ...item, image: img.cdnUrl } : item,
                          ),
                        )
                      }
                      onClear={() =>
                        setAchievements(
                          achievements.map((item, i) =>
                            i === idx ? { ...item, image: '' } : item,
                          ),
                        )
                      }
                    />
                  </div>
                  <div className="space-y-3 md:col-span-8">
                    <div className="grid gap-3 sm:grid-cols-3">
                      <div className="sm:col-span-2">
                        <Field label="Achievement / Award Title">
                          <input
                            className={engInput}
                            value={ach.title}
                            onChange={(e) =>
                              setAchievements(
                                achievements.map((item, i) =>
                                  i === idx ? { ...item, title: e.target.value } : item,
                                ),
                              )
                            }
                            placeholder="e.g. Odisha Cultural Media Excellence Award"
                          />
                        </Field>
                      </div>
                      <Field label="Year / Badge">
                        <input
                          className={engInput}
                          value={ach.year}
                          onChange={(e) =>
                            setAchievements(
                              achievements.map((item, i) =>
                                i === idx ? { ...item, year: e.target.value } : item,
                              ),
                            )
                          }
                          placeholder="2026"
                        />
                      </Field>
                    </div>
                    <Field label="Short Description">
                      <textarea
                        rows={2}
                        className={engInput}
                        value={ach.subtitle}
                        onChange={(e) =>
                          setAchievements(
                            achievements.map((item, i) =>
                              i === idx ? { ...item, subtitle: e.target.value } : item,
                            ),
                          )
                        }
                        placeholder="Recognized for promoting Odia cinema, Jatra talent, and regional journalism…"
                      />
                    </Field>
                    <Field label="Optional Link">
                      <input
                        className={engInput}
                        value={ach.link}
                        onChange={(e) =>
                          setAchievements(
                            achievements.map((item, i) =>
                              i === idx ? { ...item, link: e.target.value } : item,
                            ),
                          )
                        }
                        placeholder="https://... or /blog"
                      />
                    </Field>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      ) : activeTab === 'services' ? (
        <Card className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
                <LayoutGrid size={16} className="text-amber" />
                Website Services Manager (/services)
              </h2>
              <p className="mt-0.5 text-xs text-muted">
                Add, edit, reorder, or remove any service card shown on the website.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setServices([
                    ...services,
                    { title: '', badge: 'Featured', desc: '', icon: 'sparkles' },
                  ])
                }
                className={engBtnGhost}
              >
                <Plus size={14} /> Add Service
              </button>
              <button
                type="button"
                disabled={saving === 'website.services'}
                onClick={() =>
                  saveKey('website.services', services, 'Saved Website Services.')
                }
                className={engBtnPrimary}
              >
                <Save size={14} />
                {saving === 'website.services' ? 'Saving…' : 'Save Services'}
              </button>
            </div>
          </div>

          <div className="mt-4 space-y-4">
            {services.map((svc, idx) => (
              <div
                key={idx}
                className="rounded-lg border border-line bg-subtle/30 p-4"
              >
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-semibold text-ink">Service #{idx + 1}</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setServices(moveItem(services, idx, -1))}
                      className="rounded border border-line bg-surface p-1 text-muted hover:text-ink"
                    >
                      <ArrowUp size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setServices(moveItem(services, idx, 1))}
                      className="rounded border border-line bg-surface p-1 text-muted hover:text-ink"
                    >
                      <ArrowDown size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setServices(services.filter((_, i) => i !== idx))}
                      className="rounded border border-line bg-surface p-1 text-danger hover:bg-danger-50"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
                <div className="grid gap-3 md:grid-cols-3">
                  <Field label="Service Title">
                    <input
                      className={engInput}
                      value={svc.title}
                      onChange={(e) =>
                        setServices(
                          services.map((s, i) =>
                            i === idx ? { ...s, title: e.target.value } : s,
                          ),
                        )
                      }
                      placeholder="e.g. Acting Auditions"
                    />
                  </Field>
                  <Field label="Badge Label">
                    <input
                      className={engInput}
                      value={svc.badge}
                      onChange={(e) =>
                        setServices(
                          services.map((s, i) =>
                            i === idx ? { ...s, badge: e.target.value } : s,
                          ),
                        )
                      }
                      placeholder="e.g. Casting"
                    />
                  </Field>
                  <Field label="Icon">
                    <select
                      className={engInput}
                      value={svc.icon}
                      onChange={(e) =>
                        setServices(
                          services.map((s, i) =>
                            i === idx ? { ...s, icon: e.target.value } : s,
                          ),
                        )
                      }
                    >
                      {ICON_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>
                <div className="mt-3">
                  <Field label="Description">
                    <textarea
                      rows={2}
                      className={engInput}
                      value={svc.desc}
                      onChange={(e) =>
                        setServices(
                          services.map((s, i) =>
                            i === idx ? { ...s, desc: e.target.value } : s,
                          ),
                        )
                      }
                      placeholder="Short clear description of this service…"
                    />
                  </Field>
                </div>
              </div>
            ))}
          </div>
        </Card>
      ) : activeTab === 'videos' ? (
        <div className="space-y-6">
          <Card className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-ink">Website Brand Logo</h2>
                <p className="mt-0.5 text-xs text-muted">
                  Change the main Aditya Media logo shown in the Website Navbar, Footer, About page, and Android phone preview. Leave empty to use the default logo.
                </p>
              </div>
              <div className="flex items-center gap-2">
                {logoUrl && (
                  <button
                    type="button"
                    disabled={saving === 'website.logoUrl'}
                    onClick={() => {
                      setLogoUrl('');
                      void saveKey('website.logoUrl', '', 'Reset Website Logo to default.');
                    }}
                    className={engBtnGhost}
                  >
                    Reset Default
                  </button>
                )}
                <button
                  type="button"
                  disabled={saving === 'website.logoUrl'}
                  onClick={() =>
                    saveKey('website.logoUrl', logoUrl, 'Saved Website Brand Logo.')
                  }
                  className={engBtnPrimary}
                >
                  <Save size={14} />
                  {saving === 'website.logoUrl' ? 'Saving…' : 'Save Logo'}
                </button>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-5">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border border-line bg-subtle">
                {logoUrl ? (
                  <img
                    src={imagePreviewUrl(logoUrl)}
                    alt="Website Logo"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="text-[11px] font-semibold text-muted">Default</span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <ImagePicker
                  value={logoUrl || null}
                  ratioHint="Recommended: 1:1 square (512×512 px PNG/JPEG)"
                  onChoose={(img) => {
                    setLogoUrl(img.cdnUrl);
                    void saveKey('website.logoUrl', img.cdnUrl, 'Updated Website Brand Logo.');
                  }}
                  onClear={() => {
                    setLogoUrl('');
                    void saveKey('website.logoUrl', '', 'Reset Website Logo to default.');
                  }}
                />
              </div>
            </div>
          </Card>

        <Card className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
                <Video size={16} className="text-amber" />
                Website Media Showcase
              </h2>
              <p className="mt-0.5 text-xs text-muted">
                Curate official Media / YouTube releases shown on the Website Home &amp; Media page. Direct uploaded MP4 videos are also synced automatically from{' '}
                <Link href="/shorts" className="font-semibold text-amber-text hover:underline">
                  Community Videos
                </Link>
                .
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setVideos([
                    ...videos,
                    { title: '', category: 'Entertainment', meta: '', url: '', thumb: '' },
                  ])
                }
                className={engBtnGhost}
              >
                <Plus size={14} /> Add Video
              </button>
              <button
                type="button"
                disabled={saving === 'website.featuredVideos'}
                onClick={() =>
                  saveKey(
                    'website.featuredVideos',
                    videos,
                    'Saved Website Featured Videos.',
                  )
                }
                className={engBtnPrimary}
              >
                <Save size={14} />
                {saving === 'website.featuredVideos' ? 'Saving…' : 'Save Videos'}
              </button>
            </div>
          </div>

          <div className="mt-4 space-y-4">
            {videos.length === 0 && (
              <p className="rounded-lg border border-dashed border-line p-6 text-center text-xs text-muted">
                No custom featured videos yet — the website currently shows default studio videos + your uploaded Community Videos. Click &quot;Add Video&quot; to customize.
              </p>
            )}
            {videos.map((v, idx) => (
              <div
                key={idx}
                className="rounded-lg border border-line bg-subtle/30 p-4"
              >
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-semibold text-ink">Video #{idx + 1}</span>
                  <button
                    type="button"
                    onClick={() => setVideos(videos.filter((_, i) => i !== idx))}
                    className="rounded border border-line bg-surface p-1 text-danger hover:bg-danger-50"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  <Field label="Video Title">
                    <input
                      className={engInput}
                      value={v.title}
                      onChange={(e) =>
                        setVideos(
                          videos.map((item, i) =>
                            i === idx ? { ...item, title: e.target.value } : item,
                          ),
                        )
                      }
                      placeholder="e.g. Official Acting Audition Promo"
                    />
                  </Field>
                  <Field label="Category (for category-wise Media page)">
                    <input
                      className={engInput}
                      list="media-category-presets"
                      value={v.category}
                      onChange={(e) =>
                        setVideos(
                          videos.map((item, i) =>
                            i === idx ? { ...item, category: e.target.value } : item,
                          ),
                        )
                      }
                      placeholder="e.g. Music, Comedy & Entertainment, Jatra, Auditions"
                    />
                  </Field>
                  <Field label="Meta / Duration / Artist">
                    <input
                      className={engInput}
                      value={v.meta}
                      onChange={(e) =>
                        setVideos(
                          videos.map((item, i) =>
                            i === idx ? { ...item, meta: e.target.value } : item,
                          ),
                        )
                      }
                      placeholder="e.g. Aditya Entertainment · Official"
                    />
                  </Field>
                  <Field label="Video / YouTube URL">
                    <input
                      className={engInput}
                      value={v.url}
                      onChange={(e) =>
                        setVideos(
                          videos.map((item, i) =>
                            i === idx ? { ...item, url: e.target.value } : item,
                          ),
                        )
                      }
                      placeholder="https://www.youtube.com/watch?v=... or /videos"
                    />
                  </Field>
                  <Field label="Thumbnail Image (16:9 recommended)">
                    <div className="flex items-center gap-2">
                      <input
                        className={engInput}
                        value={v.thumb}
                        onChange={(e) =>
                          setVideos(
                            videos.map((item, i) =>
                              i === idx ? { ...item, thumb: e.target.value } : item,
                            ),
                          )
                        }
                        placeholder="/media/... or https://..."
                      />
                      <ImagePicker
                        value={v.thumb}
                        ratioHint="16:9 widescreen"
                        onChoose={(img) =>
                          setVideos(
                            videos.map((item, i) =>
                              i === idx ? { ...item, thumb: img.cdnUrl } : item,
                            ),
                          )
                        }
                        onClear={() =>
                          setVideos(
                            videos.map((item, i) =>
                              i === idx ? { ...item, thumb: '' } : item,
                            ),
                          )
                        }
                      />
                    </div>
                  </Field>
                </div>
              </div>
            ))}
          </div>
          <datalist id="media-category-presets">
            <option value="Music" />
            <option value="Comedy & Entertainment" />
            <option value="Jatra & Stage" />
            <option value="Auditions" />
            <option value="Interviews" />
            <option value="Events" />
          </datalist>
        </Card>
        </div>
      ) : activeTab === 'links' ? (
        <div className="space-y-6">
          <Card className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <Link2 size={16} className="text-amber" />
                  Dynamic Website Links, CTAs &amp; Social URLs
                </h2>
                <p className="mt-0.5 text-xs text-muted">
                  Control every single link on adityamedia.in — Play Store app URL, Hero buttons, Social links, Navbar, and Footer links.
                </p>
              </div>
              <button
                type="button"
                disabled={saving === 'website.links'}
                onClick={() =>
                  saveKey('website.links', links, 'Saved all Website Links & Navigation.')
                }
                className={engBtnPrimary}
              >
                <Save size={14} />
                {saving === 'website.links' ? 'Saving…' : 'Save All Links'}
              </button>
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div className="md:col-span-2">
                <Field label="Android App / Play Store Download URL">
                  <input
                    className={engInput}
                    value={links.appDownloadUrl}
                    onChange={(e) => setLinks({ ...links, appDownloadUrl: e.target.value })}
                    placeholder="https://play.google.com/store/apps/details?id=..."
                  />
                </Field>
              </div>
              <Field label="Hero Secondary Button Label">
                <input
                  className={engInput}
                  value={links.heroSecondaryLabel}
                  onChange={(e) => setLinks({ ...links, heroSecondaryLabel: e.target.value })}
                  placeholder="Explore Media"
                />
              </Field>
              <Field label="Hero Secondary Button Link">
                <input
                  className={engInput}
                  value={links.heroSecondaryUrl}
                  onChange={(e) => setLinks({ ...links, heroSecondaryUrl: e.target.value })}
                  placeholder="/media"
                />
              </Field>
              <Field label="YouTube Channel URL">
                <input
                  className={engInput}
                  value={links.youtube}
                  onChange={(e) => setLinks({ ...links, youtube: e.target.value })}
                  placeholder="https://youtube.com/@..."
                />
              </Field>
              <Field label="Instagram URL">
                <input
                  className={engInput}
                  value={links.instagram}
                  onChange={(e) => setLinks({ ...links, instagram: e.target.value })}
                  placeholder="https://instagram.com/..."
                />
              </Field>
              <Field label="Facebook Page URL">
                <input
                  className={engInput}
                  value={links.facebook}
                  onChange={(e) => setLinks({ ...links, facebook: e.target.value })}
                  placeholder="https://facebook.com/..."
                />
              </Field>
              <Field label="WhatsApp Support / Channel Link">
                <input
                  className={engInput}
                  value={links.whatsapp}
                  onChange={(e) => setLinks({ ...links, whatsapp: e.target.value })}
                  placeholder="https://wa.me/91..."
                />
              </Field>
            </div>
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            {(
              [
                {
                  title: 'Top Navbar Links',
                  field: 'navLinks' as const,
                  list: links.navLinks,
                },
                {
                  title: 'Footer Quick Links',
                  field: 'footerLinks' as const,
                  list: links.footerLinks,
                },
              ] as const
            ).map((group) => (
              <Card key={group.field} className="p-5">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-ink">
                    {group.title} ({group.list.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      setLinks({
                        ...links,
                        [group.field]: [...group.list, { label: '', href: '/' }],
                      })
                    }
                    className={engBtnGhost}
                  >
                    <Plus size={14} /> Add Link
                  </button>
                </div>
                <div className="space-y-2.5">
                  {group.list.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-2 rounded-lg border border-line bg-subtle/30 p-2.5"
                    >
                      <input
                        className={`${engInput} flex-1 text-xs`}
                        placeholder="Label"
                        value={item.label}
                        onChange={(e) =>
                          setLinks({
                            ...links,
                            [group.field]: group.list.map((x, i) =>
                              i === idx ? { ...x, label: e.target.value } : x,
                            ),
                          })
                        }
                      />
                      <input
                        className={`${engInput} flex-1 text-xs`}
                        placeholder="/media or https://..."
                        value={item.href}
                        onChange={(e) =>
                          setLinks({
                            ...links,
                            [group.field]: group.list.map((x, i) =>
                              i === idx ? { ...x, href: e.target.value } : x,
                            ),
                          })
                        }
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setLinks({
                            ...links,
                            [group.field]: group.list.filter((_, i) => i !== idx),
                          })
                        }
                        className="rounded border border-line bg-surface p-1.5 text-danger hover:bg-danger-50"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              </Card>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* About & Footer Info */}
          <Card className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <BookOpen size={16} className="text-amber" />
                  About Page &amp; Contact Information
                </h2>
                <p className="mt-0.5 text-xs text-muted">
                  Controls the About page hero, GSTIN badge, and Footer contact info on adityamedia.in.
                </p>
              </div>
              <button
                type="button"
                disabled={saving === 'website.about'}
                onClick={() =>
                  saveKey('website.about', about, 'Saved About & Contact information.')
                }
                className={engBtnPrimary}
              >
                <Save size={14} />
                {saving === 'website.about' ? 'Saving…' : 'Save About Info'}
              </button>
            </div>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <Field label="About Headline">
                <input
                  className={engInput}
                  value={about.headline}
                  onChange={(e) => setAbout({ ...about, headline: e.target.value })}
                />
              </Field>
              <Field label="GSTIN">
                <input
                  className={engInput}
                  value={about.gstin}
                  onChange={(e) => setAbout({ ...about, gstin: e.target.value })}
                />
              </Field>
              <div className="md:col-span-2">
                <Field label="About Description">
                  <textarea
                    rows={3}
                    className={engInput}
                    value={about.description}
                    onChange={(e) => setAbout({ ...about, description: e.target.value })}
                  />
                </Field>
              </div>
              <Field label="Office Address">
                <input
                  className={engInput}
                  value={about.address}
                  onChange={(e) => setAbout({ ...about, address: e.target.value })}
                />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Contact Email">
                  <input
                    className={engInput}
                    value={about.email}
                    onChange={(e) => setAbout({ ...about, email: e.target.value })}
                  />
                </Field>
                <Field label="Contact Phone">
                  <input
                    className={engInput}
                    value={about.phone}
                    onChange={(e) => setAbout({ ...about, phone: e.target.value })}
                  />
                </Field>
              </div>
            </div>
          </Card>

          {/* All Website Pages Headlines & Copy */}
          <Card className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-ink">All Page Headlines &amp; Intro Text</h2>
                <p className="mt-0.5 text-xs text-muted">
                  Edit the banner badge, title, and subtitle for Services, Media, and Blog pages.
                </p>
              </div>
              <button
                type="button"
                disabled={saving === 'website.pageCopy'}
                onClick={() =>
                  saveKey('website.pageCopy', pageCopy, 'Saved all website page headlines.')
                }
                className={engBtnPrimary}
              >
                <Save size={14} />
                {saving === 'website.pageCopy' ? 'Saving…' : 'Save Page Text'}
              </button>
            </div>
            <div className="mt-4 grid gap-4 lg:grid-cols-3">
              <div className="space-y-3 rounded-lg border border-line bg-subtle/30 p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-ink">Services Page</p>
                <Field label="Top Badge">
                  <input
                    className={engInput}
                    value={pageCopy.servicesBadge}
                    onChange={(e) => setPageCopy({ ...pageCopy, servicesBadge: e.target.value })}
                  />
                </Field>
                <Field label="Heading">
                  <input
                    className={engInput}
                    value={pageCopy.servicesTitle}
                    onChange={(e) => setPageCopy({ ...pageCopy, servicesTitle: e.target.value })}
                  />
                </Field>
                <Field label="Subtitle">
                  <textarea
                    rows={3}
                    className={engInput}
                    value={pageCopy.servicesSubtitle}
                    onChange={(e) => setPageCopy({ ...pageCopy, servicesSubtitle: e.target.value })}
                  />
                </Field>
              </div>

              <div className="space-y-3 rounded-lg border border-line bg-subtle/30 p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-ink">Media Page</p>
                <Field label="Top Badge">
                  <input
                    className={engInput}
                    value={pageCopy.mediaBadge}
                    onChange={(e) => setPageCopy({ ...pageCopy, mediaBadge: e.target.value })}
                  />
                </Field>
                <Field label="Heading">
                  <input
                    className={engInput}
                    value={pageCopy.mediaTitle}
                    onChange={(e) => setPageCopy({ ...pageCopy, mediaTitle: e.target.value })}
                  />
                </Field>
                <Field label="Subtitle">
                  <textarea
                    rows={3}
                    className={engInput}
                    value={pageCopy.mediaSubtitle}
                    onChange={(e) => setPageCopy({ ...pageCopy, mediaSubtitle: e.target.value })}
                  />
                </Field>
              </div>

              <div className="space-y-3 rounded-lg border border-line bg-subtle/30 p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-ink">Blog Page</p>
                <Field label="Top Badge">
                  <input
                    className={engInput}
                    value={pageCopy.blogBadge}
                    onChange={(e) => setPageCopy({ ...pageCopy, blogBadge: e.target.value })}
                  />
                </Field>
                <Field label="Heading">
                  <input
                    className={engInput}
                    value={pageCopy.blogTitle}
                    onChange={(e) => setPageCopy({ ...pageCopy, blogTitle: e.target.value })}
                  />
                </Field>
                <Field label="Subtitle">
                  <textarea
                    rows={3}
                    className={engInput}
                    value={pageCopy.blogSubtitle}
                    onChange={(e) => setPageCopy({ ...pageCopy, blogSubtitle: e.target.value })}
                  />
                </Field>
              </div>
            </div>
          </Card>

          {/* FAQs Manager */}
          <Card className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-ink">Homepage FAQs</h2>
                <p className="mt-0.5 text-xs text-muted">
                  Add, edit, or delete Frequently Asked Questions shown on the website.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setFaqs([...faqs, { q: '', a: '' }])}
                  className={engBtnGhost}
                >
                  <Plus size={14} /> Add FAQ
                </button>
                <button
                  type="button"
                  disabled={saving === 'website.faqs'}
                  onClick={() => saveKey('website.faqs', faqs, 'Saved Website FAQs.')}
                  className={engBtnPrimary}
                >
                  <Save size={14} />
                  {saving === 'website.faqs' ? 'Saving…' : 'Save FAQs'}
                </button>
              </div>
            </div>
            <div className="mt-4 space-y-3">
              {faqs.map((faq, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border border-line bg-subtle/30 p-4"
                >
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-semibold text-ink">FAQ #{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() => setFaqs(faqs.filter((_, i) => i !== idx))}
                      className="rounded border border-line bg-surface p-1 text-danger hover:bg-danger-50"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                  <div className="space-y-2.5">
                    <Field label="Question">
                      <input
                        className={engInput}
                        value={faq.q}
                        onChange={(e) =>
                          setFaqs(
                            faqs.map((f, i) => (i === idx ? { ...f, q: e.target.value } : f)),
                          )
                        }
                      />
                    </Field>
                    <Field label="Answer">
                      <textarea
                        rows={2}
                        className={engInput}
                        value={faq.a}
                        onChange={(e) =>
                          setFaqs(
                            faqs.map((f, i) => (i === idx ? { ...f, a: e.target.value } : f)),
                          )
                        }
                      />
                    </Field>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </>
  );
}

export default function WebsiteCmsPage() {
  return (
    <Suspense
      fallback={
        <Card className="p-8 text-center text-sm text-muted">Loading Website CMS…</Card>
      }
    >
      <WebsiteCmsInner />
    </Suspense>
  );
}
