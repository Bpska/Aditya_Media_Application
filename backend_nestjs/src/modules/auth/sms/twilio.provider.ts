import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SmsProvider } from './sms-provider.interface';

/** Twilio Programmable Messaging. https://www.twilio.com/docs/sms */
@Injectable()
export class TwilioProvider implements SmsProvider {
  private readonly logger = new Logger('TwilioProvider');
  constructor(private readonly config: ConfigService) {}

  async send(phone: string, message: string): Promise<void> {
    const sid = this.config.get<string>('sms.twilio.accountSid');
    const token = this.config.get<string>('sms.twilio.authToken');
    const from = this.config.get<string>('sms.twilio.from');
    if (!sid || !token || !from) {
      this.logger.warn(
        'Twilio not configured (SMS_TWILIO_SID / SMS_TWILIO_TOKEN / SMS_TWILIO_FROM); message not sent',
      );
      return;
    }
    const body = new URLSearchParams({ To: phone, From: from, Body: message });
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString('base64')}`,
      },
      body,
    });
    if (!res.ok) {
      this.logger.error(`Twilio send failed: ${res.status} ${await res.text()}`);
      throw new Error('Failed to send SMS');
    }
  }
}
