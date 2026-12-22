import { Module } from '@nestjs/common';
import { SmsService } from './sms.service';
import { Msg91Provider } from './msg91.provider';
import { TwilioProvider } from './twilio.provider';
import { RenflairProvider } from './renflair.provider';

@Module({
  providers: [SmsService, Msg91Provider, TwilioProvider, RenflairProvider],
  exports: [SmsService],
})
export class SmsModule {}
