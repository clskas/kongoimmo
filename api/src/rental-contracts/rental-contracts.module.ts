import { Module } from '@nestjs/common';
import { RentalContractsController } from './rental-contracts.controller';
import { NotificationsModule } from '../notifications/notifications.module';
@Module({ imports: [NotificationsModule], controllers: [RentalContractsController] })
export class RentalContractsModule {}
