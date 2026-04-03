import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSearchParams } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Button } from '../components/ui/button';
import { Textarea } from '../components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../components/ui/accordion';
import { Switch } from '../components/ui/switch';
import { Badge } from '../components/ui/badge';
import { toast } from 'sonner';
import { Loader2, Save, Building2, Image as ImageIcon, ShieldCheck, MessageSquare, Upload, XCircle, Info, Sun, Moon, Monitor, Bell, BellOff, ChevronRight, ChevronDown, ArrowLeft, Plus } from 'lucide-react';
import { companiesAPI, authAPI, uploadAPI } from '../lib/api';
import WhatsappSettings from '../components/admin/WhatsappSettings';
import { useTheme } from 'next-themes';

export const AVAILABLE_MODULES = [
    { id: 'dashboard', label: 'Dashboard', alwaysOn: true },
    { id: 'reports', label: 'Raporlar', alwaysOn: true },
    {
        id: 'it-consulting', label: 'IT Danışmanlık',
        children: [
            { id: 'tickets', label: 'Servis Talepleri' },
            { id: 'assets', label: 'Varlık Yönetimi' },
            { id: 'proposals', label: 'Teklifler' },
            { id: 'service-forms', label: 'Servis Formları' },
        ]
    },
    {
        id: 'crm', label: 'CRM (Konaklama & Misafir)',
        children: [
            { id: 'crm-guests', label: 'Misafir Profilleri' },
            { id: 'crm-conversations', label: 'WhatsApp Mesajları' },
            { id: 'crm-requests', label: 'Talepler & Departmanlar' },
        ]
    },
    { id: 'bar-stock', label: 'Bar Stok' },
    {
        id: 'guestrelation', label: 'Guestrelation (Misafir İlişkileri)',
        children: [
            { id: 'guestrelation-reservations', label: 'A la Carte Rezervasyon' },
            { id: 'surveys', label: 'Anketler' },
            { id: 'guestrelation-reviews', label: 'Yorum Yönetimi' },
        ]
    },
    { id: 'audit-logs', label: 'İşlem Geçmişi', alwaysOn: true },
    { id: 'settings', label: 'Ayarlar', alwaysOn: true },
];

// alwaysOn modül ID'leri — her zaman aktif, kapatılamaz
const ALWAYS_ON_IDS = new Set(AVAILABLE_MODULES.filter(m => m.alwaysOn).map(m => m.id));

// ────────── Eski veritabanı verilerini normalize et ──────────
const CHILD_TO_PARENT = {};
AVAILABLE_MODULES.forEach(mod => {
    if (mod.children) {
        mod.children.forEach(child => {
            CHILD_TO_PARENT[child.id] = mod.id;
        });
    }
});

// Daima aktif olması gereken temel modüller
const ALWAYS_ACTIVE = [...ALWAYS_ON_IDS];

export function normalizeModules(raw) {
    const set = new Set(raw);

    // Temel modülleri her zaman ekle
    ALWAYS_ACTIVE.forEach(id => set.add(id));

    // Eski child ID'lerden parent ID'leri çıkar
    // Örn: tickets -> it-consulting, surveys -> guestrelation
    raw.forEach(id => {
        const parent = CHILD_TO_PARENT[id];
        if (parent && !set.has(parent)) {
            set.add(parent);
        }
    });

    // 'crm' varsa guest-services de aktif olmalı (bağlantılı modüller)
    if (set.has('crm') && !set.has('guest-services')) {
        set.add('guest-services');
    }

    return Array.from(set);
}

/**
 * normalizeModules sonrası liste üzerinde tek bir anahtar değişikliği (Otel Modülleri ↔ Şirket formu aynı kurallar).
 * Üst modül kapanınca alt modüller de silinir; açılınca altlar eklenir.
 */
export function applyModuleToggle(normalizedModules, moduleId, checked) {
    const currentModules = [...normalizedModules];
    let newModules = checked ? [...currentModules, moduleId] : currentModules.filter((id) => id !== moduleId);
    if (!checked) {
        const parentMod = AVAILABLE_MODULES.find((m) => m.id === moduleId);
        if (parentMod?.children) {
            const childIds = parentMod.children.map((c) => c.id);
            newModules = newModules.filter((id) => !childIds.includes(id));
        }
    }
    if (checked) {
        const parentMod = AVAILABLE_MODULES.find((m) => m.id === moduleId);
        if (parentMod?.children) {
            parentMod.children.forEach((c) => {
                if (!newModules.includes(c.id)) newModules.push(c.id);
            });
        }
    }
    return normalizeModules(newModules);
}

