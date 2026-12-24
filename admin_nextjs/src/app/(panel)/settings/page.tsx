'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Settings as SettingsIcon, Users, ScrollText, ArrowRight } from 'lucide-react';
import { PageHeader, Card, Empty, th, td } from '@/components/ui';
import Pager from '@/components/Pager';
import { Field, inputCls, btnPrimary, Notice } from '@/components/form';
import { useList } from '@/lib/useList';
import { api } from '@/lib/client';
import { ImagePicker, imagePreviewUrl } from '@/components/ImageLibrary';

const TABS = [
  { key: 'config', label: 'App config', icon: SettingsIcon },
  { key: 'staff', label: 'Staff & roles', icon: Users },
  { key: 'audit', label: 'Audit log', icon: ScrollText },
] as const;
type TabKey = (typeof TABS)[number]['key'];

const CONFIG: { key: string; label: string; hint: string; type: 'number' | 'text' | 'bool' }[] = [
  { key: 'home.heroHeight', label: 'Hero height', hint: '160–240 pixels. Default 186. Controls the banner size on the phone.', type: 'number' },
  { key: 'home.heroTitle', label: 'Campaign / Hero title (optional)', hint: 'Leave blank to show your marketing banner image cleanly without overlay text.', type: 'text' },
  { key: 'home.heroSubtitle', label: 'Campaign / Hero subtitle (optional)', hint: 'Leave blank for a clean full-bleed banner.', type: 'text' },
  { key: 'home.heroImageUrl', label: 'Primary campaign / hero image', hint: 'Upload or pick a marketing banner image. Shown in the app Home hero section.', type: 'text' },
  { key: 'home.heroActionLabel', label: 'Hero button label', hint: 'This button opens Acting Opportunities.', type: 'text' },
  { key: 'support.whatsapp', label: 'WhatsApp support', hint: 'Enter a country code and number using digits only.', type: 'text' },
  { key: 'support.email', label: 'Support email', hint: 'Used when no WhatsApp number is available.', type: 'text' },
  { key: 'streak.enabled', label: 'Daily streak feature', hint: 'Turn Daily Streak & auto check-in rewards On or Off for mobile users.', type: 'bool' },
  { key: 'points.checkin', label: 'Daily check-in points', hint: 'Default 9', type: 'number' },
  { key: 'points.referrer', label: 'Referrer reward', hint: 'Default 50', type: 'number' },
  { key: 'points.newUser', label: 'New user reward', hint: 'Default 25', type: 'number' },
  { key: 'app.minVersion', label: 'Minimum app version', hint: 'Older versions are asked to update', type: 'text' },
  { key: 'app.announcement', label: 'In-app announcement', hint: 'Shown on the app home. Leave empty for none.', type: 'text' },
  { key: 'app.maintenance', label: 'Maintenance mode', hint: 'Blocks the app with a maintenance screen', type: 'bool' },
];

function SettingsSection({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <Card className="p-5">
      <h2 className="text-sm font-semibold text-ink">{title}</h2>
      {description && <p className="mt-1 text-xs text-muted">{description}</p>}
      <div className="mt-4 divide-y divide-line">{children}</div>
    </Card>
  );
}

