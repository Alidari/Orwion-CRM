import {
    WebSocketGateway,
    WebSocketServer,
    SubscribeMessage,
    OnGatewayConnection,
    OnGatewayDisconnect,
    MessageBody,
    ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

@WebSocketGateway({
    cors: {
        origin: '*',
        credentials: true,
    },
    namespace: '/ws',
})
export class NotificationGateway implements OnGatewayConnection, OnGatewayDisconnect {
    @WebSocketServer()
    server: Server;

    private readonly logger = new Logger(NotificationGateway.name);

    constructor(private readonly jwtService: JwtService) { }

    async handleConnection(client: Socket) {
        try {
            const token =
                client.handshake.auth?.token ||
                client.handshake.headers?.authorization?.replace('Bearer ', '');

            if (!token) {
                client.disconnect();
                return;
            }

            const payload = this.jwtService.verify(token);
            // Store user info on the socket for later use
            (client as any).userId = payload.sub;
            (client as any).companyId = payload.companyId;

            this.logger.log(
                `Notification WS connected: userId=${payload.sub} companyId=${payload.companyId}`,
            );
        } catch {
            this.logger.warn(`Notification WS — invalid token, disconnecting client ${client.id}`);
            client.disconnect();
        }
    }

    handleDisconnect(client: Socket) {
        this.logger.log(`Notification WS disconnected: ${client.id}`);
    }

    /**
     * Client joins its own userId and companyId rooms.
     * Called once after connection from the frontend hook.
     */
    @SubscribeMessage('join-notifications')
    handleJoinNotifications(
        @MessageBody() data: { userId: string; companyId: string },
        @ConnectedSocket() client: Socket,
    ) {
        const userId = data?.userId || (client as any).userId;
        const companyId = data?.companyId || (client as any).companyId;

        if (userId) client.join(`user:${userId}`);
        if (companyId) client.join(`company:${companyId}`);

        this.logger.log(
            `Client ${client.id} joined notification rooms — user:${userId}, company:${companyId}`,
        );
    }

    /**
     * Push a notification to a specific user.
     * Called by NotificationService.create().
     */
    emitToUser(userId: string, notification: any) {
        this.server.to(`user:${userId}`).emit('new-notification', notification);
        this.logger.log(`Emitted new-notification to user:${userId}`);
    }

    /**
     * Push a notification to all clients in a company room.
     */
    emitToCompany(companyId: string, notification: any) {
        this.server.to(`company:${companyId}`).emit('new-notification', notification);
        this.logger.log(`Emitted new-notification to company:${companyId}`);
    }

    /**
     * Force-logout all active sessions of a company.
     * Used when a demo account is deleted or expired.
     */
    emitForceLogout(companyId: string, reason: 'demo_deleted' | 'demo_expired') {
        this.server.to(`company:${companyId}`).emit('force-logout', { reason });
        this.logger.log(`Emitted force-logout (${reason}) to company:${companyId}`);
    }
}
