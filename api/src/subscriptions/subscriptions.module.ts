import { Module } from '@nestjs/common';
import { SubscriptionsController } from './subscriptions.controller';
import { NotificationsModule } from '../notifications/notifications.module';
import { SerdipayModule } from '../serdipay/serdipay.module';

@Module({
  imports: [NotificationsModule, SerdipayModule],
  controllers: [SubscriptionsController],
})
export class SubscriptionsModule {}
