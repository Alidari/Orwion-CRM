import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { crmAPI } from '../lib/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import {
    MessageSquare,
    Utensils,
    Calendar,
    Clock,
    CheckCircle2,
    ChevronRight,
    Star,
    Bell,
    PlusCircle,
    ClipboardList
} from 'lucide-react';
import { Badge } from '../components/ui/badge';
import api from '../lib/api';

export function GuestDashboard() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [recentRequests, setRecentRequests] = useState([]);
    const [activeSurveys, setActiveSurveys] = useState([]);
    const [loading, setLoading] = useState(true);
    const [whatsappNumber, setWhatsappNumber] = useState('');

    useEffect(() => {
        const fetchDashboardData = async () => {
            try {
                const requestsRes = await crmAPI.getRequests({ limit: 3 });
                setRecentRequests(requestsRes.data);

                if (user?.companyId) {
                    const surveysRes = await api.get(`/surveys/active/${user.companyId}`);
                    setActiveSurveys(surveysRes.data);
                }

                // Fetch hotel WhatsApp number
                try {
                    const infoRes = await api.get('/auth/guest/info');
                    if (infoRes.data?.whatsappNumber) {
                        setWhatsappNumber(infoRes.data.whatsappNumber);
                    }
                } catch (_) { /* WhatsApp number not available */ }
            } catch (err) {
                console.error('Dashboard verileri yüklenemedi:', err);
            } finally {
                setLoading(false);
            }
        };
        fetchDashboardData();
    }, [user?.companyId]);

    const getStatusBadge = (status) => {
        switch (status) {
            case 'pending': return <Badge variant="secondary" className="bg-amber-100 text-amber-700">Beklemede</Badge>;
            case 'in_progress': return <Badge className="bg-blue-100 text-blue-700">İşlemde</Badge>;
            case 'resolved': return <Badge className="bg-green-100 text-green-700">Çözüldü</Badge>;
            default: return <Badge variant="outline">{status}</Badge>;
        }
    };

    const handleWhatsAppClick = () => {
        if (!whatsappNumber) return;
        const cleanNumber = whatsappNumber.replace(/[^0-9]/g, '');
        window.open(`https://wa.me/${cleanNumber}`, '_blank');
    };

    return (
        <div className="min-h-screen bg-slate-50 pb-20">
            {/* Header / Hero */}
            <div className="bg-orwion-green text-white p-6 pt-12 pb-20 relative overflow-hidden">
                <div className="relative z-10 space-y-2">
                    <h1 className="text-3xl font-bold">Hoş Geldiniz, {user?.name}</h1>
                    <p className="opacity-90 text-lg">Oda: {user?.roomNumber} | Size nasıl yardımcı olabiliriz?</p>
                </div>
                {/* Decorative circles */}
                <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-20 -mt-20"></div>
                <div className="absolute bottom-0 left-0 w-32 h-32 bg-white/5 rounded-full -ml-10 -mb-10"></div>
            </div>

            {/* Content Area */}
            <div className="px-6 -mt-12 space-y-6 relative z-10">
                {/* Main Action Buttons */}
                <div className="grid grid-cols-2 gap-4">
                    <Button
                        onClick={() => navigate('/guest/new-request')}
                        className="h-32 flex flex-col items-center justify-center gap-2 bg-white text-slate-800 border-0 shadow-md hover:bg-slate-50"
                    >
                        <div className="w-12 h-12 rounded-full bg-orwion-green/10 flex items-center justify-center">
                            <PlusCircle className="w-6 h-6 text-orwion-green" />
                        </div>
                        <span className="font-bold">Yeni İstek</span>
                    </Button>
                    <Button
                        onClick={() => navigate('/guest/menu')}
                        className="h-32 flex flex-col items-center justify-center gap-2 bg-white text-slate-800 border-0 shadow-md hover:bg-slate-50"
                    >
                        <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center">
                            <Utensils className="w-6 h-6 text-blue-600" />
                        </div>
                        <span className="font-bold text-sm">Restoran/Menü</span>
                    </Button>
                    <Button
                        onClick={() => navigate('/guest/my-reservations')}
                        className="h-32 flex flex-col items-center justify-center gap-2 bg-white text-slate-800 border-0 shadow-md hover:bg-slate-50"
                    >
                        <div className="w-12 h-12 rounded-full bg-purple-50 flex items-center justify-center">
                            <Calendar className="w-6 h-6 text-purple-600" />
                        </div>
                        <span className="font-bold text-sm">Rezervasyonlarım</span>
                    </Button>
                    <Button
                        onClick={() => navigate('/guest/leave-review')}
                        className="h-32 flex flex-col items-center justify-center gap-2 bg-white text-slate-800 border-0 shadow-md hover:bg-slate-50"
                    >
                        <div className="w-12 h-12 rounded-full bg-amber-50 flex items-center justify-center">
                            <Star className="w-6 h-6 text-amber-600" />
                        </div>
                        <span className="font-bold text-sm">Yorum Bırak</span>
                    </Button>
                </div>

                {/* Active Surveys Section */}
                {activeSurveys.length > 0 && (
                    <div className="space-y-3">
                        <div className="flex justify-between items-center px-1">
                            <h2 className="text-xl font-bold text-slate-800">Görüşleriniz</h2>
                            <Badge className="bg-orwion-green/10 text-orwion-green border-none">Canlı</Badge>
                        </div>
                        {activeSurveys.map(survey => (
                            <Card
                                key={survey.id}
                                className="border-none shadow-md bg-gradient-to-r from-orwion-green to-green-500 text-white cursor-pointer hover:scale-[1.02] transition-transform"
                                onClick={() => navigate(`/guest/survey/${survey.id}`)}
                            >
                                <CardContent className="p-5 flex items-center justify-between">
                                    <div className="flex items-center gap-4">
                                        <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                                            <ClipboardList className="w-6 h-6 text-white" />
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-lg">{survey.title}</h3>
                                            <p className="text-white/80 text-xs">Fikrinizi bizimle paylaşın</p>
                                        </div>
                                    </div>
                                    <ChevronRight className="w-6 h-6 text-white/50" />
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                )}

                {/* Recent Requests Section */}
                <Card className="border-0 shadow-md">
                    <CardHeader className="pb-2">
                        <div className="flex justify-between items-center">
                            <CardTitle className="text-xl">Son Talepleriniz</CardTitle>
                            <Button variant="ghost" size="sm" onClick={() => navigate('/guest/requests')} className="text-orwion-green">
                                Tümünü Gör
                            </Button>
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {loading ? (
                            <div className="flex justify-center p-8">
                                <Clock className="w-6 h-6 animate-spin text-slate-300" />
                            </div>
                        ) : recentRequests.length === 0 ? (
                            <div className="text-center py-8 text-slate-400 italic">
                                Henüz bir talebiniz bulunmuyor.
                            </div>
                        ) : (
                            recentRequests.map(req => (
                                <div
                                    key={req.id}
                                    className="flex items-center gap-4 p-3 rounded-xl border border-slate-50 hover:bg-slate-50 cursor-pointer transition-colors"
                                    onClick={() => navigate(`/guest/requests`)}
                                >
                                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${req.status === 'resolved' ? 'bg-green-50' : 'bg-slate-100'}`}>
                                        {req.status === 'resolved' ? (
                                            <CheckCircle2 className="w-5 h-5 text-green-600" />
                                        ) : (
                                            <Bell className="w-5 h-5 text-slate-400" />
                                        )}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="font-semibold text-slate-800 truncate">{req.originalMessage}</p>
                                        <div className="flex items-center gap-2 text-xs text-slate-500">
                                            <span>{new Date(req.createdAt).toLocaleDateString()}</span>
                                            <span>•</span>
                                            {getStatusBadge(req.status)}
                                        </div>
                                    </div>
                                    <ChevronRight className="w-4 h-4 text-slate-300" />
                                </div>
                            ))
                        )}
                    </CardContent>
                </Card>

                {/* Common Service Info Card */}
                <Card className="bg-slate-800 text-white border-0 overflow-hidden relative">
                    <CardContent className="p-6">
                        <div className="relative z-10 space-y-1">
                            <h3 className="font-bold text-lg">Biliyor muydunuz?</h3>
                            <p className="text-white/70 text-sm">
                                Resepsiyona gitmenize gerek kalmadan havlu isteyebilir, teknik arıza bildirebilir veya akşam yemeği için yer ayırtabilirsiniz.
                            </p>
                        </div>
                        <Utensils className="absolute -bottom-6 -right-6 w-32 h-32 text-white/5 rotate-12" />
                    </CardContent>
                </Card>

                {/* Logout Button */}
                <Button
                    variant="ghost"
                    className="w-full text-red-500 hover:text-red-600 hover:bg-red-50"
                    onClick={logout}
                >
                    Güvenli Çıkış Yap
                </Button>
            </div>

            {/* WhatsApp Floating Action Button */}
            {whatsappNumber && (
                <button
                    onClick={handleWhatsAppClick}
                    className="fixed bottom-6 right-6 z-50 w-16 h-16 bg-[#25D366] hover:bg-[#1da851] text-white rounded-full shadow-lg flex items-center justify-center transition-transform hover:scale-110 active:scale-95"
                    aria-label="WhatsApp ile iletişime geç"
                >
                    <svg viewBox="0 0 24 24" className="w-8 h-8 fill-current">
                        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                    </svg>
                    {/* Pulse ring */}
                    <span className="absolute w-full h-full rounded-full bg-[#25D366] animate-ping opacity-20"></span>
                </button>
            )}
        </div>
    );
}

export default GuestDashboard;