function AppConfig() {
  const [vals, setVals] = useState<Record<string, unknown>>({});
  const [msg, setMsg] = useState<Record<string, { k: 'ok' | 'error'; t: string }>>({});
  useEffect(() => { api<Record<string, unknown>>('admin/settings').then(setVals).catch(() => { }); }, []);
  async function save(key: string, type: string) {
    const raw = vals[key];
    const value = type === 'number' ? Number(raw ?? 0) : type === 'bool' ? !!raw : String(raw ?? '');
    try { await api(`admin/settings/${key}`, { method: 'PUT', body: JSON.stringify({ value }) }); setMsg((m) => ({ ...m, [key]: { k: 'ok', t: 'Saved' } })); }
    catch (e) { setMsg((m) => ({ ...m, [key]: { k: 'error', t: (e as Error).message } })); }
  }
  const points = CONFIG.filter((c) => c.key.startsWith('points.') || c.key === 'streak.enabled');
  const home = CONFIG.filter((c) => c.key.startsWith('home.'));
  const app = CONFIG.filter((c) => c.key.startsWith('app.'));

  type HeroBannerItem = { image: string; link: string };
  type SliderKey = 'home.heroImages' | 'website.heroDesktopImages' | 'website.heroMobileImages';

  function parseBannerList(raw: unknown): HeroBannerItem[] {
    if (!Array.isArray(raw)) return [];
    const out: HeroBannerItem[] = [];
    for (const item of raw) {
      if (typeof item === 'string' && item.trim()) {
        out.push({ image: item.trim(), link: '' });
      } else if (item && typeof item === 'object' && typeof (item as { image?: unknown }).image === 'string') {
        const image = (item as { image: string }).image.trim();
        const link = typeof (item as { link?: unknown }).link === 'string' ? (item as { link: string }).link.trim() : '';
        if (image) out.push({ image, link });
      }
    }
    return out;
  }

  const heroImages = parseBannerList(vals['home.heroImages']);
  const webDesktopHero = parseBannerList(vals['website.heroDesktopImages']);
  const webMobileHero = parseBannerList(vals['website.heroMobileImages']);

  const APP_DEPARTMENTS = [
    { key: 'kalyanBima', label: 'Kalyan Bima Insurance', hint: 'Insurance policy cards & plans inside Services' },
    { key: 'auditions', label: 'Acting Auditions', hint: 'Audition listings & application form' },
    { key: 'health', label: 'Ama Sarira (Medical & Doctor)', hint: 'Body parts, guidelines, diseases & doctor consult' },
    { key: 'events', label: 'Our Events', hint: 'Jatra events & customized community events' },
    { key: 'quiz', label: 'Daily Quiz', hint: 'Category-wise daily quiz & leaderboard' },
    { key: 'greetings', label: 'Greeting Card Studio', hint: 'Festival poster & greeting generator' },
    { key: 'rasi', label: 'Rasi Phal & Panchang', hint: 'Daily horoscope & sunrise/sunset timings' },
    { key: 'villages', label: 'Village Directory', hint: 'Odisha 30-district village & PIN search' },
    { key: 'rewards', label: 'Rewards & Referrals', hint: 'Points wallet, streaks & referral rewards' },
    { key: 'subscriptions', label: 'Subscriptions & Plus', hint: 'Membership & Plus plans' },
  ] as const;

  const rawModules =
    vals['app.modules'] && typeof vals['app.modules'] === 'object' && !Array.isArray(vals['app.modules'])
      ? (vals['app.modules'] as Record<string, boolean>)
      : {};
  const modulesState: Record<string, boolean> = {
    kalyanBima: rawModules.kalyanBima === true,
    auditions: rawModules.auditions !== false,
    health: rawModules.health !== false,
    events: rawModules.events !== false,
    quiz: rawModules.quiz !== false,
    greetings: rawModules.greetings !== false,
    rasi: rawModules.rasi !== false,
    villages: rawModules.villages !== false,
    rewards: rawModules.rewards !== false,
    subscriptions: rawModules.subscriptions !== false,
  };

  async function toggleDepartment(depKey: string, enabled: boolean) {
    const next = { ...modulesState, [depKey]: enabled };
    setVals((v) => ({ ...v, 'app.modules': next }));
    try {
      await api('admin/settings/app.modules', { method: 'PUT', body: JSON.stringify({ value: next }) });
      setMsg((m) => ({
        ...m,
        'app.modules': {
          k: 'ok',
          t: `${APP_DEPARTMENTS.find((d) => d.key === depKey)?.label ?? depKey} ${enabled ? 'enabled' : 'disabled'}`,
        },
      }));
    } catch (e) {
      setMsg((m) => ({ ...m, 'app.modules': { k: 'error', t: (e as Error).message } }));
    }
  }

  async function saveImageList(key: SliderKey, nextList: HeroBannerItem[]) {
    const payload = nextList.map((item) =>
      item.link.trim() ? { image: item.image, link: item.link.trim() } : item.image,
    );
    try {
      await api(`admin/settings/${key}`, { method: 'PUT', body: JSON.stringify({ value: payload }) });
      setMsg((m) => ({ ...m, [key]: { k: 'ok', t: `Saved ${nextList.length} banner${nextList.length === 1 ? '' : 's'}` } }));
    } catch (e) {
      setMsg((m) => ({ ...m, [key]: { k: 'error', t: (e as Error).message } }));
    }
  }

  function addToList(key: SliderKey, current: HeroBannerItem[], url: string) {
    if (!url || current.some((x) => x.image === url)) return;
    const next = [...current, { image: url, link: '' }];
    setVals((v) => ({ ...v, [key]: next }));
    void saveImageList(key, next);
  }

  function updateLinkInList(key: SliderKey, current: HeroBannerItem[], idx: number, link: string) {
    const next = current.map((item, i) => (i === idx ? { ...item, link } : item));
    setVals((v) => ({ ...v, [key]: next }));
  }

  function moveInList(key: SliderKey, current: HeroBannerItem[], idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= current.length) return;
    const next = [...current];
    [next[idx], next[target]] = [next[target], next[idx]];
    setVals((v) => ({ ...v, [key]: next }));
    void saveImageList(key, next);
  }

  function removeFromList(key: SliderKey, current: HeroBannerItem[], idx: number) {
    const next = current.filter((_, i) => i !== idx);
    setVals((v) => ({ ...v, [key]: next }));
    void saveImageList(key, next);
  }

  const saveSlider = (nextList = heroImages) => saveImageList('home.heroImages', nextList);
  const addSliderImage = (url: string) => addToList('home.heroImages', heroImages, url);
  const moveSliderImage = (idx: number, dir: -1 | 1) => moveInList('home.heroImages', heroImages, idx, dir);
  const removeSliderImage = (idx: number) => removeFromList('home.heroImages', heroImages, idx);

  const row = (c: (typeof CONFIG)[number]) => (
    <div key={c.key} className="flex items-end gap-4 py-4 first:pt-0 last:pb-0 max-[700px]:flex-col max-[700px]:items-stretch">
      <div className="flex-1">
        <Field label={c.label} hint={c.hint}>
          {c.type === 'bool'
            ? <input type="checkbox" className="h-4 w-4 accent-amber" checked={!!vals[c.key]} onChange={(e) => setVals({ ...vals, [c.key]: e.target.checked })} />
            : <input className={inputCls} type={c.type} value={String(vals[c.key] ?? '')} onChange={(e) => setVals({ ...vals, [c.key]: e.target.value })} />}
        </Field>
        {c.key === 'home.heroImageUrl' && (
          <div className="mt-3">
            <ImagePicker
              value={typeof vals[c.key] === 'string' ? vals[c.key] as string : null}
              ratioHint="Recommended ratio: 16:9 landscape (1280×720 px)"
              onChoose={(image) => setVals((values) => ({ ...values, [c.key]: image.cdnUrl }))}
              onClear={() => setVals((values) => ({ ...values, [c.key]: '' }))}
            />
          </div>
        )}
      </div>
      <button className={btnPrimary} onClick={() => save(c.key, c.type)}>Save</button>
      <div className="w-24">{msg[c.key] && <Notice kind={msg[c.key].k}>{msg[c.key].t}</Notice>}</div>
    </div>
  );

  return (
    <div className="grid grid-cols-2 gap-6 max-[900px]:grid-cols-1">
      <div className="col-span-2 max-[900px]:col-span-1">
        <SettingsSection
          title="App Departments & Modules (Enable / Disable)"
          description="Turn any mobile app department On or Off instantly (e.g. disable Kalyan Bima Insurance, Subscriptions, or any other section). Changes take effect live in the mobile app."
        >
          <div className="py-4">
            {msg['app.modules'] && (
              <div className="mb-3">
                <Notice kind={msg['app.modules'].k}>{msg['app.modules'].t}</Notice>
              </div>
            )}
            <div className="grid grid-cols-2 gap-3 max-[700px]:grid-cols-1">
              {APP_DEPARTMENTS.map((dep) => {
                const enabled = modulesState[dep.key];
                return (
                  <label
                    key={dep.key}
                    className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg border px-3.5 py-3 transition-colors ${enabled
                      ? 'border-line bg-surface'
                      : 'border-red-200 bg-red-50/50'
                      }`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ink">{dep.label}</p>
                      <p className="text-xs text-muted">{dep.hint}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${enabled
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-red-100 text-red-700'
                          }`}
                      >
                        {enabled ? 'Enabled' : 'Disabled'}
                      </span>
                      <input
                        type="checkbox"
                        className="h-4 w-4 accent-[#002970]"
                        checked={enabled}
                        onChange={(e) => void toggleDepartment(dep.key, e.target.checked)}
                      />
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        </SettingsSection>
      </div>
      <SettingsSection title="Rewards & points" description="Default point values awarded across the app.">
        {points.map(row)}
      </SettingsSection>
      <SettingsSection title="Marketing Campaign & Mobile Home" description="Upload marketing campaign banners or slider images; saved changes appear live on the app Home hero section.">
        {home.map(row)}
        <div className="py-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-medium text-ink">Hero Slider Images ({heroImages.length} active)</p>
              <p className="text-xs text-muted">Upload 5 to 6 campaign banners (up to 10 supported). Adding, reordering, or removing auto-saves immediately and slides one by one on the app Home screen.</p>
            </div>
            <button type="button" className={btnPrimary} onClick={() => saveSlider()}>Save slider</button>
          </div>
          {msg['home.heroImages'] && <div className="mt-2"><Notice kind={msg['home.heroImages'].k}>{msg['home.heroImages'].t}</Notice></div>}
          {heroImages.length > 0 && (
            <div className="mt-3 grid grid-cols-1 gap-3">
              {heroImages.map((item, i) => (
                <div key={`${item.image}-${i}`} className="space-y-2 rounded-lg border border-line bg-subtle p-2.5">
                  <div className="flex items-center gap-2">
                    <img src={imagePreviewUrl(item.image)} alt={`Slide ${i + 1}`} className="h-12 w-16 shrink-0 rounded object-cover" />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium text-ink">Slide {i + 1}</div>
                      <div className="truncate text-[11px] text-muted">{item.image}</div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => moveSliderImage(i, -1)} disabled={i === 0} className="rounded border border-line px-1.5 py-0.5 text-xs disabled:opacity-40" title="Move left">↑</button>
                      <button type="button" onClick={() => moveSliderImage(i, 1)} disabled={i === heroImages.length - 1} className="rounded border border-line px-1.5 py-0.5 text-xs disabled:opacity-40" title="Move right">↓</button>
                      <button type="button" onClick={() => removeSliderImage(i)} className="rounded border border-red-200 px-1.5 py-0.5 text-xs text-red-600" title="Remove">×</button>
                    </div>
                  </div>
                  <input
                    type="text"
                    className={`${inputCls} py-1.5 text-xs`}
                    value={item.link}
                    onChange={(e) => updateLinkInList('home.heroImages', heroImages, i, e.target.value)}
                    onBlur={() => saveSlider()}
                    placeholder="Custom link for Slide (optional, e.g. https://… or /opportunities)"
                  />
                </div>
              ))}
            </div>
          )}
          <div className="mt-3">
            <ImagePicker
              value={null}
              ratioHint="Recommended ratio: 16:9 landscape (1280×720 px)"
              onChoose={(image) => addSliderImage(image.cdnUrl)}
              onClear={() => { }}
            />
          </div>
        </div>
      </SettingsSection>
      <SettingsSection title="Website Hero Section (Desktop & Mobile)" description="Upload separate hero banner images with exact ratios so posters fit cleanly without cropping on adityamedia.in.">
        <div className="py-4 first:pt-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-medium text-ink">Desktop Hero Images ({webDesktopHero.length} active) · <span className="text-blue-700">8:3 (1920×720 px)</span></p>
              <p className="text-xs text-muted">Shown on desktop &amp; tablet screens. Use exact 8:3 widescreen ratio (1920×720 px) so text &amp; posters never crop.</p>
            </div>
            <button type="button" className={btnPrimary} onClick={() => saveImageList('website.heroDesktopImages', webDesktopHero)}>Save desktop</button>
          </div>
          {msg['website.heroDesktopImages'] && <div className="mt-2"><Notice kind={msg['website.heroDesktopImages'].k}>{msg['website.heroDesktopImages'].t}</Notice></div>}
          {webDesktopHero.length > 0 && (
            <div className="mt-3 grid grid-cols-1 gap-3">
              {webDesktopHero.map((item, i) => (
                <div key={`${item.image}-${i}`} className="space-y-2 rounded-lg border border-line bg-subtle p-2.5">
                  <div className="flex items-center gap-2">
                    <img src={imagePreviewUrl(item.image)} alt={`Desktop Slide ${i + 1}`} className="h-12 w-20 shrink-0 rounded object-cover" />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium text-ink">Desktop #{i + 1}</div>
                      <div className="truncate text-[11px] text-muted">{item.image}</div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => moveInList('website.heroDesktopImages', webDesktopHero, i, -1)} disabled={i === 0} className="rounded border border-line px-1.5 py-0.5 text-xs disabled:opacity-40" title="Move left">↑</button>
                      <button type="button" onClick={() => moveInList('website.heroDesktopImages', webDesktopHero, i, 1)} disabled={i === webDesktopHero.length - 1} className="rounded border border-line px-1.5 py-0.5 text-xs disabled:opacity-40" title="Move right">↓</button>
                      <button type="button" onClick={() => removeFromList('website.heroDesktopImages', webDesktopHero, i)} className="rounded border border-red-200 px-1.5 py-0.5 text-xs text-red-600" title="Remove">×</button>
                    </div>
                  </div>
                  <input
                    type="text"
                    className={`${inputCls} py-1.5 text-xs`}
                    value={item.link}
                    onChange={(e) => updateLinkInList('website.heroDesktopImages', webDesktopHero, i, e.target.value)}
                    onBlur={() => saveImageList('website.heroDesktopImages', webDesktopHero)}
                    placeholder="Custom link for Desktop banner (optional, e.g. https://… or /services)"
                  />
                </div>
              ))}
            </div>
          )}
          <div className="mt-3">
            <ImagePicker
              value={null}
              ratioHint="Exact Desktop Hero ratio: 8:3 widescreen (1920×720 px)"
              onChoose={(image) => addToList('website.heroDesktopImages', webDesktopHero, image.cdnUrl)}
              onClear={() => { }}
            />
          </div>
        </div>

        <div className="py-4 last:pb-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-medium text-ink">Mobile View Hero Images ({webMobileHero.length} active) · <span className="text-blue-700">4:3 (1200×900 px)</span></p>
              <p className="text-xs text-muted">Shown ONLY on mobile phones (&lt; 768px). Use exact 4:3 ratio (1200×900 px) for clean mobile framing.</p>
            </div>
            <button type="button" className={btnPrimary} onClick={() => saveImageList('website.heroMobileImages', webMobileHero)}>Save mobile</button>
          </div>
          {msg['website.heroMobileImages'] && <div className="mt-2"><Notice kind={msg['website.heroMobileImages'].k}>{msg['website.heroMobileImages'].t}</Notice></div>}
          {webMobileHero.length > 0 && (
            <div className="mt-3 grid grid-cols-1 gap-3">
              {webMobileHero.map((item, i) => (
                <div key={`${item.image}-${i}`} className="space-y-2 rounded-lg border border-line bg-subtle p-2.5">
                  <div className="flex items-center gap-2">
                    <img src={imagePreviewUrl(item.image)} alt={`Mobile Slide ${i + 1}`} className="h-14 w-12 shrink-0 rounded object-cover" />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium text-ink">Mobile #{i + 1}</div>
                      <div className="truncate text-[11px] text-muted">{item.image}</div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => moveInList('website.heroMobileImages', webMobileHero, i, -1)} disabled={i === 0} className="rounded border border-line px-1.5 py-0.5 text-xs disabled:opacity-40" title="Move left">↑</button>
                      <button type="button" onClick={() => moveInList('website.heroMobileImages', webMobileHero, i, 1)} disabled={i === webMobileHero.length - 1} className="rounded border border-line px-1.5 py-0.5 text-xs disabled:opacity-40" title="Move right">↓</button>
                      <button type="button" onClick={() => removeFromList('website.heroMobileImages', webMobileHero, i)} className="rounded border border-red-200 px-1.5 py-0.5 text-xs text-red-600" title="Remove">×</button>
                    </div>
                  </div>
                  <input
                    type="text"
                    className={`${inputCls} py-1.5 text-xs`}
                    value={item.link}
                    onChange={(e) => updateLinkInList('website.heroMobileImages', webMobileHero, i, e.target.value)}
                    onBlur={() => saveImageList('website.heroMobileImages', webMobileHero)}
                    placeholder="Custom link for Mobile banner (optional, e.g. https://… or /services)"
                  />
                </div>
              ))}
            </div>
          )}
          <div className="mt-3">
            <ImagePicker
              value={null}
              ratioHint="Exact Mobile Hero ratio: 4:3 mobile banner (1200×900 px)"
              onChoose={(image) => addToList('website.heroMobileImages', webMobileHero, image.cdnUrl)}
              onClear={() => { }}
            />
          </div>
        </div>
      </SettingsSection>
      <SettingsSection title="App behaviour" description="Version gating, announcements and maintenance mode.">
        {app.map(row)}
        {CONFIG.filter((c) => c.key.startsWith('support.')).map(row)}
      </SettingsSection>
    </div>
  );
}

