import type { Metadata } from 'next';
import Link from 'next/link';
import T from '@/components/T';
import { FileText, CheckCircle2, Scale, ShieldAlert, HeartPulse, Copyright, UserCheck } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Terms & Conditions',
  description:
    'Terms and Conditions of use for Aditya Media website, Android app, auditions, UGC moderation, DPDP Act 2023 duties, and Google Play compliance.',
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
          <T k="Aditya Media · Bhubaneswar, Odisha, India · Effective: 2026 · Last Updated: December 2026" />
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
          <h2 className="flex items-center gap-2 text-lg font-bold text-brown">
            <UserCheck className="h-5 w-5 text-amber" />
            <T k="2. Account Responsibility & DPDP Act Section 15 Duties" />
          </h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-600">
            <li>You agree to provide accurate, authentic information when creating an account or applying for auditions.</li>
            <li>Under <strong>Section 15 of the DPDP Act, 2023</strong>, users must not impersonate another person, suppress material information, register false/frivolous complaints, or upload unlawful data.</li>
            <li>Users under 18 years of age may use the service only with verifiable parental or lawful guardian consent.</li>
            <li>One account is maintained per verified WhatsApp mobile number; you are responsible for safeguarding your login OTP and device.</li>
          </ul>
        </section>

        <section className="border-t border-line pt-5">
          <h2 className="flex items-center gap-2 text-lg font-bold text-brown">
            <ShieldAlert className="h-5 w-5 text-amber" />
            <T k="3. User-Generated Content (UGC) & Google Play Safety Rules" />
          </h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-600">
            <li>Comments, village corrections, and audition submissions must be respectful, lawful, and relevant.</li>
            <li>Hate speech, harassment, defamation, sexually explicit material, violence, scams, spam, copyright infringement, or misleading health claims are strictly prohibited.</li>
            <li>Aditya Media reserves the right to hide, remove, or suspend offending content and accounts in accordance with Google Play UGC policies and the IT (Intermediary Guidelines) Rules, 2021.</li>
          </ul>
        </section>

        <section className="border-t border-line pt-5">
          <h2 className="text-lg font-bold text-brown">
            <T k="4. Content, News, Rasi Phal & Auditions" />
          </h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-600">
            <li>Regional news, Rasi Phal predictions, Jatra Shorts, and event schedules are published for informational and cultural entertainment purposes. Astrological readings are traditional guidance and not professional legal or financial advice.</li>
            <li>Acting audition submissions are reviewed by the Aditya Media casting team; submitting an application or receiving a serial number confirmation does not guarantee selection.</li>
            <li>Daily streak rewards, Dainika Quiz points, and referral bonuses are subject to fair-use verification and anti-abuse rules; points hold no cash value unless explicitly stated.</li>
          </ul>
        </section>

        <section className="border-t border-line pt-5">
          <h2 className="flex items-center gap-2 text-lg font-bold text-brown">
            <HeartPulse className="h-5 w-5 text-amber" />
            <T k="5. Health & Medical Disclaimer" />
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            General health guides in the <strong>Ama Sarira</strong> section are provided purely for educational awareness and are not a substitute for professional medical diagnosis, emergency care, or hospital treatment. In any medical emergency, please visit the nearest hospital immediately.
          </p>
        </section>

        <section className="border-t border-line pt-5">
          <h2 className="flex items-center gap-2 text-lg font-bold text-brown">
            <Copyright className="h-5 w-5 text-amber" />
            <T k="6. Intellectual Property & Open-Source Notice" />
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            All Aditya Media branding, logos, editorial content, and original media are protected under Indian copyright and trademark laws. Open-source libraries used in the Android application remain the property of their respective authors under their published licenses (see our <Link href="/privacy" className="font-bold text-brown underline hover:text-amber">Privacy Policy</Link> for the library list).
          </p>
        </section>

        <section className="border-t border-line pt-5">
          <h2 className="flex items-center gap-2 text-lg font-bold text-brown">
            <Scale className="h-5 w-5 text-amber" /><T k="7. Governing Law & Grievance Redressal" />
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            These Terms are governed by the laws of India, including the Information Technology Act, 2000, IT Rules 2021, and the Digital Personal Data Protection Act, 2023. Any disputes shall be subject to the exclusive jurisdiction of the courts in Bhubaneswar, Odisha. Grievance inquiries:{' '}
            <a href="mailto:contact@adityamedia.in" className="font-bold text-brown underline hover:text-amber">
              contact@adityamedia.in
            </a>.
          </p>
        </section>

        <div className="flex flex-wrap gap-3 border-t border-line pt-5 text-xs font-bold">
          <Link href="/privacy" className="rounded-full bg-subtle px-4 py-2 text-brown hover:bg-amber hover:text-white">
            <T k="Read Privacy Policy →" />
          </Link>
          <Link href="/delete-account" className="rounded-full bg-red-50 px-4 py-2 text-[#D1453B] hover:bg-[#D1453B] hover:text-white">
            <T k="Account Deletion →" />
          </Link>
          <Link href="/" className="rounded-full border border-line px-4 py-2 text-slate-600 hover:border-amber">
            <T k="Back to Home" />
          </Link>
        </div>
      </div>
    </div>
  );
}
