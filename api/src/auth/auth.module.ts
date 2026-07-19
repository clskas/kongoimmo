import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { SerdipayModule } from '../serdipay/serdipay.module';

@Module({
  imports: [SerdipayModule],
  controllers: [AuthController],
})
export class AuthModule {}
