import T from '@/components/T';
import { CheckCircle2, Shield, Smartphone, Clapperboard } from 'lucide-react';
import BrandLogo from '@/components/BrandLogo';
import { PlayStoreBadge } from '@/components/Footer';
import LegalLink from '@/components/LegalLink';
import { getWebsiteConfig, mediaUrl } from '@/lib/api';
import WebsiteArtwork from '@/components/WebsiteArtwork';

export const dynamic = 'force-dynamic';

export default async function AboutPage() {
  const cfg = await getWebsiteConfig();
  const about = cfg?.['website.about'];
  const headline =
    about?.headline?.trim() || "Odisha's Regional News, Acting Auditions & Cultural Hub";
  const description =
    about?.description?.trim() ||
    "Aditya Media brings together hyper-local news in Odia, English, and Hindi, open acting auditions, community updates, Ama Sarira health guides, Odisha's 30-district village PIN directory, and daily Vedic Panchang & Rasi Phal.";
  const gstin = about?.gstin?.trim() || '21AANCR5316E1ZN';
  const appDownloadUrl = cfg?.['website.links']?.appDownloadUrl?.trim() || undefined;
  const logoUrl = mediaUrl(cfg?.['website.logoUrl']) ?? undefined;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <section className="interior-dark flex flex-col gap-6 text-white shadow-md md:flex-row md:items-center">
        <div className="min-w-0 flex-1">
          <BrandLogo light size="lg" logoUrl={logoUrl} />
          <h1 className="mt-6 text-2xl font-bold sm:text-3xl">
            <T k={headline} />
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-sky-100/85 sm:text-base">
            <T k={description} />
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <PlayStoreBadge href={appDownloadUrl} />
            <span className="rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-sky-100">
              GSTIN: <span className="font-mono font-bold text-white">{gstin}</span>
            </span>
          </div>
        </div>
        <WebsiteArtwork config={cfg} placement="about" className="md:w-[42%]" />
      </section>

      <section id="download" className="mt-10 grid gap-6 md:grid-cols-2">
        <div className="editorial-card p-6 shadow-sm">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-subtle text-brown">
            <Smartphone className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-ink"><T k="Aditya Media Android App" /></h2>
          <ul className="mt-3 space-y-2.5 text-sm text-muted">
            <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 shrink-0 text-ok" /><T k="Live acting audition notifications & direct application form" /></li>
            <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 shrink-0 text-ok" /><T k="Audio news reader & instant Odia / English / Hindi switching" /></li>
            <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 shrink-0 text-ok" /><T k="Community posts, Jatra reels, likes, shares & comments" /></li>
            <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 shrink-0 text-ok" /><T k="Daily check-in streaks, quizzes, polls & festival greeting cards" /></li>
          </ul>
          <div className="mt-5 pt-2">
            <PlayStoreBadge href={appDownloadUrl} />
          </div>
        </div>

        <div className="editorial-card p-6 shadow-sm">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-subtle text-brown">
            <Shield className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-ink"><T k="Acting Auditions & Artist Opportunities" /></h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            <T k="Discover verified film, theatre, and Jatra casting calls across Odisha, submit your application with instant serial number confirmation, and track selection updates inside the app." />
          </p>
          <div className="mt-4 flex items-center gap-2 rounded-xl bg-subtle px-3.5 py-2.5 text-xs font-medium text-brown">
            <Clapperboard className="h-4 w-4 shrink-0 text-amber" />
            <T k="Real-time open/closed audition control managed directly by the Aditya Media casting team." />
          </div>
          <div className="mt-5 flex flex-wrap gap-4 border-t border-line pt-4 text-xs font-semibold text-brown">
            <LegalLink page="privacy" className="hover:underline"><T k="Privacy Policy" /></LegalLink>
            <LegalLink page="terms" className="hover:underline"><T k="Terms of Service" /></LegalLink>
            <LegalLink page="delete-account" className="hover:underline"><T k="Account Deletion" /></LegalLink>
          </div>
        </div>
      </section>
    </div>
  );
}
