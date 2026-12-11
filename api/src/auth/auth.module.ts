import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { SmsModule } from '../sms/sms.module';
import { MailModule } from '../mail/mail.module';

@Module({
  imports: [SmsModule, MailModule],
  controllers: [AuthController],
})
export class AuthModule {}
