import React, { useState, useEffect, useCallback } from 'react';
import { auditLogsAPI, companiesAPI } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';
import { format, formatDistanceToNow } from 'date-fns';
import { tr } from 'date-fns/locale';
import {
    History, PlusCircle, Pencil, Trash2, ChevronLeft, ChevronRight,
    Filter, Search, RefreshCw, Building2, User, Calendar, Eye,
    ArrowRight, Check, X, Info
} from 'lucide-react';
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter
} from '../components/ui/dialog';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Badge } from '../components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';

// --- Human-readable Turkish labels ---
const ENTITY_LABELS = {
    Guest: 'Misafir',
    GuestReservation: 'Misafir Rezervasyonu',
    GuestRequest: 'Misafir İsteği',
    Ticket: 'Servis Talebi',
    Reservation: 'Rezervasyon',
    Proposal: 'Teklif',
    User: 'Kullanıcı',
    Company: 'Şirket',
    Asset: 'Varlık',
    ServiceForm: 'Servis Formu',
    InventoryItem: 'Envanter Kalemi',
    Survey: 'Anket',
    BarStock: 'Bar Stoku',
    Bar: 'Bar',
    MenuItem: 'Menü Öğesi',
    Review: 'Yorum',
    SurveyQuestion: 'Anket Sorusu',
    WhatsappTemplate: 'WhatsApp Şablonu',
    WhatsappRule: 'WhatsApp Kuralı',
    WhatsappWorkflow: 'WhatsApp Akışı',
    WhatsappWorkflowStep: 'WhatsApp Akış Adımı',
    Department: 'Departman',
};

const ACTION_CONFIG = {
    CREATE: {
        label: 'Oluşturuldu',
        icon: PlusCircle,
        badgeClass: 'bg-emerald-100 text-emerald-700 border-emerald-200',
        dotClass: 'bg-emerald-500',
    },
    UPDATE: {
        label: 'Güncellendi',
        icon: Pencil,
        badgeClass: 'bg-amber-100 text-amber-700 border-amber-200',
        dotClass: 'bg-amber-500',
    },
    DELETE: {
        label: 'Silindi',
        icon: Trash2,
        badgeClass: 'bg-red-100 text-red-700 border-red-200',
        dotClass: 'bg-red-500',
    },
};

