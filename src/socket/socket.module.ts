import { Module } from '@nestjs/common';
import { SocketGateway } from './socket.gateway';
import { SocketService } from './socket.service';
import { NotificationController } from './notification.controller';

@Module({
  providers: [SocketGateway, SocketService],
  exports: [SocketService],
  controllers: [NotificationController],
})
export class SocketModule {}
