import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { NotificationsService } from './notifications.service';
import { NotificationsController } from './notifications.controller';
import { NotificationsGateway } from './notifications.gateway';
import { PushService } from './push/push.service';
import { PushQueue } from './queue/push.queue';
import { SessionModule } from '../auth/session.module';

@Module({
  imports: [JwtModule.register({}), SessionModule],
  controllers: [NotificationsController],
  providers: [NotificationsService, NotificationsGateway, PushService, PushQueue],
  exports: [NotificationsService, PushService],
})
export class NotificationsModule {}
