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
                        src: 'orwion_icon.png',
                        sizes: '192x192',
                        type: 'image/png'
                    },
                    {
                        src: 'orwion_icon.png',
                        sizes: '512x512',
                        type: 'image/png'
                    },
                    {
                        src: 'orwion_icon.png',
                        sizes: '512x512',
                        type: 'image/png',
                        purpose: 'any maskable'
                    }
                ]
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
});
