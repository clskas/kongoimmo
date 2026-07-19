import { Module } from '@nestjs/common';
import { UploadsController } from './uploads.controller';
import { DatabaseModule } from '../database/database.module';

@Module({
  imports: [DatabaseModule],
  controllers: [UploadsController],
})
export class UploadsModule {}