function StaffTab() {
  return (
    <Card className="p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-ink">Staff &amp; role management</h2>
          <p className="mt-1 text-sm text-muted">
            Staff invitations, role updates, and access revocation are managed in the dedicated Staff directory.
          </p>
        </div>
        <Link href="/staff" className={`${btnPrimary} inline-flex items-center gap-2`}>
          Open Staff Management <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </Card>
  );
}

type A = { id: string; actorId: string; action: string; entity: string; entityId: string | null; createdAt: string };
function AuditTab() {
  const [page, setPage] = useState(1);
  const { data, error } = useList<A>('admin/audit', { page, limit: 25 });
  return (
    <Card className="overflow-x-auto">
      {error ? <div className="p-5"><Notice kind="error">{error}</Notice></div> : !data?.items.length ? <Empty text="No actions recorded yet." /> : (
        <table className="w-full min-w-[640px]"><thead><tr><th className={th}>When</th><th className={th}>Action</th><th className={th}>Item</th><th className={th}>By</th></tr></thead>
          <tbody>{data.items.map((a) => <tr key={a.id} className="border-b border-line last:border-b-0"><td className={`${td} whitespace-nowrap text-muted`}>{new Date(a.createdAt).toLocaleString('en-IN')}</td><td className={td}>{a.action}</td><td className={`${td} text-xs text-placeholder`}>{a.entity}{a.entityId ? ` · ${a.entityId.slice(0, 8)}` : ''}</td><td className={`${td} text-xs text-placeholder`}>{a.actorId.slice(0, 8)}</td></tr>)}</tbody></table>
      )}
      {data && <Pager page={page} limit={data.limit} total={data.total} onPage={setPage} />}
    </Card>
  );
}

export default function Settings() {
  const [tab, setTab] = useState<TabKey>('config');
  return (
    <>
      <PageHeader title="Settings" sub="Superadmin only" />
      <div role="tablist" className="mb-6 flex gap-1 border-b border-line">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key} role="tab" aria-selected={tab === key} onClick={() => setTab(key)}
            className={`-mb-px flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm ${tab === key ? 'border-amber font-semibold text-amber-text' : 'border-transparent text-muted hover:text-ink'}`}
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>
      {tab === 'config' && <AppConfig />}
      {tab === 'staff' && <StaffTab />}
      {tab === 'audit' && <AuditTab />}
    </>
  );
}
