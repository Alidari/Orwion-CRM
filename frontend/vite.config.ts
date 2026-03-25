import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
    plugins: [
        react(),
        VitePWA({
            registerType: 'autoUpdate',
            devOptions: {
                enabled: true
            },
            includeAssets: ['favicon.ico', 'apple-touch-icon.png', 'masked-icon.svg'],
            manifest: {
                name: 'Orwion CRM',
                short_name: 'Orwion',
                description: 'Orwion Teknoloji İş Yönetim Portalı',
                theme_color: '#1B3A57',
                background_color: '#1B3A57',
                display: 'standalone',
                scope: '/',
                start_url: '/',
                orientation: 'portrait-primary',
                icons: [
                    {
                        src: 'pwa-192.png',
                        sizes: '192x192 512x512 640x640',
                        type: 'image/png'
                    },
                    {
                        src: 'pwa-512.png',
                        sizes: '512x512 640x640',
                        type: 'image/png'
                    },
                    {
                        src: 'pwa-512.png',
                        sizes: '512x512 640x640',
                        type: 'image/png',
                        purpose: 'maskable'
                    }
                ],
                screenshots: [
                    {
                        src: 'screenshot-desktop.png',
                        sizes: '1280x720',
                        type: 'image/png',
                        form_factor: 'wide',
                        label: 'Orwion CRM Dashboard'
                    },
                    {
                        src: 'screenshot-mobile.png',
                        sizes: '640x640',
                        type: 'image/png',
                        form_factor: 'narrow',
                        label: 'Orwion CRM Mobile'
                    }
                ]
            },
            workbox: {
                maximumFileSizeToCacheInBytes: 5 * 1024 * 1024, // 5 MiB
            }
        })
    ],
    resolve: {
        alias: {
            '@': path.resolve(__dirname, './src'),
        },
    },
    server: {
        port: 3000,
        open: true,
    },
    build: {
        outDir: 'build',
    },
    preview: {
        host: '0.0.0.0', // Sunucunun dışarıya açılması için gerekli
        port: 4173,
        allowedHosts: ['test.orwion.com', 'crm.orwion.com']
    }
});
