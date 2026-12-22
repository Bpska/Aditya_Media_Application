import { Module } from '@nestjs/common';
import { AdminController } from './admin.controller';
import { AdminContentController } from './admin-content.controller';
import { AdminService } from './admin.service';
import { AdminContentService } from './admin-content.service';
import { NotificationsModule } from '../notifications/notifications.module';
import { SessionModule } from '../auth/session.module';

@Module({
  imports: [NotificationsModule, SessionModule],
  controllers: [AdminController, AdminContentController],
  providers: [AdminService, AdminContentService],
})
export class AdminModule {}
