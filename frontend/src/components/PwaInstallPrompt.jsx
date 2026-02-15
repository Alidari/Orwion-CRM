import React, { useState, useEffect } from 'react';
import { X, Download, Share } from 'lucide-react';
import { Button } from './ui/button';
import { Card, CardContent } from './ui/card';

export function PwaInstallPrompt() {
    const [deferredPrompt, setDeferredPrompt] = useState(null);
    const [showPrompt, setShowPrompt] = useState(false);
    const [isIOS, setIsIOS] = useState(false);

    useEffect(() => {
        // Check if device is iOS
        const isIosDevice = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
        setIsIOS(isIosDevice);

        // Check if already in standalone mode
        const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;

        if (isStandalone) {
            return;
        }

        // Show iOS prompt if strictly on iOS and not standalone
        if (isIosDevice) {
            // Check if we've shown it recently to avoid annoyance
            const lastShown = localStorage.getItem('pwaPromptShown');
            const now = Date.now();
            if (!lastShown || now - parseInt(lastShown) > 86400000) { // 24 hours
                setShowPrompt(true);
            }
        }

        // For testing/development in non-HTTPS environments
        if (import.meta.env.DEV) {
            console.log("PWA Dev Mode: Checking Install Prompt logic");
            // You can uncomment this next line to force show the prompt for UI testing
            setShowPrompt(true);
            localStorage.removeItem('pwaPromptShown'); // Reset for testing
        }

        const handler = (e) => {
            e.preventDefault();
            setDeferredPrompt(e);
            console.log("PWA: beforeinstallprompt fired");
            // Check if we've shown it recently
            const lastShown = localStorage.getItem('pwaPromptShown');
            const now = Date.now();
            if (!lastShown || now - parseInt(lastShown) > 86400000) { // 24 hours
                setShowPrompt(true);
            }
        };

        window.addEventListener('beforeinstallprompt', handler);

        return () => window.removeEventListener('beforeinstallprompt', handler);
    }, []);

    const handleInstallClick = async () => {
        if (!deferredPrompt) return;

        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;

        if (outcome === 'accepted') {
            setDeferredPrompt(null);
            setShowPrompt(false);
        }
    };

    const handleDismiss = () => {
        setShowPrompt(false);
        localStorage.setItem('pwaPromptShown', Date.now().toString());
    };

    if (!showPrompt) return null;

    return (
        <div className="fixed bottom-4 left-4 right-4 z-50 md:left-auto md:right-4 md:w-96">
            <Card className="bg-slate-900 text-white border-slate-700 shadow-xl">
                <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                            <h3 className="font-semibold text-lg flex items-center gap-2">
                                <Download className="w-5 h-5 text-orwion-green" />
                                Uygulamayı Yükle
                            </h3>
                            <p className="text-slate-300 text-sm mt-1">
                                Orwion CRM'i ana ekranınıza ekleyerek daha hızlı erişin ve çevrimdışı kullanın.
                            </p>

                            {isIOS && (
                                <div className="mt-3 text-sm bg-slate-800 p-2 rounded border border-slate-700">
                                    <p className="flex items-center gap-2 mb-1">
                                        <Share className="w-4 h-4" /> butonuna tıklayın
                                    </p>
                                    <p className="flex items-center gap-2">
                                        ve <strong>"Ana Ekrana Ekle"</strong> seçeneğini seçin.
                                    </p>
                                </div>
                            )}

                            {!isIOS && (
                                <div className="mt-3 w-full">
                                    {(deferredPrompt || import.meta.env.DEV) ? (
                                        <Button
                                            onClick={handleInstallClick}
                                            disabled={!deferredPrompt && !import.meta.env.DEV}
                                            className="w-full bg-orwion-green hover:bg-orwion-green/90 text-white"
                                        >
                                            {!deferredPrompt && import.meta.env.DEV ? 'Yükle (Tarayıcı Hazır Değil)' : 'Yükle'}
                                        </Button>
                                    ) : (
                                        <div className="text-xs text-slate-400 bg-slate-800 p-2 rounded border border-slate-700">
                                            Tarayıcınız şu anda yüklemeyi desteklemiyor. Lütfen HTTPS üzerinden veya Chrome/Edge kullanarak deneyin.
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                        <button
                            onClick={handleDismiss}
                            className="text-slate-400 hover:text-white"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}

export default PwaInstallPrompt;
