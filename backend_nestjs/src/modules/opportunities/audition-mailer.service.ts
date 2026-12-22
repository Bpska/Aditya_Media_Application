import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { Injectable, Logger } from '@nestjs/common';
import nodemailer, { type Transporter } from 'nodemailer';
import {
  renderAuditionConfirmationEmail,
  type AuditionConfirmationEmailData,
} from './templates/audition-confirmation.email';

const LOGO_CID = 'aditya-media-logo@adityamedia.in';

@Injectable()
export class AuditionMailerService {
  private readonly logger = new Logger(AuditionMailerService.name);
  private transporter: Transporter | null = null;

  private getTransporter(): Transporter | null {
    const user = process.env.SMTP_USER?.trim() || process.env.SMTP_SUPPORT_EMAIL?.trim();
    const pass = process.env.SMTP_PASS?.replace(/\s+/g, '');
    if (!user || !pass) return null;

    if (!this.transporter) {
      const host = process.env.SMTP_HOST?.trim() || 'smtp.gmail.com';
      const port = Number(process.env.SMTP_PORT || 465);
      this.transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: { user, pass },
      });
    }
    return this.transporter;
  }

  private resolveLocalLogoPath(): string | null {
    const candidates = [
      resolve(process.cwd(), '..', 'website', 'public', 'brand-logo.jpeg'),
      resolve(process.cwd(), 'public', 'brand-logo.jpeg'),
    ];
    return candidates.find((p) => existsSync(p)) ?? null;
  }

  async sendAuditionConfirmation(
    payload: Omit<AuditionConfirmationEmailData, 'logoSrc' | 'supportEmail'>,
  ): Promise<{ sent: boolean; reason?: string }> {
    const recipient = payload.applicantEmail?.trim();
    if (!recipient) {
      this.logger.warn(
        `Skipping audition email for ${payload.serialNumber}: applicant has no email address.`,
      );
      return { sent: false, reason: 'no_email' };
    }

    const transporter = this.getTransporter();
    if (!transporter) {
      this.logger.warn(
        `Skipping audition email for ${payload.serialNumber}: SMTP_USER / SMTP_PASS not configured.`,
      );
      return { sent: false, reason: 'smtp_unconfigured' };
    }

    const configuredLogo = process.env.ADITYA_MEDIA_LOGO_URL?.trim();
    const localLogo = this.resolveLocalLogoPath();
    const useCid = Boolean(localLogo);
    const logoSrc = useCid
      ? `cid:${LOGO_CID}`
      : configuredLogo || 'https://adityamedia.in/brand-logo.jpeg';
    const supportEmail = process.env.SMTP_SUPPORT_EMAIL?.trim() || 'contact@adityamedia.in';
    const senderEmail = process.env.SMTP_USER?.trim() || supportEmail;
    const from = process.env.SMTP_FROM?.trim() || `Aditya Media Casting <${senderEmail}>`;

    const rendered = renderAuditionConfirmationEmail({
      ...payload,
      logoSrc,
      supportEmail,
    });

    try {
      await transporter.sendMail({
        from,
        to: recipient,
        subject: rendered.subject,
        text: rendered.text,
        html: rendered.html,
        attachments:
          useCid && localLogo
            ? [{ filename: 'aditya-media-logo.jpeg', path: localLogo, cid: LOGO_CID }]
            : undefined,
      });
      this.logger.log(
        `Audition confirmation email sent to ${recipient} (${payload.serialNumber}).`,
      );
      return { sent: true };
    } catch (err) {
      this.logger.error(
        `Failed to send audition confirmation email to ${recipient} (${payload.serialNumber}): ${(err as Error).message}`,
      );
      return { sent: false, reason: (err as Error).message };
    }
  }
}
