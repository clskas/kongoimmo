import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { SerdipayModule } from '../serdipay/serdipay.module';
import { MailModule } from '../mail/mail.module';

@Module({
  imports: [SerdipayModule, MailModule],
  controllers: [AuthController],
})
export class AuthModule {}
