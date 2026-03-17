import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, Mail, PhoneCall, ArrowRight } from 'lucide-react';

export function DemoExpired() {
    const navigate = useNavigate();

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-orwion-navy flex items-center justify-center p-4">
            {/* Animated background blobs */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute -top-40 -left-40 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl animate-pulse" />
                <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-red-500/10 rounded-full blur-3xl animate-pulse delay-1000" />
            </div>

            <div className="relative z-10 w-full max-w-md">
                {/* Card */}
                <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-8 shadow-2xl text-center">

                    {/* Icon */}
                    <div className="flex justify-center mb-6">
                        <div className="w-20 h-20 rounded-2xl bg-amber-500/20 border border-amber-400/30 flex items-center justify-center">
                            <Clock className="w-10 h-10 text-amber-400" />
                        </div>
                    </div>

                    {/* Title */}
                    <h1 className="text-2xl font-bold text-white mb-2">Demo Süreniz Doldu</h1>
                    <p className="text-slate-400 text-sm leading-relaxed mb-8">
                        Ücretsiz deneme süreniz sona ermiştir. Orwion CRM'i kullanmaya devam etmek için
                        satın alma işlemi başlatmak üzere bizimle iletişime geçin.
                    </p>

                    {/* Contact Options */}
                    <div className="space-y-3 mb-8">
                        <a
                            href="mailto:satis@orwion.com"
                            className="flex items-center gap-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl px-4 py-3 transition-all group"
                        >
                            <div className="w-9 h-9 rounded-lg bg-orwion-green/20 flex items-center justify-center">
                                <Mail className="w-4 h-4 text-orwion-green" />
                            </div>
                            <div className="text-left flex-1">
                                <p className="text-xs text-slate-400">E-posta</p>
                                <p className="text-sm text-white font-medium">satis@orwion.com</p>
                            </div>
                            <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-white transition-colors" />
                        </a>

                        <a
                            href="tel:+908500000000"
                            className="flex items-center gap-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl px-4 py-3 transition-all group"
                        >
                            <div className="w-9 h-9 rounded-lg bg-blue-500/20 flex items-center justify-center">
                                <PhoneCall className="w-4 h-4 text-blue-400" />
                            </div>
                            <div className="text-left flex-1">
                                <p className="text-xs text-slate-400">Telefon</p>
                                <p className="text-sm text-white font-medium">0850 000 00 00</p>
                            </div>
                            <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-white transition-colors" />
                        </a>
                    </div>

                    {/* Divider */}
                    <div className="border-t border-white/10 pt-6">
                        <p className="text-xs text-slate-500 mb-3">Farklı bir hesabınız var mı?</p>
                        <button
                            onClick={() => navigate('/login')}
                            className="text-sm text-orwion-green hover:text-orwion-green/80 font-medium transition-colors"
                        >
                            Giriş Sayfasına Dön
                        </button>
                    </div>
                </div>

                {/* Branding */}
                <p className="text-center text-slate-600 text-xs mt-6">Orwion CRM — Otelcilik Yönetim Sistemi</p>
            </div>
        </div>
    );
}

export default DemoExpired;
