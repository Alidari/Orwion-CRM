import React, { useState, useEffect, useRef, useMemo } from 'react';
import { crmAPI, usersAPI, guestsAPI, departmentsAPI } from '../lib/api';
import { useSidebarConfig } from '../hooks/useSidebarConfig';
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
    RefreshCw,
    BarChart3,
    Languages,
    UserCheck,
    Loader2,
    Search,
    X,
    Pencil,
    Trash2,
    Coffee,
    Utensils,
    Laptop,
    Building,
    Wine,
    Star,
    Monitor,
    Server,
    Package,
    Umbrella,
    Music,
    Waves,
    ClipboardList,
    Ticket,
    ArrowUpDown,
    ArrowUp,
    ArrowDown,
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
} from 'lucide-react';
import { CRMConversations } from '../components/crm/CRMConversations';

// Icon string → component resolver
const ICON_MAP = {
    Hotel, Building, Coffee, Utensils, Wine, Wrench, Sparkles, Laptop,
    Star, Waves, Umbrella, Music, Server, Monitor, UserCheck, MessageSquare,
    Package, ClipboardList, Ticket, BarChart3, AlertCircle, Users, Building2,
    ChefHat,
};
const resolveIcon = (iconName) => ICON_MAP[iconName] || Building;

// Non-department request categories (always shown)
const EXTRA_CATEGORIES = [
    { value: 'Rezervasyon', label: 'Rezervasyon', icon: Building2, color: 'bg-indigo-500' },
    { value: 'Şikayet', label: 'Şikayet', icon: AlertCircle, color: 'bg-red-500' },
    { value: 'Genel', label: 'Genel', icon: Users, color: 'bg-gray-500' },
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
    { value: 'guest_portal', label: 'Misafir Portalı', icon: Users },
];

const ROLE_LABELS = {
    admin: 'Yönetici',
    superadmin: 'Süper Admin',
    technician: 'Teknisyen',
    staff: 'Personel',
    manager: 'Müdür',
    receptionist: 'Resepsiyonist',
};

