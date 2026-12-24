import type { Metadata } from 'next';
import Link from 'next/link';
import T from '@/components/T';
import { FileText, CheckCircle2, Scale } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Terms & Conditions',
  description:
    'Terms and Conditions of use for Aditya Media website, Android app, auditions, and Kalyan Bima services.',
};

export default function TermsPage() {
  return (
    <div className="legal-page mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="interior-heading">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-bold text-brown shadow-2xs">
          <FileText className="h-4 w-4 text-amber" /><T k="User Agreement" />
        </span>
        <h1 className="mt-3 text-2xl font-extrabold text-brown sm:text-4xl">
          <T k="Terms & Conditions" />
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          <T k="Aditya Media · Bhubaneswar, Odisha, India · Effective: 2026" /> · GSTIN: <span className="font-mono font-semibold text-brown">21AANCR5316E1ZN</span>
        </p>
      </div>

      <div className="mt-10 space-y-8">
        <section>
          <h2 className="flex items-center gap-2 text-lg font-bold text-brown">
            <CheckCircle2 className="h-5 w-5 text-amber" /><T k="1. Acceptance of Terms" />
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            <T
              k="Acceptance terms"
              values={{
                brand: <strong><T k="Aditya Media" /></strong>,
                company: <strong><T k="Aditya Media" /></strong>,
                privacy: (
                  <Link href="/privacy" className="font-bold text-brown underline hover:text-amber">
                    <T k="Privacy Policy" />
                  </Link>
                ),
              }}
            />
          </p>
        </section>

        <section className="border-t border-line pt-5">
          <h2 className="text-lg font-bold text-brown">
            <T k="2. Content, News & Cultural Services" />
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            <T k="Regional news, Rasi Phal predictions, Jatra Shorts, and event schedules are published for informational and cultural entertainment purposes. Astrological readings are traditional guidance and not a substitute for professional medical, legal, or financial advice." />
          </p>
        </section>

        <section className="border-t border-line pt-5">
          <h2 className="text-lg font-bold text-brown">
            <T k="3. Auditions, Puraskara & Kalyan Bima" />
          </h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-600">
            <li><T k="Acting audition submissions are reviewed by the Aditya Media casting team; submission does not guarantee selection." /></li>
            <li><T k="Puraskara points, Dainika Quiz rewards, and referral bonuses are subject to fair-use verification and anti-abuse rules." /></li>
            <li><T k="Jatra Kalyan Bima artist welfare plans are subject to valid KYC verification and applicable policy terms." /></li>
            <li><strong><T k="Medical & Doctor Consultancy:" /></strong>{' '}<T k="General health updates are published for awareness. Direct doctor consultancy is available to active subscribed members and is intended for tele-consultation guidance; in medical emergencies, please visit the nearest hospital immediately." /></li>
            <li><strong><T k="Subscriptions:" /></strong>{' '}<T k="Paid membership plans unlock verified member benefits and direct consultancy access as described in the app." /></li>
          </ul>
        </section>

        <section className="border-t border-line pt-5">
          <h2 className="flex items-center gap-2 text-lg font-bold text-brown">
            <Scale className="h-5 w-5 text-amber" /><T k="4. Governing Law" />
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            <T k="These Terms are governed by the laws of India, including the Information Technology Act, 2000 and the DPDP Act, 2023. Any disputes shall be subject to the exclusive jurisdiction of the courts in Bhubaneswar, Odisha." />
          </p>
        </section>

        <div className="flex flex-wrap gap-3 border-t border-line pt-5 text-xs font-bold">
          <Link href="/privacy" className="rounded-full bg-subtle px-4 py-2 text-brown hover:bg-amber hover:text-white">
            <T k="Read Privacy Policy →" />
          </Link>
          <Link href="/" className="rounded-full border border-line px-4 py-2 text-slate-600 hover:border-amber">
            <T k="Back to Home" />
          </Link>
        </div>
      </div>
    </div>
  );
}
