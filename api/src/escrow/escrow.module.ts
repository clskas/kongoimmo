import { Module } from '@nestjs/common';
import { EscrowController } from './escrow.controller';
import { SerdipayModule } from '../serdipay/serdipay.module';

@Module({
  imports: [SerdipayModule],
  controllers: [EscrowController],
})
export class EscrowModule {}
