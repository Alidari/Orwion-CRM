import React, { useState, useEffect, useCallback, useRef } from 'react';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Badge } from '../components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import {
    Plus,
    UserPlus,
    Hotel,
    MessageSquare,
    Phone,
    Calendar,
    Search,
    RefreshCw,
    Send,
    CheckCircle,
    Clock,
    User,
    Home,
    Mail,
    AlertTriangle,
    Edit3,
    Trash2,
    ExternalLink,
    ChevronRight,
    ChevronLeft,
    ChevronsLeft,
    ChevronsRight,
    MapPin,
    Globe,
    ArrowUpDown,
    ArrowUp,
    ArrowDown
} from 'lucide-react';
import api from '../lib/api';
import { ScrollArea } from '../components/ui/scroll-area';
import { Separator } from '../components/ui/separator';

export function CRMGuests() {
    const { activeCompanyId } = useAuth();
    const [guests, setGuests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [selectedGuest, setSelectedGuest] = useState(null);
    const [detailsOpen, setDetailsOpen] = useState(false);
    const [isEdit, setIsEdit] = useState(false);
    const [sortColumn, setSortColumn] = useState('createdAt');
    const [sortDirection, setSortDirection] = useState('desc');
    const [activeTab, setActiveTab] = useState('all');
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(20);
    const [meta, setMeta] = useState({ total: 0, page: 1, limit: 20, totalPages: 1 });
    const searchTimerRef = useRef(null);
    const [formData, setFormData] = useState({
        name: '',
        roomNumber: '',
        phone: '',
        email: '',
        language: 'tr',
        checkInDate: new Date().toISOString().split('T')[0],
        checkOutDate: '',
        notes: '',
    });


    // Debounced search
    useEffect(() => {
        if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
        searchTimerRef.current = setTimeout(() => {
            setDebouncedSearch(searchTerm);
            setCurrentPage(1);
        }, 400);
        return () => clearTimeout(searchTimerRef.current);
    }, [searchTerm]);

    // Fetch when dependencies change
    useEffect(() => {
        fetchGuests();
    }, [activeCompanyId, debouncedSearch, currentPage, pageSize, sortColumn, sortDirection, activeTab]);

    const fetchGuests = async () => {
        try {
            setLoading(true);
            const params = new URLSearchParams();
            if (debouncedSearch) params.set('search', debouncedSearch);
            params.set('page', String(currentPage));
            params.set('limit', String(pageSize));
            params.set('sortBy', sortColumn);
            params.set('sortDir', sortDirection);
            params.set('tab', activeTab);
            const res = await api.get(`/crm/guests?${params.toString()}`);
            setGuests(res.data.data || []);
            setMeta(res.data.meta || { total: 0, page: 1, limit: pageSize, totalPages: 1 });
        } catch (error) {
            setGuests([]);
            setMeta({ total: 0, page: 1, limit: pageSize, totalPages: 1 });
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            if (isEdit) {
                await api.patch(`/crm/guests/${selectedGuest.id}`, formData);
                toast.success('Misafir bilgileri güncellendi');
            } else {
                await api.post('/crm/guests', formData);
                toast.success('Misafir eklendi ve WhatsApp gönderildi');
            }
            setDialogOpen(false);
            resetForm();
            fetchGuests();
        } catch (error) {
            toast.error(error.response?.data?.detail || 'İşlem başarısız');
        } finally {
            setSaving(false);
        }
    };

    const handleEdit = (guest) => {
        setSelectedGuest(guest);
        setIsEdit(true);
        setFormData({
            name: guest.name || '',
            roomNumber: guest.roomNumber || '',
            phone: guest.phone || '',
            email: guest.email || '',
            language: guest.language || 'tr',
            checkInDate: guest.checkInDate ? new Date(guest.checkInDate).toISOString().split('T')[0] : '',
            checkOutDate: guest.checkOutDate ? new Date(guest.checkOutDate).toISOString().split('T')[0] : '',
            notes: guest.notes || '',
        });
        setDialogOpen(true);
    };

    const handleViewDetails = async (guest) => {
        try {
            const res = await api.get(`/crm/guests/${guest.id}`);
            setSelectedGuest(res.data);
            setDetailsOpen(true);
        } catch (error) {
            toast.error('Misafir detayları alınamadı');
        }
    };

    const handleDelete = async (guest) => {
        if (!window.confirm(`${guest.name} isimli misafiri silmek istediğinize emin misiniz?`)) return;
        try {
            await api.delete(`/crm/guests/${guest.id}`);
            toast.success('Misafir silindi');
            fetchGuests();
            if (detailsOpen) setDetailsOpen(false);
        } catch (error) {
            toast.error('Silme işlemi başarısız');
        }
    };

    const sendWelcomeMessage = async (guestId) => {
        try {
            await api.post(`/crm/guests/${guestId}/welcome`);
            toast.success('Hoşgeldiniz mesajı gönderildi');
            fetchGuests();
        } catch (error) {
            toast.error('Mesaj gönderilemedi');
        }
    };

    const resetForm = () => {
        setFormData({
            name: '',
            roomNumber: '',
            phone: '',
            email: '',
            language: 'tr',
            checkInDate: new Date().toISOString().split('T')[0],
            checkOutDate: '',
            notes: '',
        });
    };

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Helper to get guest status and priority for display
    const getGuestStatus = (guest) => {
        if (!guest.checkOutDate) return { label: 'Aktif', priority: 1, color: 'bg-green-50/50' };
        const d = new Date(guest.checkOutDate);
        d.setHours(0, 0, 0, 0);
        const time = d.getTime();
        const todayTime = today.getTime();

        if (time === todayTime) return { label: 'Bugün Çıkış', priority: 0, color: 'bg-amber-50/50' };
        if (time < todayTime) return { label: 'Geçmiş', priority: 2, color: 'bg-slate-50/50 opacity-75' };
        return { label: 'Aktif', priority: 1, color: 'bg-green-50/50' };
    };

    // Language flag helper
    const LANG_FLAGS = {
        tr: { flag: '🇹🇷', label: 'Türkçe' },
        en: { flag: '🇬🇧', label: 'English' },
        de: { flag: '🇩🇪', label: 'Deutsch' },
        fr: { flag: '🇫🇷', label: 'Français' },
        ar: { flag: '🇸🇦', label: 'العربية' },
        ru: { flag: '🇷🇺', label: 'Русский' },
        es: { flag: '🇪🇸', label: 'Español' },
        ja: { flag: '🇯🇵', label: '日本語' },
    };
    const getLangDisplay = (code) => LANG_FLAGS[code] || { flag: '🌐', label: code || '-' };

    const handleSort = useCallback((column) => {
        if (sortColumn === column) {
            setSortDirection(d => d === 'asc' ? 'desc' : 'asc');
        } else {
            setSortColumn(column);
            setSortDirection(column === 'name' ? 'asc' : 'desc');
        }
        setCurrentPage(1);
    }, [sortColumn]);

    const handleTabChange = (tab) => {
        setActiveTab(tab);
        setCurrentPage(1);
    };

    const SortableHeader = ({ column, children, className = '', center = false }) => {
        const isActive = sortColumn === column;
        return (
            <TableHead
                className={`cursor-pointer select-none hover:bg-slate-50 transition-colors group ${className} ${center ? 'text-center' : ''}`}
                onClick={() => handleSort(column)}
            >
                <span className={`inline-flex items-center gap-1.5 whitespace-nowrap ${center ? 'justify-center w-full' : className.includes('text-right') ? 'justify-end' : ''}`}>
                    <span className={isActive ? 'text-slate-900 font-semibold' : ''}>{children}</span>
                    {isActive ? (
                        sortDirection === 'asc' ? <ArrowUp className="w-3.5 h-3.5 text-orwion-green" /> : <ArrowDown className="w-3.5 h-3.5 text-orwion-green" />
                    ) : (
                        <ArrowUpDown className="w-3.5 h-3.5 text-slate-300 group-hover:text-slate-400 transition-colors" />
                    )}
                </span>
            </TableHead>
        );
    };

    const renderGuestTable = (data, isAll = false) => (
        <Table>
            <TableHeader>
                <TableRow className="bg-slate-50/50">
                    <SortableHeader column="name">Misafir</SortableHeader>
                    <SortableHeader column="roomNumber" center>Oda</SortableHeader>
                    <TableHead className="text-center">Dil</TableHead>
                    <TableHead className="text-center">Telefon</TableHead>
                    <SortableHeader column="checkInDate" center>Giriş/Çıkış</SortableHeader>
                    <TableHead className="text-center">WhatsApp</TableHead>
                    <SortableHeader column="createdAt" center>Kayıt Tarihi</SortableHeader>
                    <TableHead className="text-center">Talepler</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {data.map((guest) => {
                    const status = getGuestStatus(guest);
                    return (
                        <TableRow
                            key={guest.id}
                            data-testid={`guest-${guest.id}`}
                            className={`${isAll ? status.color : ''} cursor-pointer hover:bg-slate-50 transition-colors`}
                            onClick={() => handleViewDetails(guest)}
                        >
                            <TableCell>
                                <div className="flex items-center gap-3">
                                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${status.priority === 0 ? 'bg-amber-100 text-amber-600' :
                                        status.priority === 2 ? 'bg-slate-200 text-slate-500' : 'bg-orwion-green/10 text-orwion-green'
                                        }`}>
                                        <User className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <p className="font-medium text-slate-800">{guest.name}</p>
                                            {isAll && (
                                                <Badge variant="secondary" className={`text-[10px] h-4 px-1 ${status.priority === 0 ? 'bg-amber-100 text-amber-700' :
                                                    status.priority === 2 ? 'bg-slate-100 text-slate-600' : 'bg-green-100 text-green-700'
                                                    }`}>
                                                    {status.label}
                                                </Badge>
                                            )}
                                        </div>
                                        <div className="flex flex-col gap-1 mt-0.5">
                                            {guest.email && (
                                                <p className="text-xs text-slate-500">{guest.email}</p>
                                            )}
                                            {!activeCompanyId && guest.company?.name && (
                                                <div className="flex items-center">
                                                    <Badge variant="outline" className="text-[10px] font-medium bg-slate-100/50 text-slate-600 border-slate-200 hover:bg-slate-100 transition-colors">
                                                        <Hotel className="w-3 h-3 mr-1.5 opacity-70" />
                                                        {guest.company.name}
                                                    </Badge>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </TableCell>
                            <TableCell>
                                <Badge variant="outline" className="font-mono">
                                    <Home className="w-3 h-3 mr-1" />
                                    {guest.roomNumber}
                                </Badge>
                            </TableCell>
                            <TableCell>
                                <span className="text-sm" title={getLangDisplay(guest.language).label}>
                                    {getLangDisplay(guest.language).flag}
                                </span>
                            </TableCell>
                            <TableCell>
                                <div className="flex items-center gap-1 text-sm">
                                    <Phone className="w-3 h-3 text-slate-400" />
                                    {guest.phone || '-'}
                                </div>
                            </TableCell>
                            <TableCell>
                                <div className="text-sm">
                                    <div className="flex items-center gap-1 text-green-600">
                                        <Calendar className="w-3 h-3" />
                                        {guest.checkInDate && new Date(guest.checkInDate).toLocaleDateString('tr-TR')}
                                    </div>
                                    {guest.checkOutDate && (
                                        <div className={`flex items-center gap-1 mt-1 ${new Date(guest.checkOutDate).toDateString() === new Date().toDateString()
                                            ? "text-amber-600 font-bold animate-pulse"
                                            : new Date(guest.checkOutDate).getTime() < today.getTime()
                                                ? "text-slate-400"
                                                : "text-red-600"
                                            }`}>
                                            <Calendar className="w-3 h-3" />
                                            {new Date(guest.checkOutDate).toLocaleDateString('tr-TR')}
                                            {new Date(guest.checkOutDate).toDateString() === new Date().toDateString() && (
                                                <AlertTriangle className="w-4 h-4 ml-1 text-amber-500 fill-amber-500/10" title="Bugün Çıkış Yapacak" />
                                            )}
                                        </div>
                                    )}
                                </div>
                            </TableCell>
                            <TableCell>
                                {guest.welcomeSent ? (
                                    <Badge className="bg-green-500">
                                        <CheckCircle className="w-3 h-3 mr-1" />
                                        Gönderildi
                                    </Badge>
                                ) : (
                                    <Badge variant="outline" className="text-yellow-600 border-yellow-300">
                                        <Clock className="w-3 h-3 mr-1" />
                                        Bekliyor
                                    </Badge>
                                )}
                            </TableCell>
                            <TableCell>
                                <div className="text-xs text-slate-500">
                                    {guest.createdAt ? new Date(guest.createdAt).toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '-'}
                                    <div className="text-[10px] text-slate-400 mt-0.5">
                                        {guest.createdAt ? new Date(guest.createdAt).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) : ''}
                                    </div>
                                </div>
                            </TableCell>
                            <TableCell className="text-right">
                                <div className="flex items-center justify-end gap-3">
                                    <div className="flex items-center gap-1.5 px-2 py-1 bg-amber-50 rounded-md border border-amber-100" title="Bekleyen Talepler">
                                        <Clock className="w-3.5 h-3.5 text-amber-600" />
                                        <span className="text-xs font-bold text-amber-700">{guest.stats?.pending || 0}</span>
                                    </div>
                                    <div className="flex items-center gap-1.5 px-2 py-1 bg-green-50 rounded-md border border-green-100" title="Tamamlanan Talepler">
                                        <CheckCircle className="w-3.5 h-3.5 text-green-600" />
                                        <span className="text-xs font-bold text-green-700">{guest.stats?.completed || 0}</span>
                                    </div>
                                    <ChevronRight className="w-4 h-4 text-slate-300" />
                                </div>
                            </TableCell>
                        </TableRow>
                    );
                })}
            </TableBody>
        </Table>
    );

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-heading font-bold text-slate-800">Misafirler</h1>
                    <p className="text-slate-500 mt-1">Otel misafir yönetimi ve WhatsApp bildirimleri</p>
                </div>
                <Button
                    onClick={() => {
                        setIsEdit(false);
                        resetForm();
                        setDialogOpen(true);
                    }}
                    className="bg-orwion-green hover:bg-orwion-green/90"
                    data-testid="add-guest-btn"
                >
                    <UserPlus className="w-4 h-4 mr-2" />
                    Yeni Misafir
                </Button>
            </div>

            {/* Info Card */}
            <Card className="bg-gradient-to-r from-green-50 to-emerald-50 border-green-200">
                <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                        <MessageSquare className="w-5 h-5 text-green-600 mt-0.5" />
                        <div>
                            <h3 className="font-semibold text-green-800">Otomatik WhatsApp Bildirimi</h3>
                            <p className="text-sm text-green-700 mt-1">
                                Yeni misafir eklendiğinde otomatik olarak "Hoşgeldiniz" WhatsApp mesajı gönderilir.
                                Misafirler bu mesaja yanıt vererek istek ve şikayetlerini iletebilir.
                            </p>
                        </div>
                    </div>
                </CardContent>
            </Card>

             {/* Search */}
            <div className="flex gap-4">
                <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <Input
                        placeholder="Misafir adı, oda no veya telefon ara..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10"
                        data-testid="search-guests"
                    />
                </div>
            </div>

            {/* Guests Table with Tabs */}
            <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
                <TabsList className="grid w-full grid-cols-4 mb-4">
                    <TabsTrigger value="all">
                        Tümü
                        {meta.tabCounts?.all > 0 && (
                            <Badge variant="secondary" className="ml-2 text-[10px] h-5 px-1.5 min-w-[20px] justify-center">
                                {meta.tabCounts.all}
                            </Badge>
                        )}
                    </TabsTrigger>
                    <TabsTrigger value="today" className="relative">
                        Bugün Ayrılacaklar
                        {meta.tabCounts?.today > 0 && (
                            <Badge className="ml-2 bg-amber-500 hover:bg-amber-500 text-[10px] h-5 px-1.5 min-w-[20px] justify-center">
                                {meta.tabCounts.today}
                            </Badge>
                        )}
                    </TabsTrigger>
                    <TabsTrigger value="active">
                        Aktif Konaklayanlar
                        {meta.tabCounts?.active > 0 && (
                            <Badge variant="secondary" className="ml-2 text-[10px] h-5 px-1.5 min-w-[20px] justify-center bg-green-100 text-green-700">
                                {meta.tabCounts.active}
                            </Badge>
                        )}
                    </TabsTrigger>
                    <TabsTrigger value="past">
                        Geçmiş Misafirler
                        {meta.tabCounts?.past > 0 && (
                            <Badge variant="secondary" className="ml-2 text-[10px] h-5 px-1.5 min-w-[20px] justify-center">
                                {meta.tabCounts.past}
                            </Badge>
                        )}
                    </TabsTrigger>
                </TabsList>

                <Card>
                    <CardContent className="p-0">
                        {loading ? (
                            <div className="flex items-center justify-center py-12">
                                <RefreshCw className="w-8 h-8 animate-spin text-orwion-green" />
                            </div>
                        ) : guests.length === 0 ? (
                            <div className="text-center py-12">
                                <User className="w-12 h-12 mx-auto text-slate-300 mb-4" />
                                <h3 className="text-lg font-medium text-slate-600">
                                    {debouncedSearch ? 'Arama sonucu bulunamadı' : 'Henüz misafir yok'}
                                </h3>
                                {debouncedSearch && (
                                    <p className="text-sm text-slate-400 mt-1">
                                        "{debouncedSearch}" için sonuç bulunamadı
                                    </p>
                                )}
                            </div>
                        ) : (
                            <>
                                {renderGuestTable(guests, activeTab === 'all')}
                                {/* Pagination */}
                                {meta.totalPages > 1 && (
                                    <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100">
                                        <div className="flex items-center gap-2 text-sm text-slate-500">
                                            <span>Toplam <strong className="text-slate-700">{meta.total}</strong> misafir</span>
                                            <span className="text-slate-300">|</span>
                                            <span>Sayfa başına:</span>
                                            <select
                                                value={pageSize}
                                                onChange={(e) => { setPageSize(Number(e.target.value)); setCurrentPage(1); }}
                                                className="h-8 px-2 rounded-md border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-orwion-green/30"
                                            >
                                                <option value={10}>10</option>
                                                <option value={20}>20</option>
                                                <option value={50}>50</option>
                                                <option value={100}>100</option>
                                            </select>
                                        </div>
                                        <div className="flex items-center gap-1">
                                            <Button
                                                variant="outline"
                                                size="icon"
                                                className="h-8 w-8"
                                                onClick={() => setCurrentPage(1)}
                                                disabled={currentPage === 1}
                                            >
                                                <ChevronsLeft className="w-4 h-4" />
                                            </Button>
                                            <Button
                                                variant="outline"
                                                size="icon"
                                                className="h-8 w-8"
                                                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                                disabled={currentPage === 1}
                                            >
                                                <ChevronLeft className="w-4 h-4" />
                                            </Button>
                                            {(() => {
                                                const pages = [];
                                                const tp = meta.totalPages;
                                                let start = Math.max(1, currentPage - 2);
                                                let end = Math.min(tp, start + 4);
                                                if (end - start < 4) start = Math.max(1, end - 4);
                                                for (let i = start; i <= end; i++) {
                                                    pages.push(
                                                        <Button
                                                            key={i}
                                                            variant={i === currentPage ? 'default' : 'outline'}
                                                            size="icon"
                                                            className={`h-8 w-8 text-xs ${i === currentPage ? 'bg-orwion-green hover:bg-orwion-green/90 text-white' : ''}`}
                                                            onClick={() => setCurrentPage(i)}
                                                        >
                                                            {i}
                                                        </Button>
                                                    );
                                                }
                                                return pages;
                                            })()}
                                            <Button
                                                variant="outline"
                                                size="icon"
                                                className="h-8 w-8"
                                                onClick={() => setCurrentPage(p => Math.min(meta.totalPages, p + 1))}
                                                disabled={currentPage === meta.totalPages}
                                            >
                                                <ChevronRight className="w-4 h-4" />
                                            </Button>
                                            <Button
                                                variant="outline"
                                                size="icon"
                                                className="h-8 w-8"
                                                onClick={() => setCurrentPage(meta.totalPages)}
                                                disabled={currentPage === meta.totalPages}
                                            >
                                                <ChevronsRight className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    </div>
                                )}
                                {meta.totalPages <= 1 && meta.total > 0 && (
                                    <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100">
                                        <span className="text-sm text-slate-500">Toplam <strong className="text-slate-700">{meta.total}</strong> misafir</span>
                                    </div>
                                )}
                            </>
                        )}
                    </CardContent>
                </Card>
            </Tabs>

            {/* Add Guest Dialog */}
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>{isEdit ? 'Misafir Bilgilerini Düzenle' : 'Yeni Misafir Ekle'}</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="name">Misafir Adı *</Label>
                            <Input
                                id="name"
                                value={formData.name}
                                onChange={(e) => setFormData(f => ({ ...f, name: e.target.value }))}
                                placeholder="John Smith"
                                required
                                data-testid="input-guest-name"
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="room_number">Oda No *</Label>
                                <Input
                                    id="room_number"
                                    value={formData.roomNumber}
                                    onChange={(e) => setFormData(f => ({ ...f, roomNumber: e.target.value }))}
                                    placeholder="101"
                                    required
                                    data-testid="input-room"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="phone">Telefon (WhatsApp)</Label>
                                <Input
                                    id="phone"
                                    value={formData.phone}
                                    onChange={(e) => setFormData(f => ({ ...f, phone: e.target.value }))}
                                    placeholder="+905551234567"
                                    data-testid="input-phone"
                                />
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="email">E-posta</Label>
                                <Input
                                    id="email"
                                    type="email"
                                    value={formData.email}
                                    onChange={(e) => setFormData(f => ({ ...f, email: e.target.value }))}
                                    placeholder="john@example.com"
                                    data-testid="input-email"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="language"><Globe className="w-3 h-3 inline mr-1" />Dil</Label>
                                <select
                                    id="language"
                                    value={formData.language}
                                    onChange={(e) => setFormData(f => ({ ...f, language: e.target.value }))}
                                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                    data-testid="input-language"
                                >
                                    <option value="tr">🇹🇷 Türkçe</option>
                                    <option value="en">🇬🇧 English</option>
                                    <option value="de">🇩🇪 Deutsch</option>
                                    <option value="fr">🇫🇷 Français</option>
                                    <option value="ar">🇸🇦 العربية</option>
                                    <option value="ru">🇷🇺 Русский</option>
                                    <option value="es">🇪🇸 Español</option>
                                    <option value="ja">🇯🇵 日本語</option>
                                </select>
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="check_in_date">Giriş Tarihi</Label>
                                <Input
                                    id="check_in_date"
                                    type="date"
                                    value={formData.checkInDate}
                                    onChange={(e) => setFormData(f => ({ ...f, checkInDate: e.target.value }))}
                                    data-testid="input-checkin"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="check_out_date">Çıkış Tarihi</Label>
                                <Input
                                    id="check_out_date"
                                    type="date"
                                    value={formData.checkOutDate}
                                    onChange={(e) => setFormData(f => ({ ...f, checkOutDate: e.target.value }))}
                                    data-testid="input-checkout"
                                />
                            </div>
                        </div>


                        <div className="bg-green-50 p-3 rounded-lg border border-green-200">
                            <p className="text-sm text-green-700">
                                <MessageSquare className="w-4 h-4 inline mr-1" />
                                Telefon numarası girilirse misafire otomatik "Hoşgeldiniz" WhatsApp mesajı gönderilecektir.
                            </p>
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                                İptal
                            </Button>
                            <Button type="submit" className="bg-orwion-green hover:bg-orwion-green/90" data-testid="submit-guest" disabled={saving}>
                                {saving ? (
                                    <><RefreshCw className="w-4 h-4 mr-2 animate-spin" />{isEdit ? 'Güncelleniyor...' : 'Ekleniyor...'}</>
                                ) : (
                                    isEdit ? 'Güncelle' : 'Ekle ve Mesaj Gönder'
                                )}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Guest Detail View */}
            <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
                <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col p-0 overflow-hidden">
                    {selectedGuest && (
                        <>
                            <DialogHeader className="p-6 pb-2 border-b">
                                <div className="flex justify-between items-start">
                                    <div className="flex gap-4">
                                        <div className="w-16 h-16 rounded-2xl bg-orwion-green/10 flex items-center justify-center">
                                            <User className="w-8 h-8 text-orwion-green" />
                                        </div>
                                        <div>
                                            <DialogTitle className="text-2xl font-bold">{selectedGuest.name}</DialogTitle>
                                            <div className="flex items-center gap-2 mt-1">
                                                <Badge variant="outline" className="bg-slate-50">
                                                    <Home className="w-3 h-3 mr-1" />
                                                    Oda {selectedGuest.roomNumber}
                                                </Badge>
                                                <div className={`text-xs px-2 py-0.5 rounded-full font-medium ${getGuestStatus(selectedGuest).priority === 0 ? 'bg-amber-100 text-amber-700' :
                                                    getGuestStatus(selectedGuest).priority === 2 ? 'bg-slate-100 text-slate-600' : 'bg-green-100 text-green-700'
                                                    }`}>
                                                    {getGuestStatus(selectedGuest).label}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex gap-2">
                                        <Button variant="outline" size="sm" onClick={() => handleEdit(selectedGuest)}>
                                            <Edit3 className="w-4 h-4 mr-1" />
                                            Düzenle
                                        </Button>
                                        <Button variant="outline" size="sm" className="text-red-600 hover:text-red-700" onClick={() => handleDelete(selectedGuest)}>
                                            <Trash2 className="w-4 h-4" />
                                        </Button>
                                    </div>
                                </div>
                            </DialogHeader>

                            <ScrollArea className="flex-1 p-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                    {/* Left Column: Guest Info */}
                                    <div className="space-y-6">
                                        <div className="space-y-4">
                                            <h3 className="font-semibold text-slate-900 border-l-4 border-orwion-green pl-2">İletişim Bilgileri</h3>
                                            <div className="space-y-3">
                                                <div className="flex items-center gap-3 text-slate-600">
                                                    <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center">
                                                        <Phone className="w-4 h-4" />
                                                    </div>
                                                    <div>
                                                        <p className="text-xs text-slate-400">Telefon</p>
                                                        <p className="text-sm font-medium">{selectedGuest.phone || 'Belirtilmemiş'}</p>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-3 text-slate-600">
                                                    <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center">
                                                        <Mail className="w-4 h-4" />
                                                    </div>
                                                    <div>
                                                        <p className="text-xs text-slate-400">E-posta</p>
                                                        <p className="text-sm font-medium">{selectedGuest.email || 'Belirtilmemiş'}</p>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-3 text-slate-600">
                                                    <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center">
                                                        <Globe className="w-4 h-4" />
                                                    </div>
                                                    <div>
                                                        <p className="text-xs text-slate-400">Dil</p>
                                                        <p className="text-sm font-medium">{getLangDisplay(selectedGuest.language).flag} {getLangDisplay(selectedGuest.language).label}</p>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="space-y-4">
                                            <h3 className="font-semibold text-slate-900 border-l-4 border-orwion-green pl-2">Konaklama Bilgileri</h3>
                                            <div className="grid grid-cols-2 gap-4">
                                                <div className="p-3 bg-green-50/50 rounded-xl border border-green-100/50">
                                                    <p className="text-xs text-green-600 font-medium mb-1">Giriş Tarihi</p>
                                                    <p className="font-semibold text-slate-800">{new Date(selectedGuest.checkInDate).toLocaleDateString('tr-TR')}</p>
                                                </div>
                                                <div className={`p-3 rounded-xl border ${getGuestStatus(selectedGuest).priority === 0 ? 'bg-amber-50 border-amber-100' : 'bg-red-50/50 border-red-100/50'
                                                    }`}>
                                                    <p className={`text-xs font-medium mb-1 ${getGuestStatus(selectedGuest).priority === 0 ? 'text-amber-600' : 'text-red-600'
                                                        }`}>Çıkış Tarihi</p>
                                                    <p className="font-semibold text-slate-800">
                                                        {selectedGuest.checkOutDate ? new Date(selectedGuest.checkOutDate).toLocaleDateString('tr-TR') : 'Belirtilmemiş'}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>

                                        {selectedGuest.notes && (
                                            <div className="space-y-4">
                                                <h3 className="font-semibold text-slate-900 border-l-4 border-orwion-green pl-2">Misafir Notları</h3>
                                                <div className="bg-slate-50 p-4 rounded-xl text-sm text-slate-600 italic">
                                                    "{selectedGuest.notes}"
                                                </div>
                                            </div>
                                        )}

                                        {/* Reservation History */}
                                        {selectedGuest.reservations && selectedGuest.reservations.length > 1 && (
                                            <div className="space-y-4">
                                                <div className="flex justify-between items-center">
                                                    <h3 className="font-semibold text-slate-900 border-l-4 border-orwion-green pl-2">Konaklama Geçmişi</h3>
                                                    <Badge variant="secondary">{selectedGuest.reservations.length} Konaklama</Badge>
                                                </div>
                                                <div className="space-y-2">
                                                    {selectedGuest.reservations.map((res, idx) => (
                                                        <div key={res.id || idx} className={`p-3 rounded-xl border transition-all ${
                                                            res.status === 'active'
                                                                ? 'bg-green-50/50 border-green-200'
                                                                : 'bg-slate-50/50 border-slate-100'
                                                        }`}>
                                                            <div className="flex justify-between items-center">
                                                                <div className="flex items-center gap-2">
                                                                    <Home className="w-3.5 h-3.5 text-slate-500" />
                                                                    <span className="font-mono font-semibold text-sm">Oda {res.roomNumber || '-'}</span>
                                                                    {res.status === 'active' && (
                                                                        <Badge className="bg-green-500 text-[10px] px-1.5 py-0">Aktif</Badge>
                                                                    )}
                                                                </div>
                                                                <span className="text-xs text-slate-400">
                                                                    {res.checkInDate && new Date(res.checkInDate).toLocaleDateString('tr-TR')}
                                                                    {res.checkOutDate && ` → ${new Date(res.checkOutDate).toLocaleDateString('tr-TR')}`}
                                                                </span>
                                                            </div>
                                                            {res.notes && (
                                                                <p className="text-xs text-slate-500 mt-1.5 italic">{res.notes}</p>
                                                            )}
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    {/* Right Column: Guest Requests */}
                                    <div className="space-y-4">
                                        <div className="flex justify-between items-center">
                                            <h3 className="font-semibold text-slate-900 border-l-4 border-orwion-green pl-2">Misafir Talepleri</h3>
                                            <Badge variant="secondary">{selectedGuest.requests?.length || 0} Talep</Badge>
                                        </div>

                                        <div className="space-y-3">
                                            {(!selectedGuest.requests || selectedGuest.requests.length === 0) ? (
                                                <div className="text-center py-12 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200">
                                                    <MessageSquare className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                                                    <p className="text-xs text-slate-400">Henüz bir talep bulunmuyor</p>
                                                </div>
                                            ) : (
                                                selectedGuest.requests.map((req) => (
                                                    <div key={req.id} className="p-3 bg-white border border-slate-100 rounded-xl hover:shadow-sm transition-all group">
                                                        <div className="flex justify-between items-start mb-2">
                                                            <Badge className={
                                                                req.status === 'resolved' || req.status === 'completed' ? 'bg-green-500' :
                                                                    req.status === 'in_progress' ? 'bg-blue-500' : 'bg-amber-500'
                                                            }>
                                                                {req.status === 'resolved' ? 'Tamamlandı' :
                                                                    req.status === 'in_progress' ? 'İşlemde' : 'Bekliyor'}
                                                            </Badge>
                                                            <span className="text-[10px] text-slate-400">
                                                                {new Date(req.createdAt).toLocaleDateString('tr-TR')}
                                                            </span>
                                                        </div>
                                                        <p className="text-sm font-medium text-slate-800 line-clamp-2">{req.originalMessage}</p>
                                                        {req.department && (
                                                            <div className="mt-2 text-[10px] text-slate-500 flex items-center gap-1 uppercase tracking-wider font-semibold">
                                                                <MapPin className="w-3 h-3" />
                                                                {req.department}
                                                            </div>
                                                        )}
                                                    </div>
                                                ))
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </ScrollArea>

                            <div className="p-4 bg-slate-50 border-t flex justify-between items-center">
                                <p className="text-[10px] text-slate-400 italic">Oluşturulma: {new Date(selectedGuest.createdAt).toLocaleString('tr-TR')}</p>
                                <Button variant="secondary" size="sm" onClick={() => setDetailsOpen(false)}>Kapat</Button>
                            </div>
                        </>
                    )}
                </DialogContent>
            </Dialog>
        </div >
    );
}

export default CRMGuests;
