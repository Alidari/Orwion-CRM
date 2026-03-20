import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import {
    ArrowLeft,
    Calendar,
    Clock,
    Users,
    Utensils,
    RefreshCw,
    CheckCircle2,
    AlertCircle,
    XCircle
} from 'lucide-react';
import api from '../lib/api';

const RESTAURANT_NAMES = {
    pruva: 'Pruva Restaurant',
    filika: 'Filika Restaurant',
    italian: 'Italian Restaurant',
    main: 'Ana Restoran',
};

export function GuestMyReservations() {
    const navigate = useNavigate();
    const [reservations, setReservations] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchReservations();
    }, []);

    const fetchReservations = async () => {
        try {
            setLoading(true);
            const res = await api.get('/guest/reservations');
            setReservations(res.data);
        } catch (err) {
            console.error('Rezervasyonlar yüklenemedi:', err);
        } finally {
            setLoading(false);
        }
    };

    const getStatusInfo = (status) => {
        switch (status) {
            case 'confirmed':
                return { label: 'Onaylı', icon: <CheckCircle2 className="w-4 h-4" />, color: 'bg-green-100 text-green-700' };
            case 'completed':
                return { label: 'Tamamlandı', icon: <CheckCircle2 className="w-4 h-4" />, color: 'bg-blue-100 text-blue-700' };
            case 'cancelled':
                return { label: 'İptal', icon: <XCircle className="w-4 h-4" />, color: 'bg-red-100 text-red-700' };
            case 'pending':
            default:
                return { label: 'Bekliyor', icon: <AlertCircle className="w-4 h-4" />, color: 'bg-amber-100 text-amber-700' };
        }
    };

    const getRestaurantName = (id) => RESTAURANT_NAMES[id] || id;

    // Sort: pending/confirmed first, then by date desc
    const sortedReservations = [...reservations].sort((a, b) => {
        const order = { pending: 0, confirmed: 1, completed: 2, cancelled: 3 };
        const aOrder = order[a.status] ?? 4;
        const bOrder = order[b.status] ?? 4;
        if (aOrder !== bOrder) return aOrder - bOrder;
        return new Date(b.date) - new Date(a.date);
    });

    return (
        <div className="min-h-screen bg-slate-50 pb-20">
            {/* Header */}
            <div className="bg-gradient-to-br from-purple-600 to-indigo-700 text-white p-6 pt-10 pb-16 relative overflow-hidden">
                <div className="relative z-10">
                    <Button
                        variant="ghost"
                        onClick={() => navigate('/guest/dashboard')}
                        className="text-white/80 hover:text-white hover:bg-white/10 mb-3 -ml-2"
                    >
                        <ArrowLeft className="w-4 h-4 mr-2" /> Geri Dön
                    </Button>
                    <h1 className="text-2xl font-bold">Rezervasyonlarım</h1>
                    <p className="text-white/70 text-sm mt-1">Restoran rezervasyonlarınız</p>
                </div>
                <Calendar className="absolute -bottom-4 -right-4 w-32 h-32 text-white/10 rotate-12" />
            </div>

            {/* Content */}
            <div className="px-4 -mt-8 relative z-10 space-y-4">
                {/* Refresh button */}
                <div className="flex justify-end">
                    <Button
                        variant="outline"
                        size="icon"
                        onClick={fetchReservations}
                        disabled={loading}
                        className="rounded-full bg-white shadow-sm"
                    >
                        <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                    </Button>
                </div>

                {loading && reservations.length === 0 ? (
                    <div className="flex justify-center py-16">
                        <RefreshCw className="w-8 h-8 animate-spin text-purple-500" />
                    </div>
                ) : sortedReservations.length === 0 ? (
                    <Card className="border-0 shadow-md">
                        <CardContent className="p-8 text-center space-y-3">
                            <Calendar className="w-12 h-12 mx-auto text-slate-300" />
                            <p className="text-slate-500">Henüz bir rezervasyonunuz bulunmuyor.</p>
                            <p className="text-xs text-slate-400">Resepsiyon veya WhatsApp üzerinden rezervasyon oluşturabilirsiniz.</p>
                        </CardContent>
                    </Card>
                ) : (
                    sortedReservations.map((reservation) => {
                        const status = getStatusInfo(reservation.status);
                        return (
                            <Card key={reservation.id} className="border-0 shadow-sm overflow-hidden">
                                <CardContent className="p-5 space-y-3">
                                    <div className="flex justify-between items-start">
                                        <div className="flex items-center gap-2">
                                            <Utensils className="w-5 h-5 text-purple-500" />
                                            <h3 className="font-bold text-slate-800">
                                                {getRestaurantName(reservation.restaurant)}
                                            </h3>
                                        </div>
                                        <Badge className={`flex items-center gap-1 font-medium ${status.color}`}>
                                            {status.icon}
                                            {status.label}
                                        </Badge>
                                    </div>

                                    <div className="grid grid-cols-3 gap-3 bg-slate-50 rounded-xl p-3">
                                        <div className="flex items-center gap-2">
                                            <Calendar className="w-4 h-4 text-slate-400" />
                                            <div>
                                                <p className="text-[10px] text-slate-400 uppercase tracking-wider">Tarih</p>
                                                <p className="text-sm font-semibold text-slate-700">
                                                    {new Date(reservation.date + 'T00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <Clock className="w-4 h-4 text-slate-400" />
                                            <div>
                                                <p className="text-[10px] text-slate-400 uppercase tracking-wider">Saat</p>
                                                <p className="text-sm font-semibold text-slate-700">{reservation.time}</p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <Users className="w-4 h-4 text-slate-400" />
                                            <div>
                                                <p className="text-[10px] text-slate-400 uppercase tracking-wider">Kişi</p>
                                                <p className="text-sm font-semibold text-slate-700">{reservation.guestsCount}</p>
                                            </div>
                                        </div>
                                    </div>

                                    {reservation.notes && (
                                        <p className="text-xs text-slate-500 italic bg-slate-50 rounded-lg p-2">
                                            📝 {reservation.notes}
                                        </p>
                                    )}
                                </CardContent>
                            </Card>
                        );
                    })
                )}
            </div>
        </div>
    );
}

export default GuestMyReservations;
