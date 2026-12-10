import { Module } from '@nestjs/common';
import { SmsService } from './sms.service';
import { Msg91Provider } from './msg91.provider';
import { TwilioProvider } from './twilio.provider';

@Module({ providers: [SmsService, Msg91Provider, TwilioProvider], exports: [SmsService] })
export class SmsModule {}
