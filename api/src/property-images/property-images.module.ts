import { Module } from '@nestjs/common';
import { PropertyImagesController } from './property-images.controller';
@Module({ controllers: [PropertyImagesController] })
export class PropertyImagesModule {}
