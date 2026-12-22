import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Msg91Provider } from './msg91.provider';
import { TwilioProvider } from './twilio.provider';
import { SmsProvider } from './sms-provider.interface';
import { RenflairProvider } from './renflair.provider';

/**
 * SMS/OTP sender. SMS_PROVIDER selects mock | msg91 | twilio.
 * The 'mock' provider only logs the code, and only outside production.
 * On the app side, OTP is auto-read using the Android SMS Retriever API — never READ_SMS.
 * App-hash: append it to the SMS template (see SMS_APP_HASH) so the Retriever API matches the message.
 */
@Injectable()
export class SmsService {
  private readonly logger = new Logger('SmsService');

  constructor(
    private readonly config: ConfigService,
    private readonly msg91: Msg91Provider,
    private readonly twilio: TwilioProvider,
    private readonly renflair: RenflairProvider,
  ) {}

  usesRenflair(channel: 'whatsapp' | 'sms'): boolean {
    return channel === 'whatsapp' && this.config.get<string>('otp.whatsappProvider') === 'renflair';
  }

  private provider(): SmsProvider | null {
    switch (this.config.get<string>('otp.smsProvider') ?? 'mock') {
      case 'msg91':
        return this.msg91;
      case 'twilio':
        return this.twilio;
      default:
        return null;
    }
  }

  async sendOtp(
    phone: string,
    code: string,
    channel: 'whatsapp' | 'sms' = 'whatsapp',
  ): Promise<void> {
    if (this.usesRenflair(channel)) return this.renflair.sendOtp(phone, code);

    const appHash = this.config.get<string>('otp.appHash');
    const message =
      channel === 'whatsapp'
        ? `${code} is your Aditya Media WhatsApp verification OTP. Do not share it.`
        : appHash
          ? `${code} is your Aditya Media OTP. Do not share it.\n${appHash}`
          : `${code} is your Aditya Media OTP. Do not share it.`;

    const provider = this.provider();
    if (!provider) {
      if (this.config.get<string>('env') === 'production') {
        this.logger.error('SMS_PROVIDER is "mock" in production; OTP was not sent.');
        throw new Error('SMS sending is not configured');
      }
      const tag = channel === 'whatsapp' ? 'MOCK WHATSAPP' : 'MOCK SMS';
      this.logger.log(`[${tag}] OTP for ${phone} is ${code}`);
      return;
    }
    await provider.send(phone, message);
  }
}
