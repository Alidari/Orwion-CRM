import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Textarea } from '../components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../components/ui/dialog';
import { Label } from '../components/ui/label';
import {
    CheckCircle,
    Clock,
    RefreshCw,
    MessageSquare,
    Phone,
    User,
    Home,
    Hotel,
    Utensils,
    Wrench,
    Sparkles,
    Laptop,
    AlertCircle,
    Send
} from 'lucide-react';
import api, { crmAPI, departmentsAPI } from '../lib/api';
import { useAuth } from '../context/AuthContext';

// Lucide icon string → component map
const ICON_MAP = {
    Hotel, Utensils, Wrench, Sparkles, Laptop, Clock, CheckCircle,
    RefreshCw, MessageSquare, Phone, User, Home, AlertCircle, Send,
};
const resolveIcon = (iconName) => ICON_MAP[iconName] || Hotel;

// Fallback for legacy slug patterns (backward compatibility with old URLs)
const LEGACY_SLUG_MAP = {
    'front-desk': 'on-buro',
    'service': 'fb',
    'technical': 'teknik',
    'it': 'bilgi-islem',
};

const PRIORITIES = {
    'low': { label: 'Düşük', color: 'bg-slate-400' },
    'medium': { label: 'Orta', color: 'bg-yellow-500' },
    'high': { label: 'Yüksek', color: 'bg-orange-500' },
    'urgent': { label: 'Acil', color: 'bg-red-500' },
};

const STATUSES = {
    'pending': { label: 'Beklemede', color: 'bg-yellow-500' },
    'in_progress': { label: 'İşlemde', color: 'bg-blue-500' },
    'resolved': { label: 'Çözüldü', color: 'bg-green-500' },
    'cancelled': { label: 'İptal', color: 'bg-red-500' },
};

