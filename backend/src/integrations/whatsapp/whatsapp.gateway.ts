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

@WebSocketGateway({
    cors: {
        origin: '*',
        credentials: true,
    },
    namespace: '/ws',
})
export class WhatsappGateway implements OnGatewayConnection, OnGatewayDisconnect {
    @WebSocketServer()
    server: Server;

    private readonly logger = new Logger(WhatsappGateway.name);

    handleConnection(client: Socket) {
        this.logger.log(`WebSocket client connected: ${client.id}`);
    }

    handleDisconnect(client: Socket) {
        this.logger.log(`WebSocket client disconnected: ${client.id}`);
    }

    /**
     * Client joins a company-specific room so it only receives
     * events relevant to its company (multi-tenancy aware).
     */
    @SubscribeMessage('join-company')
    handleJoinCompany(
        @MessageBody() data: { companyId: string },
        @ConnectedSocket() client: Socket,
    ) {
        if (data?.companyId) {
            // Leave all existing rooms first (apart from the default room)
            client.rooms.forEach((room) => {
                if (room !== client.id) {
                    client.leave(room);
                }
            });
            client.join(data.companyId);
            this.logger.log(`Client ${client.id} joined company room: ${data.companyId}`);
        }
    }

    /**
     * Emits a new inbound WhatsApp message event to all clients
     * listening on the given company's room.
     */
    emitNewInboundMessage(companyId: string, guestId: string, message: any) {
        this.server.to(companyId).emit('new-message', {
            type: 'inbound',
            guestId,
            message,
        });
        this.logger.log(`Emitted new-message event to company room: ${companyId}`);
    }

    /**
     * Emits a message status update event so the frontend can update
     * outbound message tick icons in real-time without re-fetching.
     */
    emitMessageStatusUpdate(companyId: string, twilioMessageSid: string, status: string) {
        this.server.to(companyId).emit('message-status-update', { twilioMessageSid, status });
        this.logger.log(`Emitted message-status-update (${status}) for SID ${twilioMessageSid} to company ${companyId}`);
    }

    /**
     * Emits a notification event to the company room.
     * Used for auto-created GuestRequests and other alerts.
     */
    emitNotification(companyId: string, payload: { title: string; body: string; type: string }) {
        this.server.to(companyId).emit('notification', payload);
    }
}
