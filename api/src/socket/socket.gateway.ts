import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-key';

@WebSocketGateway({
  cors: { origin: '*', methods: ['GET', 'POST'] },
})
export class SocketGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  handleConnection(socket: Socket) {
    const token = socket.handshake.auth?.token || socket.handshake.query?.token;
    if (!token) {
      socket.disconnect();
      return;
    }
    try {
      const decoded = jwt.verify(token as string, JWT_SECRET) as {
        id?: string;
        userId?: string;
        phone?: string;
        role?: string;
      };
      const userId = decoded.id || decoded.userId;
      if (!userId) {
        socket.disconnect();
        return;
      }
      (socket as any).userId = userId;
      socket.join(`user:${userId}`);
      this.server.emit('presence:update', { userId, isOnline: true });
    } catch {
      socket.disconnect();
    }
  }

  handleDisconnect(socket: Socket) {
    const userId = (socket as any).userId;
    if (userId) {
      this.server.emit('presence:update', { userId, isOnline: false });
    }
  }

  @SubscribeMessage('join:conversation')
  handleJoinConversation(
    @ConnectedSocket() socket: Socket,
    @MessageBody() data: { conversationId?: string } | string,
  ) {
    const conversationId =
      typeof data === 'string' ? data : data?.conversationId;
    if (!conversationId) return;
    socket.join(`conv:${conversationId}`);
  }

  @SubscribeMessage('leave:conversation')
  handleLeaveConversation(
    @ConnectedSocket() socket: Socket,
    @MessageBody() data: { conversationId?: string } | string,
  ) {
    const conversationId =
      typeof data === 'string' ? data : data?.conversationId;
    if (!conversationId) return;
    socket.leave(`conv:${conversationId}`);
  }

  @SubscribeMessage('typing')
  handleTyping(
    @ConnectedSocket() socket: Socket,
    @MessageBody() data: { conversationId?: string; typing?: boolean },
  ) {
    const userId = (socket as any).userId;
    if (!data?.conversationId || !userId) return;
    socket.to(`conv:${data.conversationId}`).emit('typing', {
      conversationId: data.conversationId,
      userId,
      typing: !!data.typing,
    });
  }

  sendToRoom(room: string, event: string, data: any) {
    if (this.server) this.server.to(room).emit(event, data);
  }
}
