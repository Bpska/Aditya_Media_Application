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
  Package,
  AlertTriangle,
  HeartPulse,
  MessageSquareWarning,
} from 'lucide-react';

export const metadata: Metadata = {
  title: 'Privacy Policy — DPDP Act 2023 & Google Play Compliance',
  description:
    'Complete Privacy Policy, India Digital Personal Data Protection Act (DPDP Act 2023) rules, Google Play Data Safety disclosure, permissions, and open-source SDK disclosures for Aditya Media.',
};

const DATA_SAFETY_ROWS = [
  {
    type: 'Phone / WhatsApp Number',
    collected: 'Yes (required at sign-in)',
    shared: 'WhatsApp OTP gateway only',
    purpose: 'Account auth, OTP verification & security',
    encrypted: 'Yes (HTTPS / TLS)',
  },
  {
    type: 'Name & Email Address',
    collected: 'Yes (profile & auditions)',
    shared: 'SMTP mail service only (receipts)',
    purpose: 'Profile display & Audition Serial Number email',
    encrypted: 'Yes (HTTPS / TLS)',
  },
  {
    type: 'Gender, Language, District & Rasi',
    collected: 'Optional user preference',
    shared: 'Never shared',
    purpose: 'Localized Odia / English / Hindi content',
    encrypted: 'Yes (HTTPS / TLS)',
  },
  {
    type: 'Audition & Community Submissions',
    collected: 'Voluntarily submitted by user',
    shared: 'Aditya Media casting & moderation team',
    purpose: 'Audition shortlisting & community feed',
    encrypted: 'Yes (HTTPS / TLS)',
  },
  {
    type: 'App Activity (Likes, Bookmarks, Quizzes)',
    collected: 'Yes (while signed in)',
    shared: 'Never shared with third-party advertisers',
    purpose: 'Saved auditions, streaks, rewards & history',
    encrypted: 'Yes (HTTPS / TLS)',
  },
  {
    type: 'Auth Tokens & Device Binding Hash',
    collected: 'Generated automatically',
    shared: 'Never shared',
    purpose: 'Encrypted session management & fraud prevention',
    encrypted: 'Yes (Keystore / SHA-256)',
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
    name: 'android.permission.INTERNET',
    required: 'Declared',
    reason:
      'Loads live news, Rasi Phal, events, auditions, and videos over encrypted HTTPS/TLS only (cleartext HTTP is disabled).',
  },
  {
    name: 'Android System Share & Photo / Media',
    required: 'Optional',
    reason:
      'Used strictly through OS-mediated actions when you choose to share a festival greeting card or save media.',
  },
  {
    name: 'Notifications (OS-level toggle)',
    required: 'Optional',
    reason:
      'Delivers audition updates, event reminders, and important app alerts. Disable anytime in device settings.',
  },
  {
    name: 'SMS, Call Logs, Contacts, Camera, Mic, Background GPS',
    required: 'Not Requested',
    reason:
      'Aditya Media does not declare or request any restricted or background sensitive device permissions.',
  },
];

const APP_LIBRARIES = [
  { name: 'flutter_riverpod', purpose: 'Client state management (no data transmission)' },
  { name: 'go_router', purpose: 'In-app screen navigation & deep linking' },
  { name: 'dio', purpose: 'Encrypted HTTPS API communication & retry handling' },
  { name: 'flutter_secure_storage', purpose: 'Hardware-backed Android Keystore storage for auth tokens' },
  { name: 'cached_network_image', purpose: 'Local image caching for faster, lower-data browsing' },
  { name: 'shared_preferences', purpose: 'Local language, theme & non-sensitive UI preferences' },
  { name: 'video_player', purpose: 'Playback of official Jatra Shorts & media videos' },
  { name: 'google_fonts', purpose: 'Display typography rendering (bundled fonts prioritized)' },
  { name: 'url_launcher', purpose: 'Opens external links (Privacy Policy, Google Play, YouTube)' },
  { name: 'share_plus & screenshot', purpose: 'Generates & shares festival greeting cards via Android Share sheet' },
  { name: 'path_provider', purpose: 'Temporary local cache path for greeting cards & media' },
  { name: 'intl', purpose: 'Localized date, time & number formatting (Odia / English / Hindi)' },
  { name: 'flutter_displaymode', purpose: 'High-refresh-rate smooth scrolling on supported Android devices' },
  { name: 'material_ui / cupertino_ui / cupertino_icons', purpose: 'Accessible UI components & iconography' },
];

