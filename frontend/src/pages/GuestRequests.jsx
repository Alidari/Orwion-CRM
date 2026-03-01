import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { crmAPI } from '../lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import {
    ArrowLeft,
    Clock,
    CheckCircle2,
    Bell,
    RefreshCw
} from 'lucide-react';
import { Badge } from '../components/ui/badge';
import { toast } from 'sonner';

export function GuestRequests() {
    const navigate = useNavigate();
    const [requests, setRequests] = useState([]);
    const [loading, setLoading] = useState(true);

    const fetchRequests = async () => {
        setLoading(true);
        try {
            const res = await crmAPI.getRequests();
            setRequests(res.data);
        } catch (err) {
            toast.error('Talepler yüklenemedi.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchRequests();
    }, []);

    const getStatusInfo = (status) => {
        switch (status) {
            case 'pending': return { label: 'Beklemede', color: 'bg-amber-100 text-amber-700', icon: <Bell className="w-4 h-4" /> };
            case 'in_progress': return { label: 'İşlemde', color: 'bg-blue-100 text-blue-700', icon: <Clock className="w-4 h-4" /> };
            case 'resolved': return { label: 'Çözüldü', color: 'bg-green-100 text-green-700', icon: <CheckCircle2 className="w-4 h-4" /> };
            default: return { label: status, color: 'bg-slate-100', icon: null };
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 p-6">
            <div className="max-w-md mx-auto space-y-6">
                <div className="flex justify-between items-center">
                    <Button variant="ghost" onClick={() => navigate('/guest/dashboard')} className="flex items-center gap-2 text-slate-500">
                        <ArrowLeft className="w-4 h-4" /> Geri Dön
                    </Button>
                    <Button variant="outline" size="icon" onClick={fetchRequests} disabled={loading} className="rounded-full">
                        <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                    </Button>
                </div>

                <h1 className="text-2xl font-bold text-slate-800">Taleplerim</h1>

                <div className="space-y-4">
                    {loading && requests.length === 0 ? (
                        <div className="flex justify-center p-12">
                            <Clock className="w-8 h-8 animate-spin text-orwion-green" />
                        </div>
                    ) : requests.length === 0 ? (
                        <Card className="border-0 shadow-sm">
                            <CardContent className="p-8 text-center space-y-4">
                                <p className="text-slate-500 italic">Henüz bir talebiniz bulunmuyor.</p>
                                <Button onClick={() => navigate('/guest/new-request')} className="bg-orwion-green">
                                    İlk Talebinizi Oluşturun
                                </Button>
                            </CardContent>
                        </Card>
                    ) : (
                        requests.map(req => {
                            const status = getStatusInfo(req.status);
                            return (
                                <Card key={req.id} className="border-0 shadow-sm overflow-hidden">
                                    <div className="h-1 bg-gradient-to-r from-transparent via-slate-100 to-transparent"></div>
                                    <CardContent className="p-5 space-y-3">
                                        <div className="flex justify-between items-start">
                                            <Badge className={`flex items-center gap-1 font-medium ${status.color}`}>
                                                {status.icon}
                                                {status.label}
                                            </Badge>
                                            <span className="text-xs text-slate-400">
                                                {new Date(req.created_at).toLocaleDateString()} {new Date(req.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                            </span>
                                        </div>
                                        <p className="text-slate-800 font-semibold">{req.original_message}</p>

                                        {req.status === 'resolved' && req.resolution_notes && (
                                            <div className="bg-green-50 p-3 rounded-lg border border-green-100 mt-2">
                                                <p className="text-xs font-bold text-green-800 mb-1">Cevap / Not:</p>
                                                <p className="text-sm text-green-700 italic">{req.resolution_notes}</p>
                                            </div>
                                        )}

                                        <div className="flex items-center gap-2 pt-2 text-xs text-slate-400">
                                            <span className="capitalize">{req.department === 'housekeeping' ? 'Kat Hizmetleri' : req.department}</span>
                                            <span>•</span>
                                            <span>İşlem No: #{req.id.slice(0, 4)}</span>
                                        </div>
                                    </CardContent>
                                </Card>
                            );
                        })
                    )}
                </div>
            </div>
        </div>
    );
}

export default GuestRequests;
