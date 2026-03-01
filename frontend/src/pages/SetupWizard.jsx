import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { setupAPI, authAPI } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';

export default function SetupWizard() {
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const { setIsInitialized, setCompanyContext } = useAuth();
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        companyName: '',
        companyEmail: '',
        companyPhone: '',
        companyAddress: '',
        adminName: '',
        adminEmail: '',
        adminPassword: '',
    });

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleNext = () => {
        if (step === 2 && (!formData.companyName || !formData.companyEmail)) {
            toast.error('Lütfen zorunlu şirket bilgilerini doldurun.');
            return;
        }
        if (step === 3 && (!formData.adminName || !formData.adminEmail || !formData.adminPassword)) {
            toast.error('Lütfen yönetici bilgilerini eksiksiz doldurun.');
            return;
        }
        if (step < 4) setStep(step + 1);
    };

    const handleBack = () => {
        if (step > 1) setStep(step - 1);
    };

    const handleSubmit = async () => {
        setLoading(true);
        try {
            const data = {
                companyName: formData.companyName,
                email: formData.adminEmail,
                password: formData.adminPassword,
                name: formData.adminName,
                phone: formData.companyPhone,
            };

            const response = await setupAPI.init(data);

            if (response.data && response.data.access_token) {
                toast.success('Sistem başarıyla kuruldu! Yönlendiriliyorsunuz...');
                localStorage.setItem('token', response.data.access_token);
                localStorage.setItem('user', JSON.stringify(response.data.user));
                setCompanyContext(response.data.user.companyId);

                setIsInitialized(true);

                // Navigate to dashboard
                setTimeout(() => {
                    window.location.href = '/dashboard';
                }, 1500);
            }
        } catch (error) {
            console.error('Setup error:', error);
            toast.error(error.response?.data?.message || 'Kurulum sırasında bir hata oluştu.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl shadow-xl border border-slate-100/50 p-8 w-full max-w-2xl overflow-hidden relative">

                {/* Header */}
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-orwion-green/10 text-orwion-green mb-4">
                        <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                        </svg>
                    </div>
                    <h1 className="text-3xl font-bold font-heading text-slate-800 tracking-tight">
                        Aramıza Hoş Geldiniz
                    </h1>
                    <p className="text-slate-500 mt-2">
                        Orwion CRM'in gücünü keşfetmeye sadece birkaç adım kaldı.
                    </p>
                </div>

                {/* Progress Indicators */}
                <div className="flex justify-center mb-8 space-x-2">
                    {[1, 2, 3, 4].map((i) => (
                        <div key={i} className={`h-2 rounded-full transition-all duration-300 ${step >= i ? 'w-12 bg-orwion-green' : 'w-4 bg-slate-200'}`} />
                    ))}
                </div>

                {/* Step 1: Welcome */}
                {step === 1 && (
                    <div className="animate-in fade-in slide-in-from-right-4 duration-500 text-center space-y-6">
                        <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
                            <h2 className="text-xl font-semibold text-slate-800 mb-2">Sistem Kurulumu</h2>
                            <p className="text-slate-600">
                                Bu sihirbaz sizi sistemin ilk kurulum sürecinde yönlendirecektir. İşlem tamamlandığında <b>ana kurum (Orwion Merkez)</b> ve tüm sistemi, otelleri ve firmaları yönetecek bir <b>Süper Yönetici (Super Admin)</b> hesabı oluşturulacaktır.
                            </p>
                        </div>
                        <button
                            onClick={handleNext}
                            className="w-full sm:w-auto px-8 py-3.5 bg-orwion-green hover:bg-emerald-600 text-white rounded-xl font-medium transition-all shadow-lg shadow-emerald-500/25 active:scale-[0.98]"
                        >
                            Kuruluma Başla
                        </button>
                    </div>
                )}

                {/* Step 2: Company Details */}
                {step === 2 && (
                    <div className="animate-in fade-in slide-in-from-right-4 duration-500 space-y-5">
                        <div className="mb-6">
                            <h2 className="text-2xl font-bold text-slate-800">Merkez Şirket Bilgileri</h2>
                            <p className="text-slate-500 text-sm">Sistemin bağlanacağı ana merkezin (Orwion) iletişim ve kayıt bilgilerini girin.</p>
                        </div>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Şirket Adı *</label>
                                <input
                                    type="text"
                                    name="companyName"
                                    value={formData.companyName}
                                    onChange={handleChange}
                                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-orwion-green focus:border-transparent transition-all outline-none"
                                    placeholder="Örn: Orwion Teknoloji"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Kurumsal E-posta *</label>
                                <input
                                    type="email"
                                    name="companyEmail"
                                    value={formData.companyEmail}
                                    onChange={handleChange}
                                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-orwion-green focus:border-transparent transition-all outline-none"
                                    placeholder="iletisim@sirketiniz.com"
                                />
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Telefon Numarası</label>
                                    <input
                                        type="tel"
                                        name="companyPhone"
                                        value={formData.companyPhone}
                                        onChange={handleChange}
                                        className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-orwion-green focus:border-transparent transition-all outline-none"
                                        placeholder="+90 555 555 5555"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1">Adres (Opsiyonel)</label>
                                    <input
                                        type="text"
                                        name="companyAddress"
                                        value={formData.companyAddress}
                                        onChange={handleChange}
                                        className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-orwion-green focus:border-transparent transition-all outline-none"
                                        placeholder="Şirket Açık Adresi"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="flex justify-between pt-4 mt-6 border-t border-slate-100">
                            <button onClick={handleBack} className="px-6 py-2.5 text-slate-500 hover:text-slate-800 font-medium transition-colors">
                                Geri Dön
                            </button>
                            <button onClick={handleNext} className="px-8 py-2.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl font-medium transition-all shadow-md active:scale-[0.98]">
                                Devam Et
                            </button>
                        </div>
                    </div>
                )}

                {/* Step 3: Admin Details */}
                {step === 3 && (
                    <div className="animate-in fade-in slide-in-from-right-4 duration-500 space-y-5">
                        <div className="mb-6">
                            <h2 className="text-2xl font-bold text-slate-800">Yönetici Hesabı</h2>
                            <p className="text-slate-500 text-sm">Sistemi yönetecek olan Super Admin hesabını oluşturun.</p>
                        </div>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Ad Soyad *</label>
                                <input
                                    type="text"
                                    name="adminName"
                                    value={formData.adminName}
                                    onChange={handleChange}
                                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-orwion-green focus:border-transparent transition-all outline-none"
                                    placeholder="Örn: John Doe"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Yönetici E-posta *</label>
                                <input
                                    type="email"
                                    name="adminEmail"
                                    value={formData.adminEmail}
                                    onChange={handleChange}
                                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-orwion-green focus:border-transparent transition-all outline-none"
                                    placeholder="admin@sirketiniz.com"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 mb-1">Şifre *</label>
                                <input
                                    type="password"
                                    name="adminPassword"
                                    value={formData.adminPassword}
                                    onChange={handleChange}
                                    className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-orwion-green focus:border-transparent transition-all outline-none"
                                    placeholder="Güçlü bir şifre belirleyin"
                                />
                            </div>
                        </div>

                        <div className="flex justify-between pt-4 mt-6 border-t border-slate-100">
                            <button onClick={handleBack} className="px-6 py-2.5 text-slate-500 hover:text-slate-800 font-medium transition-colors">
                                Geri Dön
                            </button>
                            <button onClick={handleNext} className="px-8 py-2.5 bg-slate-800 hover:bg-slate-900 text-white rounded-xl font-medium transition-all shadow-md active:scale-[0.98]">
                                Hazır
                            </button>
                        </div>
                    </div>
                )}

                {/* Step 4: Final */}
                {step === 4 && (
                    <div className="animate-in fade-in slide-in-from-right-4 duration-500 text-center space-y-6">
                        <div className="bg-emerald-50 p-6 rounded-2xl border border-emerald-100 mb-6">
                            <h2 className="text-xl font-semibold text-emerald-800 mb-2">Her Şey Hazır!</h2>
                            <p className="text-emerald-700">
                                Bilgilerinizi girdiniz. Aşağıdaki butona tıklayarak kurulumu tamamlayabilir ve Orwion CRM dünyasına giriş yapabilirsiniz. İlk oturumunuz otomatik olarak açılacaktır.
                            </p>
                        </div>

                        <div className="flex justify-between pt-4 mt-6">
                            <button onClick={handleBack} disabled={loading} className="px-6 py-2.5 text-slate-500 hover:text-slate-800 font-medium transition-colors disabled:opacity-50">
                                İncele / Düzelt
                            </button>
                            <button
                                onClick={handleSubmit}
                                disabled={loading}
                                className="px-8 py-3 bg-orwion-green hover:bg-emerald-600 focus:ring-4 focus:ring-emerald-500/20 text-white rounded-xl font-medium transition-all shadow-lg shadow-emerald-500/25 active:scale-[0.98] flex items-center justify-center space-x-2 disabled:opacity-75 disabled:cursor-not-allowed"
                            >
                                {loading && (
                                    <svg className="animate-spin -ml-1 mr-2 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                    </svg>
                                )}
                                <span>Kurulumu Tamamla</span>
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
