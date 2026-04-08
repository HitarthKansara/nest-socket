import { Body, Controller, Post, Get } from '@nestjs/common';
import { SocketService } from './socket.service';

@Controller()
export class NotificationController {
  constructor(private readonly socketService: SocketService) {}

  @Post('test-notification')
  sendTestNotification(
    @Body() body: { userId: string; message: string; data?: any },
  ) {
    const { userId, message, data } = body;
    
    this.socketService.sendNotificationToUser(userId, {
      message,
      data: data || {},
      timestamp: new Date().toISOString(),
    });

    return {
      success: true,
      message: `Notification sent to user ${userId}`,
    };
  }

  @Get('active-users')
  getActiveUsers() {
    return {
      users: this.socketService.getActiveUsers(),
    };
  }
}
