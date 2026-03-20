import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Card, CardContent } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import {
    Clock,
    CheckCircle2,
    Wrench,
    User,
    Home,
    AlertCircle,
    RefreshCw,
    Hotel,
    MessageSquare,
    ChevronRight,
    Loader2
} from 'lucide-react';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:8001';

const STATUS_STEPS = [
    { key: 'pending', label: 'Alındı', icon: Clock, color: 'bg-yellow-500' },
    { key: 'in_progress', label: 'İşleniyor', icon: RefreshCw, color: 'bg-blue-500' },
    { key: 'resolved', label: 'Çözüldü', icon: CheckCircle2, color: 'bg-green-500' },
];

const PRIORITY_MAP = {
    high: { label: 'Yüksek', color: 'bg-red-500', emoji: '🔴' },
    medium: { label: 'Orta', color: 'bg-yellow-500', emoji: '🟡' },
    low: { label: 'Düşük', color: 'bg-green-500', emoji: '🟢' },
};

export function RequestTracker() {
    const { token } = useParams();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchData = async () => {
        try {
            const res = await fetch(`${BACKEND_URL}/api/crm/requests/track/${token}`);
            if (!res.ok) throw new Error('Talep bulunamadı');
            const json = await res.json();
            setData(json);
            setError(null);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
        // Auto-refresh every 30 seconds
        const interval = setInterval(fetchData, 30000);
        return () => clearInterval(interval);
    }, [token]);

    if (loading) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center">
                <Loader2 className="w-10 h-10 animate-spin text-blue-500" />
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-slate-50 to-red-50 flex items-center justify-center p-4">
                <Card className="max-w-md w-full shadow-xl border-0">
                    <CardContent className="p-8 text-center">
                        <AlertCircle className="w-16 h-16 mx-auto text-red-400 mb-4" />
                        <h2 className="text-xl font-bold text-slate-800 mb-2">Talep Bulunamadı</h2>
                        <p className="text-slate-500">Bu takip linki geçersiz veya süresi dolmuş olabilir.</p>
                    </CardContent>
                </Card>
            </div>
        );
    }

    const currentStepIndex = STATUS_STEPS.findIndex(s => s.key === data.status);
    const priority = PRIORITY_MAP[data.priority] || PRIORITY_MAP.medium;

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex items-start justify-center p-4 pt-8 md:pt-16">
            <div className="max-w-lg w-full space-y-4">

                {/* Hotel Header */}
                <div className="text-center mb-6">
                    <div className="inline-flex items-center gap-2 bg-white/80 backdrop-blur-sm px-4 py-2 rounded-full shadow-sm border border-slate-200/60 mb-3">
                        <Hotel className="w-5 h-5 text-blue-600" />
                        <span className="font-semibold text-slate-700">{data.hotelName || 'Otel'}</span>
                    </div>
                    <h1 className="text-2xl font-bold text-slate-800">Talep Takibi</h1>
                    <p className="text-sm text-slate-500 mt-1">Talebinizin güncel durumunu aşağıdan takip edebilirsiniz</p>
                </div>

                {/* Status Timeline Card */}
                <Card className="shadow-xl border-0 overflow-hidden backdrop-blur-sm bg-white/90">
                    <div className={`h-2 ${currentStepIndex >= 2 ? 'bg-green-500' : currentStepIndex >= 1 ? 'bg-blue-500' : 'bg-yellow-500'}`} />
                    <CardContent className="p-6">
                        <div className="flex items-center justify-between mb-6">
                            {STATUS_STEPS.map((step, i) => {
                                const StepIcon = step.icon;
                                const isActive = i <= currentStepIndex;
                                const isCurrent = i === currentStepIndex;
                                return (
                                    <React.Fragment key={step.key}>
                                        <div className="flex flex-col items-center gap-1.5">
                                            <div className={`w-11 h-11 rounded-full flex items-center justify-center transition-all ${
                                                isCurrent ? `${step.color} text-white shadow-lg scale-110` :
                                                isActive ? `${step.color} text-white` :
                                                'bg-slate-100 text-slate-400'
                                            }`}>
                                                <StepIcon className={`w-5 h-5 ${isCurrent && step.key === 'in_progress' ? 'animate-spin' : ''}`} />
                                            </div>
                                            <span className={`text-xs font-medium ${isActive ? 'text-slate-800' : 'text-slate-400'}`}>
                                                {step.label}
                                            </span>
                                        </div>
                                        {i < STATUS_STEPS.length - 1 && (
                                            <div className={`flex-1 h-0.5 mx-2 mb-5 rounded ${i < currentStepIndex ? 'bg-blue-400' : 'bg-slate-200'}`} />
                                        )}
                                    </React.Fragment>
                                );
                            })}
                        </div>

                        {/* Status Badge */}
                        <div className="text-center mb-4">
                            <Badge className={`text-sm px-4 py-1.5 ${
                                data.status === 'resolved' ? 'bg-green-500' :
                                data.status === 'in_progress' ? 'bg-blue-500' :
                                'bg-yellow-500'
                            } text-white`}>
                                {data.status === 'resolved' ? '✅ Talep Çözüldü' :
                                 data.status === 'in_progress' ? '🔧 İşleniyor' :
                                 '⏳ Beklemede'}
                            </Badge>
                        </div>
                    </CardContent>
                </Card>

                {/* Request Details Card */}
                <Card className="shadow-lg border-0 backdrop-blur-sm bg-white/90">
                    <CardContent className="p-5 space-y-4">
                        <h3 className="font-semibold text-slate-700 text-sm uppercase tracking-wider">Talep Detayları</h3>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="bg-slate-50 rounded-xl p-3">
                                <p className="text-xs text-slate-400 mb-1">Misafir</p>
                                <div className="flex items-center gap-1.5">
                                    <User className="w-3.5 h-3.5 text-slate-500" />
                                    <span className="font-medium text-sm text-slate-700">{data.guestName}</span>
                                </div>
                            </div>
                            <div className="bg-slate-50 rounded-xl p-3">
                                <p className="text-xs text-slate-400 mb-1">Oda</p>
                                <div className="flex items-center gap-1.5">
                                    <Home className="w-3.5 h-3.5 text-slate-500" />
                                    <span className="font-medium text-sm text-slate-700">{data.roomNumber}</span>
                                </div>
                            </div>
                            <div className="bg-slate-50 rounded-xl p-3">
                                <p className="text-xs text-slate-400 mb-1">Departman</p>
                                <div className="flex items-center gap-1.5">
                                    <Wrench className="w-3.5 h-3.5 text-slate-500" />
                                    <span className="font-medium text-sm text-slate-700">{data.department}</span>
                                </div>
                            </div>
                            <div className="bg-slate-50 rounded-xl p-3">
                                <p className="text-xs text-slate-400 mb-1">Öncelik</p>
                                <span className="font-medium text-sm">{priority.emoji} {priority.label}</span>
                            </div>
                        </div>

                        {/* Original Message */}
                        <div className="bg-blue-50/80 rounded-xl p-4 border border-blue-100">
                            <div className="flex items-center gap-1.5 mb-2">
                                <MessageSquare className="w-3.5 h-3.5 text-blue-500" />
                                <p className="text-xs font-medium text-blue-600 uppercase tracking-wider">Mesajınız</p>
                            </div>
                            <p className="text-sm text-slate-700">{data.originalMessage}</p>
                        </div>

                        {/* AI Summary */}
                        {data.aiSummary && (
                            <div className="bg-purple-50/80 rounded-xl p-4 border border-purple-100">
                                <p className="text-xs font-medium text-purple-600 mb-1.5">🤖 AI Özeti</p>
                                <p className="text-sm text-slate-700">{data.aiSummary}</p>
                            </div>
                        )}

                        {/* Assigned To */}
                        {data.assignedToName && (
                            <div className="flex items-center gap-3 bg-green-50/80 rounded-xl p-3 border border-green-100">
                                <div className="w-9 h-9 rounded-full bg-green-500 text-white flex items-center justify-center text-sm font-bold">
                                    {data.assignedToName.charAt(0).toUpperCase()}
                                </div>
                                <div>
                                    <p className="text-xs text-green-600">Görevli</p>
                                    <p className="font-medium text-sm text-slate-700">{data.assignedToName}</p>
                                </div>
                            </div>
                        )}

                        {/* Resolution Notes */}
                        {data.status === 'resolved' && data.resolutionNotes && (
                            <div className="bg-green-50/80 rounded-xl p-4 border border-green-200">
                                <p className="text-xs font-medium text-green-600 mb-1.5">✅ Çözüm Notu</p>
                                <p className="text-sm text-slate-700">{data.resolutionNotes}</p>
                            </div>
                        )}

                        {/* Timestamps */}
                        <div className="flex items-center gap-4 text-xs text-slate-400 pt-2 border-t border-slate-100">
                            <span>📅 Oluşturulma: {new Date(data.createdAt).toLocaleString('tr-TR')}</span>
                            {data.resolvedAt && (
                                <span>✅ Çözüm: {new Date(data.resolvedAt).toLocaleString('tr-TR')}</span>
                            )}
                        </div>
                    </CardContent>
                </Card>

                {/* Auto-refresh Notice */}
                <p className="text-center text-xs text-slate-400 pb-8">
                    Bu sayfa her 30 saniyede otomatik güncellenir
                </p>
            </div>
        </div>
    );
}

export default RequestTracker;
