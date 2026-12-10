import { CheckCircle2, Shield, Smartphone } from 'lucide-react';
import BrandLogo from '@/components/BrandLogo';
import { PUBLIC_API } from '@/lib/api';

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <section className="rounded-2xl bg-brown p-8 text-white shadow-sm sm:p-10">
        <BrandLogo light size="lg" />
        <h1 className="mt-6 text-2xl font-bold sm:text-3xl">
          Odisha&apos;s Regional News, Jatra Culture &amp; Community Hub
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-amber-100/85 sm:text-base">
          Aditya Media brings together hyper-local news in Odia, English, and Hindi, short-form Jatra reels, Odisha&apos;s village PIN directory, daily Panchang &amp; Rasi Phal, and Jatra Kalyan Bima artist welfare.
        </p>
      </section>

      <section id="download" className="mt-10 grid gap-6 md:grid-cols-2">
        <div className="rounded-xl border border-line bg-white p-6 shadow-sm">
          <Smartphone className="h-6 w-6 text-amber" />
          <h2 className="mt-3 text-lg font-bold text-ink">Aditya Media Android App</h2>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-ok" /> Audio news reader &amp; adjustable text size</li>
            <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-ok" /> Jatra Shorts reels, troupe follows &amp; comments</li>
            <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-ok" /> Daily check-in streaks, quizzes, polls &amp; rewards</li>
            <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-ok" /> Festival greeting card generator with WhatsApp share</li>
          </ul>
        </div>

        <div className="rounded-xl border border-line bg-white p-6 shadow-sm">
          <Shield className="h-6 w-6 text-amber" />
          <h2 className="mt-3 text-lg font-bold text-ink">Jatra Kalyan Bima Welfare</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Dedicated accident and family insurance plans (Silver ₹365/yr, Gold ₹750/yr, Platinum ₹1,200/yr) for Jatra actors, musicians, costume staff, and stage workers—with digital policy cards and KYC verification inside the app.
          </p>
          <div className="mt-5 flex flex-wrap gap-3 border-t border-line pt-4 text-xs font-semibold text-brown">
            <a href={`${PUBLIC_API}/legal/privacy`} target="_blank" rel="noreferrer" className="hover:underline">Privacy Policy</a>
            <a href={`${PUBLIC_API}/legal/terms`} target="_blank" rel="noreferrer" className="hover:underline">Terms of Service</a>
            <a href={`${PUBLIC_API}/legal/delete-account`} target="_blank" rel="noreferrer" className="hover:underline">Account Deletion</a>
          </div>
        </div>
      </section>
    </div>
  );
}