function ActionBadge({ action }) {
    const config = ACTION_CONFIG[action] || ACTION_CONFIG.UPDATE;
    const Icon = config.icon;
    return (
        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${config.badgeClass}`}>
            <Icon className="w-3 h-3" />
            {config.label}
        </span>
    );
}

function DataDiffEntry({ label, oldVal, newVal }) {
    const isChanged = oldVal !== newVal;
    if (!isChanged && oldVal === null) return null;

    // Helper to format values
    const formatValue = (v) => {
        if (v === null || v === undefined) return <span className="text-slate-400 italic">Boş</span>;
        if (typeof v === 'boolean') return v ? 'Evet' : 'Hayır';
        if (typeof v === 'string' && v.length > 100) return v.substring(0, 100) + '...';
        return String(v);
    };

    return (
        <div className="grid grid-cols-12 gap-2 py-2 border-b border-slate-50 last:border-0 text-sm">
            <div className="col-span-3 font-medium text-slate-500 flex items-center">{label}</div>
            <div className="col-span-4 text-slate-600 break-words line-through decoration-red-300 text-xs bg-red-50/50 p-1 rounded">
                {formatValue(oldVal)}
            </div>
            <div className="col-span-1 flex justify-center items-center">
                <ArrowRight className="w-3 h-3 text-slate-300" />
            </div>
            <div className="col-span-4 text-slate-900 break-words font-medium bg-emerald-50/50 p-1 rounded">
                {formatValue(newVal)}
            </div>
        </div>
    );
}

function BarStockDiff({ oldItems, newItems }) {
    const allProducts = Array.from(new Set([
        ...(oldItems || []).map(i => i.productName || i.product_name),
        ...(newItems || []).map(i => i.productName || i.product_name)
    ])).filter(Boolean);

    return (
        <div className="mt-4 space-y-2">
            <h4 className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1">
                <Info className="w-3 h-3" /> Ürün Bazlı Değişiklikler
            </h4>
            <div className="border rounded-md overflow-hidden border-slate-100">
                <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 text-slate-500 border-b border-slate-100">
                        <tr>
                            <th className="px-3 py-2 font-semibold">Ürün</th>
                            <th className="px-3 py-2 font-semibold">Eski (Sayım)</th>
                            <th className="px-3 py-2 font-semibold">Yeni (Sayım)</th>
                            <th className="px-3 py-2 font-semibold">Fark</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                        {allProducts.map(name => {
                            const oldItem = (oldItems || []).find(i => (i.productName || i.product_name) === name);
                            const newItem = (newItems || []).find(i => (i.productName || i.product_name) === name);
                            const oldVal = oldItem?.todayCount || oldItem?.today_count || 0;
                            const newVal = newItem?.todayCount || newItem?.today_count || 0;
                            const diff = newVal - oldVal;

                            if (oldVal === newVal) return null;

                            return (
                                <tr key={name} className="hover:bg-slate-50/50">
                                    <td className="px-3 py-2 font-medium">{name}</td>
                                    <td className="px-3 py-2 text-slate-500">{oldVal}</td>
                                    <td className="px-3 py-2 font-semibold text-slate-900">{newVal}</td>
                                    <td className={`px-3 py-2 font-bold ${diff > 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                                        {diff > 0 ? `+${diff}` : diff}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

function LogDetailDialog({ log, open, onOpenChange }) {
    if (!log) return null;

    let oldData = {};
    let newData = {};
    try {
        oldData = log.oldData ? JSON.parse(log.oldData) : {};
        newData = log.newData ? JSON.parse(log.newData) : {};
    } catch (e) { }

    const isUpdate = log.action === 'UPDATE';
    const entityLabel = ENTITY_LABELS[log.entity] || log.entity;

    // Filter out internal/system fields for clean diff
    const skipFields = ['id', 'companyId', 'updatedAt', 'createdAt', 'updatedById', 'barId', 'items'];
    const allKeys = Array.from(new Set([...Object.keys(oldData), ...Object.keys(newData)]))
        .filter(k => !skipFields.includes(k));

    // Special handling for nested items
    let oldItems = [];
    let newItems = [];
    if (log.entity === 'BarStock' || log.entity === 'barStock') {
        try {
            oldItems = oldData.items ? (typeof oldData.items === 'string' ? JSON.parse(oldData.items) : oldData.items) : [];
            newItems = newData.items ? (typeof newData.items === 'string' ? JSON.parse(newData.items) : newData.items) : [];
        } catch (e) { }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
                <DialogHeader>
                    <div className="flex items-center gap-2 mb-2">
                        <ActionBadge action={log.action} />
                        <Badge variant="outline" className="text-[10px] uppercase tracking-wider">{entityLabel}</Badge>
                    </div>
                    <DialogTitle className="text-xl">{log.description}</DialogTitle>
                    <DialogDescription className="flex items-center gap-4 mt-1">
                        <span className="flex items-center gap-1"><User className="w-3 h-3" /> {log.userName}</span>
                        <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {format(new Date(log.createdAt), 'dd MMMM yyyy HH:mm', { locale: tr })}</span>
                    </DialogDescription>
                </DialogHeader>

                <div className="mt-6 space-y-4">
                    <div className="bg-slate-50 rounded-lg p-4 border border-slate-100">
                        <h4 className="text-xs font-bold text-slate-500 uppercase mb-3 flex items-center gap-1">
                            {isUpdate ? 'Değişiklik Detayları' : 'Kayıt Bilgileri'}
                        </h4>

                        {allKeys.length > 0 ? (
                            <div className="space-y-0 relative">
                                {isUpdate && (
                                    <div className="grid grid-cols-12 gap-2 mb-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1">
                                        <div className="col-span-3">Alan</div>
                                        <div className="col-span-4">Eski Değer</div>
                                        <div className="col-span-1"></div>
                                        <div className="col-span-4">Yeni Değer</div>
                                    </div>
                                )}
                                {allKeys.map(key => (
                                    <DataDiffEntry
                                        key={key}
                                        label={key}
                                        oldVal={oldData[key]}
                                        newVal={newData[key]}
                                    />
                                ))}
                            </div>
                        ) : (
                            <p className="text-sm text-slate-400 italic">Görüntülenecek teknik detay bulunamadı.</p>
                        )}

                        {/* Special Bar Stock breakdown */}
                        {newItems.length > 0 && <BarStockDiff oldItems={oldItems} newItems={newItems} />}
                    </div>
                </div>

                <DialogFooter className="mt-6">
                    <Button variant="outline" onClick={() => onOpenChange(false)}>Kapat</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

function LogRow({ log, isSuperAdmin }) {
    const [detailOpen, setDetailOpen] = useState(false);
    const config = ACTION_CONFIG[log.action] || ACTION_CONFIG.UPDATE;
    const entityLabel = ENTITY_LABELS[log.entity] || log.entity;
    const timeAgo = formatDistanceToNow(new Date(log.createdAt), { addSuffix: true, locale: tr });
    const exactTime = format(new Date(log.createdAt), 'dd MMM yyyy HH:mm', { locale: tr });

    return (
        <div className="flex items-start gap-4 py-3 border-b border-slate-100 last:border-0 hover:bg-slate-50/60 px-4 rounded-lg transition-all group">
            {/* Color dot */}
            <div className="mt-1.5 shrink-0">
                <span className={`w-2.5 h-2.5 rounded-full block ${config.dotClass}`} />
            </div>

            {/* Main content */}
            <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                    <ActionBadge action={log.action} />
                    <span className="text-xs text-slate-500 font-medium bg-slate-100 px-1.5 py-0.5 rounded">
                        {entityLabel}
                    </span>
                </div>
                <p className="text-sm text-slate-800 font-medium leading-snug">
                    {log.description}
                </p>
                <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs text-slate-500">
                    {log.userName && (
                        <span className="flex items-center gap-1">
                            <User className="w-3 h-3" />
                            {log.userName}
                        </span>
                    )}
                    <span className="flex items-center gap-1" title={exactTime}>
                        <Calendar className="w-3 h-3" />
                        {timeAgo}
                    </span>
                    {isSuperAdmin && log.company?.name && (
                        <span className="flex items-center gap-1 text-orwion-navy font-semibold bg-orwion-navy/5 px-1.5 py-0.5 rounded">
                            <Building2 className="w-3 h-3" />
                            {log.company.name}
                        </span>
                    )}
                </div>
            </div>

            <div className="shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                <Button variant="ghost" size="sm" className="h-8 px-2 text-slate-500" onClick={() => setDetailOpen(true)}>
                    <Eye className="w-4 h-4 mr-1" />
                    Detay
                </Button>
            </div>

            <LogDetailDialog log={log} open={detailOpen} onOpenChange={setDetailOpen} />
        </div>
    );
}

export default function AuditLogs() {
    const { isSuperAdmin, activeCompanyId } = useAuth();
    const [logs, setLogs] = useState([]);
    const [total, setTotal] = useState(0);
    const [totalPages, setTotalPages] = useState(1);
    const [loading, setLoading] = useState(true);
    const [entityTypes, setEntityTypes] = useState([]);
    const [companies, setCompanies] = useState([]);

    const [filters, setFilters] = useState({
        startDate: '',
        endDate: '',
        entity: '',
        companyId: '',
        page: 1,
        limit: 25,
    });

    const fetchLogs = useCallback(async () => {
        try {
            setLoading(true);
            const params = {};
            if (filters.startDate) params.startDate = filters.startDate;
            if (filters.endDate) params.endDate = filters.endDate;
            if (filters.entity && filters.entity !== 'all') params.entity = filters.entity;
            if (filters.companyId && filters.companyId !== 'all') params.companyId = filters.companyId;
            params.page = filters.page;
            params.limit = filters.limit;

            const res = await auditLogsAPI.getAll(params);
            setLogs(res.data.data || []);
            setTotal(res.data.total || 0);
            setTotalPages(res.data.totalPages || 1);
        } catch (err) {
            toast.error('İşlem geçmişi yüklenemedi');
        } finally {
            setLoading(false);
        }
    }, [filters]);

    useEffect(() => {
        fetchLogs();
    }, [fetchLogs]);

    useEffect(() => {
        auditLogsAPI.getEntityTypes()
            .then(res => setEntityTypes(res.data || []))
            .catch(() => { });

        if (isSuperAdmin) {
            companiesAPI.getAll()
                .then(res => setCompanies(res.data || []))
                .catch(() => { });
        }
    }, [isSuperAdmin]);

    const handleFilterChange = (key, value) => {
        setFilters(prev => ({ ...prev, [key]: value, page: 1 }));
    };

    const handleReset = () => {
        setFilters({ startDate: '', endDate: '', entity: '', companyId: '', page: 1, limit: 25 });
    };

    return (
        <div className="space-y-6 max-w-5xl mx-auto">
            {/* Header */}
            <div className="flex items-start justify-between">
                <div>
                    <h1 className="font-heading text-2xl font-bold text-slate-800 flex items-center gap-2">
                        <History className="w-6 h-6 text-orwion-green" />
                        İşlem Geçmişi
                    </h1>
                    <p className="text-slate-500 text-sm mt-1">
                        Sistemde yapılan tüm değişikliklerin kaydı.
                        {isSuperAdmin
                            ? ' Tüm otellerin kayıtlarını görebilir ve filtreleyebilirsiniz.'
                            : ' Otelinize ait işlem geçmişi.'}
                    </p>
                </div>
                <Button variant="outline" onClick={fetchLogs} className="gap-2 shrink-0">
                    <RefreshCw className="w-4 h-4" />
                    Yenile
                </Button>
            </div>

            {/* Filters */}
            <Card className="border-0 shadow-sm ring-1 ring-slate-200/50">
                <CardHeader className="pb-3 border-b border-slate-100">
                    <CardTitle className="text-sm flex items-center gap-2 text-slate-700">
                        <Filter className="w-4 h-4" /> Filtreler
                    </CardTitle>
                </CardHeader>
                <CardContent className="pt-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="space-y-1.5">
                            <Label className="text-xs text-slate-600">Başlangıç Tarihi</Label>
                            <Input
                                type="date"
                                value={filters.startDate}
                                onChange={e => handleFilterChange('startDate', e.target.value)}
                                className="h-9 text-sm bg-slate-50"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label className="text-xs text-slate-600">Bitiş Tarihi</Label>
                            <Input
                                type="date"
                                value={filters.endDate}
                                onChange={e => handleFilterChange('endDate', e.target.value)}
                                className="h-9 text-sm bg-slate-50"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <Label className="text-xs text-slate-600">Modül</Label>
                            <Select value={filters.entity || 'all'} onValueChange={v => handleFilterChange('entity', v)}>
                                <SelectTrigger className="h-9 text-sm bg-slate-50">
                                    <SelectValue placeholder="Tüm Modüller" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Tüm Modüller</SelectItem>
                                    {entityTypes.map(e => (
                                        <SelectItem key={e} value={e}>
                                            {ENTITY_LABELS[e] || e}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        {isSuperAdmin && (
                            <div className="space-y-1.5">
                                <Label className="text-xs text-slate-600 flex items-center gap-1">
                                    <Building2 className="w-3 h-3" /> Otel
                                </Label>
                                <Select value={filters.companyId || 'all'} onValueChange={v => handleFilterChange('companyId', v)}>
                                    <SelectTrigger className="h-9 text-sm bg-slate-50">
                                        <SelectValue placeholder="Tüm Oteller" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">Tüm Oteller</SelectItem>
                                        {companies.map(c => (
                                            <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        )}
                    </div>
                    <div className="flex justify-end mt-4">
                        <Button variant="ghost" size="sm" onClick={handleReset} className="text-slate-500 text-xs gap-1">
                            Filtreleri Temizle
                        </Button>
                    </div>
                </CardContent>
            </Card>

            {/* Log List */}
            <Card className="border-0 shadow-sm ring-1 ring-slate-200/50">
                <CardHeader className="pb-3 border-b border-slate-100">
                    <div className="flex items-center justify-between">
                        <CardTitle className="text-base text-slate-800">Kayıtlar</CardTitle>
                        {!loading && (
                            <Badge variant="secondary" className="text-xs">
                                Toplam {total.toLocaleString('tr-TR')} kayıt
                            </Badge>
                        )}
                    </div>
                </CardHeader>
                <CardContent className="pt-2 px-2">
                    {loading ? (
                        <div className="flex items-center justify-center py-16 text-slate-400">
                            <RefreshCw className="w-5 h-5 animate-spin mr-2" />
                            Yükleniyor...
                        </div>
                    ) : logs.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-16 text-slate-400">
                            <History className="w-12 h-12 mb-3 opacity-20" />
                            <p className="text-sm font-medium text-slate-500">İşlem kaydı bulunamadı</p>
                            <p className="text-xs text-slate-400 mt-1">Seçili filtrelere ait kayıt yok.</p>
                        </div>
                    ) : (
                        <div className="divide-y divide-slate-100">
                            {logs.map(log => <LogRow key={log.id} log={log} isSuperAdmin={isSuperAdmin} />)}
                        </div>
                    )}
                </CardContent>

                {/* Pagination */}
                {totalPages > 1 && (
                    <div className="flex items-center justify-between p-4 border-t border-slate-100">
                        <span className="text-xs text-slate-500">
                            Sayfa {filters.page} / {totalPages}
                        </span>
                        <div className="flex gap-2">
                            <Button
                                variant="outline" size="sm"
                                disabled={filters.page <= 1}
                                onClick={() => setFilters(p => ({ ...p, page: p.page - 1 }))}
                            >
                                <ChevronLeft className="w-4 h-4" />
                            </Button>
                            <Button
                                variant="outline" size="sm"
                                disabled={filters.page >= totalPages}
                                onClick={() => setFilters(p => ({ ...p, page: p.page + 1 }))}
                            >
                                <ChevronRight className="w-4 h-4" />
                            </Button>
                        </div>
                    </div>
                )}
            </Card>
        </div>
    );
}
