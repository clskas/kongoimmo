import { Module } from '@nestjs/common';
import { ConversationsController } from './conversations.controller';
import { BlocksController } from './blocks.controller';
import { NotificationsModule } from '../notifications/notifications.module';
import { SocketModule } from '../socket/socket.module';

@Module({
  imports: [NotificationsModule, SocketModule],
  controllers: [ConversationsController, BlocksController],
})
export class ConversationsModule {}
