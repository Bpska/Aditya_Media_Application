import type { Metadata } from 'next';
import Link from 'next/link';
import T from '@/components/T';
import { ShieldCheck, Lock, UserCheck, Mail, Trash2 } from 'lucide-react';
import { PUBLIC_API } from '@/lib/api';

export const metadata: Metadata = {
  title: 'Privacy Policy (DPDP Act 2023)',
  description:
    'Privacy Policy and Digital Personal Data Protection (DPDP) Act 2023 compliance statement for Aditya Foods & Media.',
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="rounded-2xl border border-[#CBE9FF] bg-[#E8F6FF] p-6 sm:p-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-bold text-[#002970] shadow-2xs">
          <ShieldCheck className="h-4 w-4 text-[#009865]" /> DPDP Act 2023 Compliant
        </span>
        <h1 className="mt-3 text-2xl font-extrabold text-[#002970] sm:text-4xl">
          <T k="Privacy Policy" />
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Aditya Food &amp; Media · Bhubaneswar, Odisha, India · Effective: 2026
        </p>
      </div>

      <div className="mt-8 space-y-6 rounded-2xl border border-[#E2EEF8] bg-white p-6 shadow-xs sm:p-8">
        <section>
          <h2 className="flex items-center gap-2 text-lg font-bold text-[#002970]">
            <UserCheck className="h-5 w-5 text-[#00BAF2]" /> 1. Data Fiduciary &amp; Scope
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            This Privacy Policy governs the collection, processing, and protection of personal data by <strong>Aditya Food &amp; Media</strong> (&ldquo;Aditya Media&rdquo;, &ldquo;we&rdquo;, &ldquo;our&rdquo;) across our Android mobile application and website in accordance with the <strong>Digital Personal Data Protection Act, 2023 (DPDP Act)</strong> of India.
          </p>
        </section>

        <section className="border-t border-[#E2EEF8] pt-5">
          <h2 className="flex items-center gap-2 text-lg font-bold text-[#002970]">
            <Lock className="h-5 w-5 text-[#00BAF2]" /> 2. Personal Data We Collect
          </h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-600">
            <li><strong>Account &amp; Authentication:</strong> Mobile phone number for OTP sign-in, plus optional Name, Email Address, and Gender during onboarding.</li>
            <li><strong>Personalisation Preferences:</strong> Selected language (Odia, English, or Hindi), Rasi (zodiac sign), and notification preferences.</li>
            <li><strong>Service Submissions:</strong> Acting audition applications, Kalyan Bima welfare KYC details, Medical &amp; Doctor Consultancy requests, and Puraskara reward claims submitted voluntarily by you.</li>
            <li><strong>Subscriptions &amp; Verification:</strong> Subscription status and verified member badge eligibility. Payment processing is handled via authorized payment gateways; we do not store full card or UPI credentials.</li>
            <li><strong>Device &amp; Security Logs:</strong> Encrypted authentication tokens and push notification device tokens. We do <strong>not</strong> sell your personal data to third parties.</li>
          </ul>
        </section>

        <section className="border-t border-[#E2EEF8] pt-5">
          <h2 className="text-lg font-bold text-[#002970]">
            3. Your Rights Under the DPDP Act, 2023
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            As a Data Principal, you have the right to: (a) access a summary of your personal data; (b) request correction or updating of inaccurate data; (c) withdraw consent and request permanent erasure of your account and personal data; and (d) nominate an individual or raise a grievance with our Data Protection Officer.
          </p>
        </section>

        <section className="border-t border-[#E2EEF8] pt-5">
          <h2 className="flex items-center gap-2 text-lg font-bold text-[#002970]">
            <Trash2 className="h-5 w-5 text-[#D1453B]" /> 4. Account &amp; Data Deletion
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            You may request permanent deletion of your account and associated personal data at any time through our{' '}
            <a href={`${PUBLIC_API}/legal/delete-account`} target="_blank" rel="noreferrer" className="font-bold text-[#002970] underline hover:text-[#00BAF2]">
              Account Deletion Portal
            </a>{' '}
            or by emailing our Grievance Officer.
          </p>
        </section>

        <section className="border-t border-[#E2EEF8] pt-5">
          <h2 className="flex items-center gap-2 text-lg font-bold text-[#002970]">
            <Mail className="h-5 w-5 text-[#00BAF2]" /> 5. Grievance Redressal Officer
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            For any privacy questions, DPDP Act requests, or data concerns, contact:{' '}
            <a href="mailto:contact@adityafoodsandmedia.com" className="font-bold text-[#002970] hover:text-[#00BAF2]">
              contact@adityafoodsandmedia.com
            </a>{' '}
            · Aditya Food &amp; Media, Bhubaneswar, Odisha — 751001, India.
          </p>
        </section>

        <div className="flex flex-wrap gap-3 border-t border-[#E2EEF8] pt-5 text-xs font-bold">
          <Link href="/terms" className="rounded-full bg-[#E8F6FF] px-4 py-2 text-[#002970] hover:bg-[#00BAF2] hover:text-white">
            Read Terms &amp; Conditions →
          </Link>
          <Link href="/" className="rounded-full border border-[#E2EEF8] px-4 py-2 text-slate-600 hover:border-[#00BAF2]">
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
