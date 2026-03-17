import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { companiesAPI, demoAPI } from '../lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Skeleton } from '../components/ui/skeleton';
import { Badge } from '../components/ui/badge';
import { formatDate } from '../lib/utils';
import { toast } from 'sonner';
import {
    Plus, Search, Building2, ChevronRight, Phone, Mail, User,
    FlaskConical, Eye, EyeOff, Trash2, Copy, CheckCircle, Clock, TimerOff
} from 'lucide-react';

export function Companies() {
    const { isAdmin, isSuperAdmin } = useAuth();
    const [companies, setCompanies] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [showDemo, setShowDemo] = useState(false);

    // Demo dialog state
    const [demoDialog, setDemoDialog] = useState(false);
    const [demoForm, setDemoForm] = useState({ hotelName: '', adminEmail: '', adminName: '', durationDays: 14 });
    const [demoLoading, setDemoLoading] = useState(false);
    const [demoResult, setDemoResult] = useState(null);
    const [copied, setCopied] = useState(false);

    useEffect(() => { loadData(); }, [showDemo]);

    const loadData = async () => {
        try {
            setLoading(true);
            const res = await companiesAPI.getAll(showDemo);
            setCompanies(res.data);
        } catch (error) {
            console.error('Load error:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleCreateDemo = async (e) => {
        e.preventDefault();
        if (!demoForm.hotelName || !demoForm.adminEmail || !demoForm.adminName) {
            toast.error('Tüm alanları doldurun.');
            return;
        }
        setDemoLoading(true);
        try {
            const res = await demoAPI.create(demoForm);
            setDemoResult(res.data);
            toast.success('Demo hesap oluşturuldu ve veriler yüklendi!');
            loadData();
        } catch (err) {
            toast.error(err?.response?.data?.message || 'Demo oluşturulurken hata oluştu.');
        } finally {
            setDemoLoading(false);
        }
    };

    const handleCleanup = async (id, name) => {
        if (!window.confirm(`"${name}" demo hesabını ve tüm verilerini silmek istiyor musunuz?\nBağlı tüm kullanıcılar oturumdan atılacak.`)) return;
        try {
            await demoAPI.cleanup(id);
            toast.success('Demo hesap temizlendi, kullanıcılar oturumdan atıldı.');
            loadData();
        } catch {
            toast.error('Silme işlemi başarısız.');
        }
    };

    const handleExpire = async (id, name) => {
        if (!window.confirm(`"${name}" demo süresini şimdi bitirmek istiyor musunuz?\nBağlı tüm kullanıcılar oturumdan atılacak.`)) return;
        try {
            await demoAPI.expire(id);
            toast.success('Demo süresi bitirildi, kullanıcılar oturumdan atıldı.');
            loadData();
        } catch {
            toast.error('İşlem başarısız.');
        }
    };

    const copyToClipboard = (text) => {
        navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const filteredCompanies = companies.filter(c =>
        c.type !== 'system' &&
        (c.name?.toLowerCase().includes(search.toLowerCase()) ||
            c.email?.toLowerCase().includes(search.toLowerCase()))
    );

    if (loading) {
        return (
            <div className="space-y-4">
                <Skeleton className="h-12 w-full" />
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {[1, 2, 3].map(i => <Skeleton key={i} className="h-40" />)}
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6" data-testid="companies-page">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="font-heading text-2xl font-bold text-slate-800">Şirketler</h1>
                    <p className="text-slate-500 text-sm mt-1">Müşteri şirketlerinizi yönetin</p>
                </div>
                <div className="flex gap-2 flex-wrap">
                    {isSuperAdmin && (
                        <>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setShowDemo(v => !v)}
                                className={showDemo ? 'border-amber-400 text-amber-600' : ''}
                            >
                                {showDemo ? <EyeOff className="w-4 h-4 mr-2" /> : <Eye className="w-4 h-4 mr-2" />}
                                {showDemo ? 'Demo Gizle' : 'Demo Göster'}
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                className="border-violet-300 text-violet-600 hover:bg-violet-50"
                                onClick={() => { setDemoDialog(true); setDemoResult(null); setDemoForm({ hotelName: '', adminEmail: '', adminName: '', durationDays: 14 }); }}
                            >
                                <FlaskConical className="w-4 h-4 mr-2" />
                                Demo Oluştur
                            </Button>
                        </>
                    )}
                    {isAdmin && (
                        <Link to="/companies/new">
                            <Button className="bg-orwion-green hover:bg-orwion-green-hover" data-testid="create-company-btn">
                                <Plus className="w-4 h-4 mr-2" />
                                Yeni Şirket
                            </Button>
                        </Link>
                    )}
                </div>
            </div>

            {/* Search */}
            <Card>
                <CardContent className="p-4">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <Input
                            placeholder="Şirket ara..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="pl-10"
                            data-testid="search-input"
                        />
                    </div>
                </CardContent>
            </Card>

            {/* Companies Grid */}
            {filteredCompanies.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredCompanies.map((company) => {
                        const isDemo = company.isDemo;
                        const remainingDays = company.remainingDays;
                        return (
                            <div key={company.id} className="relative group">
                                <Link to={`/companies/${company.id}`} data-testid={`company-card-${company.id}`}>
                                    <Card className={`hover:shadow-md transition-all cursor-pointer h-full ${isDemo ? 'border-amber-200 bg-amber-50/30' : ''}`}>
                                        <CardContent className="p-5">
                                            <div className="flex items-start justify-between mb-4">
                                                <div className={`w-12 h-12 rounded-xl flex items-center justify-center transition-colors ${isDemo ? 'bg-amber-100 text-amber-600 group-hover:bg-amber-200' : 'bg-orwion-navy/10 group-hover:bg-orwion-navy/20'}`}>
                                                    {isDemo ? <FlaskConical className="w-6 h-6" /> : <Building2 className="w-6 h-6 text-orwion-navy" />}
                                                </div>
                                                <div className="flex items-center gap-1">
                                                    {isDemo && (
                                                        <Badge className="bg-amber-100 text-amber-700 border-amber-300 text-xs">
                                                            Demo
                                                        </Badge>
                                                    )}
                                                    <ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-orwion-green transition-colors" />
                                                </div>
                                            </div>

                                            <h3 className="font-semibold text-slate-800 mb-3">{company.name}</h3>

                                            <div className="space-y-2 text-sm text-slate-500">
                                                {company.contactPerson && (
                                                    <div className="flex items-center gap-2">
                                                        <User className="w-3 h-3" />
                                                        <span className="truncate">{company.contactPerson}</span>
                                                    </div>
                                                )}
                                                {company.email && (
                                                    <div className="flex items-center gap-2">
                                                        <Mail className="w-3 h-3" />
                                                        <span className="truncate">{company.email}</span>
                                                    </div>
                                                )}
                                                {company.phone && (
                                                    <div className="flex items-center gap-2">
                                                        <Phone className="w-3 h-3" />
                                                        <span>{company.phone}</span>
                                                    </div>
                                                )}
                                                {isDemo && remainingDays !== undefined && (
                                                    <div className={`flex items-center gap-2 font-medium ${remainingDays <= 2 ? 'text-red-500' : 'text-amber-600'}`}>
                                                        <Clock className="w-3 h-3" />
                                                        <span>{remainingDays <= 0 ? 'Süresi doldu' : `${remainingDays} gün kaldı`}</span>
                                                    </div>
                                                )}
                                            </div>

                                            <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-400">
                                                Oluşturma: {formatDate(company.createdAt)}
                                            </div>
                                        </CardContent>
                                    </Card>
                                </Link>
                                {/* Demo action buttons — bottom-right corner, visible on hover */}
                                {isSuperAdmin && isDemo && (
                                    <div className="absolute bottom-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button
                                            onClick={(e) => { e.preventDefault(); handleExpire(company.id, company.name); }}
                                            className="p-1.5 rounded-lg bg-orange-100 text-orange-600 hover:bg-orange-200"
                                            title="Demo süresini bitir"
                                        >
                                            <TimerOff className="w-3.5 h-3.5" />
                                        </button>
                                        <button
                                            onClick={(e) => { e.preventDefault(); handleCleanup(company.id, company.name); }}
                                            className="p-1.5 rounded-lg bg-red-100 text-red-600 hover:bg-red-200"
                                            title="Demo hesabı ve verilerini sil"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            ) : (
                <Card>
                    <CardContent className="p-12 text-center">
                        <Building2 className="w-12 h-12 mx-auto mb-4 text-slate-300" />
                        <h3 className="font-semibold text-slate-600 mb-1">Şirket Bulunamadı</h3>
                        <p className="text-sm text-slate-400 mb-4">
                            {search ? 'Arama kriterlerine uygun şirket bulunamadı.' : 'Henüz şirket eklenmemiş.'}
                        </p>
                    </CardContent>
                </Card>
            )}

            {/* Demo Create Dialog */}
            {demoDialog && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
                    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 overflow-hidden">
                        <div className="bg-gradient-to-r from-violet-600 to-violet-800 p-6 text-white">
                            <div className="flex items-center gap-3">
                                <FlaskConical className="w-6 h-6" />
                                <div>
                                    <h2 className="text-lg font-bold">Demo Hesap Oluştur</h2>
                                    <p className="text-violet-200 text-sm">Otel verileri otomatik yüklenecek</p>
                                </div>
                            </div>
                        </div>

                        {demoResult ? (
                            /* Success screen */
                            <div className="p-6 space-y-4">
                                <div className="flex items-center gap-2 text-green-600 font-semibold">
                                    <CheckCircle className="w-5 h-5" />
                                    Demo hesap hazır!
                                </div>
                                <div className="bg-slate-50 rounded-xl p-4 space-y-3 text-sm">
                                    <div className="flex justify-between">
                                        <span className="text-slate-500">Giriş E-posta</span>
                                        <span className="font-medium">{demoResult.adminEmail}</span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-slate-500">Şifre</span>
                                        <code className="font-mono bg-white border px-2 py-0.5 rounded">{demoResult.adminPassword}</code>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-slate-500">Geçerlilik</span>
                                        <span className="font-medium text-amber-600">{new Date(demoResult.expiresAt).toLocaleDateString('tr-TR')}</span>
                                    </div>
                                </div>
                                <button
                                    onClick={() => copyToClipboard(`E-posta: ${demoResult.adminEmail}\nŞifre: ${demoResult.adminPassword}`)}
                                    className="w-full flex items-center justify-center gap-2 border border-slate-200 rounded-lg py-2 text-sm text-slate-600 hover:bg-slate-50 transition-colors"
                                >
                                    {copied ? <CheckCircle className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                                    {copied ? 'Kopyalandı!' : 'Giriş Bilgilerini Kopyala (E-posta + Şifre)'}
                                </button>
                                <p className="text-xs text-slate-400">Bu bilgileri not alın, bir daha gösterilmeyecek.</p>
                                <Button className="w-full" onClick={() => setDemoDialog(false)}>Kapat</Button>
                            </div>
                        ) : (
                            /* Form */
                            <form onSubmit={handleCreateDemo} className="p-6 space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Otel Adı *</label>
                                    <Input
                                        placeholder="Grand Palace Hotel"
                                        value={demoForm.hotelName}
                                        onChange={e => setDemoForm(f => ({ ...f, hotelName: e.target.value }))}
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Admin Adı *</label>
                                    <Input
                                        placeholder="Ali Yılmaz"
                                        value={demoForm.adminName}
                                        onChange={e => setDemoForm(f => ({ ...f, adminName: e.target.value }))}
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Admin E-posta *</label>
                                    <Input
                                        type="email"
                                        placeholder="admin@grandpalace.com"
                                        value={demoForm.adminEmail}
                                        onChange={e => setDemoForm(f => ({ ...f, adminEmail: e.target.value }))}
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Süre (gün)</label>
                                    <Input
                                        type="number"
                                        min={1}
                                        max={90}
                                        value={demoForm.durationDays}
                                        onChange={e => setDemoForm(f => ({ ...f, durationDays: parseInt(e.target.value) || 14 }))}
                                    />
                                </div>
                                <div className="flex gap-3 pt-2">
                                    <Button type="button" variant="outline" className="flex-1" onClick={() => setDemoDialog(false)}>
                                        İptal
                                    </Button>
                                    <Button
                                        type="submit"
                                        disabled={demoLoading}
                                        className="flex-1 bg-violet-600 hover:bg-violet-700 text-white"
                                    >
                                        {demoLoading ? '⏳ Oluşturuluyor...' : '🚀 Oluştur'}
                                    </Button>
                                </div>
                            </form>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

export default Companies;
