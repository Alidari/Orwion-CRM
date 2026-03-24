import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { usersAPI, companiesAPI } from '../lib/api';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../components/ui/dialog';
import { Skeleton } from '../components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../components/ui/accordion';
import { Avatar, AvatarFallback } from '../components/ui/avatar';
import { Separator } from '../components/ui/separator';
import { Switch } from '../components/ui/switch';
import { ScrollArea } from '../components/ui/scroll-area';
import { formatDate } from '../lib/utils';
import { toast } from 'sonner';
import { Plus, Search, Users as UsersIcon, Trash2, Loader2, ShieldCheck, Wrench, User, Pencil, KeyRound, Eye, EyeOff, Building2, Mail, Phone, Calendar, RotateCcw, Shield, ChevronRight, ChevronDown, ChevronLeft, ArrowLeft } from 'lucide-react';

// Rol bazlı varsayılan modüller
const ROLE_DEFAULT_MODULES = {
    super_admin: ['dashboard', 'it-consulting', 'crm', 'guest-services', 'bar-stock', 'guestrelation', 'settings'],
    admin: ['dashboard', 'it-consulting', 'crm', 'guest-services', 'bar-stock', 'guestrelation', 'settings'],
    technician: ['dashboard', 'it-consulting', 'guest-services'],
    customer: ['dashboard', 'it-consulting'],
};

// Tüm modüller (sidebar sırasıyla) — alt sayfa detaylı
const ALL_MODULES = [
    { id: 'dashboard', label: 'Dashboard & Raporlar' },
    {
        id: 'it-consulting', label: 'IT Danışmanlık',
        children: [
            { id: 'it-consulting/tickets', label: 'Servis Talepleri' },
            { id: 'it-consulting/assets', label: 'Varlık Yönetimi' },
            { id: 'it-consulting/proposals', label: 'Teklifler' },
            { id: 'it-consulting/service-forms', label: 'Servis Formları' },
            { id: 'it-consulting/users', label: 'Kullanıcı Yönetimi' },
        ]
    },
    {
        id: 'crm', label: 'CRM (Konaklama & Misafir)',
        children: [
            { id: 'crm/guests', label: 'Misafir Profilleri' },
            { id: 'crm/conversations', label: 'WhatsApp Mesajları' },
            { id: 'crm/requests', label: 'Talepler & Departmanlar' },
        ]
    },
    { id: 'guest-services', label: 'Hizmet Talepleri' },
    {
        id: 'bar-stock', label: 'Bar Stok',
        children: [
            { id: 'bar-stock/lobby', label: 'Lobby Bar' },
            { id: 'bar-stock/servis', label: 'Servis Bar' },
            { id: 'bar-stock/vitamin', label: 'Vitamin Bar' },
            { id: 'bar-stock/havuz', label: 'Havuz Bar' },
            { id: 'bar-stock/plaj', label: 'Plaj Bar' },
            { id: 'bar-stock/amfi', label: 'Amfi Bar' },
            { id: 'bar-stock/teras', label: 'Teras Bar' },
        ]
    },
    {
        id: 'guestrelation', label: 'Guestrelation (Misafir İlişkileri)',
        children: [
            { id: 'guestrelation/reservations', label: 'A la Carte Rezervasyon' },
            { id: 'guestrelation/surveys', label: 'Anketler' },
            { id: 'guestrelation/reviews', label: 'Yorum Yönetimi' },
        ]
    },
    { id: 'settings', label: 'Ayarlar & İşlem Geçmişi' },
];

