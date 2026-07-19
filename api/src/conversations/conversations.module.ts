import { Module } from '@nestjs/common';
import { ConversationsController } from './conversations.controller';
import { NotificationsModule } from '../notifications/notifications.module';
import { SocketModule } from '../socket/socket.module';

@Module({
  imports: [NotificationsModule, SocketModule],
  controllers: [ConversationsController],
})
export class ConversationsModule {}
