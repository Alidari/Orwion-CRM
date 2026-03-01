import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Button } from '../components/ui/button';
import { Textarea } from '../components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { toast } from 'sonner';
import { Loader2, Save, Building2, Image as ImageIcon, ShieldCheck } from 'lucide-react';
import { companiesAPI, authAPI } from '../lib/api';

const AVAILABLE_MODULES = [
    { id: 'tickets', label: 'Servis Talepleri' },
    { id: 'assets', label: 'Varlık Yönetimi' },
    { id: 'proposals', label: 'Teklifler' },
    { id: 'crm', label: 'CRM' },
    { id: 'inventory', label: 'Envanter' },
    { id: 'surveys', label: 'Anketler' },
    { id: 'service-forms', label: 'Servis Formları' },
    { id: 'menu', label: 'Menü' },
    { id: 'bar-stock', label: 'Bar Stok' },
    { id: 'guestrelation', label: 'Guest Relation' },
    { id: 'management', label: 'Yönetim' },
    { id: 'it-consulting', label: 'IT Danışmanlık' }
];

export default function Settings() {
    const { user, setCompanyContext, isSuperAdmin } = useAuth();
    const [loading, setLoading] = useState(false);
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
        try {
            await companiesAPI.update(user.companyId, companyData);
            toast.success('Ayarlar başarıyla kaydedildi.');

            // Re-fetch user to reflect changes if needed
            authAPI.getMe().then(res => {
                const userData = res.data;
                localStorage.setItem('user', JSON.stringify(userData));
            });

        } catch (error) {
            console.error('Settings save error:', error);
            toast.error('Ayarlar kaydedilirken bir hata oluştu.');
        } finally {
            setLoading(false);
        }
    };

    const toggleCompanyModule = async (companyId, moduleId, checked) => {
        const company = allCompanies.find(c => c.id === companyId);
        if (!company) return;

        let currentModules = [];
        try {
            currentModules = typeof company.activeModules === 'string' ? JSON.parse(company.activeModules) : (company.activeModules || []);
        } catch (e) { }

        const newModules = checked ? [...currentModules, moduleId] : currentModules.filter(id => id !== moduleId);

        try {
            await companiesAPI.update(companyId, { activeModules: JSON.stringify(newModules) });
            setAllCompanies(prev => prev.map(c => c.id === companyId ? { ...c, activeModules: JSON.stringify(newModules) } : c));
            toast.success(`${company.name} yetkileri güncellendi.`);
        } catch (err) {
            toast.error('Yetkiler güncellenirken hata oluştu.');
        }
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

            <Tabs defaultValue="general" className="w-full">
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
                                        <Input
                                            id="name"
                                            name="name"
                                            value={companyData.name}
                                            onChange={handleChange}
                                            required
                                            className="h-11 bg-slate-50 focus:bg-white transition-colors"
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="email">Kurumsal E-posta</Label>
                                        <Input
                                            id="email"
                                            name="email"
                                            type="email"
                                            value={companyData.email}
                                            onChange={handleChange}
                                            className="h-11 bg-slate-50 focus:bg-white transition-colors"
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="phone">Telefon Numarası</Label>
                                        <Input
                                            id="phone"
                                            name="phone"
                                            type="tel"
                                            value={companyData.phone}
                                            onChange={handleChange}
                                            className="h-11 bg-slate-50 focus:bg-white transition-colors"
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="taxNumber">Vergi Numarası</Label>
                                        <Input
                                            id="taxNumber"
                                            name="taxNumber"
                                            value={companyData.taxNumber}
                                            onChange={handleChange}
                                            className="h-11 bg-slate-50 focus:bg-white transition-colors"
                                        />
                                    </div>

                                    <div className="space-y-2 md:col-span-2">
                                        <Label htmlFor="address">Açık Adres</Label>
                                        <Textarea
                                            id="address"
                                            name="address"
                                            rows={3}
                                            value={companyData.address}
                                            onChange={handleChange}
                                            className="resize-none bg-slate-50 focus:bg-white transition-colors"
                                        />
                                    </div>
                                </div>

                                <div className="flex justify-end pt-4 border-t border-slate-100">
                                    <Button
                                        type="submit"
                                        disabled={loading}
                                        className="bg-orwion-green hover:bg-orwion-green-hover h-11 px-8"
                                    >
                                        {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                                        Değişiklikleri Kaydet
                                    </Button>
                                </div>
                            </form>
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="appearance" className="mt-0 outline-none">
                    <Card className="border-0 shadow-sm ring-1 ring-slate-200/50">
                        <CardHeader className="pb-4 border-b border-slate-100">
                            <CardTitle className="text-lg">Marka & Görünüm</CardTitle>
                            <CardDescription>Müşteri portali ve tekliflerde gösterilecek şirket logonuz.</CardDescription>
                        </CardHeader>
                        <CardContent className="pt-6">
                            <form onSubmit={handleSubmit} className="space-y-6">
                                <div className="space-y-4">
                                    <div className="flex items-center gap-6">
                                        <div className="w-32 h-32 rounded-xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center bg-slate-50 overflow-hidden relative group">
                                            {companyData.logoUrl ? (
                                                <img src={companyData.logoUrl} alt="Company Logo" className="w-full h-full object-contain p-2" />
                                            ) : (
                                                <>
                                                    <ImageIcon className="w-8 h-8 text-slate-300 mb-2" />
                                                    <span className="text-xs text-slate-400">Logo Yok</span>
                                                </>
                                            )}
                                        </div>
                                        <div className="flex-1 max-w-md space-y-2">
                                            <Label htmlFor="logoUrl">Logo URL'si</Label>
                                            <Input
                                                id="logoUrl"
                                                name="logoUrl"
                                                placeholder="https://example.com/logo.png"
                                                value={companyData.logoUrl}
                                                onChange={handleChange}
                                                className="h-11 bg-slate-50 focus:bg-white transition-colors"
                                            />
                                            <p className="text-xs text-slate-500">
                                                Şu an için dışarıdan (bulut vb.) barındırılan bir resim adresi (URL) yapıştırınız.
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex justify-end pt-4 border-t border-slate-100">
                                    <Button
                                        type="submit"
                                        disabled={loading}
                                        className="bg-orwion-green hover:bg-orwion-green-hover h-11 px-8"
                                    >
                                        {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                                        Logoyu Kaydet
                                    </Button>
                                </div>
                            </form>
                        </CardContent>
                    </Card>
                </TabsContent>

                {isSuperAdmin && (
                    <TabsContent value="modules" className="mt-0 outline-none">
                        <Card className="border-0 shadow-sm ring-1 ring-slate-200/50">
                            <CardHeader className="pb-4 border-b border-slate-100">
                                <CardTitle className="text-lg">Otel Modül Yönetimi</CardTitle>
                                <CardDescription>Sisteme kayıtlı şirketlerin hangi modüllere erişebileceğini hızlıca yapılandırın.</CardDescription>
                            </CardHeader>
                            <CardContent className="pt-6 space-y-6">
                                {allCompanies.length === 0 ? (
                                    <div className="text-center py-6 text-slate-500">Şirket bulunamadı veya yükleniyor...</div>
                                ) : (
                                    allCompanies.map(company => {
                                        let activeList = [];
                                        try {
                                            activeList = typeof company.activeModules === 'string' ? JSON.parse(company.activeModules) : (company.activeModules || []);
                                        } catch (e) { }

                                        return (
                                            <div key={company.id} className="border border-slate-200 rounded-lg p-5 bg-slate-50">
                                                <div className="flex items-center gap-3 mb-4 border-b border-slate-200 pb-3">
                                                    <Building2 className="w-5 h-5 text-indigo-500" />
                                                    <h4 className="font-heading font-semibold text-slate-800">{company.name}</h4>
                                                    <span className="text-xs px-2 py-1 bg-slate-200 text-slate-600 rounded ml-auto">ID: {company.id.substring(0, 8)}...</span>
                                                </div>
                                                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                                                    {AVAILABLE_MODULES.map(mod => {
                                                        const isChecked = activeList.includes(mod.id);
                                                        return (
                                                            <label key={mod.id} className="flex items-center gap-2 cursor-pointer p-2 rounded hover:bg-slate-100 transition-colors">
                                                                <input
                                                                    type="checkbox"
                                                                    checked={isChecked}
                                                                    onChange={(e) => toggleCompanyModule(company.id, mod.id, e.target.checked)}
                                                                    className="w-4 h-4 text-orwion-green rounded border-slate-300 focus:ring-orwion-green"
                                                                />
                                                                <span className="text-sm text-slate-700">{mod.label}</span>
                                                            </label>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        );
                                    })
                                )}
                            </CardContent>
                        </Card>
                    </TabsContent>
                )}
            </Tabs>
        </div>
    );
}
