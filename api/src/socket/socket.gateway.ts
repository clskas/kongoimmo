import { WebSocketGateway, WebSocketServer, OnGatewayConnection, OnGatewayDisconnect } from '@nestjs/websockets';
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
    if (!token) { socket.disconnect(); return; }
    try {
      const decoded = jwt.verify(token as string, JWT_SECRET) as any;
      (socket as any).userId = decoded.userId;
      socket.join(`user:${decoded.userId}`);
      this.server.emit('presence:update', { userId: decoded.userId, isOnline: true });
      console.log(`Socket connecté: ${decoded.userId}`);
    } catch {
      socket.disconnect();
    }
  }

  handleDisconnect(socket: Socket) {
    const userId = (socket as any).userId;
    if (userId) {
      this.server.emit('presence:update', { userId, isOnline: false });
      console.log(`Socket déconnecté: ${userId}`);
    }
  }

  sendToRoom(room: string, event: string, data: any) {
    if (this.server) this.server.to(room).emit(event, data);
  }
}
