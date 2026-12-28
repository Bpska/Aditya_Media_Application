import {
  BadRequestException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CircuitBreaker } from '../../../common/resilience/circuit-breaker';

const ACCEPTED_STATUSES = new Set(['SUCCESS', 'OK', 'SENT', 'ACCEPTED', 'QUEUED', 'TRUE', '200']);

export function isRenflairPhone(phone: string) {
  return /^\+91\d{10}$/.test(phone);
}

@Injectable()
export class RenflairProvider {
  private readonly logger = new Logger(RenflairProvider.name);
  private readonly breaker = new CircuitBreaker({
    name: 'whatsapp-renflair',
    failureThreshold: 5,
    resetTimeoutMs: 20_000,
    callTimeoutMs: 12_500,
  });

  constructor(private readonly config: ConfigService) {}

  async sendOtp(phone: string, code: string): Promise<void> {
    if (!isRenflairPhone(phone)) {
      throw new BadRequestException('WhatsApp verification requires an Indian (+91) mobile number');
    }
    const apiKey =
      this.config.get<string>('otp.renflairApiKey') ||
      process.env.RENFLAIR_WHATSAPP_API_KEY?.trim();
    if (!apiKey) {
      throw new ServiceUnavailableException('WhatsApp verification is unavailable');
    }

    const cleanPhone = phone.slice(3);
    const url = new URL('https://whatsapp.renflair.in/V2.php');
    url.search = new URLSearchParams({
      API: apiKey,
      PHONE: cleanPhone,
      OTP: code,
      COUNTRY: '91',
    }).toString();

    let rawBody: string;
    try {
      rawBody = await this.breaker.execute(async () => {
        const response = await fetch(url, {
          method: 'GET',
          cache: 'no-store',
          redirect: 'error',
          signal: AbortSignal.timeout(12000),
          headers: { Accept: 'application/json, text/plain, */*' },
        });
        const text = (await response.text()).trim();
        if (!response.ok) {
          this.logger.error(
            `Renflair HTTP ${response.status} for +91******${cleanPhone.slice(-4)}`,
          );
          throw new Error(`Renflair HTTP ${response.status}`);
        }
        return text;
      });
    } catch (err) {
      this.logger.error(
        `Renflair network failure for +91******${cleanPhone.slice(-4)}: ${(err as Error).message}`,
      );
      throw new ServiceUnavailableException(
        'Could not send the WhatsApp code. Please try again later',
      );
    }

    let parsed: unknown = rawBody;
    if (rawBody.startsWith('{') || rawBody.startsWith('[')) {
      try {
        parsed = JSON.parse(rawBody);
      } catch {
        parsed = rawBody;
      }
    }

    const check = this.evaluateResponse(parsed);
    if (!check.accepted) {
      this.logger.error(
        `Renflair rejected OTP for +91******${cleanPhone.slice(-4)}: ${check.reason ?? 'unknown response'}`,
      );
      throw new ServiceUnavailableException(
        'Could not send the WhatsApp code. Please try again later',
      );
    }

    this.logger.log(`WhatsApp OTP sent via Renflair to +91******${cleanPhone.slice(-4)}`);
  }

  private evaluateResponse(result: unknown): {
    accepted: boolean;
    reason?: string;
    userMessage?: string;
  } {
    if (typeof result === 'string') {
      const upper = result.trim().toUpperCase();
      return {
        accepted: ACCEPTED_STATUSES.has(upper),
        reason: upper.slice(0, 120),
      };
    }
    if (typeof result !== 'object' || !result || Array.isArray(result)) {
      return { accepted: false, reason: 'non-object response' };
    }

    const lower = Object.fromEntries(
      Object.entries(result).map(([key, value]) => [key.toLowerCase(), value]),
    );
    const { success, status, error, message } = lower;
    const ret = lower['return'];
    const safeMsg = typeof message === 'string' ? message.slice(0, 140) : undefined;

    if (success === false || ret === false || status === false || Boolean(error)) {
      return {
        accepted: false,
        reason: safeMsg ?? String(error ?? status ?? 'failed'),
        userMessage: safeMsg,
      };
    }
    if (status === true || ret === true || success === true) {
      return { accepted: true };
    }
    if (typeof status === 'string') {
      const upper = status.trim().toUpperCase();
      return {
        accepted: ACCEPTED_STATUSES.has(upper),
        reason: safeMsg ?? upper,
        userMessage: ACCEPTED_STATUSES.has(upper) ? undefined : safeMsg,
      };
    }
    if (typeof status === 'number') {
      const ok = status >= 200 && status < 300;
      return {
        accepted: ok,
        reason: safeMsg ?? `status=${status}`,
        userMessage: ok ? undefined : safeMsg,
      };
    }
    return { accepted: false, reason: safeMsg ?? 'unrecognized payload' };
  }
}
