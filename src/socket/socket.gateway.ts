import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { SocketService } from './socket.service';
import { Logger } from '@nestjs/common';

@WebSocketGateway({
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
    credentials: true,
  },
  transports: ['websocket', 'polling'],
  pingInterval: 10000,
  pingTimeout: 5000,
})
export class SocketGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer() server: Server;
  private readonly logger = new Logger(SocketGateway.name);

  constructor(private readonly socketService: SocketService) {}

  afterInit(server: Server) {
    this.logger.log('WebSocket Gateway Initialized');
    this.socketService.setServer(server);
    this.startTimeBroadcast();
  }

  private startTimeBroadcast() {
    setInterval(() => {
      const activeUsers = this.socketService.getActiveUsers();
      const currentTime = new Date().toLocaleTimeString();

      activeUsers.forEach((userId) => {
        this.socketService.emitToUser(userId, 'time', {
          time: currentTime,
          message: `Server time update: ${currentTime}`,
        });
      });
    }, 2000);
  }

  handleConnection(client: Socket) {
    try {
      const userId = client.handshake.query.userId as string;

      if (!userId) {
        this.logger.warn(
          `Connection rejected: No userId provided (Socket: ${client.id})`,
        );
        client.disconnect();
        return;
      }

      const roomName = `user:${userId}`;
      client.join(roomName);

      this.socketService.addUser(userId, client.id);

      this.logger.log(
        `Client ${client.id} connected and joined room: ${roomName}`,
      );
    } catch (error) {
      this.logger.error(`Error in handleConnection: ${error.message}`);
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    const userId = client.handshake.query.userId as string;
    if (userId) {
      this.socketService.removeUser(userId, client.id);
    }
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('testingInput')
  handleTestingInput(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { message: string },
  ) {
    const userId = client.handshake.query.userId as string;

    if (!userId) return;

    const roomName = `user:${userId}`;
    this.logger.log(
      `Received testingInput from User ${userId}: ${data.message}`,
    );

    // STRICT ISOLATION: Emit ONLY to this user's room
    console.log('Rooms-------', this.server.sockets.adapter.rooms);
    this.server.to(roomName).emit('message', data);
    this.logger.log(`Echoed message to room: ${roomName}`);
  }
}
