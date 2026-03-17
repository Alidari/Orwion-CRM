import React, { useState, useEffect } from 'react';
import { crmAPI, usersAPI } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Badge } from '../components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../components/ui/dialog';
import { Textarea } from '../components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { ScrollArea } from '../components/ui/scroll-area';
import {
    Plus,
    Hotel,
    Phone,
    MessageSquare,
    Mail,
    Clock,
    CheckCircle,
    AlertCircle,
    Wrench,
    Users,
    ChefHat,
    Sparkles,
    Building2,
    Filter,
    RefreshCw,
    BarChart3,
    Languages,
    UserCheck,
    Loader2,
    Search,
    X,
    Pencil,
    Trash2
} from 'lucide-react';
import { CRMConversations } from '../components/crm/CRMConversations';

const DEPARTMENTS = [
    { value: 'technical', label: 'Teknik', icon: Wrench, color: 'bg-blue-500' },
    { value: 'front_desk', label: 'Resepsiyon', icon: Hotel, color: 'bg-green-500' },
    { value: 'kitchen', label: 'Mutfak', icon: ChefHat, color: 'bg-orange-500' },
    { value: 'housekeeping', label: 'Housekeeping', icon: Sparkles, color: 'bg-purple-500' },
    { value: 'management', label: 'Yönetim', icon: Building2, color: 'bg-slate-600' },
    { value: 'other', label: 'Diğer', icon: Users, color: 'bg-gray-500' },
];

const PRIORITIES = [
    { value: 'low', label: 'Düşük', color: 'bg-slate-400' },
    { value: 'medium', label: 'Orta', color: 'bg-yellow-500' },
    { value: 'high', label: 'Yüksek', color: 'bg-orange-500' },
    { value: 'urgent', label: 'Acil', color: 'bg-red-500' },
];

const STATUSES = [
    { value: 'pending', label: 'Beklemede', color: 'bg-yellow-500' },
    { value: 'in_progress', label: 'İşlemde', color: 'bg-blue-500' },
    { value: 'resolved', label: 'Çözüldü', color: 'bg-green-500' },
    { value: 'cancelled', label: 'İptal', color: 'bg-red-500' },
];

const SOURCES = [
    { value: 'manual', label: 'Manuel', icon: Pencil },
    { value: 'whatsapp', label: 'WhatsApp', icon: MessageSquare },
    { value: 'phone', label: 'Telefon', icon: Phone },
    { value: 'email', label: 'E-posta', icon: Mail },
];

