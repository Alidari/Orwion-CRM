import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { companiesAPI, uploadAPI } from '../lib/api';
import { AVAILABLE_MODULES, CompanyModuleToggles } from './Settings';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Badge } from '../components/ui/badge';
import {
    ArrowLeft,
    ArrowRight,
    Building2,
    Check,
    CheckCircle2,
    ChevronRight,
    Coffee,
    Hotel,
    Image as ImageIcon,
    Laptop,
    Loader2,
    Music,
    Plus,
    Save,
    Sparkles,
    Trash2,
    Upload,
    Utensils,
    Waves,
    Wine,
    Wrench,
    Umbrella,
    Building,
    X,
    XCircle,
    Star,
    Monitor,
    Server,
    ShieldCheck,
    Package,
} from 'lucide-react';

// ────── Icon Picker ──────
const ICON_OPTIONS = [
    { name: 'Hotel', comp: Hotel },
    { name: 'Building', comp: Building },
    { name: 'Coffee', comp: Coffee },
    { name: 'Utensils', comp: Utensils },
    { name: 'Wine', comp: Wine },
    { name: 'Wrench', comp: Wrench },
    { name: 'Sparkles', comp: Sparkles },
    { name: 'Laptop', comp: Laptop },
    { name: 'Star', comp: Star },
    { name: 'Waves', comp: Waves },
    { name: 'Umbrella', comp: Umbrella },
    { name: 'Music', comp: Music },
    { name: 'Server', comp: Server },
    { name: 'Monitor', comp: Monitor },
    { name: 'Package', comp: Package },
];

const ICON_MAP = {};
ICON_OPTIONS.forEach(opt => { ICON_MAP[opt.name] = opt.comp; });
const resolveIcon = (name) => ICON_MAP[name] || Building;

const COLOR_OPTIONS = [
    'bg-green-500', 'bg-blue-500', 'bg-orange-500', 'bg-purple-500',
    'bg-red-500', 'bg-indigo-500', 'bg-slate-600', 'bg-teal-500',
    'bg-pink-500', 'bg-yellow-500',
];

// ────── Default initial data ──────
const DEFAULT_DEPARTMENTS = [
    { name: 'Ön Büro', icon: 'Hotel', color: 'bg-green-500', enabled: true },
    { name: 'F&B', icon: 'Utensils', color: 'bg-orange-500', enabled: true },
    { name: 'Teknik Servis', icon: 'Wrench', color: 'bg-blue-500', enabled: true },
    { name: 'Housekeeping', icon: 'Sparkles', color: 'bg-purple-500', enabled: true },
    { name: 'Bilgi İşlem', icon: 'Laptop', color: 'bg-slate-600', enabled: true },
];

const DEFAULT_BARS = [
    { name: 'Lobby Bar', icon: 'Coffee', enabled: true },
    { name: 'Servis Bar', icon: 'Utensils', enabled: true },
    { name: 'Vitamin Bar', icon: 'Wine', enabled: true },
    { name: 'Havuz Bar', icon: 'Waves', enabled: true },
    { name: 'Plaj Bar', icon: 'Umbrella', enabled: true },
    { name: 'Amfi Bar', icon: 'Music', enabled: true },
    { name: 'Teras Bar', icon: 'Building', enabled: true },
];

const DEFAULT_MODULES = [
    'dashboard', 'assets', 'tickets', 'proposals', 'crm', 'crm-guests',
    'crm-conversations', 'crm-requests', 'inventory', 'surveys',
    'service-forms', 'menu', 'bar-stock', 'guest-services', 'guestrelation',
    'guestrelation-reservations', 'guestrelation-reviews', 'management',
    'it-consulting',
];

const STEPS = [
    { id: 'info', label: 'Temel Bilgiler', icon: Building2 },
    { id: 'logo', label: 'Logo', icon: ImageIcon },
    { id: 'modules', label: 'Modüller', icon: ShieldCheck },
    { id: 'departments', label: 'Departmanlar', icon: Building },
    { id: 'bars', label: 'Bar Noktaları', icon: Coffee },
    { id: 'review', label: 'Özet & Oluştur', icon: CheckCircle2 },
];

