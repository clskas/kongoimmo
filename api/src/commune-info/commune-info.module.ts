import { Module } from '@nestjs/common';
import { CommuneInfoController } from './commune-info.controller';
@Module({ controllers: [CommuneInfoController] })
export class CommuneInfoModule {}
