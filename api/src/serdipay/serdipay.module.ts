import { Module } from '@nestjs/common';
import { SerdipayService } from './serdipay.service';
import { SerdipayController } from './serdipay.controller';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [NotificationsModule],
  providers: [SerdipayService],
  controllers: [SerdipayController],
  exports: [SerdipayService],
})
export class SerdipayModule {}
