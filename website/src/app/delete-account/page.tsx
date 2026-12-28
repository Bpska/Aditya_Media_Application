import type { Metadata } from 'next';
import Link from 'next/link';
import T from '@/components/T';
import { Trash2, Smartphone, Mail, ShieldCheck, CheckCircle2, Clock } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Account & Data Deletion — Aditya Media',
  description:
    'How to permanently delete your Aditya Media account and personal data under the DPDP Act, 2023 (Section 12) and Google Play Policy.',
};

export default function DeleteAccountPage() {
  return (
    <div className="legal-page mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="interior-heading">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-bold text-[#D1453B] shadow-2xs">
          <Trash2 className="h-4 w-4" />
          <T k="Right to Erasure · DPDP Act 2023 & Google Play" />
        </span>
        <h1 className="mt-3 text-2xl font-extrabold text-brown sm:text-4xl">
          <T k="Account & Data Deletion" />
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          <T k="Aditya Media · Permanently delete your account and associated personal data at any time." />
        </p>
      </div>

      <div className="mt-10 space-y-8">
        <section className="rounded-2xl border border-line bg-white p-6 shadow-xs">
          <h2 className="flex items-center gap-2 text-lg font-bold text-brown">
            <Smartphone className="h-5 w-5 text-amber" />
            Option 1: Delete Immediately Inside the Android App (Fastest)
          </h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-slate-600">
            <li>Open the <strong>Aditya Media</strong> Android app and sign in to your account.</li>
            <li>Tap your <strong>Profile</strong> icon on the top-left of the Home screen.</li>
            <li>Scroll down to <strong>Account &amp; Privacy</strong> and tap <strong>Delete Account</strong>.</li>
            <li>Confirm permanent deletion — your sessions and refresh tokens are revoked immediately and your personal profile is erased.</li>
          </ol>
        </section>

        <section className="rounded-2xl border border-line bg-white p-6 shadow-xs">
          <h2 className="flex items-center gap-2 text-lg font-bold text-brown">
            <Mail className="h-5 w-5 text-amber" />
            Option 2: Request Deletion via Email (Without App Access)
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            If you no longer have access to the mobile app, email our Grievance &amp; Data Protection Officer from your registered email address (or include your registered WhatsApp phone number):
          </p>
          <div className="mt-4">
            <a
              href="mailto:contact@adityamedia.in?subject=Account%20Deletion%20Request%20-%20Aditya%20Media"
              className="inline-flex items-center gap-2 rounded-full bg-brown px-5 py-2.5 text-xs font-bold text-white transition hover:bg-amber"
            >
              <Mail className="h-4 w-4" />
              Email contact@adityamedia.in
            </a>
          </div>
          <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
            <Clock className="h-3.5 w-3.5" />
            Verified email deletion requests are processed within <strong>7 working days</strong>.
          </p>
        </section>

        <section className="border-t border-line pt-5">
          <h2 className="flex items-center gap-2 text-lg font-bold text-brown">
            <ShieldCheck className="h-5 w-5 text-[#009865]" />
            What Data Is Deleted vs. Retained (DPDP Act Section 8 &amp; 12)
          </h2>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#009865]" />
              <span><strong>Deleted Permanently:</strong> Account profile (name, phone number, email, gender, district, Rasi preference), active sessions, refresh tokens, saved auditions, bookmarks, notifications, and reward points balance.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#009865]" />
              <span><strong>Retained Only If Legally Required:</strong> Anonymized audit/financial records required under Indian statutory/tax law are kept without personally identifiable details and purged once the statutory period ends.</span>
            </li>
          </ul>
          <p className="mt-3 text-xs text-slate-500">
            If you believe your deletion request was not fulfilled properly, you may escalate the grievance to our Data Protection Officer at <code>contact@adityamedia.in</code> or to the <strong>Data Protection Board of India</strong> under the DPDP Act, 2023.
          </p>
        </section>

        <div className="flex flex-wrap gap-3 border-t border-line pt-5 text-xs font-bold">
          <Link href="/privacy" className="rounded-full bg-subtle px-4 py-2 text-brown hover:bg-amber hover:text-white">
            Read Privacy Policy →
          </Link>
          <Link href="/terms" className="rounded-full border border-line px-4 py-2 text-slate-600 hover:border-amber">
            Terms &amp; Conditions
          </Link>
          <Link href="/" className="rounded-full border border-line px-4 py-2 text-slate-600 hover:border-amber">
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
