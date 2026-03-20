import { useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import { useNavigate } from 'react-router-dom';

const SOCKET_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:8001';

/**
 * Connects to the backend /ws namespace and listens for 'new-notification' events.
 * Also handles 'force-logout' events (demo deleted / expired).
 */
export function useNotificationSocket({ userId, companyId, token, onNotification }) {
    const socketRef = useRef(null);
    const navigate = useNavigate();

    useEffect(() => {
        if (!userId || !token) return;

        const socket = io(`${SOCKET_URL}/ws`, {
            auth: { token },
            transports: ['websocket'],
            forceNew: true,
            reconnectionAttempts: 5,
            reconnectionDelay: 2000,
        });

        socketRef.current = socket;

        socket.on('connect', () => {
            console.log('[NotifSocket] connected:', socket.id);
            socket.emit('join-notifications', { userId, companyId });
        });

        socket.on('new-notification', (notification) => {
            console.log('[NotifSocket] new-notification:', notification);
            onNotification?.(notification);
        });

        socket.on('force-logout', ({ reason }) => {
            console.warn('[NotifSocket] force-logout received, reason:', reason);
            // Clear session
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            localStorage.removeItem('activeCompanyId');
            socket.disconnect();

            if (reason === 'demo_expired') {
                navigate('/demo-expired');
            } else {
                // demo_deleted — redirect to login with a flag
                navigate('/login?reason=demo_deleted');
            }
        });

        socket.on('connect_error', (err) => {
            console.warn('[NotifSocket] connection error:', err.message);
        });

        return () => {
            socket.disconnect();
            socketRef.current = null;
        };
    }, [userId, companyId, token]);  // eslint-disable-line react-hooks/exhaustive-deps

    return socketRef;
}