export function CRM() {
    const { activeCompanyId } = useAuth();
    const [requests, setRequests] = useState([]);
    const [stats, setStats] = useState(null);
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingRequest, setEditingRequest] = useState(null);
    const [filters, setFilters] = useState({
        status: '',
        department: '',
        priority: '',
    });
    const [statsPeriod, setStatsPeriod] = useState('daily');
    const [translating, setTranslating] = useState(false);

    const [formData, setFormData] = useState({
        guestName: '',
        roomNumber: '',
        guestPhone: '',
        originalMessage: '',
        department: 'front_desk',
        priority: 'medium',
        source: 'manual',
        notes: '',
    });

    useEffect(() => {
        fetchData();
    }, [filters, activeCompanyId]);

    useEffect(() => {
        fetchStats();
    }, [statsPeriod, activeCompanyId]);

    const fetchData = async () => {
        try {
            setLoading(true);
            const params = {};
            if (filters.status) params.status = filters.status;
            if (filters.department) params.department = filters.department;
            if (filters.priority) params.priority = filters.priority;

            const [requestsRes, usersRes] = await Promise.all([
                crmAPI.getRequests(params),
                usersAPI.getAll().catch(() => ({ data: [] }))
            ]);

            setRequests(requestsRes.data);
            setUsers(usersRes.data);
        } catch (error) {
            toast.error('Veriler yüklenirken hata oluştu');
        } finally {
            setLoading(false);
        }
    };

    const fetchStats = async () => {
        try {
            const res = await crmAPI.getStats(statsPeriod);
            setStats(res.data);
        } catch (error) {
            console.error('Stats error:', error);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (editingRequest) {
                await crmAPI.update(editingRequest.id, formData);
                toast.success('Talep güncellendi');
            } else {
                await crmAPI.create(formData);
                toast.success('Talep oluşturuldu');
            }
            setDialogOpen(false);
            resetForm();
            fetchData();
            fetchStats();
        } catch (error) {
            toast.error(error.response?.data?.detail || 'İşlem başarısız');
        }
    };

    const handleStatusChange = async (requestId, newStatus) => {
        try {
            await crmAPI.update(requestId, { status: newStatus });
            toast.success('Durum güncellendi');
            fetchData();
            fetchStats();
        } catch (error) {
            toast.error('Güncelleme başarısız');
        }
    };

    const handleAssign = async (requestId, userId) => {
        try {
            await crmAPI.update(requestId, { assignedToId: userId, status: 'in_progress' });
            toast.success('Talep atandı');
            fetchData();
        } catch (error) {
            toast.error('Atama başarısız');
        }
    };

    const handleDelete = async (requestId) => {
        if (!window.confirm('Bu talebi silmek istediğinize emin misiniz?')) return;
        try {
            await crmAPI.delete(requestId);
            toast.success('Talep silindi');
            fetchData();
            fetchStats();
        } catch (error) {
            toast.error('Silme başarısız');
        }
    };

    const handleEdit = (request) => {
        setEditingRequest(request);
        setFormData({
            guestName: request.guestName,
            roomNumber: request.roomNumber,
            guestPhone: request.guestPhone || '',
            originalMessage: request.originalMessage,
            department: request.department,
            priority: request.priority,
            source: request.source,
            notes: request.notes || '',
        });
        setDialogOpen(true);
    };

    const resetForm = () => {
        setEditingRequest(null);
        setFormData({
            guestName: '',
            roomNumber: '',
            guestPhone: '',
            originalMessage: '',
            department: 'front_desk',
            priority: 'medium',
            source: 'manual',
            notes: '',
        });
    };

    const openNewDialog = () => {
        resetForm();
        setDialogOpen(true);
    };

    const getDeptInfo = (dept) => DEPARTMENTS.find(d => d.value === dept) || DEPARTMENTS[5];
    const getPriorityInfo = (prio) => PRIORITIES.find(p => p.value === prio) || PRIORITIES[1];
    const getStatusInfo = (status) => STATUSES.find(s => s.value === status) || STATUSES[0];
    const getSourceInfo = (source) => SOURCES.find(s => s.value === source) || SOURCES[0];

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-heading font-bold text-slate-800">Hotel CRM</h1>
                    <p className="text-slate-500 mt-1">Misafir talep yönetimi ve departman yönlendirme</p>
                </div>
                <Button onClick={openNewDialog} data-testid="new-request-btn" className="bg-orwion-green hover:bg-orwion-green/90">
                    <Plus className="w-4 h-4 mr-2" />
                    Yeni Talep
                </Button>
            </div>

            {/* Stats Cards */}
            {stats && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <Card className="border-l-4 border-l-yellow-500">
                        <CardContent className="p-4">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm text-slate-500">Beklemede</p>
                                    <p className="text-2xl font-bold text-yellow-600">{stats.pendingRequests}</p>
                                </div>
                                <Clock className="w-8 h-8 text-yellow-500 opacity-50" />
                            </div>
                        </CardContent>
                    </Card>
                    <Card className="border-l-4 border-l-blue-500">
                        <CardContent className="p-4">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm text-slate-500">İşlemde</p>
                                    <p className="text-2xl font-bold text-blue-600">{stats.inProgressRequests}</p>
                                </div>
                                <RefreshCw className="w-8 h-8 text-blue-500 opacity-50" />
                            </div>
                        </CardContent>
                    </Card>
                    <Card className="border-l-4 border-l-green-500">
                        <CardContent className="p-4">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm text-slate-500">Çözüldü</p>
                                    <p className="text-2xl font-bold text-green-600">{stats.resolvedRequests}</p>
                                </div>
                                <CheckCircle className="w-8 h-8 text-green-500 opacity-50" />
                            </div>
                        </CardContent>
                    </Card>
                    <Card className="border-l-4 border-l-slate-500">
                        <CardContent className="p-4">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm text-slate-500">Ort. Çözüm Süresi</p>
                                    <p className="text-2xl font-bold text-slate-600">{stats.avgResolutionTimeHours}s</p>
                                </div>
                                <BarChart3 className="w-8 h-8 text-slate-500 opacity-50" />
                            </div>
                        </CardContent>
                    </Card>
                </div>
            )}

            <Tabs defaultValue="requests" className="space-y-4">
                <TabsList className="grid w-full grid-cols-2 lg:w-[400px]">
                    <TabsTrigger value="requests" data-testid="tab-requests">
                        <MessageSquare className="w-4 h-4 mr-2" />
                        Talepler
                    </TabsTrigger>
                    <TabsTrigger value="reports" data-testid="tab-reports">
                        <BarChart3 className="w-4 h-4 mr-2" />
                        Raporlar
                    </TabsTrigger>
                </TabsList>

                {/* Requests Tab */}
                <TabsContent value="requests" className="space-y-4">
                    {/* Filters */}
                    <Card>
                        <CardContent className="p-4">
                            <div className="flex flex-wrap gap-4 items-center">
                                <div className="flex items-center gap-2">
                                    <Filter className="w-4 h-4 text-slate-400" />
                                    <span className="text-sm font-medium text-slate-600">Filtreler:</span>
                                </div>
                                <Select value={filters.status || 'all'} onValueChange={(v) => setFilters(f => ({ ...f, status: v === 'all' ? '' : v }))}>
                                    <SelectTrigger className="w-[150px]" data-testid="filter-status">
                                        <SelectValue placeholder="Durum" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">Tümü</SelectItem>
                                        {STATUSES.map(s => (
                                            <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <Select value={filters.department || 'all'} onValueChange={(v) => setFilters(f => ({ ...f, department: v === 'all' ? '' : v }))}>
                                    <SelectTrigger className="w-[150px]" data-testid="filter-department">
                                        <SelectValue placeholder="Departman" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">Tümü</SelectItem>
                                        {DEPARTMENTS.map(d => (
                                            <SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <Select value={filters.priority || 'all'} onValueChange={(v) => setFilters(f => ({ ...f, priority: v === 'all' ? '' : v }))}>
                                    <SelectTrigger className="w-[150px]" data-testid="filter-priority">
                                        <SelectValue placeholder="Öncelik" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">Tümü</SelectItem>
                                        {PRIORITIES.map(p => (
                                            <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                {(filters.status || filters.department || filters.priority) && (
                                    <Button variant="ghost" size="sm" onClick={() => setFilters({ status: '', department: '', priority: '' })}>
                                        <X className="w-4 h-4 mr-1" />
                                        Temizle
                                    </Button>
                                )}
                            </div>
                        </CardContent>
                    </Card>

                    {/* Request List */}
                    {loading ? (
                        <div className="flex items-center justify-center py-12">
                            <Loader2 className="w-8 h-8 animate-spin text-orwion-green" />
                        </div>
                    ) : requests.length === 0 ? (
                        <Card>
                            <CardContent className="p-12 text-center">
                                <MessageSquare className="w-12 h-12 mx-auto text-slate-300 mb-4" />
                                <h3 className="text-lg font-medium text-slate-600">Henüz talep yok</h3>
                                <p className="text-slate-400 mt-1">Yeni bir misafir talebi oluşturun</p>
                            </CardContent>
                        </Card>
                    ) : (
                        <div className="grid gap-4">
                            {requests.map((request) => {
                                const dept = getDeptInfo(request.department);
                                const priority = getPriorityInfo(request.priority);
                                const status = getStatusInfo(request.status);
                                const source = getSourceInfo(request.source);
                                const DeptIcon = dept.icon;
                                const SourceIcon = source.icon;

                                return (
                                    <Card key={request.id} className="overflow-hidden" data-testid={`request-${request.id}`}>
                                        <div className={`h-1 ${dept.color}`} />
                                        <CardContent className="p-4">
                                            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                                                <div className="flex-1 space-y-3">
                                                    <div className="flex items-start gap-3">
                                                        <div className={`p-2 rounded-lg ${dept.color} text-white`}>
                                                            <DeptIcon className="w-5 h-5" />
                                                        </div>
                                                        <div className="flex-1">
                                                            <div className="flex items-center gap-2 flex-wrap">
                                                                <h3 className="font-semibold text-slate-800">{request.guestName}</h3>
                                                                <Badge variant="outline" className="text-xs">
                                                                    Oda {request.roomNumber}
                                                                </Badge>
                                                                {request.guestPhone && (
                                                                    <Badge variant="outline" className="text-xs bg-green-50 text-green-700 border-green-200">
                                                                        <Phone className="w-3 h-3 mr-1" />
                                                                        {request.guestPhone}
                                                                    </Badge>
                                                                )}
                                                                {request.whatsappSent && (
                                                                    <Badge className="bg-green-500 text-white text-xs">
                                                                        <MessageSquare className="w-3 h-3 mr-1" />
                                                                        WhatsApp Gönderildi
                                                                    </Badge>
                                                                )}
                                                                <Badge className={`${priority.color} text-white text-xs`}>
                                                                    {priority.label}
                                                                </Badge>
                                                                <Badge className={`${status.color} text-white text-xs`}>
                                                                    {status.label}
                                                                </Badge>
                                                                {!activeCompanyId && request.company?.name && (
                                                                    <Badge variant="outline" className="text-[10px] bg-slate-100/50 text-slate-600 border-slate-200">
                                                                        <Hotel className="w-3 h-3 mr-1" />
                                                                        {request.company.name}
                                                                    </Badge>
                                                                )}
                                                            </div>
                                                            <p className="text-slate-600 mt-2">{request.originalMessage}</p>
                                                            {request.translatedMessage && request.detectedLanguage && request.detectedLanguage !== 'Turkish' && request.detectedLanguage !== 'Türkçe' && request.translatedMessage !== request.originalMessage && (
                                                                <div className="mt-2 p-2 bg-blue-50 rounded-lg border border-blue-100">
                                                                    <div className="flex items-center gap-1 text-xs text-blue-600 mb-1">
                                                                        <Languages className="w-3 h-3" />
                                                                        <span>Çeviri ({request.detectedLanguage})</span>
                                                                    </div>
                                                                    <p className="text-sm text-blue-800">{request.translatedMessage}</p>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-4 text-sm text-slate-500">
                                                        <span className="flex items-center gap-1">
                                                            <SourceIcon className="w-3 h-3" />
                                                            {source.label}
                                                        </span>
                                                        <span className="flex items-center gap-1">
                                                            <Clock className="w-3 h-3" />
                                                            {new Date(request.createdAt).toLocaleString('tr-TR')}
                                                        </span>
                                                        {request.assignedTo?.name && (
                                                            <span className="flex items-center gap-1">
                                                                <UserCheck className="w-3 h-3" />
                                                                {request.assignedTo.name}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <Select
                                                        value={request.status}
                                                        onValueChange={(v) => handleStatusChange(request.id, v)}
                                                    >
                                                        <SelectTrigger className="w-[130px]" data-testid={`status-select-${request.id}`}>
                                                            <SelectValue />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            {STATUSES.map(s => (
                                                                <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                                                            ))}
                                                        </SelectContent>
                                                    </Select>
                                                    <Select
                                                        value={request.assignedToId || ''}
                                                        onValueChange={(v) => handleAssign(request.id, v)}
                                                    >
                                                        <SelectTrigger className="w-[150px]" data-testid={`assign-select-${request.id}`}>
                                                            <SelectValue placeholder="Ata..." />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            {users.filter(u => u.role !== 'customer').map(u => (
                                                                <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                                                            ))}
                                                        </SelectContent>
                                                    </Select>
                                                    <Button variant="ghost" size="icon" onClick={() => handleEdit(request)} data-testid={`edit-${request.id}`}>
                                                        <Pencil className="w-4 h-4" />
                                                    </Button>
                                                    <Button variant="ghost" size="icon" onClick={() => handleDelete(request.id)} className="text-red-500 hover:text-red-600" data-testid={`delete-${request.id}`}>
                                                        <Trash2 className="w-4 h-4" />
                                                    </Button>
                                                </div>
                                            </div>
                                        </CardContent>
                                    </Card>
                                );
                            })}
                        </div>
                    )}
                </TabsContent>

                {/* Reports Tab */}
                <TabsContent value="reports" className="space-y-4">
                    <Card>
                        <CardHeader>
                            <div className="flex items-center justify-between">
                                <div>
                                    <CardTitle>Rapor Özeti</CardTitle>
                                    <CardDescription>Dönem bazlı talep istatistikleri</CardDescription>
                                </div>
                                <Select value={statsPeriod} onValueChange={setStatsPeriod}>
                                    <SelectTrigger className="w-[150px]" data-testid="stats-period">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="daily">Günlük</SelectItem>
                                        <SelectItem value="weekly">Haftalık</SelectItem>
                                        <SelectItem value="monthly">Aylık</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </CardHeader>
                        <CardContent>
                            {stats ? (
                                <div className="grid md:grid-cols-2 gap-6">
                                    {/* Department Distribution */}
                                    <div>
                                        <h4 className="font-semibold text-slate-700 mb-4">Departman Dağılımı</h4>
                                        <div className="space-y-3">
                                            {DEPARTMENTS.map(dept => {
                                                const count = stats.byDepartment[dept.value] || 0;
                                                const total = stats.totalRequests || 1;
                                                const percentage = Math.round((count / total) * 100);
                                                const DeptIcon = dept.icon;

                                                return (
                                                    <div key={dept.value} className="flex items-center gap-3">
                                                        <div className={`p-1.5 rounded ${dept.color} text-white`}>
                                                            <DeptIcon className="w-4 h-4" />
                                                        </div>
                                                        <span className="flex-1 text-sm text-slate-600">{dept.label}</span>
                                                        <div className="w-32 h-2 bg-slate-100 rounded-full overflow-hidden">
                                                            <div className={`h-full ${dept.color}`} style={{ width: `${percentage}%` }} />
                                                        </div>
                                                        <span className="text-sm font-medium w-12 text-right">{count}</span>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    {/* Priority Distribution */}
                                    <div>
                                        <h4 className="font-semibold text-slate-700 mb-4">Öncelik Dağılımı</h4>
                                        <div className="space-y-3">
                                            {PRIORITIES.map(prio => {
                                                const count = stats.byPriority[prio.value] || 0;
                                                const total = stats.totalRequests || 1;
                                                const percentage = Math.round((count / total) * 100);

                                                return (
                                                    <div key={prio.value} className="flex items-center gap-3">
                                                        <div className={`w-3 h-3 rounded-full ${prio.color}`} />
                                                        <span className="flex-1 text-sm text-slate-600">{prio.label}</span>
                                                        <div className="w-32 h-2 bg-slate-100 rounded-full overflow-hidden">
                                                            <div className={`h-full ${prio.color}`} style={{ width: `${percentage}%` }} />
                                                        </div>
                                                        <span className="text-sm font-medium w-12 text-right">{count}</span>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="flex items-center justify-center py-8">
                                    <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>

            </Tabs>

            {/* Create/Edit Dialog */}
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogContent className="max-w-lg">
                    <DialogHeader>
                        <DialogTitle>{editingRequest ? 'Talebi Düzenle' : 'Yeni Misafir Talebi'}</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="guest_name">Misafir Adı *</Label>
                                <Input
                                    id="guest_name"
                                    value={formData.guestName}
                                    onChange={(e) => setFormData(f => ({ ...f, guestName: e.target.value }))}
                                    placeholder="John Smith"
                                    required
                                    data-testid="input-guest-name"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="room_number">Oda No *</Label>
                                <Input
                                    id="room_number"
                                    value={formData.roomNumber}
                                    onChange={(e) => setFormData(f => ({ ...f, roomNumber: e.target.value }))}
                                    placeholder="101"
                                    required
                                    data-testid="input-room-number"
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="guest_phone">Telefon (WhatsApp Bildirimi İçin)</Label>
                            <Input
                                id="guest_phone"
                                value={formData.guestPhone}
                                onChange={(e) => setFormData(f => ({ ...f, guestPhone: e.target.value }))}
                                placeholder="05444828905 veya +905444828905"
                                data-testid="input-guest-phone"
                            />
                            <p className="text-xs text-slate-500">Telefon girilirse misafire otomatik WhatsApp mesajı gönderilir</p>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="original_message">Mesaj / Talep *</Label>
                            <Textarea
                                id="original_message"
                                value={formData.originalMessage}
                                onChange={(e) => setFormData(f => ({ ...f, originalMessage: e.target.value }))}
                                placeholder="Misafirin mesajını veya talebini girin... (Yabancı dilde olabilir, otomatik çevrilecek)"
                                rows={3}
                                required
                                data-testid="input-message"
                            />
                        </div>

                        <div className="grid grid-cols-3 gap-4">
                            <div className="space-y-2">
                                <Label>Departman</Label>
                                <Select value={formData.department} onValueChange={(v) => setFormData(f => ({ ...f, department: v }))}>
                                    <SelectTrigger data-testid="select-department">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {DEPARTMENTS.map(d => (
                                            <SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label>Öncelik</Label>
                                <Select value={formData.priority} onValueChange={(v) => setFormData(f => ({ ...f, priority: v }))}>
                                    <SelectTrigger data-testid="select-priority">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {PRIORITIES.map(p => (
                                            <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label>Kaynak</Label>
                                <Select value={formData.source} onValueChange={(v) => setFormData(f => ({ ...f, source: v }))}>
                                    <SelectTrigger data-testid="select-source">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {SOURCES.map(s => (
                                            <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="notes">Notlar</Label>
                            <Textarea
                                id="notes"
                                value={formData.notes}
                                onChange={(e) => setFormData(f => ({ ...f, notes: e.target.value }))}
                                placeholder="Ek notlar..."
                                rows={2}
                                data-testid="input-notes"
                            />
                        </div>

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                                İptal
                            </Button>
                            <Button type="submit" className="bg-orwion-green hover:bg-orwion-green/90" data-testid="submit-request">
                                {editingRequest ? 'Güncelle' : 'Oluştur'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
}

export default CRM;
