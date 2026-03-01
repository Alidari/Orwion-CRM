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

    useEffect(() => {
        const fetchDashboardData = async () => {
            try {
                const requestsRes = await crmAPI.getRequests({ limit: 3 });
                setRecentRequests(requestsRes.data);

                if (user?.companyId) {
                    const surveysRes = await api.get(`/surveys/active/${user.companyId}`);
                    setActiveSurveys(surveysRes.data);
                }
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
                        onClick={() => navigate('/guest/restaurants')}
                        className="h-32 flex flex-col items-center justify-center gap-2 bg-white text-slate-800 border-0 shadow-md hover:bg-slate-50"
                    >
                        <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center">
                            <Utensils className="w-6 h-6 text-blue-600" />
                        </div>
                        <span className="font-bold">Restoran/Menü</span>
                    </Button>
                    <Button
                        onClick={() => navigate('/guest/reservations')}
                        className="h-32 flex flex-col items-center justify-center gap-2 bg-white text-slate-800 border-0 shadow-md hover:bg-slate-50"
                    >
                        <div className="w-12 h-12 rounded-full bg-purple-100 flex items-center justify-center">
                            <Calendar className="w-6 h-6 text-purple-600" />
                        </div>
                        <span className="font-bold">Rezervasyonlarım</span>
                    </Button>
                    <Button
                        onClick={() => navigate('/guest/reviews')}
                        className="h-32 flex flex-col items-center justify-center gap-2 bg-white text-slate-800 border-0 shadow-md hover:bg-slate-50"
                    >
                        <div className="w-12 h-12 rounded-full bg-amber-100 flex items-center justify-center">
                            <Star className="w-6 h-6 text-amber-600" />
                        </div>
                        <span className="font-bold">Yorum Bırak</span>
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
                                        <p className="font-semibold text-slate-800 truncate">{req.original_message}</p>
                                        <div className="flex items-center gap-2 text-xs text-slate-500">
                                            <span>{new Date(req.created_at).toLocaleDateString()}</span>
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
        </div>
    );
}

export default GuestDashboard;
