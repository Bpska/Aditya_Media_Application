export interface LegalInfo {
  appName: string;
  owner: string;
  developer: string;
  email: string;
  city: string;
  updated: string;
}

// These values come from env vars set by the deployer, not request/query input, so this
// is defense-in-depth rather than a fix for an exploitable path — but it's free, and a
// misconfigured env var should never be able to break out of its slot in the HTML.
function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
export function escInfo(i: LegalInfo): LegalInfo {
  return {
    appName: esc(i.appName),
    owner: esc(i.owner),
    developer: esc(i.developer),
    email: esc(i.email),
    city: esc(i.city),
    updated: esc(i.updated),
  };
}

// Callers pass an already-escaped LegalInfo (see escInfo below) plus a body string they
// built from that same escaped info, so nothing here needs to escape a second time.
export const shell = (title: string, i: LegalInfo, body: string) => {
  const safeTitle = esc(title);
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${safeTitle} - ${i.appName}</title>
<style>
body{margin:0;font:16px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans",sans-serif;color:#111312;background:#F6F8F8}
main{max-width:760px;margin:0 auto;padding:32px 20px 64px}
h1{font-size:28px;margin:0 0 4px}h2{font-size:19px;margin:28px 0 8px;color:#1E5A62}
.muted{color:#6B7A7A;font-size:14px}a{color:#2F7F89}li{margin:4px 0}
.card{background:#fff;border:1px solid #DDE4E4;border-radius:12px;padding:16px 20px;margin:16px 0}
</style></head><body><main>
<h1>${safeTitle}</h1><p class="muted">${i.appName} &middot; Last updated ${i.updated}</p>
${body}
<p class="muted" style="margin-top:40px">${i.appName} is operated by ${i.owner}, ${i.city}. App developed by ${i.developer}. Contact: <a href="mailto:${i.email}">${i.email}</a></p>
</main></body></html>`;
};

export const privacyPage = (raw: LegalInfo) => {
  const i = escInfo(raw);
  return shell(
    'Privacy Policy',
    i,
    `
<p>This policy explains what information ${i.appName} collects, why, and the choices you have. It follows India's Digital Personal Data Protection Act, 2023 and Google Play's User Data policy.</p>
<h2>Information we collect</h2>
<ul>
<li><b>Mobile number</b> &ndash; to sign you in with a one-time password (OTP).</li>
<li><b>Profile details you choose to add</b> &ndash; name, photo, preferred language, your rasi and your village.</li>
<li><b>Activity in the app</b> &ndash; articles read, likes, comments, poll and quiz answers, check-in streak, points and referrals.</li>
<li><b>AI assistant messages</b> &ndash; questions you type into the in-app assistant.</li>
<li><b>Device and technical data</b> &ndash; app version, device model, crash logs and a push-notification token.</li>
</ul>
<p>We do not collect your contacts, SMS messages, precise location, photos or files unless you choose to upload content.</p>
<h2>How we use it</h2>
<ul><li>To provide the app: login, personalised news, astrology, village directory, rewards.</li>
<li>To send notifications you can turn off at any time.</li><li>To keep the service secure, prevent fraud and fix problems.</li></ul>
<h2>Third-party services</h2>
<p>We use trusted providers to run the app: cloud hosting and database, an SMS provider for OTP, a content delivery network for images and videos, Firebase Cloud Messaging for notifications, and a third-party AI provider for the assistant. Assistant messages are sent to the AI provider only to generate a reply. These providers process data on our behalf and may not use it for their own purposes.</p>
<h2>Sharing</h2>
<p>We do not sell your personal data. We share it only with the providers above, or when required by law.</p>
<h2>Security and retention</h2>
<p>All data is encrypted in transit (HTTPS). We keep your data while your account is active. When you delete your account, your personal data is deleted within 30 days; limited security and legal records may be kept for up to 90 days.</p>
<h2>Your rights</h2>
<p>You can view and edit your profile in the app, and delete your account at any time from <b>Profile &rarr; Delete my account</b> or via our <a href="delete-account">account deletion page</a>. You may also contact us to access or correct your data.</p>
<h2>Children</h2>
<p>${i.appName} is not directed at children under 13 and we do not knowingly collect their data.</p>
<h2>Changes</h2>
<p>We will post any changes on this page and update the date above.</p>`,
  );
};

export const termsPage = (raw: LegalInfo) => {
  const i = escInfo(raw);
  return shell(
    'Terms of Service',
    i,
    `
<p>By using ${i.appName} you agree to these terms.</p>
<h2>Your account</h2><p>You sign in with your own mobile number and are responsible for activity on your account.</p>
<h2>Content</h2><p>News, astrology and other content are provided for information only. Astrology predictions are for general guidance and entertainment. AI assistant answers may be inaccurate and should not be relied on for important decisions.</p>
<h2>Acceptable use</h2><ul><li>No abusive, hateful, illegal or misleading comments.</li><li>No attempts to misuse referrals or points (for example fake accounts).</li><li>No interference with the app or its servers.</li></ul>
<p>We may remove content or suspend accounts that break these rules.</p>
<h2>Points and rewards</h2><p>Points from check-ins, quizzes and referrals have no cash value and can be changed or withdrawn if misused.</p>
<h2>Liability</h2><p>The app is provided "as is". To the extent allowed by law, ${i.owner} is not liable for indirect losses from using the app.</p>
<h2>Law</h2><p>These terms are governed by the laws of India, with courts in Bhubaneswar, Odisha having jurisdiction.</p>`,
  );
};

export const deletePage = (raw: LegalInfo) => {
  const i = escInfo(raw);
  return shell(
    'Delete your account and data',
    i,
    `
<div class="card"><b>Fastest way &ndash; in the app</b><br>Open ${i.appName} &rarr; <b>Profile</b> &rarr; <b>Delete my account</b> &rarr; confirm. Deletion starts immediately.</div>
<div class="card"><b>Without the app</b><br>Email <a href="mailto:${i.email}?subject=Delete%20my%20${encodeURIComponent(i.appName)}%20account">${i.email}</a> from any address with the subject <i>"Delete my account"</i> and the mobile number you registered with. We will verify it is your number and confirm deletion within 7 days.</div>
<h2>What is deleted</h2>
<ul><li>Your mobile number, name, photo and profile choices</li><li>Your comments, likes, bookmarks, poll/quiz answers, points, streak and referral code</li><li>Your AI assistant chat history</li><li>Your notification token and a hashed Android device identifier used to link your device to one account</li></ul>
<h2>What may be kept, and for how long</h2>
<ul><li>Security and fraud-prevention logs &ndash; up to 90 days</li><li>Records we are legally required to keep (for example payment records, if any) &ndash; as long as the law requires</li></ul>
<p>Personal data is removed from active systems within 30 days and from backups within 90 days.</p>`,
  );
};
