import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SmsProvider } from './sms-provider.interface';

/** MSG91 OTP/SMS send via the v5 flow API. https://docs.msg91.com/ */
@Injectable()
export class Msg91Provider implements SmsProvider {
  private readonly logger = new Logger('Msg91Provider');
  constructor(private readonly config: ConfigService) {}

  async send(phone: string, message: string): Promise<void> {
    const authKey = this.config.get<string>('sms.msg91.authKey');
    const senderId = this.config.get<string>('sms.msg91.senderId');
    const templateId = this.config.get<string>('sms.msg91.templateId');
    if (!authKey || !templateId) {
      this.logger.warn(
        'MSG91 not configured (SMS_MSG91_AUTH_KEY / SMS_MSG91_TEMPLATE_ID); message not sent',
      );
      return;
    }
    const res = await fetch('https://control.msg91.com/api/v5/flow/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', authkey: authKey },
      body: JSON.stringify({
        template_id: templateId,
        sender: senderId,
        recipients: [{ mobiles: phone.replace('+', ''), VAR: message }],
      }),
    });
    if (!res.ok) {
      this.logger.error(`MSG91 send failed: ${res.status} ${await res.text()}`);
      throw new Error('Failed to send SMS');
    }
  }
}