export function CRMDepartment() {
    const { activeCompanyId } = useAuth();
    const { deptId } = useParams();
    const [requests, setRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [resolveDialogOpen, setResolveDialogOpen] = useState(false);
    const [selectedRequest, setSelectedRequest] = useState(null);
    const [resolutionNotes, setResolutionNotes] = useState('');
    const [deptInfo, setDeptInfo] = useState(null);

    // Fetch department info from API
    useEffect(() => {
        const effectiveSlug = LEGACY_SLUG_MAP[deptId] || deptId;
        departmentsAPI.getAll().then(res => {
            const dept = (res.data || []).find(d => d.slug === effectiveSlug);
            if (dept) {
                setDeptInfo({
                    name: dept.name,
                    key: dept.name,  // Use department name directly as filter key
                    icon: resolveIcon(dept.icon),
                    color: dept.color || 'bg-blue-500',
                });
            } else {
                // Not found — use slug as-is
                setDeptInfo({
                    name: deptId,
                    key: deptId,
                    icon: Hotel,
                    color: 'bg-blue-500',
                });
            }
        }).catch(() => {
            setDeptInfo({
                name: deptId,
                key: deptId,
                icon: Hotel,
                color: 'bg-blue-500',
            });
        });
    }, [deptId]);

    const deptConfig = deptInfo || { name: deptId, key: deptId, icon: Hotel, color: 'bg-blue-500' };
    const DeptIcon = deptConfig.icon;

    useEffect(() => {
        fetchRequests();
    }, [deptId, activeCompanyId, deptInfo]);

    const fetchRequests = async () => {
        if (!deptConfig.key) return;
        try {
            setLoading(true);
            // Departman bazlı filtrele — use department name
            const res = await crmAPI.getRequests({ department: deptConfig.key });
            setRequests(res.data);
        } catch (error) {
            setRequests([]);
        } finally {
            setLoading(false);
        }
    };

    const handleStatusChange = async (requestId, newStatus) => {
        if (newStatus === 'resolved') {
            setSelectedRequest(requests.find(r => r.id === requestId));
            setResolveDialogOpen(true);
            return;
        }

        try {
            await crmAPI.update(requestId, { status: newStatus });
            toast.success('Durum güncellendi');
            fetchRequests();
        } catch (error) {
            toast.error('Güncelleme başarısız');
        }
    };

    const handleResolve = async () => {
        if (!selectedRequest) return;

        try {
            await crmAPI.update(selectedRequest.id, {
                status: 'resolved',
                resolutionNotes: resolutionNotes
            });
            toast.success('Talep çözüldü ve misafire bildirim gönderildi');
            setResolveDialogOpen(false);
            setSelectedRequest(null);
            setResolutionNotes('');
            fetchRequests();
        } catch (error) {
            toast.error('İşlem başarısız');
        }
    };

    const pendingCount = requests.filter(r => r.status === 'pending').length;
    const inProgressCount = requests.filter(r => r.status === 'in_progress').length;

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="flex items-center gap-3">
                    <div className={`p-3 rounded-xl ${deptConfig.color} text-white`}>
                        <DeptIcon className="w-6 h-6" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-heading font-bold text-slate-800">{deptConfig.name}</h1>
                        <p className="text-slate-500">Departman Talepleri</p>
                    </div>
                </div>
                <div className="flex gap-2">
                    {pendingCount > 0 && (
                        <Badge className="bg-yellow-500 text-white">
                            {pendingCount} Bekleyen
                        </Badge>
                    )}
                    {inProgressCount > 0 && (
                        <Badge className="bg-blue-500 text-white">
                            {inProgressCount} İşlemde
                        </Badge>
                    )}
                </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Card className="border-l-4 border-l-yellow-500">
                    <CardContent className="p-4">
                        <p className="text-sm text-slate-500">Bekleyen</p>
                        <p className="text-2xl font-bold text-yellow-600">{pendingCount}</p>
                    </CardContent>
                </Card>
                <Card className="border-l-4 border-l-blue-500">
                    <CardContent className="p-4">
                        <p className="text-sm text-slate-500">İşlemde</p>
                        <p className="text-2xl font-bold text-blue-600">{inProgressCount}</p>
                    </CardContent>
                </Card>
                <Card className="border-l-4 border-l-green-500">
                    <CardContent className="p-4">
                        <p className="text-sm text-slate-500">Çözülen</p>
                        <p className="text-2xl font-bold text-green-600">
                            {requests.filter(r => r.status === 'resolved').length}
                        </p>
                    </CardContent>
                </Card>
                <Card className="border-l-4 border-l-slate-400">
                    <CardContent className="p-4">
                        <p className="text-sm text-slate-500">Toplam</p>
                        <p className="text-2xl font-bold text-slate-600">{requests.length}</p>
                    </CardContent>
                </Card>
            </div>

            {/* Requests List */}
            {loading ? (
                <div className="flex items-center justify-center py-12">
                    <RefreshCw className="w-8 h-8 animate-spin text-orwion-green" />
                </div>
            ) : requests.length === 0 ? (
                <Card>
                    <CardContent className="p-12 text-center">
                        <CheckCircle className="w-12 h-12 mx-auto text-green-400 mb-4" />
                        <h3 className="text-lg font-medium text-slate-600">Bekleyen talep yok</h3>
                        <p className="text-slate-400 mt-1">Tüm talepler çözülmüş görünüyor</p>
                    </CardContent>
                </Card>
            ) : (
                <div className="grid gap-4">
                    {requests.map((request) => {
                        const priority = PRIORITIES[request.priority] || PRIORITIES['medium'];
                        const status = STATUSES[request.status] || STATUSES['pending'];

                        return (
                            <Card key={request.id} className={`overflow-hidden ${request.status === 'pending' ? 'ring-2 ring-yellow-400' : ''}`}>
                                <div className={`h-1 ${priority.color}`} />
                                <CardContent className="p-4">
                                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                                        <div className="flex-1 space-y-3">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <div className="flex items-center gap-2">
                                                    <User className="w-4 h-4 text-slate-400" />
                                                    <span className="font-semibold text-slate-800">{request.guestName}</span>
                                                </div>
                                                <Badge variant="outline">
                                                    <Home className="w-3 h-3 mr-1" />
                                                    Oda {request.roomNumber}
                                                </Badge>
                                                {request.guestPhone && (
                                                    <Badge variant="outline" className="text-green-600">
                                                        <Phone className="w-3 h-3 mr-1" />
                                                        {request.guestPhone}
                                                    </Badge>
                                                )}
                                                <Badge className={`${priority.color} text-white`}>
                                                    {priority.label}
                                                </Badge>
                                                <Badge className={`${status.color} text-white`}>
                                                    {status.label}
                                                </Badge>
                                            </div>

                                            <div className="bg-slate-50 p-3 rounded-lg">
                                                <p className="text-slate-700">{request.originalMessage}</p>
                                                {request.translatedMessage && request.detectedLanguage !== 'Turkish' && (
                                                    <div className="mt-2 pt-2 border-t border-slate-200">
                                                        <p className="text-xs text-blue-600 mb-1">Çeviri ({request.detectedLanguage})</p>
                                                        <p className="text-sm text-blue-800">{request.translatedMessage}</p>
                                                    </div>
                                                )}
                                            </div>

                                            <div className="flex items-center gap-4 text-sm text-slate-500">
                                                <span className="flex items-center gap-1">
                                                    <Clock className="w-3 h-3" />
                                                    {new Date(request.createdAt).toLocaleString('tr-TR')}
                                                </span>
                                                {request.whatsappSent && (
                                                    <span className="flex items-center gap-1 text-green-600">
                                                        <MessageSquare className="w-3 h-3" />
                                                        WhatsApp gönderildi
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-2">
                                            {request.status !== 'resolved' && request.status !== 'cancelled' && (
                                                <>
                                                    {request.status === 'pending' && (
                                                        <Button
                                                            onClick={() => handleStatusChange(request.id, 'in_progress')}
                                                            className="bg-blue-500 hover:bg-blue-600"
                                                            data-testid={`start-${request.id}`}
                                                        >
                                                            <RefreshCw className="w-4 h-4 mr-2" />
                                                            Başla
                                                        </Button>
                                                    )}
                                                    <Button
                                                        onClick={() => handleStatusChange(request.id, 'resolved')}
                                                        className="bg-green-500 hover:bg-green-600"
                                                        data-testid={`resolve-${request.id}`}
                                                    >
                                                        <CheckCircle className="w-4 h-4 mr-2" />
                                                        Çözüldü
                                                    </Button>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>
            )}

            {/* Resolve Dialog */}
            <Dialog open={resolveDialogOpen} onOpenChange={setResolveDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Talebi Çözümle</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                        {selectedRequest && (
                            <div className="bg-slate-50 p-3 rounded-lg">
                                <p className="text-sm text-slate-500">Misafir: {selectedRequest.guestName}</p>
                                <p className="text-sm text-slate-500">Oda: {selectedRequest.roomNumber}</p>
                                <p className="text-sm mt-2">{selectedRequest.originalMessage}</p>
                            </div>
                        )}
                        <div className="space-y-2">
                            <Label>Çözüm Notu</Label>
                            <Textarea
                                value={resolutionNotes}
                                onChange={(e) => setResolutionNotes(e.target.value)}
                                placeholder="Yapılan işlemi açıklayın..."
                                rows={3}
                                data-testid="resolution-notes"
                            />
                            <p className="text-xs text-slate-500">
                                Bu not misafire WhatsApp ile gönderilecektir.
                            </p>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setResolveDialogOpen(false)}>
                            İptal
                        </Button>
                        <Button onClick={handleResolve} className="bg-green-500 hover:bg-green-600" data-testid="confirm-resolve">
                            <Send className="w-4 h-4 mr-2" />
                            Çözüldü Olarak İşaretle
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}

export default CRMDepartment;
