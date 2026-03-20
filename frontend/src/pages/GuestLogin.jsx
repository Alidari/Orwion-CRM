import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Alert, AlertDescription } from '../components/ui/alert';
import { Loader2, LogIn, Key, User, ChevronRight } from 'lucide-react';
import api from '../lib/api';

const LOGO_URL = "https://customer-assets.emergentagent.com/job_orwion-manage/artifacts/mvxog26z_750x300beyaz.png";

export function GuestLogin() {
    const navigate = useNavigate();
    const location = useLocation();
    const { guestLogin } = useAuth();

    // Auto-fill from URL params if available (for QR codes)
    const queryParams = new URLSearchParams(location.search);
    const [roomNumber, setRoomNumber] = useState(queryParams.get('room') || '');
    const [lastName, setLastName] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [whatsappNumber, setWhatsappNumber] = useState('');

    useEffect(() => {
        api.get('/auth/guest/info').then(res => {
            if (res.data?.whatsappNumber) setWhatsappNumber(res.data.whatsappNumber);
        }).catch(() => {});
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            await guestLogin(roomNumber, lastName);
            navigate('/guest/dashboard');
        } catch (err) {
            setError(err.response?.data?.message || 'Giriş yapılırken bir hata oluştu. Lütfen oda numaranızı ve soyisminizi kontrol edin.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6 relative overflow-hidden font-sans">
            {/* Elegant Background with Subtle blobs */}
            <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
                <div className="absolute -top-1/4 -left-1/4 w-1/2 h-1/2 bg-orwion-green/10 rounded-full blur-[120px] animate-pulse"></div>
                <div className="absolute -bottom-1/4 -right-1/4 w-1/2 h-1/2 bg-blue-500/10 rounded-full blur-[120px] animate-pulse" style={{ animationDelay: '2s' }}></div>
            </div>

            {/* Main Content */}
            <div className="w-full max-w-md relative z-10">
                {/* Logo Section */}
                <div className="flex flex-col items-center mb-8 animate-in fade-in slide-in-from-bottom-5 duration-700">
                    <img src="/logo-dark.webp" alt="Orwion" className="h-20 w-auto mb-4 object-contain" />
                    <div className="h-1 w-12 bg-orwion-green rounded-full"></div>
                </div>

                <Card className="backdrop-blur-xl bg-white/70 border-white shadow-[0_20px_50px_rgba(0,0,0,0.1)] overflow-hidden animate-in fade-in duration-1000">
                    <CardHeader className="text-center pt-8 pb-2">
                        <CardTitle className="text-3xl font-extrabold text-slate-900 tracking-tight">
                            Hoş Geldiniz
                        </CardTitle>
                        <CardDescription className="text-slate-500 text-sm mt-2 px-4 leading-relaxed">
                            Dijital asistanınıza oda bilgilerinizle bağlanın.
                        </CardDescription>
                    </CardHeader>

                    <CardContent className="p-8 pt-6">
                        <form onSubmit={handleSubmit} className="space-y-6">
                            {error && (
                                <Alert className="bg-red-50 border-red-100 text-red-600 animate-in zoom-in-95 duration-300">
                                    <AlertDescription className="text-xs font-semibold">{error}</AlertDescription>
                                </Alert>
                            )}

                            <div className="space-y-5">
                                <div className="space-y-2.5">
                                    <Label htmlFor="roomNumber" className="text-slate-600 text-xs font-bold uppercase tracking-widest pl-1">
                                        Oda Numarası
                                    </Label>
                                    <div className="relative group">
                                        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-orwion-green transition-colors">
                                            <Key className="w-4 h-4" />
                                        </div>
                                        <Input
                                            id="roomNumber"
                                            placeholder="101"
                                            value={roomNumber}
                                            onChange={(e) => setRoomNumber(e.target.value)}
                                            required
                                            className="h-14 bg-slate-50/50 border-slate-200 text-slate-900 pl-12 focus:border-orwion-green/50 focus:bg-white transition-all rounded-xl placeholder:text-slate-400"
                                        />
                                    </div>
                                </div>

                                <div className="space-y-2.5">
                                    <Label htmlFor="lastName" className="text-slate-600 text-xs font-bold uppercase tracking-widest pl-1">
                                        Soyisim
                                    </Label>
                                    <div className="relative group">
                                        <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-orwion-green transition-colors">
                                            <User className="w-4 h-4" />
                                        </div>
                                        <Input
                                            id="lastName"
                                            placeholder="Soyisminiz"
                                            value={lastName}
                                            onChange={(e) => setLastName(e.target.value)}
                                            required
                                            className="h-14 bg-slate-50/50 border-slate-200 text-slate-900 pl-12 focus:border-orwion-green/50 focus:bg-white transition-all rounded-xl placeholder:text-slate-400"
                                        />
                                    </div>
                                </div>
                            </div>

                            <Button
                                type="submit"
                                className="w-full h-14 bg-orwion-green hover:bg-orwion-green-hover text-white font-bold text-base shadow-[0_10px_20px_rgba(34,197,94,0.2)] transition-all hover:shadow-[0_15px_30px_rgba(34,197,94,0.3)] active:scale-[0.98] rounded-xl flex items-center justify-center gap-2"
                                disabled={loading}
                            >
                                {loading ? (
                                    <Loader2 className="w-5 h-5 animate-spin" />
                                ) : (
                                    <>
                                        <span>Hesabıma Git</span>
                                        <ChevronRight className="w-5 h-5" />
                                    </>
                                )}
                            </Button>
                        </form>

                        <div className="mt-10 pt-8 border-t border-slate-100">
                            <div className="flex flex-col items-center gap-4 text-center">
                                <p className="text-slate-500 text-xs font-medium">
                                    Yardıma mı ihtiyacınız var?
                                    {whatsappNumber ? (
                                        <a
                                            href={`https://wa.me/${whatsappNumber.replace(/[^0-9]/g, '')}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-orwion-green ml-1 cursor-pointer hover:underline font-bold"
                                        >
                                            Mesaj At
                                        </a>
                                    ) : (
                                        <span className="text-orwion-green ml-1 font-bold">Mesaj At</span>
                                    )}
                                </p>

                                <Button
                                    type="button"
                                    variant="ghost"
                                    className="text-slate-400 hover:text-slate-600 hover:bg-slate-50 text-xs font-semibold px-6"
                                    onClick={() => navigate('/login')}
                                >
                                    Personel Misiniz? Giriş Yapın
                                </Button>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Footer Credits */}
                <div className="mt-8 text-center">
                    <p className="text-slate-400 text-[10px] uppercase tracking-[0.2em] font-bold">
                        Powered by Orwion Technology
                    </p>
                </div>
            </div>

            <style dangerouslySetInnerHTML={{
                __html: `
                @keyframes pulse {
                    0%, 100% { opacity: 0.2; transform: scale(1); }
                    50% { opacity: 0.4; transform: scale(1.1); }
                }
                .animate-pulse {
                    animation: pulse 8s ease-in-out infinite;
                }
            `}} />
        </div>
    );
}

export default GuestLogin;
