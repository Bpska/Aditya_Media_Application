import type { Metadata } from 'next';
import Link from 'next/link';
import T from '@/components/T';
import {
  ShieldCheck,
  Lock,
  UserCheck,
  Mail,
  Trash2,
  FileCheck2,
  Database,
  Baby,
  Scale,
  Smartphone,
  Globe,
  BellRing,
  CheckCircle2,
  XCircle,
} from 'lucide-react';

export const metadata: Metadata = {
  title: 'Privacy Policy (DPDP Act 2023)',
  description:
    'Comprehensive Privacy Policy, Google Play Data Safety disclosure, and India DPDP Act 2023 compliance statement for Aditya Media.',
};

const DATA_SAFETY_ROWS = [
  {
    type: 'Phone / WhatsApp Number',
    collected: 'Yes (at sign-in)',
    shared: 'OTP provider only (for verification)',
    purpose: 'Account login & security',
    encrypted: 'Yes (HTTPS / TLS)',
  },
  {
    type: 'Name & Email Address',
    collected: 'Yes (profile & auditions)',
    shared: 'No (email used for audition receipts)',
    purpose: 'Profile display & Serial Number email',
    encrypted: 'Yes (HTTPS / TLS)',
  },
  {
    type: 'Language, District & Rasi',
    collected: 'Optional user preference',
    shared: 'Never shared',
    purpose: 'Localized Odia / English / Hindi content',
    encrypted: 'Yes (HTTPS / TLS)',
  },
  {
    type: 'Audition & Community Submissions',
    collected: 'Voluntarily submitted by user',
    shared: 'Casting team review only',
    purpose: 'Audition shortlisting & community feed',
    encrypted: 'Yes (HTTPS / TLS)',
  },
  {
    type: 'Contacts, SMS, Call Logs, Background GPS',
    collected: 'Never collected',
    shared: 'Never shared',
    purpose: 'Not used by Aditya Media',
    encrypted: 'N/A',
  },
];

const PERMISSIONS = [
  {
    name: 'Internet & Network State',
    required: 'Required',
    reason: 'Loads live news, Rasi Phal, events, auditions, and videos over encrypted HTTPS.',
  },
  {
    name: 'Notifications (Android 13+)',
    required: 'Optional',
    reason: 'Delivers audition alerts, event reminders, and important updates. Can be turned off anytime.',
  },
  {
    name: 'Photo Picker / Media (System Picker)',
    required: 'Optional',
    reason: 'Used only when you explicitly choose a profile photo or save a festival greeting card.',
  },
  {
    name: 'SMS, Call Logs, Contacts, Background Location',
    required: 'Not Requested',
    reason: 'Aditya Media never requests or accesses sensitive background device data.',
  },
];

