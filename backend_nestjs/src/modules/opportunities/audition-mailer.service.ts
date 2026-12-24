import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { Injectable, Logger } from '@nestjs/common';
import nodemailer, { type Transporter } from 'nodemailer';
import {
  renderAuditionConfirmationEmail,
  type AuditionConfirmationEmailData,
} from './templates/audition-confirmation.email';

const LOGO_CID = 'aditya-media-logo@adityamedia.in';

function cleanEnv(raw?: string): string {
  return (raw ?? '')
    .trim()
    .replace(/^['"]+|['"]+$/g, '')
    .trim();
}

@Injectable()
export class AuditionMailerService {
  private readonly logger = new Logger(AuditionMailerService.name);

  private buildTransporter(port: number): Transporter | null {
    const user = cleanEnv(process.env.SMTP_USER) || cleanEnv(process.env.SMTP_SUPPORT_EMAIL);
    const pass = cleanEnv(process.env.SMTP_PASS).replace(/\s+/g, '');
    if (!user || !pass) return null;

    const host = cleanEnv(process.env.SMTP_HOST) || 'smtp.gmail.com';
    return nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      requireTLS: port === 587,
      auth: { user, pass },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
    });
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

    const primaryPort = Number(cleanEnv(process.env.SMTP_PORT) || 465);
    const primary = this.buildTransporter(primaryPort);
    if (!primary) {
      this.logger.warn(
        `Skipping audition email for ${payload.serialNumber}: SMTP_USER / SMTP_PASS not configured.`,
      );
      return { sent: false, reason: 'smtp_unconfigured' };
    }

    const configuredLogo = cleanEnv(process.env.ADITYA_MEDIA_LOGO_URL);
    const localLogo = this.resolveLocalLogoPath();
    const useCid = Boolean(localLogo);
    const logoSrc = useCid
      ? `cid:${LOGO_CID}`
      : configuredLogo || 'https://adityamedia.in/brand-logo.jpeg';
    const supportEmail = cleanEnv(process.env.SMTP_SUPPORT_EMAIL) || 'contact@adityamedia.in';
    const senderEmail = cleanEnv(process.env.SMTP_USER) || supportEmail;
    const from = cleanEnv(process.env.SMTP_FROM) || `Aditya Media Casting <${senderEmail}>`;

    const rendered = renderAuditionConfirmationEmail({
      ...payload,
      logoSrc,
      supportEmail,
    });

    const mailOptions = {
      from,
      to: recipient,
      subject: rendered.subject,
      text: rendered.text,
      html: rendered.html,
      attachments:
        useCid && localLogo
          ? [{ filename: 'aditya-media-logo.jpeg', path: localLogo, cid: LOGO_CID }]
          : undefined,
    };

    try {
      await primary.sendMail(mailOptions);
      this.logger.log(
        `Audition confirmation email sent to ${recipient} (${payload.serialNumber}) via port ${primaryPort}.`,
      );
      return { sent: true };
    } catch (primaryErr) {
      const fallbackPort = primaryPort === 465 ? 587 : 465;
      this.logger.warn(
        `SMTP port ${primaryPort} failed for ${recipient} (${(primaryErr as Error).message}); retrying via port ${fallbackPort}...`,
      );
      try {
        const fallback = this.buildTransporter(fallbackPort);
        if (fallback) {
          await fallback.sendMail(mailOptions);
          this.logger.log(
            `Audition confirmation email sent to ${recipient} (${payload.serialNumber}) via fallback port ${fallbackPort}.`,
          );
          return { sent: true };
        }
      } catch (fallbackErr) {
        this.logger.error(
          `Failed to send audition confirmation email to ${recipient} (${payload.serialNumber}): ${(fallbackErr as Error).message}`,
        );
        return { sent: false, reason: (fallbackErr as Error).message };
      }
      return { sent: false, reason: (primaryErr as Error).message };
    }
  }
}
