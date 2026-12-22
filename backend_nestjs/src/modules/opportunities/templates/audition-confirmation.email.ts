export interface AuditionConfirmationEmailData {
  applicantName: string;
  applicantEmail: string;
  applicantPhone?: string | null;
  serialNumber: string;
  auditionTitle: string;
  auditionCategory: string;
  location?: string | null;
  registeredAt: Date;
  logoSrc: string;
  supportEmail: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderAuditionConfirmationEmail(data: AuditionConfirmationEmailData): {
  subject: string;
  text: string;
  html: string;
} {
  const name = escapeHtml(data.applicantName || 'Applicant');
  const serial = escapeHtml(data.serialNumber);
  const title = escapeHtml(data.auditionTitle);
  const category = escapeHtml(data.auditionCategory);
  const contact = escapeHtml(
    [data.applicantEmail, data.applicantPhone].filter(Boolean).join(' · '),
  );
  const location = escapeHtml(data.location || 'Bhubaneswar, Odisha');
  const formattedDate = new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  }).format(data.registeredAt);
  const year = new Date().getFullYear();

  const subject = `Audition Registration Confirmed — Serial No. ${data.serialNumber} | Aditya Media`;

  const text = [
    `Dear ${data.applicantName || 'Applicant'},`,
    '',
    'Congratulations! Your audition registration with Aditya Media has been successfully confirmed.',
    '',
    `UNIQUE SERIAL NUMBER: ${data.serialNumber}`,
    '',
    'Application Summary:',
    `- Applicant Name: ${data.applicantName || 'Applicant'}`,
    `- Contact: ${[data.applicantEmail, data.applicantPhone].filter(Boolean).join(' / ')}`,
    `- Audition: ${data.auditionTitle} (${data.auditionCategory})`,
    `- Location: ${data.location || 'Bhubaneswar, Odisha'}`,
    `- Registration Date: ${formattedDate} IST`,
    '',
    'IMPORTANT: Please keep your Unique Serial Number safe and present it during audition check-in and verification.',
    '',
    `Need help? Contact us at ${data.supportEmail}`,
    `© ${year} Aditya Media · Bhubaneswar, Odisha · GSTIN: 21AANCR5316E1ZN`,
  ].join('\n');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#F2F7FB;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0F172A;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#F2F7FB;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;background-color:#FFFFFF;border-radius:16px;overflow:hidden;border:1px solid #DCEEFF;box-shadow:0 8px 24px rgba(0,41,112,0.08);">
          <!-- Header Banner -->
          <tr>
            <td align="center" style="background-color:#002970;background-image:linear-gradient(135deg,#001A4D 0%,#002970 55%,#006BB6 100%);padding:32px 24px;text-align:center;">
              <div style="display:inline-block;background-color:rgba(0,186,242,0.2);border:1px solid rgba(0,186,242,0.45);border-radius:999px;padding:6px 14px;font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:#7DD3FC;margin-bottom:12px;">
                Official Audition Pass
              </div>
              <h1 style="margin:0;font-size:24px;line-height:1.25;font-weight:800;color:#FFFFFF;">
                Audition Registration Successful!
              </h1>
              <p style="margin:8px 0 0;font-size:14px;line-height:1.5;color:#CBE9FF;">
                Your application has been recorded with Aditya Media Casting Studio.
              </p>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:28px 24px 20px;">
              <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#1E293B;">
                Dear <strong>${name}</strong>,
              </p>
              <p style="margin:0 0 22px;font-size:14px;line-height:1.65;color:#475569;">
                Thank you for registering for <strong>${title}</strong>. Below is your official confirmation pass and unique tracking serial number.
              </p>

              <!-- Ticket / Serial Number Badge Box -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#F0F8FF;border:2px dashed #00BAF2;border-radius:14px;margin-bottom:24px;">
                <tr>
                  <td align="center" style="padding:22px 16px;text-align:center;">
                    <div style="font-size:11px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:#0077B6;margin-bottom:8px;">
                      Your Unique Serial Number
                    </div>
                    <div style="font-family:'Courier New',Courier,monospace;font-size:28px;font-weight:800;letter-spacing:2px;color:#002970;background-color:#FFFFFF;display:inline-block;padding:10px 22px;border-radius:10px;border:1px solid #CBE9FF;">
                      ${serial}
                    </div>
                    <div style="font-size:12px;color:#64748B;margin-top:10px;">
                      Show this serial number at the audition venue for instant verification.
                    </div>
                  </td>
                </tr>
              </table>

              <!-- Application Summary -->
              <div style="font-size:12px;font-weight:700;letter-spacing:0.8px;text-transform:uppercase;color:#002970;margin-bottom:10px;">
                Application Summary
              </div>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="border:1px solid #E2EEF8;border-radius:12px;overflow:hidden;border-collapse:separate;">
                <tr>
                  <td style="padding:11px 14px;background-color:#F8FBFF;border-bottom:1px solid #E2EEF8;font-size:13px;font-weight:600;color:#475569;width:38%;">Applicant Name</td>
                  <td style="padding:11px 14px;background-color:#FFFFFF;border-bottom:1px solid #E2EEF8;font-size:13px;font-weight:700;color:#0F172A;">${name}</td>
                </tr>
                <tr>
                  <td style="padding:11px 14px;background-color:#F8FBFF;border-bottom:1px solid #E2EEF8;font-size:13px;font-weight:600;color:#475569;">Email / Phone</td>
                  <td style="padding:11px 14px;background-color:#FFFFFF;border-bottom:1px solid #E2EEF8;font-size:13px;color:#0F172A;">${contact}</td>
                </tr>
                <tr>
                  <td style="padding:11px 14px;background-color:#F8FBFF;border-bottom:1px solid #E2EEF8;font-size:13px;font-weight:600;color:#475569;">Audition / Event</td>
                  <td style="padding:11px 14px;background-color:#FFFFFF;border-bottom:1px solid #E2EEF8;font-size:13px;font-weight:700;color:#002970;">${title} <span style="font-weight:600;color:#0082B8;">(${category})</span></td>
                </tr>
                <tr>
                  <td style="padding:11px 14px;background-color:#F8FBFF;border-bottom:1px solid #E2EEF8;font-size:13px;font-weight:600;color:#475569;">Location</td>
                  <td style="padding:11px 14px;background-color:#FFFFFF;border-bottom:1px solid #E2EEF8;font-size:13px;color:#0F172A;">${location}</td>
                </tr>
                <tr>
                  <td style="padding:11px 14px;background-color:#F8FBFF;font-size:13px;font-weight:600;color:#475569;">Registration Date</td>
                  <td style="padding:11px 14px;background-color:#FFFFFF;font-size:13px;color:#0F172A;">${escapeHtml(formattedDate)} IST</td>
                </tr>
              </table>

              <!-- Verification Note -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-top:20px;background-color:#FFFBEB;border-left:4px solid #F59E0B;border-radius:8px;">
                <tr>
                  <td style="padding:12px 14px;font-size:13px;line-height:1.55;color:#78350F;">
                    <strong>Important Note:</strong> Please keep this Serial Number (<strong>${serial}</strong>) safe. Our casting team will use it to verify your entry and track your review status.
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer with Centered Aditya Media Logo -->
          <tr>
            <td align="center" style="background-color:#F8FBFF;border-top:1px solid #E2EEF8;padding:24px 20px;text-align:center;">
              <img src="${escapeHtml(data.logoSrc)}" alt="Aditya Media" width="64" height="64" style="display:block;margin:0 auto 10px;width:64px;height:64px;border-radius:50%;border:2px solid #CBE9FF;object-fit:cover;background-color:#FFFFFF;" />
              <div style="font-size:15px;font-weight:800;color:#002970;margin-bottom:4px;">
                Aditya <span style="color:#00BAF2;">Media</span>
              </div>
              <p style="margin:0 0 6px;font-size:12px;color:#64748B;">
                Bhubaneswar, Khordha, Odisha — 751001 · GSTIN: 21AANCR5316E1ZN
              </p>
              <p style="margin:0 0 8px;font-size:12px;color:#64748B;">
                Support: <a href="mailto:${escapeHtml(data.supportEmail)}" style="color:#002970;font-weight:600;text-decoration:none;">${escapeHtml(data.supportEmail)}</a> · <a href="https://adityamedia.in" style="color:#0082B8;font-weight:600;text-decoration:none;">adityamedia.in</a>
              </p>
              <p style="margin:0;font-size:11px;color:#94A3B8;">
                &copy; ${year} Aditya Media. All rights reserved.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { subject, text, html };
}