// ────────── Şirket Modül Drill-down Bileşeni ──────────
export function CompanyModuleToggles({ activeModules, onToggle }) {
    const [viewStack, setViewStack] = useState(['root']);
    const [animState, setAnimState] = useState('idle'); // idle | exiting | entering
    const [animDir, setAnimDir] = useState('left'); // left (drill-down) | right (back)
    const [pendingView, setPendingView] = useState(null);

    const currentId = viewStack[viewStack.length - 1];
    const isOn = (id) => activeModules.includes(id);

    const currentModules = currentId === 'root'
        ? AVAILABLE_MODULES
        : AVAILABLE_MODULES.find(m => m.id === currentId)?.children || [];

    const currentParent = currentId !== 'root'
        ? AVAILABLE_MODULES.find(m => m.id === currentId)
        : null;

    const STAGGER_MS = 40; // her satır arası gecikme
    const EXIT_DURATION = 180;
    const ENTER_DURATION = 220;

    const startTransition = (direction, newStack) => {
        setAnimDir(direction);
        setAnimState('exiting');
        setPendingView(newStack);

        // Exit süresi: tüm satırlar çıkana kadar bekle
        const exitTotal = EXIT_DURATION + (currentModules.length * STAGGER_MS);
        setTimeout(() => {
            setViewStack(newStack);
            setAnimState('entering');
            // Enter süresi bittikten sonra idle'a dön
            setTimeout(() => {
                setAnimState('idle');
                setPendingView(null);
            }, ENTER_DURATION + 300);
        }, exitTotal);
    };

    const handleBack = () => {
        if (viewStack.length <= 1 || animState !== 'idle') return;
        startTransition('right', viewStack.slice(0, -1));
    };

    const handleDrillDown = (modId) => {
        if (!isOn(modId) || animState !== 'idle') return;
        startTransition('left', [...viewStack, modId]);
    };

    const handleToggle = (mod, checked) => {
        onToggle(mod.id, checked);
    };

    // Animasyon stilleri — her satır index'e göre gecikmeli
    const getItemStyle = (index) => {
        if (animState === 'idle') {
            return { opacity: 1, transform: 'translateX(0)', transition: 'none' };
        }
        if (animState === 'exiting') {
            const delay = index * STAGGER_MS;
            const translateX = animDir === 'left' ? '-24px' : '24px';
            return {
                opacity: 0,
                transform: `translateX(${translateX})`,
                transition: `all ${EXIT_DURATION}ms cubic-bezier(0.4, 0, 0.6, 1) ${delay}ms`,
            };
        }
        if (animState === 'entering') {
            const delay = index * STAGGER_MS;
            const fromX = animDir === 'left' ? '24px' : '-24px';
            return {
                animation: `moduleSlideIn ${ENTER_DURATION}ms cubic-bezier(0.16, 1, 0.3, 1) ${delay}ms both`,
                '--from-x': fromX,
            };
        }
        return {};
    };

    return (
        <div className="relative overflow-hidden">
            {/* Keyframes — bir kere inject et */}
            <style>{`
                @keyframes moduleSlideIn {
                    from { opacity: 0; transform: translateX(var(--from-x, 24px)); }
                    to   { opacity: 1; transform: translateX(0); }
                }
            `}</style>

            {/* Header */}
            <div className="flex items-center justify-between gap-2 mb-3 min-h-[28px]">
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
                {viewStack.length === 1 && (
                    <Badge variant="outline" className="text-[10px] text-slate-400 bg-slate-50/80 border-slate-200">
                        {activeModules.length} aktif
                    </Badge>
                )}
            </div>

            {/* Liste */}
            <div key={currentId}>
                <div className="space-y-1.5">
                    {currentModules.map((mod, index) => {
                        const locked = mod.alwaysOn === true;
                        const isEnabled = locked || isOn(mod.id);
                        const hasKids = mod.children && mod.children.length > 0;

                        return (
                            <div
                                key={mod.id}
                                style={getItemStyle(index)}
                                className={`flex items-center justify-between py-2.5 px-3 rounded-xl border transition-colors
                                    ${isEnabled
                                        ? 'border-slate-150 bg-white hover:border-blue-200 hover:shadow-sm'
                                        : 'border-transparent bg-slate-100/60 opacity-70'}`}
                            >
                                {/* Sol — İsim */}
                                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                    <div className={`w-2 h-2 rounded-full shrink-0 transition-colors ${isEnabled ? 'bg-green-500' : 'bg-slate-300'}`} />
                                    <span className={`text-[13px] leading-tight ${isEnabled ? 'text-slate-700 font-semibold' : 'text-slate-400'}`}>
                                        {mod.label}
                                    </span>
                                    {locked && (
                                        <span className="text-[10px] text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded-md">Sistem</span>
                                    )}
                                </div>

                                {/* Sağ — Switch / Kilit + Ok */}
                                <div className="flex items-center gap-2 shrink-0">
                                    {locked ? (
                                        <div className="w-[36px] flex items-center justify-center" title="Sistem modülü — kapatılamaz">
                                            <ShieldCheck className="w-4 h-4 text-green-500" />
                                        </div>
                                    ) : (
                                        <Switch
                                            checked={isEnabled}
                                            onCheckedChange={(checked) => handleToggle(mod, checked)}
                                        />
                                    )}
                                    <div className="w-6 flex items-center justify-center">
                                        {hasKids ? (
                                            <button
                                                type="button"
                                                disabled={!isEnabled || animState !== 'idle'}
                                                onClick={() => handleDrillDown(mod.id)}
                                                className={`p-0.5 rounded-md transition-all
                                                    ${isEnabled && animState === 'idle'
                                                        ? 'text-blue-500 hover:bg-blue-50 hover:text-blue-600'
                                                        : 'text-slate-200 cursor-not-allowed'}`}
                                                title="Alt modülleri ayarla"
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

export default function Settings() {
    const { user, setCompanyContext, isSuperAdmin } = useAuth();
    const [searchParams, setSearchParams] = useSearchParams();
    const { theme, setTheme } = useTheme();
    const [soundEnabled, setSoundEnabled] = React.useState(
        localStorage.getItem('notificationSoundEnabled') !== 'false'
    );
    const fileInputRef = React.useRef(null);
    const activeTab = searchParams.get('tab') || 'general';

    const [loading, setLoading] = useState(false);
    const [isDragging, setIsDragging] = useState(false);
    const [uploading, setUploading] = useState(false);

    const handleTabChange = (value) => {
        setSearchParams({ tab: value });
    };

    const [allCompanies, setAllCompanies] = useState([]);
    const [companyData, setCompanyData] = useState({
        name: '',
        phone: '',
        email: '',
        address: '',
        taxNumber: '',
        logoUrl: '',
    });

    useEffect(() => {
        loadData();
    }, [user?.companyId]);

    const loadData = async () => {
        if (!user?.companyId) return;
        try {
            const res = await companiesAPI.getOne(user.companyId);
            if (res.data) {
                setCompanyData({
                    name: res.data.name || '',
                    phone: res.data.phone || '',
                    email: res.data.email || '',
                    address: res.data.address || '',
                    taxNumber: res.data.taxNumber || '',
                    logoUrl: res.data.logoUrl || '',
                });
            }
            if (isSuperAdmin) {
                const compsRes = await companiesAPI.getAll();
                setAllCompanies(compsRes.data || []);
            }
        } catch (error) {
            console.error('Settings load error:', error);
            toast.error('Ayarlar yüklenemedi.');
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setCompanyData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);

        const cleanedData = { ...companyData };
        Object.keys(cleanedData).forEach(key => {
            if (cleanedData[key] === '' && key !== 'name') {
                delete cleanedData[key];
            }
        });

        try {
            await companiesAPI.update(user.companyId, cleanedData);
            toast.success('Ayarlar başarıyla kaydedildi.');

            authAPI.getMe().then(res => {
                const userData = res.data;
                localStorage.setItem('user', JSON.stringify(userData));
            });

        } catch (error) {
            console.error('Settings save error:', error);
            const errorMsg = error.response?.data?.message;
            toast.error(Array.isArray(errorMsg) ? errorMsg[0] : 'Ayarlar kaydedilirken bir hata oluştu.');
        } finally {
            setLoading(false);
        }
    };

    const toggleCompanyModule = async (companyId, moduleId, checked) => {
        const company = allCompanies.find(c => c.id === companyId);
        if (!company) return;

        let currentModules = [];
        try {
            const raw = typeof company.activeModules === 'string' ? JSON.parse(company.activeModules) : (company.activeModules || []);
            currentModules = normalizeModules(raw);
        } catch (e) { }

        const newModules = applyModuleToggle(currentModules, moduleId, checked);

        try {
            await companiesAPI.update(companyId, { activeModules: JSON.stringify(newModules) });
            setAllCompanies(prev => prev.map(c => c.id === companyId ? { ...c, activeModules: JSON.stringify(newModules) } : c));
        } catch (err) {
            toast.error('Yetkiler güncellenirken hata oluştu.');
        }
    };

    const handleFileUpload = async (file) => {
        if (!file) return;

        if (!file.type.startsWith('image/')) {
            toast.error('Lütfen sadece resim dosyası yükleyin.');
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            toast.error('Görsel boyutu 5MB\'dan küçük olmalıdır.');
            return;
        }

        try {
            setUploading(true);
            const res = await uploadAPI.upload(file);
            const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:8001';
            const fullUrl = `${BACKEND_URL}${res.data.url}`;

            setCompanyData(prev => ({ ...prev, logoUrl: fullUrl }));
            toast.success('Görsel başarıyla yüklendi.');
        } catch (error) {
            console.error('File upload error:', error);
            toast.error('Görsel yüklenirken bir hata oluştu.');
        } finally {
            setUploading(false);
        }
    };

    const handleDragOver = (e) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const handleDragLeave = (e) => {
        e.preventDefault();
        setIsDragging(false);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setIsDragging(false);
        const file = e.dataTransfer.files[0];
        handleFileUpload(file);
    };

    return (
        <div className="space-y-6 max-w-5xl mx-auto" data-testid="settings-page">
            <div>
                <h1 className="font-heading text-2xl font-bold text-slate-800">
                    {isSuperAdmin ? 'Sistem Ayarları' : 'Şirket Ayarları'}
                </h1>
                <p className="text-slate-500 text-sm mt-1">
                    {isSuperAdmin ? 'Merkezi sistem ayarlarını ve otel modül yetkilendirmelerini yönetin.' : 'Firmanıza ait temel bilgileri ve görünüm ayarlarını yönetin.'}
                </p>
            </div>

            <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
                <TabsList className="mb-6 bg-slate-100 p-1 w-full sm:w-auto overflow-x-auto flex flex-nowrap justify-start">
                    <TabsTrigger value="general" className="gap-2 shrink-0">
                        <Building2 className="w-4 h-4" />
                        <span>Genel Bilgiler</span>
                    </TabsTrigger>
                    <TabsTrigger value="appearance" className="gap-2 shrink-0">
                        <ImageIcon className="w-4 h-4" />
                        <span>Görünüm</span>
                    </TabsTrigger>
                    {isSuperAdmin && (
                        <TabsTrigger value="modules" className="gap-2 shrink-0">
                            <ShieldCheck className="w-4 h-4" />
                            <span>Otel Modülleri</span>
                        </TabsTrigger>
                    )}
                    <TabsTrigger value="whatsapp" className="gap-2 shrink-0">
                        <MessageSquare className="w-4 h-4" />
                        <span>WhatsApp Ayarları</span>
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="general" className="mt-0 outline-none">
                    <Card className="border-0 shadow-sm ring-1 ring-slate-200/50">
                        <CardHeader className="pb-4 border-b border-slate-100">
                            <CardTitle className="text-lg">Firma Bilgileri</CardTitle>
                            <CardDescription>Faturalandırma ve resmi yazışmalarda kullanılacak ana şirket bilgileri.</CardDescription>
                        </CardHeader>
                        <CardContent className="pt-6">
                            <form onSubmit={handleSubmit} className="space-y-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <Label htmlFor="name">Şirket/Otel Adı <span className="text-red-500">*</span></Label>
                                        <Input id="name" name="name" value={companyData.name} onChange={handleChange} required className="h-11 bg-slate-50 focus:bg-white transition-colors" />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="email">Kurumsal E-posta</Label>
                                        <Input id="email" name="email" type="email" value={companyData.email} onChange={handleChange} className="h-11 bg-slate-50 focus:bg-white transition-colors" />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="phone">Telefon Numarası</Label>
                                        <Input id="phone" name="phone" type="tel" value={companyData.phone} onChange={handleChange} className="h-11 bg-slate-50 focus:bg-white transition-colors" />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="taxNumber">Vergi Numarası</Label>
                                        <Input id="taxNumber" name="taxNumber" value={companyData.taxNumber} onChange={handleChange} className="h-11 bg-slate-50 focus:bg-white transition-colors" />
                                    </div>
                                    <div className="space-y-2 md:col-span-2">
                                        <Label htmlFor="address">Açık Adres</Label>
                                        <Textarea id="address" name="address" rows={3} value={companyData.address} onChange={handleChange} className="resize-none bg-slate-50 focus:bg-white transition-colors" />
                                    </div>
                                </div>
                                <div className="flex justify-end pt-4 border-t border-slate-100">
                                    <Button type="submit" disabled={loading} className="bg-orwion-green hover:bg-orwion-green-hover h-11 px-8">
                                        {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                                        Değişiklikleri Kaydet
                                    </Button>
                                </div>
                            </form>
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="appearance" className="mt-0 outline-none">
                    <div className="space-y-6">
                        {/* Logo Card */}
                        <Card className="border-0 shadow-sm ring-1 ring-slate-200/50">
                            <CardHeader className="pb-4 border-b border-slate-100">
                                <CardTitle className="text-lg">Marka &amp; Logo</CardTitle>
                                <CardDescription>Müşteri portali ve tekliflerde gösterilecek şirket logonuz.</CardDescription>
                            </CardHeader>
                            <CardContent className="pt-6">
                                <form onSubmit={handleSubmit} className="space-y-6">
                                    <div className="space-y-4">
                                        <div className="flex flex-col md:flex-row items-start gap-8">
                                            <div className="space-y-3">
                                                <Label>Şirket Logosu</Label>
                                                <div
                                                    onDragOver={handleDragOver}
                                                    onDragLeave={handleDragLeave}
                                                    onDrop={handleDrop}
                                                    onClick={() => fileInputRef.current?.click()}
                                                    className={`
                                                        w-48 h-48 rounded-2xl border-2 border-dashed transition-all duration-200 cursor-pointer
                                                        flex flex-col items-center justify-center relative overflow-hidden group
                                                        ${isDragging ? 'border-orwion-green bg-orwion-green/5 scale-[1.02]' : 'border-slate-200 bg-slate-50 hover:border-orwion-green/50'}
                                                    `}
                                                >
                                                    {companyData.logoUrl ? (
                                                        <>
                                                            <img src={companyData.logoUrl} alt="Company Logo" className="w-full h-full object-contain p-4" crossOrigin="anonymous" />
                                                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                                                <div className="bg-white/20 backdrop-blur-md p-2 rounded-full border border-white/30">
                                                                    <Upload className="w-5 h-5 text-white" />
                                                                </div>
                                                            </div>
                                                        </>
                                                    ) : (
                                                        <div className="text-center p-4">
                                                            <div className={`p-3 rounded-full mb-3 mx-auto ${isDragging ? 'bg-orwion-green/20 text-orwion-green' : 'bg-slate-200 text-slate-400'}`}>
                                                                <Upload className="w-6 h-6" />
                                                            </div>
                                                            <p className="text-sm font-semibold text-slate-700">Logo Yükle</p>
                                                            <p className="text-[10px] text-slate-400 mt-1">Sürükle bırak veya tıkla</p>
                                                        </div>
                                                    )}
                                                    {uploading && (
                                                        <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex flex-col items-center justify-center">
                                                            <Loader2 className="w-8 h-8 text-orwion-green animate-spin" />
                                                            <span className="text-xs font-medium text-slate-600 mt-2">Yükleniyor...</span>
                                                        </div>
                                                    )}
                                                    <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={(e) => handleFileUpload(e.target.files[0])} />
                                                </div>
                                                {companyData.logoUrl && (
                                                    <Button variant="ghost" size="sm" type="button" onClick={() => setCompanyData(prev => ({ ...prev, logoUrl: '' }))} className="w-full text-xs text-rose-500 hover:text-rose-600 hover:bg-rose-50">
                                                        <XCircle className="w-3 h-3 mr-1" /> Logoyu Kaldır
                                                    </Button>
                                                )}
                                            </div>
                                            <div className="flex-1 max-w-md space-y-4">
                                                <div className="space-y-2">
                                                    <Label htmlFor="logoUrl">Alternatif Logo URL'si</Label>
                                                    <div className="relative group">
                                                        <Input id="logoUrl" name="logoUrl" placeholder="https://example.com/logo.png" value={companyData.logoUrl} onChange={handleChange} className="h-11 bg-slate-50 focus:bg-white transition-colors pr-10" />
                                                        <ImageIcon className="absolute right-3 top-3 w-5 h-5 text-slate-300 group-focus-within:text-orwion-green transition-colors" />
                                                    </div>
                                                    <p className="text-xs text-slate-500 leading-relaxed">Görseli direkt yükleyebilir veya dışarıdan barındırılan bir resim adresi (URL) yapıştırabilirsiniz.</p>
                                                </div>
                                                <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 flex items-start gap-3">
                                                    <div className="p-2 bg-indigo-50 rounded-lg shrink-0">
                                                        <Info className="w-4 h-4 text-indigo-500" />
                                                    </div>
                                                    <div className="text-[11px] text-slate-600 leading-normal italic">
                                                        "Yüklenen logo, teklif çıktılarında, müşteri portalında ve sistem bildirimlerinde firmanızı temsil etmek için kullanılacaktır."
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex justify-end pt-4 border-t border-slate-100">
                                        <Button type="submit" disabled={loading} className="bg-orwion-green hover:bg-orwion-green-hover h-11 px-8">
                                            {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                                            Logoyu Kaydet
                                        </Button>
                                    </div>
                                </form>
                            </CardContent>
                        </Card>

                        {/* Theme Picker Card */}
                        <Card className="border-0 shadow-sm ring-1 ring-slate-200/50">
                            <CardHeader className="pb-4 border-b border-slate-100">
                                <CardTitle className="text-lg">Arayüz Teması</CardTitle>
                                <CardDescription>Uygulamanın renk temasını seçin. Seçiminiz tarayıcıya kaydedilir.</CardDescription>
                            </CardHeader>
                            <CardContent className="pt-6">
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                    {[
                                        { value: 'light', label: 'Aydınlık', Icon: Sun, desc: 'Beyaz arka plan, koyu yazılar' },
                                        { value: 'dark', label: 'Karanlık', Icon: Moon, desc: 'Siyah arka plan, açık yazılar' },
                                        { value: 'system', label: 'Sistem', Icon: Monitor, desc: 'İşletim sistemi tercihi' },
                                    ].map(({ value, label, Icon, desc }) => (
                                        <button
                                            key={value}
                                            type="button"
                                            onClick={() => { setTheme(value); toast.success(`Tema ${label} olarak ayarlandı`); }}
                                            className={`p-4 rounded-xl border-2 transition-all text-left group ${theme === value
                                                ? 'border-orwion-green bg-orwion-green/5 shadow-sm'
                                                : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                                                }`}
                                        >
                                            <div className={`p-2 rounded-lg w-fit mb-3 ${theme === value ? 'bg-orwion-green text-white' : 'bg-slate-100 text-slate-500'}`}>
                                                <Icon className="w-5 h-5" />
                                            </div>
                                            <p className={`font-semibold text-sm ${theme === value ? 'text-orwion-green' : 'text-slate-700'}`}>{label}</p>
                                            <p className="text-xs text-slate-500 mt-0.5">{desc}</p>
                                        </button>
                                    ))}
                                </div>
                            </CardContent>
                        </Card>

                        {/* Notification Sound Card */}
                        <Card className="border-0 shadow-sm ring-1 ring-slate-200/50">
                            <CardHeader className="pb-4 border-b border-slate-100">
                                <CardTitle className="text-lg">Bildirim Sesleri</CardTitle>
                                <CardDescription>Yeni bildirim geldiğinde sesli uyarı çalsın mı?</CardDescription>
                            </CardHeader>
                            <CardContent className="pt-6">
                                <div className="flex items-center justify-between p-4 rounded-xl border-2 border-slate-200 hover:border-slate-300 transition-all">
                                    <div className="flex items-center gap-3">
                                        <div className={`p-2 rounded-lg ${soundEnabled ? 'bg-orwion-green text-white' : 'bg-slate-100 text-slate-400'}`}>
                                            {soundEnabled ? <Bell className="w-5 h-5" /> : <BellOff className="w-5 h-5" />}
                                        </div>
                                        <div>
                                            <p className="font-semibold text-sm text-slate-700">
                                                {soundEnabled ? 'Ses Açık' : 'Ses Kapalı'}
                                            </p>
                                            <p className="text-xs text-slate-500">Bildirim geldiğinde kısa bir ses çalar</p>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            const next = !soundEnabled;
                                            setSoundEnabled(next);
                                            localStorage.setItem('notificationSoundEnabled', String(next));
                                            toast.success(next ? 'Bildirim sesi açıldı' : 'Bildirim sesi kapatıldı');
                                        }}
                                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${soundEnabled ? 'bg-orwion-green' : 'bg-slate-200'}`}
                                    >
                                        <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform ${soundEnabled ? 'translate-x-6' : 'translate-x-1'}`} />
                                    </button>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </TabsContent>

                {isSuperAdmin && (
                    <TabsContent value="modules" className="mt-0 outline-none">
                        <div className="space-y-6">
                            {/* Yeni Otel Ekle Button */}
                            <div className="flex justify-end">
                                <Button
                                    onClick={() => window.location.href = '/companies/new'}
                                    className="bg-orwion-green hover:bg-orwion-green/90 gap-2 h-10"
                                >
                                    <Plus className="w-4 h-4" /> Yeni Otel Ekle
                                </Button>
                            </div>
                            {allCompanies.length === 0 ? (
                                <Card className="border-0 shadow-sm ring-1 ring-slate-200/50">
                                    <CardContent className="py-12 text-center text-slate-500">
                                        <Building2 className="w-10 h-10 mx-auto mb-3 text-slate-300" />
                                        <p className="font-medium">Şirket bulunamadı veya yükleniyor...</p>
                                    </CardContent>
                                </Card>
                            ) : (
                                allCompanies.map(company => {
                                    let activeList = [];
                                    try {
                                        const raw = typeof company.activeModules === 'string' ? JSON.parse(company.activeModules) : (company.activeModules || []);
                                        activeList = normalizeModules(raw);
                                    } catch (e) { }

                                    return (
                                        <Accordion key={company.id} type="single" collapsible>
                                            <AccordionItem value={company.id} className="border-0 shadow-sm ring-1 ring-slate-200/50 rounded-lg overflow-hidden">
                                                <AccordionTrigger className="hover:no-underline px-5 py-4 bg-white hover:bg-slate-50/50 transition-colors [&[data-state=open]]:border-b [&[data-state=open]]:border-slate-100">
                                                    <div className="flex items-center gap-3 flex-1">
                                                        <div className="p-2 bg-indigo-50 rounded-lg">
                                                            <Building2 className="w-5 h-5 text-indigo-500" />
                                                        </div>
                                                        <div className="text-left">
                                                            <p className="text-sm font-semibold text-slate-800">{company.name}</p>
                                                            <p className="text-[11px] text-slate-400 mt-0.5">ID: {company.id.substring(0, 8)}...</p>
                                                        </div>
                                                        <Badge variant="outline" className="ml-auto mr-2 text-[10px] text-slate-500 bg-slate-50">
                                                            {activeList.length} modül aktif
                                                        </Badge>
                                                    </div>
                                                </AccordionTrigger>
                                                <AccordionContent className="px-5 pt-4 pb-5">
                                                    <CompanyModuleToggles
                                                        activeModules={activeList}
                                                        onToggle={(moduleId, checked) => toggleCompanyModule(company.id, moduleId, checked)}
                                                    />
                                                </AccordionContent>
                                            </AccordionItem>
                                        </Accordion>
                                    );
                                })
                            )}
                        </div>
                    </TabsContent>
                )}

                <TabsContent value="whatsapp" className="mt-0 outline-none">
                    <WhatsappSettings />
                </TabsContent>
            </Tabs>
        </div>
    );
}