export default function CompanyWizard() {
    const navigate = useNavigate();
    const fileInputRef = useRef(null);

    const [currentStep, setCurrentStep] = useState(0);
    const [creating, setCreating] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [isDragging, setIsDragging] = useState(false);

    // ─── Step 1: Basic Info ───
    const [info, setInfo] = useState({
        name: '', email: '', phone: '', address: '', taxNumber: '', contactPerson: '',
    });

    // ─── Step 2: Logo ───
    const [logoUrl, setLogoUrl] = useState('');

    // ─── Step 3: Modules ───
    const [activeModules, setActiveModules] = useState([...DEFAULT_MODULES]);

    // ─── Step 4: Departments ───
    const [departments, setDepartments] = useState(DEFAULT_DEPARTMENTS.map(d => ({ ...d })));
    const [newDeptName, setNewDeptName] = useState('');
    const [newDeptIcon, setNewDeptIcon] = useState('Hotel');
    const [newDeptColor, setNewDeptColor] = useState('bg-blue-500');

    // ─── Step 5: Bars ───
    const [bars, setBars] = useState(DEFAULT_BARS.map(b => ({ ...b })));
    const [newBarName, setNewBarName] = useState('');
    const [newBarIcon, setNewBarIcon] = useState('Coffee');

    // ─── Navigation ───
    const canGoNext = () => {
        if (currentStep === 0) return info.name.trim().length > 0;
        return true;
    };

    const goNext = () => {
        if (currentStep < STEPS.length - 1) setCurrentStep(s => s + 1);
    };

    const goBack = () => {
        if (currentStep > 0) setCurrentStep(s => s - 1);
    };

    // ─── File Upload ───
    const handleFileUpload = async (file) => {
        if (!file) return;
        if (!file.type.startsWith('image/')) { toast.error('Sadece resim dosyası yükleyebilirsiniz.'); return; }
        if (file.size > 5 * 1024 * 1024) { toast.error('Görsel 5MB\'dan küçük olmalıdır.'); return; }
        try {
            setUploading(true);
            const res = await uploadAPI.upload(file);
            const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:8001';
            setLogoUrl(`${BACKEND_URL}${res.data.url}`);
            toast.success('Logo yüklendi.');
        } catch { toast.error('Logo yüklenemedi.'); }
        finally { setUploading(false); }
    };

    // ─── Module Toggle ───
    const handleModuleToggle = (moduleId, checked) => {
        setActiveModules(prev => checked ? [...prev, moduleId] : prev.filter(id => id !== moduleId));
    };

    // ─── Department Management ───
    const toggleDept = (index) => {
        setDepartments(prev => prev.map((d, i) => i === index ? { ...d, enabled: !d.enabled } : d));
    };

    const removeDept = (index) => {
        setDepartments(prev => prev.filter((_, i) => i !== index));
    };

    const addDept = () => {
        if (!newDeptName.trim()) return;
        if (departments.some(d => d.name.toLowerCase() === newDeptName.trim().toLowerCase())) {
            toast.error('Bu departman zaten mevcut.'); return;
        }
        setDepartments(prev => [...prev, { name: newDeptName.trim(), icon: newDeptIcon, color: newDeptColor, enabled: true }]);
        setNewDeptName('');
    };

    // ─── Bar Management ───
    const toggleBar = (index) => {
        setBars(prev => prev.map((b, i) => i === index ? { ...b, enabled: !b.enabled } : b));
    };

    const removeBar = (index) => {
        setBars(prev => prev.filter((_, i) => i !== index));
    };

    const addBar = () => {
        if (!newBarName.trim()) return;
        if (bars.some(b => b.name.toLowerCase() === newBarName.trim().toLowerCase())) {
            toast.error('Bu bar zaten mevcut.'); return;
        }
        setBars(prev => [...prev, { name: newBarName.trim(), icon: newBarIcon, enabled: true }]);
        setNewBarName('');
    };

    // ─── Create Company ───
    const handleCreate = async () => {
        setCreating(true);
        try {
            const payload = {
                name: info.name.trim(),
                email: info.email.trim() || undefined,
                phone: info.phone.trim() || undefined,
                address: info.address.trim() || undefined,
                taxNumber: info.taxNumber.trim() || undefined,
                contactPerson: info.contactPerson.trim() || undefined,
                logoUrl: logoUrl || undefined,
                activeModules: JSON.stringify(activeModules),
                departments: departments.filter(d => d.enabled).map(d => ({
                    name: d.name, icon: d.icon, color: d.color,
                })),
                bars: bars.filter(b => b.enabled).map(b => ({
                    name: b.name, icon: b.icon,
                })),
            };
            await companiesAPI.create(payload);
            toast.success(`"${info.name}" oteli başarıyla oluşturuldu!`);
            navigate('/settings?tab=modules');
        } catch (err) {
            toast.error(err.response?.data?.message || 'Otel oluşturulamadı.');
        } finally {
            setCreating(false);
        }
    };

    // ─── Render ───
    return (
        <div className="space-y-6 max-w-3xl mx-auto pb-12">
            {/* Header */}
            <div className="flex items-center gap-4">
                <Button variant="ghost" size="icon" onClick={() => navigate('/settings?tab=modules')}>
                    <ArrowLeft className="w-5 h-5" />
                </Button>
                <div>
                    <h1 className="text-2xl font-heading font-bold text-slate-800">Yeni Otel Oluştur</h1>
                    <p className="text-slate-500 text-sm mt-0.5">Adım adım otel kurulumunu tamamlayın</p>
                </div>
            </div>

            {/* Stepper */}
            <div className="flex items-center gap-1 overflow-x-auto pb-2">
                {STEPS.map((step, i) => {
                    const StepIcon = step.icon;
                    const isActive = i === currentStep;
                    const isCompleted = i < currentStep;
                    return (
                        <React.Fragment key={step.id}>
                            <button
                                onClick={() => i <= currentStep && setCurrentStep(i)}
                                disabled={i > currentStep}
                                className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium transition-all shrink-0
                                    ${isActive ? 'bg-orwion-green text-white shadow-md shadow-orwion-green/20' :
                                    isCompleted ? 'bg-green-50 text-green-700 hover:bg-green-100' :
                                    'bg-slate-100 text-slate-400 cursor-not-allowed'}`}
                            >
                                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold
                                    ${isActive ? 'bg-white/20' : isCompleted ? 'bg-green-200' : 'bg-slate-200'}`}>
                                    {isCompleted ? <Check className="w-3.5 h-3.5" /> : i + 1}
                                </div>
                                <span className="hidden sm:inline">{step.label}</span>
                            </button>
                            {i < STEPS.length - 1 && (
                                <ChevronRight className={`w-4 h-4 shrink-0 ${i < currentStep ? 'text-green-400' : 'text-slate-300'}`} />
                            )}
                        </React.Fragment>
                    );
                })}
            </div>

            {/* Step Content */}
            <Card className="border-0 shadow-lg ring-1 ring-slate-200/50 overflow-hidden">
                <div className="h-1 bg-gradient-to-r from-orwion-green/80 to-orwion-green/20" 
                     style={{ width: `${((currentStep + 1) / STEPS.length) * 100}%`, transition: 'width 0.4s ease' }} />

                {/* ──── STEP 1: Basic Info ──── */}
                {currentStep === 0 && (
                    <>
                        <CardHeader className="pb-4 border-b border-slate-100">
                            <CardTitle className="text-lg flex items-center gap-2">
                                <Building2 className="w-5 h-5 text-orwion-green" /> Temel Bilgiler
                            </CardTitle>
                            <CardDescription>Otelin adı, iletişim ve fatura bilgilerini girin.</CardDescription>
                        </CardHeader>
                        <CardContent className="pt-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                <div className="space-y-2">
                                    <Label>Otel / Şirket Adı <span className="text-red-500">*</span></Label>
                                    <Input value={info.name} onChange={e => setInfo(p => ({ ...p, name: e.target.value }))}
                                        placeholder="Grand Hotel" className="h-11 bg-slate-50 focus:bg-white" data-testid="wizard-name" />
                                </div>
                                <div className="space-y-2">
                                    <Label>Kurumsal E-posta</Label>
                                    <Input type="email" value={info.email} onChange={e => setInfo(p => ({ ...p, email: e.target.value }))}
                                        placeholder="info@hotel.com" className="h-11 bg-slate-50 focus:bg-white" />
                                </div>
                                <div className="space-y-2">
                                    <Label>Telefon</Label>
                                    <Input type="tel" value={info.phone} onChange={e => setInfo(p => ({ ...p, phone: e.target.value }))}
                                        placeholder="+90 242 xxx xx xx" className="h-11 bg-slate-50 focus:bg-white" />
                                </div>
                                <div className="space-y-2">
                                    <Label>Vergi Numarası</Label>
                                    <Input value={info.taxNumber} onChange={e => setInfo(p => ({ ...p, taxNumber: e.target.value }))}
                                        placeholder="1234567890" className="h-11 bg-slate-50 focus:bg-white" />
                                </div>
                                <div className="space-y-2">
                                    <Label>Yetkili Kişi</Label>
                                    <Input value={info.contactPerson} onChange={e => setInfo(p => ({ ...p, contactPerson: e.target.value }))}
                                        placeholder="Ahmet Yılmaz" className="h-11 bg-slate-50 focus:bg-white" />
                                </div>
                                <div className="space-y-2 md:col-span-2">
                                    <Label>Adres</Label>
                                    <Textarea value={info.address} onChange={e => setInfo(p => ({ ...p, address: e.target.value }))}
                                        placeholder="Lara Cd. No:1, Antalya" rows={2} className="resize-none bg-slate-50 focus:bg-white" />
                                </div>
                            </div>
                        </CardContent>
                    </>
                )}

                {/* ──── STEP 2: Logo ──── */}
                {currentStep === 1 && (
                    <>
                        <CardHeader className="pb-4 border-b border-slate-100">
                            <CardTitle className="text-lg flex items-center gap-2">
                                <ImageIcon className="w-5 h-5 text-orwion-green" /> Logo Yükleme
                            </CardTitle>
                            <CardDescription>Otelin logosunu yükleyin veya daha sonra ekleyin.</CardDescription>
                        </CardHeader>
                        <CardContent className="pt-6">
                            <div className="flex flex-col items-center gap-6">
                                <div
                                    onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
                                    onDragLeave={e => { e.preventDefault(); setIsDragging(false); }}
                                    onDrop={e => { e.preventDefault(); setIsDragging(false); handleFileUpload(e.dataTransfer.files[0]); }}
                                    onClick={() => fileInputRef.current?.click()}
                                    className={`w-56 h-56 rounded-2xl border-2 border-dashed transition-all cursor-pointer flex flex-col items-center justify-center relative overflow-hidden group
                                        ${isDragging ? 'border-orwion-green bg-orwion-green/5 scale-[1.02]' : 'border-slate-200 bg-slate-50 hover:border-orwion-green/50'}`}
                                >
                                    {logoUrl ? (
                                        <>
                                            <img src={logoUrl} alt="Logo" className="w-full h-full object-contain p-6" crossOrigin="anonymous" />
                                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                                <div className="bg-white/20 backdrop-blur-md p-3 rounded-full border border-white/30">
                                                    <Upload className="w-6 h-6 text-white" />
                                                </div>
                                            </div>
                                        </>
                                    ) : (
                                        <div className="text-center p-4">
                                            <div className={`p-4 rounded-full mb-3 mx-auto ${isDragging ? 'bg-orwion-green/20 text-orwion-green' : 'bg-slate-200 text-slate-400'}`}>
                                                <Upload className="w-8 h-8" />
                                            </div>
                                            <p className="text-sm font-semibold text-slate-700">Logo Yükle</p>
                                            <p className="text-xs text-slate-400 mt-1">Sürükle bırak veya tıkla</p>
                                        </div>
                                    )}
                                    {uploading && (
                                        <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex flex-col items-center justify-center">
                                            <Loader2 className="w-8 h-8 text-orwion-green animate-spin" />
                                            <span className="text-xs font-medium text-slate-600 mt-2">Yükleniyor...</span>
                                        </div>
                                    )}
                                    <input type="file" ref={fileInputRef} className="hidden" accept="image/*"
                                        onChange={e => handleFileUpload(e.target.files[0])} />
                                </div>
                                {logoUrl && (
                                    <Button variant="ghost" size="sm" onClick={() => setLogoUrl('')} className="text-rose-500 hover:text-rose-600 hover:bg-rose-50">
                                        <XCircle className="w-4 h-4 mr-1" /> Logoyu Kaldır
                                    </Button>
                                )}
                                <p className="text-xs text-slate-400 text-center max-w-xs">Bu adımı atlayabilirsiniz. Logo daha sonra Ayarlar sayfasından da yüklenebilir.</p>
                            </div>
                        </CardContent>
                    </>
                )}

                {/* ──── STEP 3: Modules ──── */}
                {currentStep === 2 && (
                    <>
                        <CardHeader className="pb-4 border-b border-slate-100">
                            <CardTitle className="text-lg flex items-center gap-2">
                                <ShieldCheck className="w-5 h-5 text-orwion-green" /> Aktif Modüller
                            </CardTitle>
                            <CardDescription>Otelde açık olacak modülleri belirleyin. Daha sonra değiştirilebilir.</CardDescription>
                        </CardHeader>
                        <CardContent className="pt-6">
                            <CompanyModuleToggles
                                activeModules={activeModules}
                                onToggle={handleModuleToggle}
                            />
                        </CardContent>
                    </>
                )}

                {/* ──── STEP 4: Departments ──── */}
                {currentStep === 3 && (
                    <>
                        <CardHeader className="pb-4 border-b border-slate-100">
                            <CardTitle className="text-lg flex items-center gap-2">
                                <Building className="w-5 h-5 text-orwion-green" /> Departmanlar
                            </CardTitle>
                            <CardDescription>Otelin departmanlarını seçin ve özelleştirin.</CardDescription>
                        </CardHeader>
                        <CardContent className="pt-6 space-y-4">
                            {/* Existing departments */}
                            <div className="space-y-2">
                                {departments.map((dept, i) => {
                                    const IconComp = resolveIcon(dept.icon);
                                    return (
                                        <div key={i} className={`flex items-center gap-3 p-3 rounded-xl border transition-all
                                            ${dept.enabled ? 'border-slate-200 bg-white' : 'border-transparent bg-slate-50 opacity-60'}`}>
                                            <div className={`p-2 rounded-lg text-white ${dept.color || 'bg-blue-500'}`}>
                                                <IconComp className="w-4 h-4" />
                                            </div>
                                            <span className={`flex-1 text-sm font-medium ${dept.enabled ? 'text-slate-700' : 'text-slate-400'}`}>
                                                {dept.name}
                                            </span>
                                            <button type="button" onClick={() => toggleDept(i)}
                                                className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors
                                                    ${dept.enabled ? 'bg-orwion-green' : 'bg-slate-200'}`}>
                                                <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm transition-transform
                                                    ${dept.enabled ? 'translate-x-[18px]' : 'translate-x-[3px]'}`} />
                                            </button>
                                            <button type="button" onClick={() => removeDept(i)}
                                                className="text-slate-300 hover:text-red-500 transition-colors p-1">
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Add new department */}
                            <div className="border-2 border-dashed border-slate-200 rounded-xl p-4 space-y-3">
                                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Yeni Departman Ekle</p>
                                <div className="flex gap-2">
                                    <Input className="flex-1 h-9" placeholder="Departman adı" value={newDeptName}
                                        onChange={e => setNewDeptName(e.target.value)}
                                        onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addDept())} />
                                    <Button type="button" size="sm" onClick={addDept} className="bg-orwion-green hover:bg-orwion-green/90 h-9 px-3">
                                        <Plus className="w-4 h-4" />
                                    </Button>
                                </div>
                                <div>
                                    <p className="text-[11px] text-slate-400 mb-1.5">İkon:</p>
                                    <div className="flex flex-wrap gap-1.5">
                                        {ICON_OPTIONS.slice(0, 10).map(opt => {
                                            const I = opt.comp;
                                            return (
                                                <button key={opt.name} type="button" onClick={() => setNewDeptIcon(opt.name)}
                                                    className={`p-1.5 rounded-lg border transition-all
                                                        ${newDeptIcon === opt.name ? 'border-orwion-green bg-orwion-green/10 ring-1 ring-orwion-green' : 'border-slate-200 hover:border-slate-300'}`}>
                                                    <I className="w-4 h-4" />
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                                <div>
                                    <p className="text-[11px] text-slate-400 mb-1.5">Renk:</p>
                                    <div className="flex flex-wrap gap-1.5">
                                        {COLOR_OPTIONS.map(c => (
                                            <button key={c} type="button" onClick={() => setNewDeptColor(c)}
                                                className={`w-6 h-6 rounded-full ${c} transition-all
                                                    ${newDeptColor === c ? 'ring-2 ring-offset-1 ring-slate-400 scale-110' : 'hover:scale-110'}`} />
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </CardContent>
                    </>
                )}

                {/* ──── STEP 5: Bars ──── */}
                {currentStep === 4 && (
                    <>
                        <CardHeader className="pb-4 border-b border-slate-100">
                            <CardTitle className="text-lg flex items-center gap-2">
                                <Coffee className="w-5 h-5 text-orwion-green" /> Bar Stok Noktaları
                            </CardTitle>
                            <CardDescription>Oteldeki bar noktalarını belirleyin.</CardDescription>
                        </CardHeader>
                        <CardContent className="pt-6 space-y-4">
                            {/* Existing bars */}
                            <div className="space-y-2">
                                {bars.map((bar, i) => {
                                    const IconComp = resolveIcon(bar.icon);
                                    return (
                                        <div key={i} className={`flex items-center gap-3 p-3 rounded-xl border transition-all
                                            ${bar.enabled ? 'border-slate-200 bg-white' : 'border-transparent bg-slate-50 opacity-60'}`}>
                                            <div className="p-2 rounded-lg bg-amber-500 text-white">
                                                <IconComp className="w-4 h-4" />
                                            </div>
                                            <span className={`flex-1 text-sm font-medium ${bar.enabled ? 'text-slate-700' : 'text-slate-400'}`}>
                                                {bar.name}
                                            </span>
                                            <button type="button" onClick={() => toggleBar(i)}
                                                className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors
                                                    ${bar.enabled ? 'bg-orwion-green' : 'bg-slate-200'}`}>
                                                <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm transition-transform
                                                    ${bar.enabled ? 'translate-x-[18px]' : 'translate-x-[3px]'}`} />
                                            </button>
                                            <button type="button" onClick={() => removeBar(i)}
                                                className="text-slate-300 hover:text-red-500 transition-colors p-1">
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Add new bar */}
                            <div className="border-2 border-dashed border-slate-200 rounded-xl p-4 space-y-3">
                                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Yeni Bar Ekle</p>
                                <div className="flex gap-2">
                                    <Input className="flex-1 h-9" placeholder="Bar adı" value={newBarName}
                                        onChange={e => setNewBarName(e.target.value)}
                                        onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addBar())} />
                                    <Button type="button" size="sm" onClick={addBar} className="bg-orwion-green hover:bg-orwion-green/90 h-9 px-3">
                                        <Plus className="w-4 h-4" />
                                    </Button>
                                </div>
                                <div>
                                    <p className="text-[11px] text-slate-400 mb-1.5">İkon:</p>
                                    <div className="flex flex-wrap gap-1.5">
                                        {ICON_OPTIONS.slice(0, 10).map(opt => {
                                            const I = opt.comp;
                                            return (
                                                <button key={opt.name} type="button" onClick={() => setNewBarIcon(opt.name)}
                                                    className={`p-1.5 rounded-lg border transition-all
                                                        ${newBarIcon === opt.name ? 'border-orwion-green bg-orwion-green/10 ring-1 ring-orwion-green' : 'border-slate-200 hover:border-slate-300'}`}>
                                                    <I className="w-4 h-4" />
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        </CardContent>
                    </>
                )}

                {/* ──── STEP 6: Review ──── */}
                {currentStep === 5 && (
                    <>
                        <CardHeader className="pb-4 border-b border-slate-100">
                            <CardTitle className="text-lg flex items-center gap-2">
                                <CheckCircle2 className="w-5 h-5 text-orwion-green" /> Özet & Oluştur
                            </CardTitle>
                            <CardDescription>Tüm bilgileri gözden geçirin ve oteli oluşturun.</CardDescription>
                        </CardHeader>
                        <CardContent className="pt-6 space-y-5">
                            {/* Info Summary */}
                            <div className="space-y-2">
                                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Temel Bilgiler</h4>
                                <div className="bg-slate-50 rounded-xl p-4 grid grid-cols-2 gap-3 text-sm">
                                    <div><span className="text-slate-400">Ad:</span> <span className="font-semibold text-slate-800">{info.name}</span></div>
                                    {info.email && <div><span className="text-slate-400">E-posta:</span> <span className="text-slate-700">{info.email}</span></div>}
                                    {info.phone && <div><span className="text-slate-400">Telefon:</span> <span className="text-slate-700">{info.phone}</span></div>}
                                    {info.taxNumber && <div><span className="text-slate-400">VKN:</span> <span className="text-slate-700">{info.taxNumber}</span></div>}
                                    {info.contactPerson && <div><span className="text-slate-400">Yetkili:</span> <span className="text-slate-700">{info.contactPerson}</span></div>}
                                    {info.address && <div className="col-span-2"><span className="text-slate-400">Adres:</span> <span className="text-slate-700">{info.address}</span></div>}
                                </div>
                            </div>

                            {/* Logo */}
                            {logoUrl && (
                                <div className="space-y-2">
                                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Logo</h4>
                                    <div className="bg-slate-50 rounded-xl p-4 flex items-center gap-4">
                                        <img src={logoUrl} alt="Logo" className="w-16 h-16 object-contain rounded-lg bg-white p-2 border" crossOrigin="anonymous" />
                                        <Check className="w-5 h-5 text-green-500" />
                                        <span className="text-sm text-slate-600">Logo yüklendi</span>
                                    </div>
                                </div>
                            )}

                            {/* Modules */}
                            <div className="space-y-2">
                                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Aktif Modüller</h4>
                                <div className="bg-slate-50 rounded-xl p-4">
                                    <div className="flex flex-wrap gap-1.5">
                                        {activeModules.map(m => (
                                            <Badge key={m} variant="outline" className="text-[11px] bg-green-50 text-green-700 border-green-200">
                                                <Check className="w-3 h-3 mr-1" /> {m}
                                            </Badge>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {/* Departments */}
                            <div className="space-y-2">
                                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                                    Departmanlar ({departments.filter(d => d.enabled).length})
                                </h4>
                                <div className="bg-slate-50 rounded-xl p-4 flex flex-wrap gap-2">
                                    {departments.filter(d => d.enabled).map((d, i) => {
                                        const I = resolveIcon(d.icon);
                                        return (
                                            <Badge key={i} className={`${d.color || 'bg-blue-500'} text-white gap-1.5 py-1`}>
                                                <I className="w-3.5 h-3.5" /> {d.name}
                                            </Badge>
                                        );
                                    })}
                                    {departments.filter(d => d.enabled).length === 0 && (
                                        <span className="text-sm text-slate-400 italic">Departman seçilmedi (default kullanılacak)</span>
                                    )}
                                </div>
                            </div>

                            {/* Bars */}
                            <div className="space-y-2">
                                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                                    Bar Noktaları ({bars.filter(b => b.enabled).length})
                                </h4>
                                <div className="bg-slate-50 rounded-xl p-4 flex flex-wrap gap-2">
                                    {bars.filter(b => b.enabled).map((b, i) => {
                                        const I = resolveIcon(b.icon);
                                        return (
                                            <Badge key={i} className="bg-amber-500 text-white gap-1.5 py-1">
                                                <I className="w-3.5 h-3.5" /> {b.name}
                                            </Badge>
                                        );
                                    })}
                                    {bars.filter(b => b.enabled).length === 0 && (
                                        <span className="text-sm text-slate-400 italic">Bar seçilmedi (default kullanılacak)</span>
                                    )}
                                </div>
                            </div>
                        </CardContent>
                    </>
                )}
            </Card>

            {/* Navigation Buttons */}
            <div className="flex items-center justify-between">
                <Button variant="outline" onClick={goBack} disabled={currentStep === 0}
                    className="h-11 px-6 gap-2">
                    <ArrowLeft className="w-4 h-4" /> Geri
                </Button>

                {currentStep < STEPS.length - 1 ? (
                    <Button onClick={goNext} disabled={!canGoNext()}
                        className="bg-orwion-green hover:bg-orwion-green/90 h-11 px-8 gap-2">
                        İleri <ArrowRight className="w-4 h-4" />
                    </Button>
                ) : (
                    <Button onClick={handleCreate} disabled={creating}
                        className="bg-orwion-green hover:bg-orwion-green/90 h-11 px-8 gap-2 shadow-md shadow-orwion-green/20">
                        {creating ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
                        Oteli Oluştur
                    </Button>
                )}
            </div>
        </div>
    );
}
