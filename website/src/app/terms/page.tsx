import type { Metadata } from 'next';
import Link from 'next/link';
import T from '@/components/T';
import { FileText, CheckCircle2, Scale } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Terms & Conditions',
  description:
    'Terms and Conditions of use for Aditya Foods & Media website, Android app, auditions, and Kalyan Bima services.',
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="rounded-2xl border border-[#CBE9FF] bg-[#E8F6FF] p-6 sm:p-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-bold text-[#002970] shadow-2xs">
          <FileText className="h-4 w-4 text-[#00BAF2]" /> User Agreement
        </span>
        <h1 className="mt-3 text-2xl font-extrabold text-[#002970] sm:text-4xl">
          <T k="Terms & Conditions" />
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Aditya Food &amp; Media · Bhubaneswar, Odisha, India · Effective: 2026
        </p>
      </div>

      <div className="mt-8 space-y-6 rounded-2xl border border-[#E2EEF8] bg-white p-6 shadow-xs sm:p-8">
        <section>
          <h2 className="flex items-center gap-2 text-lg font-bold text-[#002970]">
            <CheckCircle2 className="h-5 w-5 text-[#00BAF2]" /> 1. Acceptance of Terms
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            By accessing or using the <strong>Aditya Media</strong> website or Android application operated by <strong>Aditya Food &amp; Media</strong>, you agree to be bound by these Terms &amp; Conditions and our{' '}
            <Link href="/privacy" className="font-bold text-[#002970] underline hover:text-[#00BAF2]">
              Privacy Policy
            </Link>.
          </p>
        </section>

        <section className="border-t border-[#E2EEF8] pt-5">
          <h2 className="text-lg font-bold text-[#002970]">
            2. Content, News &amp; Cultural Services
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Regional news, Rasi Phal predictions, Jatra Shorts, and event schedules are published for informational and cultural entertainment purposes. Astrological readings are traditional guidance and not a substitute for professional medical, legal, or financial advice.
          </p>
        </section>

        <section className="border-t border-[#E2EEF8] pt-5">
          <h2 className="text-lg font-bold text-[#002970]">
            3. Auditions, Puraskara &amp; Kalyan Bima
          </h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-600">
            <li>Acting audition submissions are reviewed by the Aditya Media casting team; submission does not guarantee selection.</li>
            <li>Puraskara points, Dainika Quiz rewards, and referral bonuses are subject to fair-use verification and anti-abuse rules.</li>
            <li>Jatra Kalyan Bima artist welfare plans are subject to valid KYC verification and applicable policy terms.</li>
            <li><strong>Medical &amp; Doctor Consultancy:</strong> General health updates are published for awareness. Direct doctor consultancy is available to active subscribed members and is intended for tele-consultation guidance; in medical emergencies, please visit the nearest hospital immediately.</li>
            <li><strong>Subscriptions:</strong> Paid membership plans unlock verified member benefits and direct consultancy access as described in the app.</li>
          </ul>
        </section>

        <section className="border-t border-[#E2EEF8] pt-5">
          <h2 className="flex items-center gap-2 text-lg font-bold text-[#002970]">
            <Scale className="h-5 w-5 text-[#00BAF2]" /> 4. Governing Law
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            These Terms are governed by the laws of India, including the Information Technology Act, 2000 and the DPDP Act, 2023. Any disputes shall be subject to the exclusive jurisdiction of the courts in Bhubaneswar, Odisha.
          </p>
        </section>

        <div className="flex flex-wrap gap-3 border-t border-[#E2EEF8] pt-5 text-xs font-bold">
          <Link href="/privacy" className="rounded-full bg-[#E8F6FF] px-4 py-2 text-[#002970] hover:bg-[#00BAF2] hover:text-white">
            Read Privacy Policy →
          </Link>
          <Link href="/" className="rounded-full border border-[#E2EEF8] px-4 py-2 text-slate-600 hover:border-[#00BAF2]">
            <T k="Back to Home" />
          </Link>
        </div>
      </div>
    </div>
  );
}
