import { Injectable } from '@nestjs/common';
import { Server } from 'socket.io';

@Injectable()
export class SocketService {
  private server: Server;
  private readonly userSocketMap = new Map<string, Set<string>>();

  /**
   * Initialize the Socket.io server instance.
   * Called by the Gateway after the server is initialized.
   */
  setServer(server: Server) {
    this.server = server;
  }

  /**
   * Track a new socket connection for a user.
   */
  addUser(userId: string, socketId: string) {
    let sockets = this.userSocketMap.get(userId);
    if (!sockets) {
      sockets = new Set<string>();
      this.userSocketMap.set(userId, sockets);
    }
    sockets.add(socketId);
  }

  /**
   * Remove a socket connection for a user.
   */
  removeUser(userId: string, socketId: string) {
    const sockets = this.userSocketMap.get(userId);
    if (sockets) {
      sockets.delete(socketId);
      if (sockets.size === 0) {
        this.userSocketMap.delete(userId);
      }
    }
  }

  /**
   * Return a list of all currently connected user IDs.
   */
  getActiveUsers(): string[] {
    return Array.from(this.userSocketMap.keys());
  }

  /**
   * Generic emit to a specific user's room.
   * This is scalable and works with Redis adapters automatically.
   */
  emitToUser(userId: string, event: string, payload: any) {
    if (!this.server) {
      console.warn('[SocketService] Server not initialized');
      return;
    }

    const roomName = `user:${userId}`;
    console.log(`[SocketService] Emitting ${event} to room: ${roomName}`);
    this.server.to(roomName).emit(event, payload);
  }

  /**
   * Send a personal notification to a specific user.
   */
  sendNotificationToUser(userId: string, payload: any) {
    this.emitToUser(userId, 'personal_notification', payload);
  }
}