export function CRM() {
    const { activeCompanyId, isSuperAdmin } = useAuth();
    const { departments: apiDepartments } = useSidebarConfig();

    // All departments fetched from all companies (for superadmin multi-hotel view)
    const [allDepartmentsRaw, setAllDepartmentsRaw] = useState([]);

    // Build dynamic department list from API + static categories (for filters & forms)
    const allDepartments = useMemo(() => {
        const source = isSuperAdmin && !activeCompanyId ? allDepartmentsRaw : apiDepartments;
        const fromApi = source.map(d => ({
            value: d.name,
            label: d.name,
            icon: resolveIcon(d.icon),
            color: d.color || 'bg-blue-500',
            companyId: d.companyId,
        }));
        // Deduplicate by name
        const seen = new Set();
        const unique = fromApi.filter(d => {
            if (seen.has(d.value)) return false;
            seen.add(d.value);
            return true;
        });
        return [...unique, ...EXTRA_CATEGORIES];
    }, [apiDepartments, allDepartmentsRaw, isSuperAdmin, activeCompanyId]);

    // Get departments for a specific company (used in per-row select)
    const getDepartmentsForCompany = (companyId) => {
        if (!companyId) return allDepartments;
        const companyDepts = allDepartmentsRaw
            .filter(d => d.companyId === companyId)
            .map(d => ({
                value: d.name,
                label: d.name,
                icon: resolveIcon(d.icon),
                color: d.color || 'bg-blue-500',
            }));
        return [...companyDepts, ...EXTRA_CATEGORIES];
    };

    // Get users for a specific company (used in per-row assignment)
    const getUsersForCompany = (companyId) => {
        const staffUsers = users.filter(u => u.role !== 'customer' && u.role !== 'guest');
        if (!companyId) return staffUsers;
        return staffUsers.filter(u => u.companyId === companyId);
    };
    const [requests, setRequests] = useState([]);
    const [stats, setStats] = useState(null);
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editingRequest, setEditingRequest] = useState(null);
    const [viewingRequest, setViewingRequest] = useState(null);
    const [filters, setFilters] = useState({
        status: '',
        department: '',
        priority: '',
    });
    const [statsPeriod, setStatsPeriod] = useState('daily');
    const [translating, setTranslating] = useState(false);

    // Pagination, sorting, search
    const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 0 });
    const [sorting, setSorting] = useState({ field: 'createdAt', direction: 'desc' });
    const [searchQuery, setSearchQuery] = useState('');
    const searchTimerRef = useRef(null);

    const [formData, setFormData] = useState({
        guestName: '',
        roomNumber: '',
        guestPhone: '',
        originalMessage: '',
        department: '',
        priority: 'medium',
        source: 'manual',
        notes: '',
    });

    // Guest selector state
    const [guests, setGuests] = useState([]);
    const [guestSearch, setGuestSearch] = useState('');
    const [selectedGuest, setSelectedGuest] = useState(null);
    const [guestDropdownOpen, setGuestDropdownOpen] = useState(false);
    const guestSearchRef = useRef(null);
    const guestDropdownRef = useRef(null);

    // Close guest dropdown on outside click
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (guestDropdownRef.current && !guestDropdownRef.current.contains(e.target)) {
                setGuestDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        fetchData();
    }, [filters, activeCompanyId, pagination.page, pagination.limit, sorting]);

    useEffect(() => {
        fetchStats();
    }, [statsPeriod, activeCompanyId]);

    // Debounced search
    const handleSearchChange = (value) => {
        setSearchQuery(value);
        if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
        searchTimerRef.current = setTimeout(() => {
            setPagination(p => ({ ...p, page: 1 }));
            fetchData(value);
        }, 400);
    };

    const fetchData = async (searchOverride) => {
        try {
            setLoading(true);
            const params = {
                page: pagination.page,
                limit: pagination.limit,
                sortBy: sorting.field,
                sortOrder: sorting.direction,
            };
            if (filters.status) params.status = filters.status;
            if (filters.department) params.department = filters.department;
            if (filters.priority) params.priority = filters.priority;
            const sq = searchOverride !== undefined ? searchOverride : searchQuery;
            if (sq) params.search = sq;

            const [requestsRes, usersRes, deptsRes] = await Promise.all([
                crmAPI.getRequests(params),
                usersAPI.getAll().catch(() => ({ data: [] })),
                departmentsAPI.getAllAdmin().catch(() => ({ data: [] })),
            ]);

            const resData = requestsRes.data;
            // Backend returns { data, total, page, limit, totalPages }
            setRequests(resData.data || []);
            setPagination(p => ({
                ...p,
                total: resData.total || 0,
                totalPages: resData.totalPages || 0,
                page: resData.page || 1,
            }));
            setUsers(usersRes.data);
            setAllDepartmentsRaw(deptsRes.data || []);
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

    const handleDepartmentChange = async (requestId, newDept) => {
        try {
            await crmAPI.update(requestId, { department: newDept });
            toast.success('Departman güncellendi');
            fetchData();
        } catch (error) {
            toast.error('Güncelleme başarısız');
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
        setSelectedGuest(null);
        setGuestSearch('');
        setFormData({
            guestName: '',
            roomNumber: '',
            guestPhone: '',
            originalMessage: '',
            department: '',
            priority: 'medium',
            source: 'manual',
            notes: '',
        });
    };

    const openNewDialog = () => {
        resetForm();
        // Fetch guests when dialog opens
        guestsAPI.getAll().then(res => setGuests(res.data)).catch(() => {});
        setDialogOpen(true);
    };

    const getDeptInfo = (dept) => allDepartments.find(d => d.value === dept) || { value: dept, label: dept, icon: Building, color: 'bg-gray-400' };
    const getPriorityInfo = (prio) => PRIORITIES.find(p => p.value === prio) || PRIORITIES[1];
    const getStatusInfo = (status) => STATUSES.find(s => s.value === status) || STATUSES[0];
    const getSourceInfo = (source) => SOURCES.find(s => s.value === source) || SOURCES[0];

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-heading font-bold text-slate-800">Talepler</h1>
                    <p className="text-slate-500 mt-1">Misafir talep yönetimi ve departman yönlendirme</p>
                </div>
                <Button onClick={openNewDialog} data-testid="new-request-btn" className="bg-orwion-green hover:bg-orwion-green/90">
                    <Plus className="w-4 h-4 mr-2" />
                    Yeni Talep
                </Button>
            </div>

            {/* Stats Row */}
            {stats && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {[
                        { label: 'Beklemede', value: stats.pendingRequests, icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-200' },
                        { label: 'İşlemde', value: stats.inProgressRequests, icon: RefreshCw, color: 'text-blue-600', bg: 'bg-blue-50', border: 'border-blue-200' },
                        { label: 'Çözüldü', value: stats.resolvedRequests, icon: CheckCircle, color: 'text-green-600', bg: 'bg-green-50', border: 'border-green-200' },
                        { label: 'Ort. Çözüm', value: stats.avgResolutionTimeHours ? `${stats.avgResolutionTimeHours}s` : '-', icon: BarChart3, color: 'text-slate-600', bg: 'bg-slate-50', border: 'border-slate-200' },
                    ].map(({ label, value, icon: Icon, color, bg, border }) => (
                        <div key={label} className={`flex items-center gap-3 px-4 py-3 rounded-lg border ${border} ${bg}`}>
                            <Icon className={`w-5 h-5 ${color} shrink-0`} />
                            <div>
                                <p className="text-xs text-slate-500">{label}</p>
                                <p className={`text-lg font-bold ${color}`}>{value}</p>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            <Tabs defaultValue="requests" className="space-y-4">
                <TabsList className="grid w-full grid-cols-2 lg:w-[300px]">
                    <TabsTrigger value="requests">
                        <MessageSquare className="w-4 h-4 mr-2" />
                        Talepler
                    </TabsTrigger>
                    <TabsTrigger value="reports">
                        <BarChart3 className="w-4 h-4 mr-2" />
                        Raporlar
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="requests" className="space-y-4">
            {/* Filters + Search Row */}
            <Card>
                <CardContent className="p-3">
                    <div className="flex flex-wrap gap-2 items-center">
                        <div className="relative flex-1 min-w-[200px] max-w-xs">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            <Input
                                value={searchQuery}
                                onChange={(e) => handleSearchChange(e.target.value)}
                                placeholder="Misafir, oda veya mesaj ara..."
                                className="pl-9 h-9 text-sm"
                                data-testid="search-requests"
                            />
                            {searchQuery && (
                                <button onClick={() => { setSearchQuery(''); handleSearchChange(''); }} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                                    <X className="w-3.5 h-3.5" />
                                </button>
                            )}
                        </div>
                        <Select value={filters.status || 'all'} onValueChange={(v) => { setFilters(f => ({ ...f, status: v === 'all' ? '' : v })); setPagination(p => ({ ...p, page: 1 })); }}>
                            <SelectTrigger className="w-[130px] h-9 text-sm" data-testid="filter-status">
                                <SelectValue placeholder="Durum" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Tüm Durumlar</SelectItem>
                                {STATUSES.map(s => (
                                    <SelectItem key={s.value} value={s.value}>
                                        <div className="flex items-center gap-2">
                                            <span className={`w-2 h-2 rounded-full ${s.color}`} />
                                            {s.label}
                                        </div>
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <Select value={filters.department || 'all'} onValueChange={(v) => { setFilters(f => ({ ...f, department: v === 'all' ? '' : v })); setPagination(p => ({ ...p, page: 1 })); }}>
                            <SelectTrigger className="w-[140px] h-9 text-sm" data-testid="filter-department">
                                <SelectValue placeholder="Departman" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Tüm Departmanlar</SelectItem>
                                {allDepartments.map(d => (
                                    <SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <Select value={filters.priority || 'all'} onValueChange={(v) => { setFilters(f => ({ ...f, priority: v === 'all' ? '' : v })); setPagination(p => ({ ...p, page: 1 })); }}>
                            <SelectTrigger className="w-[120px] h-9 text-sm" data-testid="filter-priority">
                                <SelectValue placeholder="Öncelik" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Tüm Öncelikler</SelectItem>
                                {PRIORITIES.map(p => (
                                    <SelectItem key={p.value} value={p.value}>
                                        <div className="flex items-center gap-2">
                                            <span className={`w-2 h-2 rounded-full ${p.color}`} />
                                            {p.label}
                                        </div>
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        {(filters.status || filters.department || filters.priority || searchQuery) && (
                            <Button variant="ghost" size="sm" className="h-9 text-xs" onClick={() => { setFilters({ status: '', department: '', priority: '' }); setSearchQuery(''); setPagination(p => ({ ...p, page: 1 })); }}>
                                <X className="w-3 h-3 mr-1" />
                                Temizle
                            </Button>
                        )}
                    </div>
                </CardContent>
            </Card>

            {/* Request Table */}
            <Card>
                <CardContent className="p-0">
                    {loading ? (
                        <div className="flex items-center justify-center py-16">
                            <Loader2 className="w-8 h-8 animate-spin text-orwion-green" />
                        </div>
                    ) : requests.length === 0 ? (
                        <div className="text-center py-16">
                            <MessageSquare className="w-12 h-12 mx-auto text-slate-200 mb-3" />
                            <h3 className="text-base font-medium text-slate-500">Henüz talep yok</h3>
                            <p className="text-sm text-slate-400 mt-1">Yeni bir misafir talebi oluşturun</p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b bg-slate-50/80">
                                        {[
                                            { key: 'guestName', label: 'Misafir', align: 'text-left', sortable: true },
                                            { key: 'message', label: 'Talep', align: 'text-left', sortable: false },
                                            { key: 'department', label: 'Departman', align: 'text-center', sortable: true },
                                            { key: 'priority', label: 'Öncelik', align: 'text-center', sortable: true },
                                            { key: 'status', label: 'Durum', align: 'text-center', sortable: true },
                                            { key: 'assignedTo', label: 'Görevli', align: 'text-center', sortable: false },
                                            { key: 'createdAt', label: 'Tarih', align: 'text-center', sortable: true },
                                            { key: 'actions', label: '', align: 'text-right', sortable: false, className: 'w-[80px]' },
                                        ].map(col => (
                                            <th
                                                key={col.key}
                                                className={`${col.align} px-4 py-3 font-medium text-slate-500 text-xs uppercase tracking-wider ${col.sortable ? 'cursor-pointer select-none hover:text-slate-700 transition-colors' : ''} ${col.className || ''}`}
                                                onClick={col.sortable ? () => {
                                                    setSorting(s => ({
                                                        field: col.key,
                                                        direction: s.field === col.key && s.direction === 'asc' ? 'desc' : 'asc',
                                                    }));
                                                    setPagination(p => ({ ...p, page: 1 }));
                                                } : undefined}
                                            >
                                                <span className="inline-flex items-center gap-1">
                                                    {col.label}
                                                    {col.sortable && (
                                                        sorting.field === col.key
                                                            ? (sorting.direction === 'asc' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />)
                                                            : col.label && <ArrowUpDown className="w-3 h-3 opacity-30" />
                                                    )}
                                                </span>
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {requests.map((request) => {
                                        const dept = getDeptInfo(request.department);
                                        const priority = getPriorityInfo(request.priority);
                                        const status = getStatusInfo(request.status);
                                        const source = getSourceInfo(request.source);
                                        const DeptIcon = dept.icon;
                                        const SourceIcon = source.icon;

                                        return (
                                            <tr
                                                key={request.id}
                                                className="hover:bg-slate-50/50 transition-colors cursor-pointer"
                                                data-testid={`request-${request.id}`}
                                                onClick={(e) => {
                                                    // Don't open detail if clicking on select/button
                                                    if (e.target.closest('[role="combobox"], button, [data-radix-collection-item]')) return;
                                                    setViewingRequest(request);
                                                }}
                                            >
                                                {/* Guest */}
                                                <td className="px-4 py-3">
                                                    <div className="flex items-center gap-2.5">
                                                        <div className="w-8 h-8 rounded-full bg-orwion-green/10 flex items-center justify-center text-orwion-green font-semibold text-xs shrink-0">
                                                            {request.guestName?.charAt(0)}
                                                        </div>
                                                        <div className="min-w-0">
                                                            <p className="font-medium text-slate-800 text-sm truncate max-w-[140px]">{request.guestName}</p>
                                                            <p className="text-[11px] text-slate-400">Oda {request.roomNumber}</p>
                                                        </div>
                                                    </div>
                                                </td>
                                                {/* Message */}
                                                <td className="px-4 py-3 max-w-[250px]">
                                                    <p className="text-slate-600 text-sm truncate">{request.originalMessage}</p>
                                                    {request.translatedMessage && request.detectedLanguage && request.detectedLanguage !== 'Turkish' && request.detectedLanguage !== 'Türkçe' && request.translatedMessage !== request.originalMessage && (
                                                        <p className="text-[11px] text-blue-500 truncate mt-0.5 flex items-center gap-1">
                                                            <Languages className="w-3 h-3 shrink-0" />
                                                            {request.translatedMessage}
                                                        </p>
                                                    )}
                                                    <div className="flex items-center gap-2 mt-1">
                                                        <span className="text-[10px] text-slate-400 flex items-center gap-0.5">
                                                            <SourceIcon className="w-3 h-3" />
                                                            {source.label}
                                                        </span>
                                                        {!activeCompanyId && request.company?.name && (
                                                            <Badge variant="outline" className="text-[9px] h-4 px-1 border-slate-200 text-slate-400">
                                                                {request.company.name}
                                                            </Badge>
                                                        )}
                                                    </div>
                                                </td>
                                                {/* Department */}
                                                <td className="px-4 py-3 text-center" onClick={e => e.stopPropagation()}>
                                                    <Select
                                                        value={request.department}
                                                        onValueChange={(v) => handleDepartmentChange(request.id, v)}
                                                    >
                                                        <SelectTrigger className="h-7 w-[130px] mx-auto text-xs border-dashed" data-testid={`dept-select-${request.id}`}>
                                                            <SelectValue />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            {getDepartmentsForCompany(request.companyId).map(d => {
                                                                const DI = d.icon;
                                                                return (
                                                                    <SelectItem key={d.value} value={d.value}>
                                                                        <div className="flex items-center gap-2">
                                                                            <DI className="w-3.5 h-3.5" />
                                                                            {d.label}
                                                                        </div>
                                                                    </SelectItem>
                                                                );
                                                            })}
                                                        </SelectContent>
                                                    </Select>
                                                </td>
                                                {/* Priority */}
                                                <td className="px-4 py-3 text-center">
                                                    <span className="inline-flex items-center gap-1.5 text-xs">
                                                        <span className={`w-2 h-2 rounded-full ${priority.color}`} />
                                                        {priority.label}
                                                    </span>
                                                </td>
                                                {/* Status */}
                                                <td className="px-4 py-3 text-center" onClick={e => e.stopPropagation()}>
                                                    <Select
                                                        value={request.status}
                                                        onValueChange={(v) => handleStatusChange(request.id, v)}
                                                    >
                                                        <SelectTrigger className="h-7 w-[110px] mx-auto text-xs border-dashed" data-testid={`status-select-${request.id}`}>
                                                            <div className="flex items-center gap-1.5">
                                                                <span className={`w-1.5 h-1.5 rounded-full ${status.color}`} />
                                                                <span>{status.label}</span>
                                                            </div>
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            {STATUSES.map(s => (
                                                                <SelectItem key={s.value} value={s.value}>
                                                                    <div className="flex items-center gap-2">
                                                                        <span className={`w-2 h-2 rounded-full ${s.color}`} />
                                                                        {s.label}
                                                                    </div>
                                                                </SelectItem>
                                                            ))}
                                                        </SelectContent>
                                                    </Select>
                                                </td>
                                                {/* Assigned */}
                                                <td className="px-4 py-3 text-center" onClick={e => e.stopPropagation()}>
                                                    <Select
                                                        value={request.assignedToId || 'unassigned'}
                                                        onValueChange={(v) => v !== 'unassigned' && handleAssign(request.id, v)}
                                                    >
                                                        <SelectTrigger className="h-7 w-[130px] mx-auto text-xs border-dashed" data-testid={`assign-select-${request.id}`}>
                                                            <SelectValue placeholder="Ata..." />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            <SelectItem value="unassigned" disabled>Atanmadı</SelectItem>
                                                            {getUsersForCompany(request.companyId).map(u => (
                                                                <SelectItem key={u.id} value={u.id}>
                                                                    <div className="flex items-center justify-between w-full gap-2">
                                                                        <span>{u.name}</span>
                                                                        <span className="text-[10px] text-slate-400">{ROLE_LABELS[u.role] || u.role}</span>
                                                                    </div>
                                                                </SelectItem>
                                                            ))}
                                                        </SelectContent>
                                                    </Select>
                                                </td>
                                                {/* Date */}
                                                <td className="px-4 py-3 text-center">
                                                    <div className="text-xs text-slate-500">
                                                        {new Date(request.createdAt).toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit' })}
                                                    </div>
                                                    <div className="text-[10px] text-slate-400">
                                                        {new Date(request.createdAt).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
                                                    </div>
                                                </td>
                                                {/* Actions */}
                                                <td className="px-4 py-3 text-right" onClick={e => e.stopPropagation()}>
                                                    <div className="flex items-center justify-end gap-1">
                                                        <Button variant="ghost" size="icon" className="w-7 h-7" onClick={() => handleEdit(request)} data-testid={`edit-${request.id}`}>
                                                            <Pencil className="w-3.5 h-3.5 text-slate-400" />
                                                        </Button>
                                                        <Button variant="ghost" size="icon" className="w-7 h-7" onClick={() => handleDelete(request.id)} data-testid={`delete-${request.id}`}>
                                                            <Trash2 className="w-3.5 h-3.5 text-red-400" />
                                                        </Button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </CardContent>

                {/* Pagination Footer */}
                {!loading && requests.length > 0 && (
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t bg-slate-50/50">
                        <div className="text-xs text-slate-500">
                            {((pagination.page - 1) * pagination.limit) + 1}–{Math.min(pagination.page * pagination.limit, pagination.total)} arası
                            <span className="ml-1">(toplam {pagination.total})</span>
                        </div>

                        <div className="flex items-center gap-2">
                            <Select value={String(pagination.limit)} onValueChange={(v) => setPagination(p => ({ ...p, limit: parseInt(v), page: 1 }))}>
                                <SelectTrigger className="h-8 w-[70px] text-xs">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="10">10</SelectItem>
                                    <SelectItem value="20">20</SelectItem>
                                    <SelectItem value="50">50</SelectItem>
                                </SelectContent>
                            </Select>

                            <div className="flex items-center gap-1">
                                <Button variant="outline" size="icon" className="w-8 h-8" disabled={pagination.page <= 1} onClick={() => setPagination(p => ({ ...p, page: 1 }))}>
                                    <ChevronsLeft className="w-3.5 h-3.5" />
                                </Button>
                                <Button variant="outline" size="icon" className="w-8 h-8" disabled={pagination.page <= 1} onClick={() => setPagination(p => ({ ...p, page: p.page - 1 }))}>
                                    <ChevronLeft className="w-3.5 h-3.5" />
                                </Button>
                                <span className="text-xs text-slate-600 px-2 min-w-[60px] text-center">
                                    {pagination.page} / {pagination.totalPages}
                                </span>
                                <Button variant="outline" size="icon" className="w-8 h-8" disabled={pagination.page >= pagination.totalPages} onClick={() => setPagination(p => ({ ...p, page: p.page + 1 }))}>
                                    <ChevronRight className="w-3.5 h-3.5" />
                                </Button>
                                <Button variant="outline" size="icon" className="w-8 h-8" disabled={pagination.page >= pagination.totalPages} onClick={() => setPagination(p => ({ ...p, page: p.totalPages }))}>
                                    <ChevronsRight className="w-3.5 h-3.5" />
                                </Button>
                            </div>
                        </div>
                    </div>
                )}
            </Card>
                </TabsContent>

                <TabsContent value="reports" className="space-y-4">
                    {/* Period Selector */}
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-slate-500">Seçilen dönem içindeki talep istatistikleri</p>
                        <Select value={statsPeriod} onValueChange={setStatsPeriod}>
                            <SelectTrigger className="w-[130px] h-9 text-sm" data-testid="stats-period">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="daily">Bugün</SelectItem>
                                <SelectItem value="weekly">Son 7 Gün</SelectItem>
                                <SelectItem value="monthly">Son 30 Gün</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    {stats ? (
                        <>
                            {/* KPI Cards */}
                            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                                {[
                                    { label: 'Toplam Talep', value: stats.totalRequests, color: 'text-slate-800', bg: 'bg-white' },
                                    { label: 'Beklemede', value: stats.pendingRequests, color: 'text-amber-600', bg: 'bg-amber-50' },
                                    { label: 'İşlemde', value: stats.inProgressRequests, color: 'text-blue-600', bg: 'bg-blue-50' },
                                    { label: 'Çözüldü', value: stats.resolvedRequests, color: 'text-green-600', bg: 'bg-green-50' },
                                    { label: 'Ort. Çözüm', value: stats.avgResolutionTimeHours ? `${stats.avgResolutionTimeHours} saat` : '-', color: 'text-violet-600', bg: 'bg-violet-50' },
                                ].map(kpi => (
                                    <Card key={kpi.label} className={`${kpi.bg} border`}>
                                        <CardContent className="p-4 text-center">
                                            <p className="text-xs text-slate-500 mb-1">{kpi.label}</p>
                                            <p className={`text-2xl font-bold ${kpi.color}`}>{kpi.value}</p>
                                        </CardContent>
                                    </Card>
                                ))}
                            </div>

                            {/* Status Distribution Bar */}
                            {stats.totalRequests > 0 && (
                                <Card>
                                    <CardContent className="p-4">
                                        <h4 className="text-sm font-semibold text-slate-700 mb-3">Durum Dağılımı</h4>
                                        <div className="flex h-4 rounded-full overflow-hidden bg-slate-100">
                                            {stats.pendingRequests > 0 && (
                                                <div
                                                    className="bg-amber-400 transition-all"
                                                    style={{ width: `${(stats.pendingRequests / stats.totalRequests) * 100}%` }}
                                                    title={`Beklemede: ${stats.pendingRequests}`}
                                                />
                                            )}
                                            {stats.inProgressRequests > 0 && (
                                                <div
                                                    className="bg-blue-400 transition-all"
                                                    style={{ width: `${(stats.inProgressRequests / stats.totalRequests) * 100}%` }}
                                                    title={`İşlemde: ${stats.inProgressRequests}`}
                                                />
                                            )}
                                            {stats.resolvedRequests > 0 && (
                                                <div
                                                    className="bg-green-400 transition-all"
                                                    style={{ width: `${(stats.resolvedRequests / stats.totalRequests) * 100}%` }}
                                                    title={`Çözüldü: ${stats.resolvedRequests}`}
                                                />
                                            )}
                                        </div>
                                        <div className="flex items-center gap-4 mt-2.5">
                                            {[
                                                { label: 'Beklemede', count: stats.pendingRequests, color: 'bg-amber-400' },
                                                { label: 'İşlemde', count: stats.inProgressRequests, color: 'bg-blue-400' },
                                                { label: 'Çözüldü', count: stats.resolvedRequests, color: 'bg-green-400' },
                                            ].map(s => (
                                                <span key={s.label} className="flex items-center gap-1.5 text-xs text-slate-500">
                                                    <span className={`w-2.5 h-2.5 rounded-full ${s.color}`} />
                                                    {s.label} ({s.count})
                                                </span>
                                            ))}
                                        </div>
                                    </CardContent>
                                </Card>
                            )}

                            {/* Department & Priority Grids */}
                            <div className="grid md:grid-cols-2 gap-4">
                                {/* Department Distribution */}
                                <Card>
                                    <CardHeader className="pb-2">
                                        <CardTitle className="text-sm">Departman Dağılımı</CardTitle>
                                    </CardHeader>
                                    <CardContent className="pt-0">
                                        {(() => {
                                            const deptEntries = allDepartments
                                                .map(d => ({ ...d, count: stats.byDepartment[d.value] || 0 }))
                                                .filter(d => d.count > 0)
                                                .sort((a, b) => b.count - a.count);

                                            if (deptEntries.length === 0) {
                                                return <p className="text-sm text-slate-400 py-4 text-center">Veri yok</p>;
                                            }

                                            const maxCount = Math.max(...deptEntries.map(d => d.count));

                                            return (
                                                <div className="space-y-3">
                                                    {deptEntries.map(dept => {
                                                        const DIcon = dept.icon;
                                                        const pct = Math.round((dept.count / stats.totalRequests) * 100);
                                                        return (
                                                            <div key={dept.value} className="group">
                                                                <div className="flex items-center justify-between mb-1">
                                                                    <div className="flex items-center gap-2">
                                                                        <div className={`p-1 rounded ${dept.color} text-white`}>
                                                                            <DIcon className="w-3 h-3" />
                                                                        </div>
                                                                        <span className="text-xs font-medium text-slate-700">{dept.label}</span>
                                                                    </div>
                                                                    <span className="text-xs text-slate-500">{dept.count} <span className="text-slate-400">({pct}%)</span></span>
                                                                </div>
                                                                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                                                                    <div
                                                                        className={`h-full ${dept.color} rounded-full transition-all duration-500`}
                                                                        style={{ width: `${(dept.count / maxCount) * 100}%` }}
                                                                    />
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            );
                                        })()}
                                    </CardContent>
                                </Card>

                                {/* Priority Distribution */}
                                <Card>
                                    <CardHeader className="pb-2">
                                        <CardTitle className="text-sm">Öncelik Dağılımı</CardTitle>
                                    </CardHeader>
                                    <CardContent className="pt-0">
                                        {(() => {
                                            const prioEntries = PRIORITIES
                                                .map(p => ({ ...p, count: stats.byPriority[p.value] || 0 }))
                                                .filter(p => p.count > 0);

                                            if (prioEntries.length === 0) {
                                                return <p className="text-sm text-slate-400 py-4 text-center">Veri yok</p>;
                                            }

                                            return (
                                                <div className="space-y-3">
                                                    {prioEntries.map(prio => {
                                                        const pct = Math.round((prio.count / stats.totalRequests) * 100);
                                                        return (
                                                            <div key={prio.value}>
                                                                <div className="flex items-center justify-between mb-1">
                                                                    <div className="flex items-center gap-2">
                                                                        <span className={`w-3 h-3 rounded-full ${prio.color}`} />
                                                                        <span className="text-xs font-medium text-slate-700">{prio.label}</span>
                                                                    </div>
                                                                    <span className="text-xs text-slate-500">{prio.count} <span className="text-slate-400">({pct}%)</span></span>
                                                                </div>
                                                                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                                                                    <div
                                                                        className={`h-full ${prio.color} rounded-full transition-all duration-500`}
                                                                        style={{ width: `${pct}%` }}
                                                                    />
                                                                </div>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            );
                                        })()}
                                    </CardContent>
                                </Card>
                            </div>

                            {/* Resolution Rate */}
                            {stats.totalRequests > 0 && (
                                <Card>
                                    <CardContent className="p-4">
                                        <div className="flex items-center justify-between">
                                            <div>
                                                <h4 className="text-sm font-semibold text-slate-700">Çözüm Oranı</h4>
                                                <p className="text-xs text-slate-400 mt-0.5">Toplam taleplerin ne kadarı çözüldü</p>
                                            </div>
                                            <div className="text-right">
                                                <p className="text-3xl font-bold text-green-600">
                                                    %{Math.round((stats.resolvedRequests / stats.totalRequests) * 100)}
                                                </p>
                                                <p className="text-xs text-slate-400">{stats.resolvedRequests} / {stats.totalRequests}</p>
                                            </div>
                                        </div>
                                        <div className="mt-3 h-2 bg-slate-100 rounded-full overflow-hidden">
                                            <div
                                                className="h-full bg-green-500 rounded-full transition-all duration-500"
                                                style={{ width: `${(stats.resolvedRequests / stats.totalRequests) * 100}%` }}
                                            />
                                        </div>
                                    </CardContent>
                                </Card>
                            )}
                        </>
                    ) : (
                        <div className="flex items-center justify-center py-16">
                            <Loader2 className="w-8 h-8 animate-spin text-slate-400" />
                        </div>
                    )}
                </TabsContent>
            </Tabs>

            {/* Detail View Dialog */}
            <Dialog open={!!viewingRequest} onOpenChange={(open) => !open && setViewingRequest(null)}>
                <DialogContent className="max-w-lg">
                    {viewingRequest && (() => {
                        const vDept = getDeptInfo(viewingRequest.department);
                        const vPriority = getPriorityInfo(viewingRequest.priority);
                        const vStatus = getStatusInfo(viewingRequest.status);
                        const vSource = getSourceInfo(viewingRequest.source);
                        const VDeptIcon = vDept.icon;
                        const VSourceIcon = vSource.icon;

                        return (
                            <>
                                <DialogHeader>
                                    <DialogTitle className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-full bg-orwion-green/10 flex items-center justify-center text-orwion-green font-bold text-sm">
                                            {viewingRequest.guestName?.charAt(0)}
                                        </div>
                                        <div>
                                            <span>{viewingRequest.guestName}</span>
                                            <p className="text-xs font-normal text-slate-400 mt-0.5">Oda {viewingRequest.roomNumber}{viewingRequest.guestPhone ? ` · ${viewingRequest.guestPhone}` : ''}</p>
                                        </div>
                                    </DialogTitle>
                                </DialogHeader>

                                <div className="space-y-4">
                                    {/* Badges Row */}
                                    <div className="flex flex-wrap gap-2">
                                        <Badge variant="outline" className="gap-1.5 text-xs">
                                            <VDeptIcon className="w-3 h-3" />
                                            {vDept.label}
                                        </Badge>
                                        <Badge className={`${vPriority.color} text-white text-xs`}>
                                            {vPriority.label}
                                        </Badge>
                                        <Badge className={`${vStatus.color} text-white text-xs`}>
                                            {vStatus.label}
                                        </Badge>
                                        <Badge variant="outline" className="text-xs gap-1">
                                            <VSourceIcon className="w-3 h-3" />
                                            {vSource.label}
                                        </Badge>
                                    </div>

                                    {/* Message */}
                                    <div className="bg-slate-50 rounded-lg p-3 border border-slate-100">
                                        <p className="text-sm text-slate-700 whitespace-pre-wrap">{viewingRequest.originalMessage}</p>
                                    </div>

                                    {/* Translation */}
                                    {viewingRequest.translatedMessage && viewingRequest.detectedLanguage && viewingRequest.detectedLanguage !== 'Turkish' && viewingRequest.detectedLanguage !== 'Türkçe' && viewingRequest.translatedMessage !== viewingRequest.originalMessage && (
                                        <div className="bg-blue-50 rounded-lg p-3 border border-blue-100">
                                            <div className="flex items-center gap-1 text-xs text-blue-600 mb-1">
                                                <Languages className="w-3 h-3" />
                                                <span>Çeviri ({viewingRequest.detectedLanguage})</span>
                                            </div>
                                            <p className="text-sm text-blue-800 whitespace-pre-wrap">{viewingRequest.translatedMessage}</p>
                                        </div>
                                    )}

                                    {/* Notes */}
                                    {viewingRequest.notes && (
                                        <div>
                                            <p className="text-xs font-medium text-slate-500 mb-1">Notlar</p>
                                            <p className="text-sm text-slate-600">{viewingRequest.notes}</p>
                                        </div>
                                    )}

                                    {/* Meta */}
                                    <div className="grid grid-cols-2 gap-3 text-xs text-slate-500 border-t pt-3">
                                        <div className="flex items-center gap-1.5">
                                            <Clock className="w-3.5 h-3.5" />
                                            <span>Oluşturulma: {new Date(viewingRequest.createdAt).toLocaleString('tr-TR')}</span>
                                        </div>
                                        {viewingRequest.assignedTo?.name && (
                                            <div className="flex items-center gap-1.5">
                                                <UserCheck className="w-3.5 h-3.5" />
                                                <span>Görevli: {viewingRequest.assignedTo.name}</span>
                                            </div>
                                        )}
                                        {viewingRequest.resolvedAt && (
                                            <div className="flex items-center gap-1.5">
                                                <CheckCircle className="w-3.5 h-3.5 text-green-500" />
                                                <span>Çözüm: {new Date(viewingRequest.resolvedAt).toLocaleString('tr-TR')}</span>
                                            </div>
                                        )}
                                        {viewingRequest.whatsappSent && (
                                            <div className="flex items-center gap-1.5 text-green-600">
                                                <MessageSquare className="w-3.5 h-3.5" />
                                                <span>WhatsApp gönderildi</span>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <DialogFooter>
                                    <Button variant="outline" size="sm" onClick={() => setViewingRequest(null)}>
                                        Kapat
                                    </Button>
                                    <Button
                                        size="sm"
                                        className="bg-orwion-green hover:bg-orwion-green/90"
                                        onClick={() => {
                                            setViewingRequest(null);
                                            handleEdit(viewingRequest);
                                        }}
                                    >
                                        <Pencil className="w-3.5 h-3.5 mr-1.5" />
                                        Düzenle
                                    </Button>
                                </DialogFooter>
                            </>
                        );
                    })()}
                </DialogContent>
            </Dialog>

            {/* Create/Edit Dialog */}
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogContent className="max-w-lg">
                    <DialogHeader>
                        <DialogTitle>{editingRequest ? 'Talebi Düzenle' : 'Yeni Misafir Talebi'}</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        {/* Guest Selector - only for new requests */}
                        {!editingRequest ? (
                            <div className="space-y-2">
                                <Label>Misafir Seç *</Label>
                                <div className="relative" ref={guestDropdownRef}>
                                    <div className="relative">
                                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                                        <Input
                                            ref={guestSearchRef}
                                            value={selectedGuest ? `${selectedGuest.name} — Oda ${selectedGuest.roomNumber}` : guestSearch}
                                            onChange={(e) => {
                                                setGuestSearch(e.target.value);
                                                setSelectedGuest(null);
                                                setGuestDropdownOpen(true);
                                                setFormData(f => ({ ...f, guestName: '', roomNumber: '', guestPhone: '' }));
                                            }}
                                            onFocus={() => setGuestDropdownOpen(true)}
                                            placeholder="İsim, oda numarası veya telefon ile ara..."
                                            className="pl-9"
                                            data-testid="input-guest-search"
                                        />
                                        {selectedGuest && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setSelectedGuest(null);
                                                    setGuestSearch('');
                                                    setFormData(f => ({ ...f, guestName: '', roomNumber: '', guestPhone: '' }));
                                                    guestSearchRef.current?.focus();
                                                }}
                                                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                                            >
                                                <X className="w-4 h-4" />
                                            </button>
                                        )}
                                    </div>
                                    {guestDropdownOpen && !selectedGuest && (
                                        <div className="absolute z-50 w-full mt-1 bg-white border border-slate-200 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                                            {guests
                                                .filter(g => {
                                                    const q = guestSearch.toLowerCase();
                                                    if (!q) return true;
                                                    return g.name?.toLowerCase().includes(q)
                                                        || g.roomNumber?.toLowerCase().includes(q)
                                                        || g.phone?.includes(q);
                                                })
                                                .slice(0, 10)
                                                .map(g => (
                                                    <div
                                                        key={g.id}
                                                        onClick={() => {
                                                            setSelectedGuest(g);
                                                            setGuestSearch('');
                                                            setGuestDropdownOpen(false);
                                                            setFormData(f => ({
                                                                ...f,
                                                                guestName: g.name,
                                                                roomNumber: g.roomNumber || '',
                                                                guestPhone: g.phone || '',
                                                            }));
                                                        }}
                                                        className="px-3 py-2.5 hover:bg-green-50 cursor-pointer flex items-center justify-between border-b border-slate-50 last:border-0"
                                                    >
                                                        <div className="flex items-center gap-2">
                                                            <div className="w-8 h-8 rounded-full bg-orwion-green/10 flex items-center justify-center text-orwion-green font-semibold text-sm">
                                                                {g.name?.charAt(0)}
                                                            </div>
                                                            <div>
                                                                <p className="text-sm font-medium text-slate-800">{g.name}</p>
                                                                <p className="text-xs text-slate-500">
                                                                    {g.phone ? (g.phone.startsWith('+') ? g.phone : `+${g.phone}`) : 'Tel yok'}
                                                                </p>
                                                            </div>
                                                        </div>
                                                        <Badge variant="outline" className="text-[10px] h-5 bg-slate-50">
                                                            Oda {g.roomNumber || '?'}
                                                        </Badge>
                                                    </div>
                                                ))}
                                            {guests.filter(g => {
                                                const q = guestSearch.toLowerCase();
                                                if (!q) return true;
                                                return g.name?.toLowerCase().includes(q) || g.roomNumber?.toLowerCase().includes(q) || g.phone?.includes(q);
                                            }).length === 0 && (
                                                <div className="px-3 py-4 text-center text-sm text-slate-500">
                                                    Misafir bulunamadı
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                                {selectedGuest && (
                                    <div className="flex gap-3 mt-2 text-xs text-slate-500">
                                        <span className="flex items-center gap-1"><Hotel className="w-3 h-3" /> Oda {selectedGuest.roomNumber}</span>
                                        {selectedGuest.phone && <span className="flex items-center gap-1"><Phone className="w-3 h-3" /> {selectedGuest.phone.startsWith('+') ? selectedGuest.phone : `+${selectedGuest.phone}`}</span>}
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-full bg-orwion-green/10 flex items-center justify-center text-orwion-green font-semibold">
                                        {formData.guestName?.charAt(0)}
                                    </div>
                                    <div>
                                        <p className="font-medium text-slate-800">{formData.guestName}</p>
                                        <p className="text-xs text-slate-500">
                                            Oda {formData.roomNumber}
                                            {formData.guestPhone && ` | ${formData.guestPhone.startsWith('+') ? formData.guestPhone : `+${formData.guestPhone}`}`}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        )}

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
                                        {allDepartments.map(d => (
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
