import { useCallback } from 'react';

const SOUND_KEY = 'notificationSoundEnabled';

/**
 * Returns a function that plays the notification sound,
 * respecting the user's preference stored in localStorage.
 */
export function useNotificationSound() {
    const playNotificationSound = useCallback(() => {
        const enabled = localStorage.getItem(SOUND_KEY);
        // Default: enabled (null means not set yet)
        if (enabled === 'false') return;

        try {
            // Minimal in-memory audio — soft pop generated via AudioContext
            const ctx = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = ctx.createOscillator();
            const gainNode = ctx.createGain();

            oscillator.connect(gainNode);
            gainNode.connect(ctx.destination);

            oscillator.type = 'sine';
            oscillator.frequency.setValueAtTime(880, ctx.currentTime);
            oscillator.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.2);

            gainNode.gain.setValueAtTime(0.3, ctx.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);

            oscillator.start(ctx.currentTime);
            oscillator.stop(ctx.currentTime + 0.4);

            // Cleanup
            oscillator.onended = () => ctx.close();
        } catch (err) {
            console.warn('[NotifSound] AudioContext error:', err);
        }
    }, []);

    const setSoundEnabled = useCallback((enabled) => {
        localStorage.setItem(SOUND_KEY, String(enabled));
    }, []);

    const isSoundEnabled = useCallback(() => {
        return localStorage.getItem(SOUND_KEY) !== 'false';
    }, []);

    return { playNotificationSound, setSoundEnabled, isSoundEnabled };
}
