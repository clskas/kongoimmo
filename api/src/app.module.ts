import { Module, NestModule, MiddlewareConsumer } from '@nestjs/common';
import { AppController } from './app.controller';
import { DatabaseModule } from './database/database.module';
import { AuthModule } from './auth/auth.module';
import { SocketModule } from './socket/socket.module';
import { AdminModule } from './admin/admin.module';
import { PropertiesModule } from './properties/properties.module';
import { ConversationsModule } from './conversations/conversations.module';
import { NotificationsModule } from './notifications/notifications.module';
import { FavoritesModule } from './favorites/favorites.module';
import { UsersModule } from './users/users.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { EscrowModule } from './escrow/escrow.module';
import { ReviewsModule } from './reviews/reviews.module';
import { VisitsModule } from './visits/visits.module';
import { ReceiptsModule } from './receipts/receipts.module';
import { VerificationsModule } from './verifications/verifications.module';
import { ExchangeRateModule } from './exchange-rate/exchange-rate.module';
import { UploadsModule } from './uploads/uploads.module';
import { ReportsModule } from './reports/reports.module';
import { AdvertisementsModule } from './advertisements/advertisements.module';
import { PropertyImagesModule } from './property-images/property-images.module';
import { DocumentsModule } from './documents/documents.module';
import { PriceHistoryModule } from './price-history/price-history.module';
import { CommuneInfoModule } from './commune-info/commune-info.module';
import { RentalContractsModule } from './rental-contracts/rental-contracts.module';
import { SubscriptionsModule } from './subscriptions/subscriptions.module';
import { ShareModule } from './share/share.module';
import { SerdipayModule } from './serdipay/serdipay.module';
import { RateLimitMiddleware } from './common/rate-limit.middleware';

@Module({
  controllers: [AppController],
  imports: [
    DatabaseModule,
    AuthModule,
    SocketModule,
    AdminModule,
    PropertiesModule,
    ConversationsModule,
    NotificationsModule,
    FavoritesModule,
    UsersModule,
    DashboardModule,
    EscrowModule,
    ReviewsModule,
    VisitsModule,
    ReceiptsModule,
    VerificationsModule,
    ExchangeRateModule,
    UploadsModule,
    ReportsModule,
    AdvertisementsModule,
    PropertyImagesModule,
    DocumentsModule,
    PriceHistoryModule,
    CommuneInfoModule,
    RentalContractsModule,
    SubscriptionsModule,
    ShareModule,
    SerdipayModule,
  ],
  providers: [RateLimitMiddleware],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RateLimitMiddleware).forRoutes('*');
  }
}