const THIRD_PARTY_PROCESSORS = [
  {
    name: 'Renflair WhatsApp OTP Gateway',
    role: 'Data Processor',
    data: 'Phone number (+91) & one-time code',
    purpose: 'Solely to deliver your login verification OTP securely.',
  },
  {
    name: 'SMTP Transactional Email Service',
    role: 'Data Processor',
    data: 'Email address, applicant name & serial number',
    purpose: 'Solely to send Audition Registration confirmation receipts.',
  },
  {
    name: 'Google / YouTube Embedded Player',
    role: 'Independent Controller (when played)',
    data: 'Standard playback telemetry by YouTube',
    purpose: 'Playing embedded official videos on the Media page.',
  },
  {
    name: 'S3-Compatible Object Storage & CDN',
    role: 'Data Processor',
    data: 'Public images, posters & uploaded media assets',
    purpose: 'Fast, encrypted delivery of media assets.',
  },
];

const DPDP_PRINCIPLES = [
  { section: 'Section 4 & 5', title: 'Lawful Purpose & Notice', desc: 'Data is processed only after clear, itemized notice describing what is collected and why.' },
  { section: 'Section 6', title: 'Free & Informed Consent', desc: 'Consent is free, specific, informed, unambiguous, and can be withdrawn anytime with equal ease.' },
  { section: 'Section 7', title: 'Legitimate Uses', desc: 'Limited strictly to requested services, security, fraud prevention, and statutory legal duties.' },
  { section: 'Section 8(1)–(5)', title: 'Accuracy, Minimization & Security', desc: 'Reasonable security safeguards (Argon2id, TLS, RBAC, audit logs) protect complete & accurate records.' },
  { section: 'Section 8(6)', title: 'Breach Notification', desc: 'CERT-In & Data Protection Board of India notifications plus affected-user alerts upon any personal data breach.' },
  { section: 'Section 8(7)', title: 'Storage Limitation', desc: 'Personal data is erased once the purpose is served or when consent is withdrawn, unless law mandates retention.' },
  { section: 'Section 9', title: 'Children’s Protection', desc: 'Verifiable parental/guardian consent for under-18 users; zero behavioral tracking or targeted ads to minors.' },
  { section: 'Section 11–14', title: 'Data Principal Rights', desc: 'Right to access, correction, completion, erasure, grievance redressal, and nomination.' },
  { section: 'Section 15', title: 'Data Principal Duties', desc: 'Users must provide authentic information, not impersonate others, and avoid false/frivolous complaints.' },
  { section: 'Section 16', title: 'Cross-Border Transfers', desc: 'Any processing outside India complies with Central Government notifications and restricted-territory rules.' },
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
          { icon: Lock, title: 'HTTPS / Argon2id', desc: 'TLS in transit & strong cryptographic hashing', tone: 'text-brown bg-subtle' },
          { icon: XCircle, title: 'Zero Data Selling', desc: 'We never sell, rent, or broker personal data', tone: 'text-amber bg-amber-50' },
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
            <T k="1. Data Fiduciary & Legal Scope" />
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            <strong>Aditya Media</strong> (&ldquo;we&rdquo;, &ldquo;our&rdquo;, &ldquo;us&rdquo;) acts as the{' '}
            <strong>Data Fiduciary</strong> under India&rsquo;s{' '}
            <strong>Digital Personal Data Protection Act, 2023 (DPDP Act)</strong>, the DPDP Rules, the Information Technology Act, 2000, the IT (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021, and CERT-In Cyber Security Directions. This Privacy Policy applies to <strong>adityamedia.in</strong> and the official <strong>Aditya Media Android Application</strong> (<code>com.logisaar.adityamedia.aditya_media</code>).
          </p>
        </section>

        <section className="border-t border-line pt-5">
          <h2 className="flex items-center gap-2 text-lg font-bold text-brown">
            <FileCheck2 className="h-5 w-5 text-amber" />
            <T k="2. Complete DPDP Act, 2023 Compliance Matrix" />
          </h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {DPDP_PRINCIPLES.map((item) => (
              <div key={item.section} className="rounded-2xl border border-line bg-white p-4">
                <span className="inline-block rounded-full bg-subtle px-2.5 py-0.5 text-[10px] font-bold text-brown">
                  {item.section}
                </span>
                <p className="mt-2 text-sm font-bold text-brown-deep">{item.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="border-t border-line pt-5">
          <h2 className="flex items-center gap-2 text-lg font-bold text-brown">
            <Lock className="h-5 w-5 text-amber" />
            <T k="3. Google Play Data Safety Disclosure" />
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            In accordance with Google Play Console&rsquo;s <strong>Data Safety</strong> requirements, the table below discloses exactly what data the app collects, why it is processed, whether it is shared, and how it is protected:
          </p>
          <div className="mt-4 overflow-x-auto rounded-2xl border border-line bg-white">
            <table className="w-full min-w-[640px] text-left text-xs">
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
            <T k="4. Android Manifest Permissions Transparency" />
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Our Android manifest enforces <strong>least privilege</strong> (<code>android:allowBackup=&quot;false&quot;</code>, <code>android:usesCleartextTraffic=&quot;false&quot;</code>) and declares <strong>only</strong> network access directly.
          </p>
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
            <Package className="h-5 w-5 text-amber" />
            <T k="5. App Libraries & Open-Source SDK Disclosure" />
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            In compliance with Google Play&rsquo;s <strong>SDK Requirements</strong> and software transparency practices, the Aditya Media Android application uses the following vetted libraries and does <strong>not</strong> include hidden ad-networks, spyware, or cross-app tracking SDKs:
          </p>
          <div className="mt-4 overflow-x-auto rounded-2xl border border-line bg-white">
            <table className="w-full min-w-[520px] text-left text-xs">
              <thead className="border-b border-line bg-subtle/60 text-[11px] font-bold uppercase tracking-wider text-brown">
                <tr>
                  <th className="px-4 py-3">Library / Package</th>
                  <th className="px-4 py-3">Purpose &amp; Privacy Behavior</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-slate-600">
                {APP_LIBRARIES.map((lib) => (
                  <tr key={lib.name}>
                    <td className="px-4 py-2.5 font-mono font-semibold text-brown-deep">{lib.name}</td>
                    <td className="px-4 py-2.5">{lib.purpose}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="border-t border-line pt-5">
          <h2 className="flex items-center gap-2 text-lg font-bold text-brown">
            <Globe className="h-5 w-5 text-amber" />
            <T k="6. Third-Party Data Processors & Cookies" />
          </h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {THIRD_PARTY_PROCESSORS.map((tp) => (
              <div key={tp.name} className="rounded-2xl border border-line bg-white p-4">
                <p className="text-sm font-bold text-brown-deep">{tp.name}</p>
                <p className="text-[11px] font-semibold text-amber">{tp.role}</p>
                <p className="mt-1.5 text-xs text-slate-600"><strong>Data:</strong> {tp.data}</p>
                <p className="mt-0.5 text-xs text-slate-600"><strong>Purpose:</strong> {tp.purpose}</p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs leading-relaxed text-slate-600">
            <strong>Essential Cookies Only:</strong> Our website uses essential session/language preference cookies (Odia / English / Hindi) and does not deploy third-party advertising trackers. Admin Panel cookies are strictly <code>httpOnly</code>, <code>secure</code>, and <code>SameSite=Strict</code>.
          </p>
        </section>

        <section className="border-t border-line pt-5">
          <h2 className="flex items-center gap-2 text-lg font-bold text-brown">
            <MessageSquareWarning className="h-5 w-5 text-amber" />
            <T k="7. Google Play User-Generated Content (UGC) Policy" />
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Users may submit comments, village corrections, and audition applications. Hate speech, harassment, obscene content, impersonation, spam, or illegal material are strictly prohibited. Aditya Media provides in-app moderation, staff review queues, content removal, and account suspension controls to keep the community safe.
          </p>
        </section>

        <section className="border-t border-line pt-5">
          <h2 className="flex items-center gap-2 text-lg font-bold text-brown">
            <HeartPulse className="h-5 w-5 text-amber" />
            <T k="8. Health Content & Medical Disclaimer (Google Play Health Policy)" />
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            <strong>Ama Sarira</strong> health guides and educational articles are published strictly for general wellness awareness and informational purposes. They are <strong>not</strong> a substitute for emergency medical diagnosis or treatment. In a medical emergency, contact local emergency services or visit the nearest hospital immediately.
          </p>
        </section>

        <section className="border-t border-line pt-5">
          <h2 className="flex items-center gap-2 text-lg font-bold text-brown">
            <Database className="h-5 w-5 text-amber" />
            <T k="9. Security Safeguards, Retention & Breach Notification" />
          </h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-600">
            <li><strong>Encryption:</strong> 100% HTTPS/TLS in transit (HSTS preload enforced), hardware-backed Android Keystore for tokens, and <strong>Argon2id</strong> password hashing.</li>
            <li><strong>Access &amp; Resilience:</strong> Role-based staff permissions (RBAC), refresh token rotation with reuse theft detection, single-use password reset links, CSRF/CSP defenses, distributed rate limiting, and daily encrypted database backups.</li>
            <li><strong>Incident Response:</strong> Personal data breaches are handled per CERT-In directives and reported to the Data Protection Board of India and affected users under <strong>Section 8(6) of the DPDP Act, 2023</strong>.</li>
            <li><strong>Retention Limit:</strong> Personal data is retained only while your account is active or as legally mandated under Indian tax/audit laws.</li>
          </ul>
        </section>

        <section className="border-t border-line pt-5">
          <h2 className="flex items-center gap-2 text-lg font-bold text-brown">
            <Baby className="h-5 w-5 text-amber" />
            <T k="10. Children’s Privacy & Google Play Families Policy" />
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Users under 18 years of age must obtain verifiable parental or lawful guardian consent before creating an account or submitting audition applications (Section 9, DPDP Act, 2023). Aditya Media does not conduct behavioral monitoring, profiling, or targeted advertising directed at children.
          </p>
        </section>

        <section className="border-t border-line pt-5">
          <h2 className="flex items-center gap-2 text-lg font-bold text-brown">
            <Scale className="h-5 w-5 text-amber" />
            <T k="11. Your Rights as a Data Principal (Sections 11–14, DPDP Act)" />
          </h2>
          <ul className="mt-2 space-y-2 text-sm text-slate-600">
            <li className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#009865]" /><span><strong>Right to Access:</strong> Request a summary of your personal data processed by Aditya Media and the identities of processors.</span></li>
            <li className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#009865]" /><span><strong>Right to Correction &amp; Updating:</strong> Update your name, email, district, or preferences anytime in the app Profile.</span></li>
            <li className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#009865]" /><span><strong>Right to Erasure &amp; Consent Withdrawal:</strong> Delete your account immediately inside the app or via our <Link href="/delete-account" className="font-bold text-brown underline hover:text-amber">Account Deletion Page</Link>.</span></li>
            <li className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#009865]" /><span><strong>Right to Nomination:</strong> Nominate another individual to exercise your DPDP rights in the event of death or incapacity.</span></li>
            <li className="flex items-start gap-2"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#009865]" /><span><strong>Right to Grievance Redressal:</strong> Contact our Grievance Officer below; if unresolved, you may escalate to the <strong>Data Protection Board of India</strong>.</span></li>
          </ul>
        </section>

        <section className="border-t border-line pt-5">
          <h2 className="flex items-center gap-2 text-lg font-bold text-brown">
            <AlertTriangle className="h-5 w-5 text-amber" />
            <T k="12. Policy Updates" />
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            We update this Privacy Policy whenever regulations, app libraries, or platform features change. Material updates are posted on this page with the revised date and notified in-app when required.
          </p>
        </section>

        <section className="border-t border-line pt-5">
          <h2 className="flex items-center gap-2 text-lg font-bold text-brown">
            <Mail className="h-5 w-5 text-amber" />
            <T k="13. Grievance Redressal Officer & Escalation" />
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
              All DPDP Act access, correction, erasure, nomination, and grievance requests are acknowledged within <strong>24–48 hours</strong> and resolved within <strong>7 working days</strong> (maximum 30 days under IT Rules, 2021).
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