// ────────── Drill-down (sağa kayan) modül izin toggle bileşeni ──────────
function ModulePermissionToggles({ modules, setModules, role, onReset }) {
    const [viewStack, setViewStack] = useState(['root']); // ['root', 'crm', ...]
    const [slideDir, setSlideDir] = useState('none'); // 'left' | 'right' | 'none'
    const roleDefaults = ROLE_DEFAULT_MODULES[role] || [];
    const isOverride = modules !== null;
    const effective = isOverride ? modules : roleDefaults;

    const currentModuleId = viewStack[viewStack.length - 1];
    const isModuleOn = (id) => effective.includes(id);

    const getModulesForView = (viewId) => {
        if (viewId === 'root') return ALL_MODULES;
        return ALL_MODULES.find(m => m.id === viewId)?.children || [];
    };

    const currentModules = getModulesForView(currentModuleId);
    const currentParent = currentModuleId !== 'root'
        ? ALL_MODULES.find(m => m.id === currentModuleId)
        : null;

    const handleBack = () => {
        if (viewStack.length <= 1) return;
        setSlideDir('right');
        setTimeout(() => {
            setViewStack(prev => prev.slice(0, -1));
            setSlideDir('none');
        }, 20);
    };

    const handleDrillDown = (modId) => {
        if (!isModuleOn(modId)) return;
        setSlideDir('left');
        setTimeout(() => {
            setViewStack(prev => [...prev, modId]);
            setSlideDir('none');
        }, 20);
    };

    const handleToggle = (mod, checked) => {
        let current = isOverride ? [...modules] : [...roleDefaults];
        if (currentModuleId === 'root') {
            // Ana modül toggle
            if (checked) {
                if (!current.includes(mod.id)) current.push(mod.id);
            } else {
                current = current.filter(m => m !== mod.id && !m.startsWith(mod.id + '/'));
            }
        } else {
            // Alt modül toggle
            if (!current.includes(currentModuleId)) current.push(currentModuleId);
            const parentMod = ALL_MODULES.find(m => m.id === currentModuleId);
            if (!current.some(m => m.startsWith(currentModuleId + '/'))) {
                parentMod?.children?.forEach(c => { if (!current.includes(c.id)) current.push(c.id); });
            }
            if (checked) {
                if (!current.includes(mod.id)) current.push(mod.id);
            } else {
                current = current.filter(m => m !== mod.id);
            }
            if (!current.some(m => m.startsWith(currentModuleId + '/'))) {
                current = current.filter(m => m !== currentModuleId);
            }
        }
        setModules(current);
    };

    // Slide animasyonu için CSS class
    const slideClass = slideDir === 'left'
        ? 'translate-x-4 opacity-0'
        : slideDir === 'right'
        ? '-translate-x-4 opacity-0'
        : 'translate-x-0 opacity-100';

    return (
        <div className="relative">
            {/* Header — Geri Butonu + Modüller + Sıfırla (Aynı hizada) */}
            <div className="flex items-center justify-between gap-2 mb-3 min-h-[32px]">
                <div className="flex items-center gap-2">
                    {viewStack.length > 1 ? (
                        <button
                            type="button"
                            onClick={handleBack}
                            className="flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:text-blue-700 transition-colors group"
                        >
                            <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-0.5" />
                            <span>{currentParent?.label || 'Geri'}</span>
                        </button>
                    ) : (
                        <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Modüller</span>
                    )}
                </div>

                {/* Sıfırla Butonu (Sadece ana görünümde ve override varsa göster) */}
                {viewStack.length === 1 && isOverride && onReset && (
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 text-xs text-slate-400 hover:text-slate-600 hover:bg-slate-100"
                        onClick={onReset}
                    >
                        <RotateCcw className="w-3 h-3 mr-1.5" />
                        Varsayılana Sıfırla
                    </Button>
                )}
            </div>

            {/* İçerik — Kaydırılabilir Liste */}
            <div
                className={`transition-all duration-200 ease-out ${slideClass}`}
                key={currentModuleId}
            >
                <div className="space-y-1.5">
                    {currentModules.map((mod) => {
                        const isDefault = roleDefaults.includes(mod.id);
                        const isEnabled = isModuleOn(mod.id);
                        const hasKids = mod.children && mod.children.length > 0;

                        return (
                            <div
                                key={mod.id}
                                className={`flex items-center justify-between py-2.5 px-3 rounded-xl border transition-all
                                    ${isEnabled
                                        ? 'border-slate-150 bg-white hover:border-blue-200 hover:shadow-sm'
                                        : 'border-transparent bg-slate-50/60 opacity-70'}`}
                            >
                                {/* Sol — İsim + Durum */}
                                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                    <div className={`w-2 h-2 rounded-full shrink-0 transition-colors ${isEnabled ? 'bg-green-500' : 'bg-slate-300'}`} />
                                    <div className="min-w-0">
                                        <span className={`text-[13px] leading-tight block ${isEnabled ? 'text-slate-700 font-semibold' : 'text-slate-400'}`}>
                                            {mod.label}
                                        </span>
                                        {!isOverride && isDefault && (
                                            <span className="text-[9px] text-slate-400">varsayılan</span>
                                        )}
                                        {isOverride && isEnabled !== isDefault && (
                                            <span className={`text-[9px] font-bold ${isEnabled ? 'text-green-500' : 'text-red-400'}`}>
                                                {isEnabled ? 'eklendi' : 'kaldırıldı'}
                                            </span>
                                        )}
                                    </div>
                                </div>

                                {/* Sağ — Switch + Drill Oku (sabit genişlik) */}
                                <div className="flex items-center gap-2 shrink-0">
                                    <Switch
                                        checked={isEnabled}
                                        onCheckedChange={(checked) => handleToggle(mod, checked)}
                                    />
                                    <div className="w-6 flex items-center justify-center">
                                        {hasKids ? (
                                            <button
                                                type="button"
                                                disabled={!isEnabled}
                                                onClick={() => handleDrillDown(mod.id)}
                                                className={`p-0.5 rounded-md transition-all
                                                    ${isEnabled
                                                        ? 'text-blue-500 hover:bg-blue-50 hover:text-blue-600'
                                                        : 'text-slate-200 cursor-not-allowed'}`}
                                                title="Alt sayfaları ayarla"
                                            >
                                                <ChevronRight className="w-4 h-4" />
                                            </button>
                                        ) : null}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}

export function Users() {
    const { isAdmin, isSuperAdmin, user: currentUser, activeCompanyId } = useAuth();
    const [users, setUsers] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editDialogOpen, setEditDialogOpen] = useState(false);
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(null);
    const [showPassword, setShowPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);

    const emptyForm = { name: '', email: '', password: '', role: 'customer', companyId: '', phone: '', allowedModules: null };
    const [formData, setFormData] = useState(emptyForm);

    // Edit form
    const [editUser, setEditUser] = useState(null);
    const [editForm, setEditForm] = useState({ name: '', email: '', role: '', phone: '', companyId: '' });
    const [editModules, setEditModules] = useState(null); // null = varsayılan, array = override
    const [newPassword, setNewPassword] = useState('');

    useEffect(() => {
        loadData();
    }, [activeCompanyId]);

    const loadData = async () => {
        try {
            const [usersRes, companiesRes] = await Promise.all([
                usersAPI.getAll(),
                isSuperAdmin ? companiesAPI.getAll(true) : Promise.resolve({ data: [] })
            ]);
            setUsers(usersRes.data);
            setCompanies(companiesRes.data);
        } catch (error) {
            console.error('Load error:', error);
            // If companies API fails (non-superadmin), still set users
            if (error.response?.status === 403) {
                try {
                    const usersRes = await usersAPI.getAll();
                    setUsers(usersRes.data);
                } catch (e) {
                    console.error('Users load error:', e);
                }
            }
        } finally {
            setLoading(false);
        }
    };

    const handleCreateUser = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            await usersAPI.create(formData);
            toast.success('Kullanıcı oluşturuldu');
            setDialogOpen(false);
            setFormData(emptyForm);
            loadData();
        } catch (err) {
            toast.error(err.response?.data?.detail || 'Oluşturma başarısız oldu');
        } finally {
            setSaving(false);
        }
    };

    const handleOpenEdit = (user) => {
        setEditUser(user);
        setEditForm({
            name: user.name || '',
            email: user.email || '',
            role: user.role || 'customer',
            phone: user.phone || '',
            companyId: user.companyId || '',
        });
        setEditModules(user.allowedModules || null);
        setNewPassword('');
        setShowNewPassword(false);
        setEditDialogOpen(true);
    };

    const handleUpdateUser = async (e) => {
        e.preventDefault();
        setSaving(true);
        try {
            const payload = { ...editForm };
            if (newPassword.trim()) {
                payload.password = newPassword;
            }
            payload.allowedModules = editModules;
            await usersAPI.update(editUser.id, payload);
            toast.success('Kullanıcı güncellendi');
            if (newPassword.trim()) {
                toast.success('Şifre başarıyla sıfırlandı');
            }
            setEditDialogOpen(false);
            setEditUser(null);
            setNewPassword('');
            loadData();
        } catch (err) {
            toast.error(err.response?.data?.detail || 'Güncelleme başarısız oldu');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (userId) => {
        if (userId === currentUser?.id) {
            toast.error('Kendi hesabınızı silemezsiniz');
            return;
        }
        if (!window.confirm('Bu kullanıcıyı silmek istediğinizden emin misiniz?')) return;

        setDeleting(userId);
        try {
            await usersAPI.delete(userId);
            toast.success('Kullanıcı silindi');
            loadData();
        } catch (err) {
            toast.error('Silme işlemi başarısız oldu');
        } finally {
            setDeleting(null);
        }
    };

    const getRoleIcon = (role) => {
        switch (role) {
            case 'admin': return <ShieldCheck className="w-4 h-4" />;
            case 'super_admin': return <ShieldCheck className="w-4 h-4" />;
            case 'technician': return <Wrench className="w-4 h-4" />;
            default: return <User className="w-4 h-4" />;
        }
    };

    const getRoleLabel = (role) => {
        switch (role) {
            case 'admin': return 'Admin';
            case 'super_admin': return 'Super Admin';
            case 'technician': return 'Teknisyen';
            default: return 'Müşteri';
        }
    };

    const getRoleColor = (role) => {
        switch (role) {
            case 'admin': return 'bg-purple-100 text-purple-800';
            case 'super_admin': return 'bg-red-100 text-red-800';
            case 'technician': return 'bg-blue-100 text-blue-800';
            default: return 'bg-slate-100 text-slate-800';
        }
    };

    const filteredUsers = users.filter(user =>
        user.name?.toLowerCase().includes(search.toLowerCase()) ||
        user.email?.toLowerCase().includes(search.toLowerCase())
    );

    // Super admin için otele göre grupla (normal oteller üstte, demo altta)
    const { regularGroups, demoGroups } = useMemo(() => {
        const grouped = {};
        filteredUsers.forEach(user => {
            const key = user.companyId || 'no-company';
            if (!grouped[key]) grouped[key] = [];
            grouped[key].push(user);
        });
        const regular = {};
        const demo = {};
        Object.entries(grouped).forEach(([companyId, users]) => {
            const company = companies.find(c => c.id === companyId);
            if (company?.isDemo) {
                demo[companyId] = users;
            } else {
                regular[companyId] = users;
            }
        });
        return { regularGroups: regular, demoGroups: demo };
    }, [filteredUsers, companies]);

    const getCompanyName = (companyId) => {
        if (!companyId) return '-';
        const company = companies.find(c => c.id === companyId);
        return company?.name || (users.find(u => u.companyId === companyId)?.company?.name) || '-';
    };

    const renderUserRow = (user) => (
        <TableRow
            key={user.id}
            data-testid={`user-row-${user.id}`}
            className="cursor-pointer hover:bg-slate-50"
            onClick={() => handleOpenEdit(user)}
        >
            <TableCell>
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-orwion-green/10 flex items-center justify-center text-orwion-green font-semibold">
                        {user.name?.charAt(0)?.toUpperCase() || '?'}
                    </div>
                    <div>
                        <p className="font-medium text-slate-800">{user.name}</p>
                        <p className="text-sm text-slate-500">{user.email}</p>
                    </div>
                </div>
            </TableCell>
            <TableCell>
                <Badge className={`${getRoleColor(user.role)} flex items-center gap-1 w-fit`}>
                    {getRoleIcon(user.role)}
                    {getRoleLabel(user.role)}
                </Badge>
            </TableCell>
            {!isSuperAdmin && (
                <TableCell className="hidden md:table-cell text-slate-600">
                    {getCompanyName(user.companyId)}
                </TableCell>
            )}
            <TableCell className="hidden lg:table-cell text-slate-500">
                {formatDate(user.createdAt)}
            </TableCell>
            <TableCell className="text-right">
                <div className="flex items-center justify-end gap-1" onClick={e => e.stopPropagation()}>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleOpenEdit(user)}
                        title="Düzenle"
                    >
                        <Pencil className="w-4 h-4 text-slate-500" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDelete(user.id)}
                        disabled={deleting === user.id || user.id === currentUser?.id}
                        title="Sil"
                        data-testid={`delete-user-${user.id}`}
                    >
                        {deleting === user.id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                            <Trash2 className="w-4 h-4 text-red-500" />
                        )}
                    </Button>
                </div>
            </TableCell>
        </TableRow>
    );

    const renderHotelGroup = (companyId, groupUsers, isDemo) => (
        <AccordionItem key={companyId} value={companyId} className={`border rounded-lg shadow-sm overflow-hidden ${isDemo ? 'bg-amber-50/50 border-amber-200' : 'bg-white'}`}>
            <AccordionTrigger className="px-5 py-3.5 hover:no-underline hover:bg-slate-50/80 transition-colors">
                <div className="flex items-center gap-3 flex-1">
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${isDemo ? 'bg-amber-100' : 'bg-orwion-green/10'}`}>
                        <Building2 className={`w-4.5 h-4.5 ${isDemo ? 'text-amber-600' : 'text-orwion-green'}`} />
                    </div>
                    <div className="text-left flex-1">
                        <div className="flex items-center gap-2">
                            <p className={`font-semibold text-sm ${isDemo ? 'text-amber-800' : 'text-slate-800'}`}>
                                {getCompanyName(companyId)}
                            </p>
                            {isDemo && (
                                <Badge className="bg-amber-100 text-amber-700 text-[10px] px-1.5 py-0 border-amber-200">
                                    Demo
                                </Badge>
                            )}
                        </div>
                        <p className="text-xs text-slate-400 font-normal">
                            {groupUsers.length} kullanıcı
                        </p>
                    </div>
                    <button
                        type="button"
                        className={`h-7 w-7 rounded-md flex items-center justify-center shrink-0 transition-colors ${isDemo ? 'text-amber-400 hover:text-amber-600 hover:bg-amber-100' : 'text-slate-400 hover:text-orwion-green hover:bg-orwion-green/10'}`}
                        title="Bu otele kullanıcı ekle"
                        onClick={(e) => {
                            e.stopPropagation();
                            setFormData({ ...emptyForm, companyId: companyId });
                            setDialogOpen(true);
                        }}
                    >
                        <Plus className="w-4 h-4" />
                    </button>
                </div>
            </AccordionTrigger>
            <AccordionContent className="px-3 pb-3">
                <div className="grid gap-2">
                    {groupUsers.map((u) => (
                        <div
                            key={u.id}
                            onClick={() => handleOpenEdit(u)}
                            className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-all group ${isDemo ? 'border-amber-100 hover:border-amber-300 hover:bg-amber-50/50' : 'border-slate-100 hover:border-orwion-green/30 hover:bg-orwion-green/[0.02]'}`}
                        >
                            <div className="flex items-center gap-3 min-w-0">
                                <Avatar className="h-9 w-9 shrink-0">
                                    <AvatarFallback className={`text-xs font-semibold ${
                                        u.role === 'super_admin' ? 'bg-red-100 text-red-700' :
                                        u.role === 'admin' ? 'bg-purple-100 text-purple-700' :
                                        u.role === 'technician' ? 'bg-blue-100 text-blue-700' :
                                        'bg-slate-100 text-slate-700'
                                    }`}>
                                        {u.name?.charAt(0)?.toUpperCase() || '?'}
                                    </AvatarFallback>
                                </Avatar>
                                <div className="min-w-0">
                                    <div className="flex items-center gap-2">
                                        <p className="font-medium text-sm text-slate-800 truncate">{u.name}</p>
                                        <Badge className={`${getRoleColor(u.role)} text-[10px] px-1.5 py-0 shrink-0`}>
                                            {getRoleLabel(u.role)}
                                        </Badge>
                                    </div>
                                    <div className="flex items-center gap-3 mt-0.5">
                                        <span className="text-xs text-slate-400 flex items-center gap-1 truncate">
                                            <Mail className="w-3 h-3" />{u.email}
                                        </span>
                                        {u.phone && (
                                            <span className="text-xs text-slate-400 flex items-center gap-1 hidden sm:flex">
                                                <Phone className="w-3 h-3" />{u.phone}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" onClick={e => e.stopPropagation()}>
                                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleOpenEdit(u)} title="Düzenle">
                                    <Pencil className="w-3.5 h-3.5 text-slate-400" />
                                </Button>
                                <Button
                                    variant="ghost" size="icon" className="h-8 w-8"
                                    onClick={() => handleDelete(u.id)}
                                    disabled={deleting === u.id || u.id === currentUser?.id}
                                    title="Sil"
                                >
                                    {deleting === u.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5 text-red-400" />}
                                </Button>
                            </div>
                        </div>
                    ))}
                </div>
            </AccordionContent>
        </AccordionItem>
    );

    if (!isAdmin) {
        return (
            <Card>
                <CardContent className="p-12 text-center">
                    <ShieldCheck className="w-12 h-12 mx-auto mb-4 text-slate-300" />
                    <h3 className="font-semibold text-slate-600 mb-1">Erişim Reddedildi</h3>
                    <p className="text-sm text-slate-400">Bu sayfaya erişim yetkiniz yok.</p>
                </CardContent>
            </Card>
        );
    }

    if (loading) {
        return (
            <div className="space-y-4">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-64 w-full" />
            </div>
        );
    }

    return (
        <div className="space-y-6" data-testid="users-page">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="font-heading text-2xl font-bold text-slate-800">Kullanıcı Yönetimi</h1>
                    <p className="text-slate-500 text-sm mt-1">Sistem kullanıcılarını yönetin</p>
                </div>
                <Button
                    className="bg-orwion-green hover:bg-orwion-green-hover"
                    onClick={() => { setFormData(emptyForm); setDialogOpen(true); }}
                    data-testid="create-user-btn"
                >
                    <Plus className="w-4 h-4 mr-2" />
                    Yeni Kullanıcı
                </Button>
            </div>

            {/* Search */}
            <Card>
                <CardContent className="p-4">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <Input
                            placeholder="Kullanıcı ara..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="pl-10"
                            data-testid="search-input"
                        />
                    </div>
                </CardContent>
            </Card>

            {/* Users List */}
            {filteredUsers.length > 0 ? (
                isSuperAdmin ? (
                    // Super Admin: Otele göre Accordion grupları
                    <Accordion type="multiple" className="space-y-3">
                        {Object.entries(regularGroups).map(([companyId, groupUsers]) => {
                            const isDemo = false;
                            return renderHotelGroup(companyId, groupUsers, isDemo);
                        })}
                        {Object.keys(demoGroups).length > 0 && (
                            <>
                                <div className="flex items-center gap-3 pt-2">
                                    <Separator className="flex-1" />
                                    <span className="text-xs font-semibold text-amber-500 uppercase whitespace-nowrap">Demo Oteller</span>
                                    <Separator className="flex-1" />
                                </div>
                                {Object.entries(demoGroups).map(([companyId, groupUsers]) => {
                                    const isDemo = true;
                                    return renderHotelGroup(companyId, groupUsers, isDemo);
                                })}
                            </>
                        )}
                    </Accordion>
                ) : (
                    // Normal Admin: Tablo
                    <Card>
                        <CardContent className="p-0">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Kullanıcı</TableHead>
                                        <TableHead>Rol</TableHead>
                                        <TableHead className="hidden lg:table-cell">Kayıt Tarihi</TableHead>
                                        <TableHead className="w-28 text-right">İşlemler</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {filteredUsers.map((user) => renderUserRow(user))}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                )
            ) : (
                <Card>
                    <CardContent className="p-12 text-center">
                        <UsersIcon className="w-12 h-12 mx-auto mb-4 text-slate-300" />
                        <h3 className="font-semibold text-slate-600 mb-1">Kullanıcı Bulunamadı</h3>
                        <p className="text-sm text-slate-400">
                            {search ? 'Arama kriterlerine uygun kullanıcı bulunamadı.' : 'Henüz kullanıcı eklenmemiş.'}
                        </p>
                    </CardContent>
                </Card>
            )}

            {/* Create User Dialog */}
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogContent className="flex flex-col">
                    <DialogHeader>
                        <DialogTitle>Yeni Kullanıcı</DialogTitle>
                        <DialogDescription>Sisteme yeni bir kullanıcı ekleyin</DialogDescription>
                    </DialogHeader>
                    <ScrollArea className="flex-1 overflow-auto">
                    <form id="create-user-form" onSubmit={handleCreateUser} className="space-y-4 px-6 pb-2">
                        <div className="space-y-2">
                            <Label htmlFor="name">Ad Soyad *</Label>
                            <Input id="name" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required data-testid="user-name-input" />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="email">E-posta *</Label>
                            <Input id="email" type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} required data-testid="user-email-input" />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="password">Şifre *</Label>
                            <div className="relative">
                                <Input id="password" type={showPassword ? 'text' : 'password'} value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} required data-testid="user-password-input" />
                                <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600" onClick={() => setShowPassword(!showPassword)}>
                                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                </button>
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="role">Rol *</Label>
                            <Select value={formData.role} onValueChange={(v) => setFormData({ ...formData, role: v })}>
                                <SelectTrigger data-testid="user-role-select"><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="admin">Admin</SelectItem>
                                    <SelectItem value="technician">Teknisyen</SelectItem>
                                    <SelectItem value="customer">Müşteri</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        {isSuperAdmin && (
                            <div className="space-y-2">
                                <Label htmlFor="company">Şirket</Label>
                                <Select value={formData.companyId} onValueChange={(v) => setFormData({ ...formData, companyId: v })}>
                                    <SelectTrigger data-testid="user-company-select"><SelectValue placeholder="Şirket seçin" /></SelectTrigger>
                                    <SelectContent>
                                        {companies.filter(c => c.type !== 'system' && !c.isDemo).map(company => (
                                            <SelectItem key={company.id} value={company.id}>{company.name}</SelectItem>
                                        ))}
                                        {companies.some(c => c.isDemo) && (
                                            <>
                                                <Separator className="my-1" />
                                                <p className="px-2 py-1 text-[10px] font-semibold text-amber-500 uppercase">Demo Oteller</p>
                                                {companies.filter(c => c.isDemo).map(company => (
                                                    <SelectItem key={company.id} value={company.id} className="text-amber-700">
                                                        {company.name}
                                                    </SelectItem>
                                                ))}
                                            </>
                                        )}
                                    </SelectContent>
                                </Select>
                            </div>
                        )}
                        <div className="space-y-2">
                            <Label htmlFor="phone">Telefon</Label>
                            <Input id="phone" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} data-testid="user-phone-input" />
                        </div>

                        {/* Modül İzinleri - Yeni Kullanıcı */}
                        <Accordion type="single" collapsible className="w-full">
                            <AccordionItem value="modules" className="border-b-0">
                                <AccordionTrigger className="hover:no-underline py-2 border rounded-lg px-4 bg-slate-50/50">
                                    <div className="flex items-center gap-2">
                                        <Shield className="w-4 h-4 text-blue-500" />
                                        <span className="text-sm font-semibold text-slate-700">Modül İzinleri</span>
                                        {formData.allowedModules === null ? (
                                            <Badge className="bg-slate-100 text-slate-500 text-[10px] px-1.5 py-0">Varsayılan</Badge>
                                        ) : (
                                            <Badge className="bg-blue-100 text-blue-600 text-[10px] px-1.5 py-0">Özel</Badge>
                                        )}
                                    </div>
                                </AccordionTrigger>
                                <AccordionContent className="pt-4 px-1">
                                    <ModulePermissionToggles
                                        modules={formData.allowedModules}
                                        setModules={(mods) => setFormData({ ...formData, allowedModules: mods })}
                                        role={formData.role}
                                        onReset={() => setFormData({ ...formData, allowedModules: null })}
                                    />
                                </AccordionContent>
                            </AccordionItem>
                        </Accordion>
                    </form>
                    </ScrollArea>

                        <DialogFooter className="pt-4 border-t">
                            <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>İptal</Button>
                            <Button type="submit" form="create-user-form" className="bg-orwion-green hover:bg-orwion-green-hover" disabled={saving} data-testid="user-submit-btn">
                                {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Plus className="w-4 h-4 mr-2" />}
                                Oluştur
                            </Button>
                        </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Edit User Dialog */}
            <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
                <DialogContent className="sm:max-w-lg flex flex-col">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <Pencil className="w-5 h-5 text-orwion-green" />
                            Kullanıcı Düzenle
                        </DialogTitle>
                        <DialogDescription>
                            {editUser?.email} kullanıcısının bilgilerini güncelleyin
                        </DialogDescription>
                    </DialogHeader>
                    <ScrollArea className="flex-1 overflow-auto">
                    <form id="edit-user-form" onSubmit={handleUpdateUser} className="space-y-4 px-6 pb-2">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="edit-name">Ad Soyad *</Label>
                                <Input id="edit-name" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} required />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="edit-email">E-posta *</Label>
                                <Input id="edit-email" type="email" value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} required />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="edit-role">Rol</Label>
                                <Select value={editForm.role} onValueChange={(v) => setEditForm({ ...editForm, role: v })}>
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {isSuperAdmin && <SelectItem value="super_admin">Super Admin</SelectItem>}
                                        <SelectItem value="admin">Admin</SelectItem>
                                        <SelectItem value="technician">Teknisyen</SelectItem>
                                        <SelectItem value="customer">Müşteri</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="edit-phone">Telefon</Label>
                                <Input id="edit-phone" value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} />
                            </div>
                        </div>

                        {isSuperAdmin && (
                            <div className="space-y-2">
                                <Label htmlFor="edit-company">Şirket</Label>
                                <Select value={editForm.companyId} onValueChange={(v) => setEditForm({ ...editForm, companyId: v })}>
                                    <SelectTrigger><SelectValue placeholder="Şirket seçin" /></SelectTrigger>
                                    <SelectContent>
                                        {companies.filter(c => c.type !== 'system' && !c.isDemo).map(company => (
                                            <SelectItem key={company.id} value={company.id}>{company.name}</SelectItem>
                                        ))}
                                        {companies.some(c => c.isDemo) && (
                                            <>
                                                <Separator className="my-1" />
                                                <p className="px-2 py-1 text-[10px] font-semibold text-amber-500 uppercase">Demo Oteller</p>
                                                {companies.filter(c => c.isDemo).map(company => (
                                                    <SelectItem key={company.id} value={company.id} className="text-amber-700">
                                                        {company.name}
                                                    </SelectItem>
                                                ))}
                                            </>
                                        )}
                                    </SelectContent>
                                </Select>
                            </div>
                        )}

                        {/* Modül İzinleri */}
                        {isAdmin && editForm.role !== 'super_admin' && (
                            <Accordion type="single" collapsible className="w-full mt-4">
                                <AccordionItem value="modules" className="border-b-0">
                                    <AccordionTrigger className="hover:no-underline py-2 border rounded-lg px-4 bg-slate-50/50">
                                        <div className="flex items-center gap-2">
                                            <Shield className="w-4 h-4 text-blue-500" />
                                            <span className="text-sm font-semibold text-slate-700">Modül İzinleri</span>
                                            {editModules === null ? (
                                                <Badge className="bg-slate-100 text-slate-500 text-[10px] px-1.5 py-0">Varsayılan</Badge>
                                            ) : (
                                                <Badge className="bg-blue-100 text-blue-600 text-[10px] px-1.5 py-0">Özel</Badge>
                                            )}
                                        </div>
                                    </AccordionTrigger>
                                    <AccordionContent className="pt-4 px-1">
                                    <ModulePermissionToggles
                                        modules={editModules}
                                        setModules={setEditModules}
                                        role={editForm.role}
                                        onReset={() => setEditModules(null)}
                                    />
                                    </AccordionContent>
                                </AccordionItem>
                            </Accordion>
                        )}

                        {/* Password Reset Section */}
                        <div className="border-t pt-4 mt-4">
                            <div className="flex items-center gap-2 mb-3">
                                <KeyRound className="w-4 h-4 text-amber-500" />
                                <Label className="text-sm font-semibold text-slate-700">Şifre Sıfırlama</Label>
                            </div>
                            <div className="relative">
                                <Input
                                    id="new-password"
                                    type={showNewPassword ? 'text' : 'password'}
                                    placeholder="Yeni şifre girin (boş bırakılırsa değişmez)"
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                    className="pr-10"
                                />
                                <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600" onClick={() => setShowNewPassword(!showNewPassword)}>
                                    {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                </button>
                            </div>
                            <p className="text-xs text-slate-400 mt-1">Boş bırakırsanız mevcut şifre korunur.</p>
                        </div>
                    </form>
                    </ScrollArea>

                        <DialogFooter className="gap-2 pt-4 border-t">
                            <Button type="button" variant="outline" onClick={() => setEditDialogOpen(false)}>İptal</Button>
                            <Button type="submit" form="edit-user-form" className="bg-orwion-green hover:bg-orwion-green-hover" disabled={saving}>
                                {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Pencil className="w-4 h-4 mr-2" />}
                                Güncelle
                            </Button>
                        </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}

export default Users;