export default function PrivacyPage() {
  return (
    <div className="legal-page mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="interior-heading">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-bold text-brown shadow-2xs">
          <ShieldCheck className="h-4 w-4 text-[#009865]" />
          <T k="DPDP Act 2023 & Google Play Compliant" />
        </span>
        <h1 className="mt-3 text-2xl font-extrabold text-brown sm:text-4xl">
          <T k="Privacy Policy" />
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          <T k="Aditya Media · Bhubaneswar, Odisha, India · Effective: 2026 · Last Updated: December 2026" />
        </p>
      </div>

      {/* At-a-Glance Privacy Commitment Cards */}
      <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { icon: ShieldCheck, title: 'DPDP Act 2023', desc: 'Full Data Principal rights & grievance desk', tone: 'text-[#009865] bg-emerald-50' },
          { icon: Lock, title: 'HTTPS / TLS', desc: 'All app & web traffic encrypted in transit', tone: 'text-brown bg-subtle' },
          { icon: XCircle, title: 'Zero Data Selling', desc: 'We never sell or rent your personal data', tone: 'text-amber bg-amber-50' },
          { icon: Trash2, title: 'Instant Erasure', desc: 'Delete your account anytime inside the app', tone: 'text-[#D1453B] bg-red-50' },
        ].map(({ icon: Icon, title, desc, tone }) => (
          <div key={title} className="rounded-2xl border border-line bg-white p-4 shadow-2xs">
            <span className={`inline-flex h-9 w-9 items-center justify-center rounded-xl ${tone}`}>
              <Icon className="h-4 w-4" />
            </span>
            <p className="mt-2.5 text-sm font-bold text-brown-deep">{title}</p>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{desc}</p>
          </div>
        ))}
      </div>

      <div className="mt-10 space-y-8">
        <section>
          <h2 className="flex items-center gap-2 text-lg font-bold text-brown">
            <UserCheck className="h-5 w-5 text-amber" />
            <T k="1. Data Fiduciary & Scope" />
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            <strong>Aditya Media</strong> (&ldquo;we&rdquo;, &ldquo;our&rdquo;, &ldquo;us&rdquo;) acts as the{' '}
            <strong>Data Fiduciary</strong> under India&rsquo;s{' '}
            <strong>Digital Personal Data Protection Act, 2023 (DPDP Act)</strong> and the Information Technology Act, 2000 (including IT Rules, 2021).
            This Privacy Policy governs personal data collected and processed across our website
            (<strong>adityamedia.in</strong>) and the official <strong>Aditya Media Android Application</strong>.
          </p>
        </section>

        <section className="border-t border-line pt-5">
          <h2 className="flex items-center gap-2 text-lg font-bold text-brown">
            <Lock className="h-5 w-5 text-amber" />
            <T k="2. Personal Data We Collect & Google Play Data Safety Summary" />
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            We strictly enforce <strong>Data Minimization</strong> and <strong>Purpose Limitation</strong>, collecting only information required for the core features you choose to use:
          </p>
          <div className="mt-4 overflow-x-auto rounded-2xl border border-line bg-white">
            <table className="w-full min-w-[600px] text-left text-xs">
              <thead className="border-b border-line bg-subtle/60 text-[11px] font-bold uppercase tracking-wider text-brown">
                <tr>
                  <th className="px-4 py-3">Data Type</th>
                  <th className="px-4 py-3">Collected</th>
                  <th className="px-4 py-3">Shared</th>
                  <th className="px-4 py-3">Purpose</th>
                  <th className="px-4 py-3">Encrypted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-slate-600">
                {DATA_SAFETY_ROWS.map((r) => (
                  <tr key={r.type}>
                    <td className="px-4 py-3 font-semibold text-brown-deep">{r.type}</td>
                    <td className="px-4 py-3">{r.collected}</td>
                    <td className="px-4 py-3">{r.shared}</td>
                    <td className="px-4 py-3">{r.purpose}</td>
                    <td className="px-4 py-3 font-medium text-[#009865]">{r.encrypted}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="border-t border-line pt-5">
          <h2 className="flex items-center gap-2 text-lg font-bold text-brown">
            <Smartphone className="h-5 w-5 text-amber" />
            <T k="3. Android App Permissions Transparency" />
          </h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {PERMISSIONS.map((p) => (
              <div key={p.name} className="rounded-2xl border border-line bg-white p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-brown-deep">{p.name}</p>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      p.required === 'Not Requested'
                        ? 'bg-emerald-50 text-[#009865]'
                        : p.required === 'Optional'
                          ? 'bg-amber-50 text-amber'
                          : 'bg-subtle text-brown'
                    }`}
                  >
                    {p.required}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{p.reason}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="border-t border-line pt-5">
          <h2 className="flex items-center gap-2 text-lg font-bold text-brown">
            <FileCheck2 className="h-5 w-5 text-amber" />
            <T k="4. Explicit Consent & Right to Withdraw Consent (Section 6, DPDP Act)" />
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Personal data is processed strictly on the basis of your <strong>free, specific, informed, unconditional, and unambiguous consent</strong>. You may withdraw your consent at any time by turning off optional features in Profile settings or deleting your account. Withdrawal of consent stops further processing without affecting lawful processing completed earlier.
          </p>
        </section>

        <section className="border-t border-line pt-5">
          <h2 className="flex items-center gap-2 text-lg font-bold text-brown">
            <Globe className="h-5 w-5 text-amber" />
            <T k="5. Third-Party Processors, Cookies & Embedded Media" />
          </h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-600">
            <li><strong>WhatsApp OTP Delivery:</strong> Your phone number is transmitted securely to our authorized OTP gateway solely to deliver your one-time login verification code.</li>
            <li><strong>Transactional Email (SMTP):</strong> Your email address is used solely to send your official Audition Registration confirmation and unique Serial Number.</li>
            <li><strong>Embedded Videos:</strong> Official YouTube videos embedded on our Media page are subject to Google / YouTube&rsquo;s privacy policies when played.</li>
            <li><strong>Essential Cookies Only:</strong> Our website stores only essential language preference cookies (Odia / English / Hindi) and never runs third-party ad-tracking cookies.</li>
          </ul>
        </section>

        <section className="border-t border-line pt-5">
          <h2 className="flex items-center gap-2 text-lg font-bold text-brown">
            <Database className="h-5 w-5 text-amber" />
            <T k="6. Data Security, Retention & CERT-In Incident Response" />
          </h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-600">
            <li><strong>Encryption in Transit:</strong> 100% of API, website, and authentication traffic is encrypted using HTTPS / TLS.</li>
            <li><strong>Strict Access Control:</strong> Role-based staff permissions, hashed passwords, revocable refresh sessions, and immutable audit logs protect stored records.</li>
            <li><strong>Data Breach Notification:</strong> In the unlikely event of a personal data breach, Aditya Media follows CERT-In incident response timelines and notifies the Data Protection Board of India and affected users as required by Section 8(6) of the DPDP Act, 2023.</li>
            <li><strong>Retention Limit:</strong> Personal data is kept only while your account is active or as required by applicable Indian law.</li>
          </ul>
        </section>

        <section className="border-t border-line pt-5">
          <h2 className="flex items-center gap-2 text-lg font-bold text-brown">
            <Baby className="h-5 w-5 text-amber" />
            <T k="7. Children’s Privacy (Section 9, DPDP Act)" />
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Individuals under 18 years of age must obtain verifiable parental or lawful guardian consent before creating an account or applying for auditions. Aditya Media does not conduct behavioral monitoring, profiling, or targeted advertising directed at children.
          </p>
        </section>

        <section className="border-t border-line pt-5">
          <h2 className="flex items-center gap-2 text-lg font-bold text-brown">
            <Scale className="h-5 w-5 text-amber" />
            <T k="8. Your Rights as a Data Principal (Sections 11–14, DPDP Act)" />
          </h2>
          <ul className="mt-2 space-y-2 text-sm text-slate-600">
            <li className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#009865]" /><span><strong>Right to Access:</strong> Obtain a summary of your personal data processed by Aditya Media.</span></li>
            <li className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#009865]" /><span><strong>Right to Correction &amp; Completion:</strong> Edit your profile name, email, district, or preferences anytime in the app.</span></li>
            <li className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#009865]" /><span><strong>Right to Erasure:</strong> Permanently delete your account and associated personal data via Profile or our <Link href="/delete-account" className="font-bold text-brown underline hover:text-amber">Account Deletion Page</Link>.</span></li>
            <li className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#009865]" /><span><strong>Right to Grievance Redressal &amp; Nomination:</strong> Escalate any privacy concern to our Grievance Officer or nominate an individual to exercise your rights in the event of incapacity or death.</span></li>
          </ul>
        </section>

        <section className="border-t border-line pt-5">
          <h2 className="flex items-center gap-2 text-lg font-bold text-brown">
            <BellRing className="h-5 w-5 text-amber" />
            <T k="9. Policy Updates" />
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            We may update this Privacy Policy periodically to reflect regulatory updates or new features. Material changes will be posted on this page with an updated effective date and announced via in-app notice.
          </p>
        </section>

        <section className="border-t border-line pt-5">
          <h2 className="flex items-center gap-2 text-lg font-bold text-brown">
            <Mail className="h-5 w-5 text-amber" />
            <T k="10. Grievance Redressal Officer" />
          </h2>
          <div className="mt-3 rounded-2xl border border-line bg-white p-5 text-sm text-slate-600 shadow-2xs">
            <p className="font-bold text-brown">Data Protection &amp; Grievance Officer — Aditya Media</p>
            <p className="mt-1.5">
              Email:{' '}
              <a href="mailto:contact@adityamedia.in" className="font-bold text-brown underline hover:text-amber">
                contact@adityamedia.in
              </a>
            </p>
            <p className="mt-1">Address: Aditya Media, Bhubaneswar, Khordha, Odisha — 751001, India</p>
            <p className="mt-1.5 text-xs text-slate-500">
              All DPDP Act access, correction, erasure, and grievance requests are acknowledged promptly and resolved within 7 working days.
            </p>
          </div>
        </section>

        <div className="flex flex-wrap gap-3 border-t border-line pt-5 text-xs font-bold">
          <Link href="/terms" className="rounded-full bg-subtle px-4 py-2 text-brown hover:bg-amber hover:text-white">
            <T k="Read Terms & Conditions →" />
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
