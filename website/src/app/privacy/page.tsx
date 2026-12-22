import type { Metadata } from 'next';
import Link from 'next/link';
import T from '@/components/T';
import { ShieldCheck, Lock, UserCheck, Mail, Trash2 } from 'lucide-react';
import LegalLink from '@/components/LegalLink';

export const metadata: Metadata = {
  title: 'Privacy Policy (DPDP Act 2023)',
  description:
    'Privacy Policy and Digital Personal Data Protection (DPDP) Act 2023 compliance statement for Aditya Media.',
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="rounded-2xl border border-[#CBE9FF] bg-[#E8F6FF] p-6 sm:p-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-bold text-[#002970] shadow-2xs">
          <ShieldCheck className="h-4 w-4 text-[#009865]" /><T k="DPDP Act 2023 Compliant" />
        </span>
        <h1 className="mt-3 text-2xl font-extrabold text-[#002970] sm:text-4xl">
          <T k="Privacy Policy" />
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          <T k="Aditya Media · Bhubaneswar, Odisha, India · Effective: 2026" /> · GSTIN: <span className="font-mono font-semibold text-[#002970]">21AANCR5316E1ZN</span>
        </p>
      </div>

      <div className="mt-8 space-y-6 rounded-2xl border border-[#E2EEF8] bg-white p-6 shadow-xs sm:p-8">
        <section>
          <h2 className="flex items-center gap-2 text-lg font-bold text-[#002970]">
            <UserCheck className="h-5 w-5 text-[#00BAF2]" /><T k="1. Data Fiduciary & Scope" />
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            <T
              k="Privacy scope"
              values={{
                company: <strong><T k="Aditya Media" /></strong>,
                act: <strong><T k="Digital Personal Data Protection Act, 2023 (DPDP Act)" /></strong>,
              }}
            />
          </p>
        </section>

        <section className="border-t border-[#E2EEF8] pt-5">
          <h2 className="flex items-center gap-2 text-lg font-bold text-[#002970]">
            <Lock className="h-5 w-5 text-[#00BAF2]" /><T k="2. Personal Data We Collect" />
          </h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-600">
            <li><strong><T k="Account & Authentication:" /></strong>{' '}<T k="Mobile phone number for OTP sign-in, plus optional Name, Email Address, and Gender during onboarding." /></li>
            <li><strong><T k="Personalisation Preferences:" /></strong>{' '}<T k="Selected language (Odia, English, or Hindi), Rasi (zodiac sign), and notification preferences." /></li>
            <li><strong><T k="Service Submissions:" /></strong>{' '}<T k="Acting audition applications, Kalyan Bima welfare KYC details, Medical & Doctor Consultancy requests, and Puraskara reward claims submitted voluntarily by you." /></li>
            <li><strong><T k="Subscriptions & Verification:" /></strong>{' '}<T k="Subscription status and verified member badge eligibility. Payment processing is handled via authorized payment gateways; we do not store full card or UPI credentials." /></li>
            <li><strong><T k="Device & Security Logs:" /></strong>{' '}<T k="Encrypted authentication tokens and push notification device tokens. We do not sell your personal data to third parties." /></li>
          </ul>
        </section>

        <section className="border-t border-[#E2EEF8] pt-5">
          <h2 className="text-lg font-bold text-[#002970]">
            <T k="3. Your Rights Under the DPDP Act, 2023" />
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            <T k="As a Data Principal, you have the right to: (a) access a summary of your personal data; (b) request correction or updating of inaccurate data; (c) withdraw consent and request permanent erasure of your account and personal data; and (d) nominate an individual or raise a grievance with our Data Protection Officer." />
          </p>
        </section>

        <section className="border-t border-[#E2EEF8] pt-5">
          <h2 className="flex items-center gap-2 text-lg font-bold text-[#002970]">
            <Trash2 className="h-5 w-5 text-[#D1453B]" /><T k="4. Account & Data Deletion" />
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            <T
              k="Deletion instructions"
              values={{
                portal: (
                  <LegalLink page="delete-account" className="font-bold text-[#002970] underline hover:text-[#00BAF2]">
                    <T k="Account Deletion Portal" />
                  </LegalLink>
                ),
              }}
            />
          </p>
        </section>

        <section className="border-t border-[#E2EEF8] pt-5">
          <h2 className="flex items-center gap-2 text-lg font-bold text-[#002970]">
            <Mail className="h-5 w-5 text-[#00BAF2]" /><T k="5. Grievance Redressal Officer" />
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            <T k="For any privacy questions, DPDP Act requests, or data concerns, contact:" />{' '}
            <a href="mailto:contact@adityamedia.in" className="font-bold text-[#002970] hover:text-[#00BAF2]">
              contact@adityamedia.in
            </a>{' '}
            <T k="· Aditya Media, Bhubaneswar, Odisha — 751001, India." />
          </p>
        </section>

        <div className="flex flex-wrap gap-3 border-t border-[#E2EEF8] pt-5 text-xs font-bold">
          <Link href="/terms" className="rounded-full bg-[#E8F6FF] px-4 py-2 text-[#002970] hover:bg-[#00BAF2] hover:text-white">
            <T k="Read Terms & Conditions →" />
          </Link>
          <Link href="/" className="rounded-full border border-[#E2EEF8] px-4 py-2 text-slate-600 hover:border-[#00BAF2]">
            <T k="Back to Home" />
          </Link>
        </div>
      </div>
    </div>
  );
}
