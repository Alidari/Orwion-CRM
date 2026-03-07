import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { crmAPI } from '../lib/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import {
    ArrowLeft,
    Send,
    Loader2,
    Home,
    UtilityPole,
    ConciergeBell,
    Coffee
} from 'lucide-react';
import { toast } from 'sonner';

export function GuestNewRequest() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [message, setMessage] = useState('');
    const [department, setDepartment] = useState('housekeeping');
    const [loading, setLoading] = useState(false);

    const departments = [
        { id: 'housekeeping', label: 'Kat Hizmetleri (Havlu, temizlik vb.)', icon: Home, color: 'bg-green-100 text-green-700' },
        { id: 'technical', label: 'Teknik Servis (Klima, TV, su vb.)', icon: UtilityPole, color: 'bg-blue-100 text-blue-700' },
        { id: 'front_desk', label: 'Resepsiyon (Bilgi, araç vb.)', icon: ConciergeBell, color: 'bg-purple-100 text-purple-700' },
        { id: 'other', label: 'Diğer Talepler', icon: Coffee, color: 'bg-slate-100 text-slate-700' }
    ];

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!message.trim()) return;

        setLoading(true);
        try {
            await crmAPI.create({
                originalMessage: message,
                department: department,
                roomNumber: user.roomNumber,
                guestName: user.name
            });
            toast.success('Talebiniz başarıyla alındı. En kısa sürede ilgileneceğiz.');
            navigate('/guest/dashboard');
        } catch (err) {
            toast.error('Talep gönderilirken bir hata oluştu.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 p-6">
            <div className="max-w-md mx-auto space-y-6">
                <Button variant="ghost" onClick={() => navigate(-1)} className="flex items-center gap-2 text-slate-500">
                    <ArrowLeft className="w-4 h-4" /> Geri Dön
                </Button>

                <div className="space-y-1">
                    <h1 className="text-2xl font-bold text-slate-800">Yeni İstek Oluştur</h1>
                    <p className="text-slate-500">Size yardımcı olmamız için lütfen detayları belirtin.</p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                    {/* Department Selection */}
                    <div className="space-y-3">
                        <Label className="text-lg font-bold text-slate-700">Departman Seçiniz</Label>
                        <div className="grid grid-cols-1 gap-3">
                            {departments.map((dept) => (
                                <div
                                    key={dept.id}
                                    onClick={() => setDepartment(dept.id)}
                                    className={`flex items-center gap-4 p-4 rounded-xl border-2 transition-all cursor-pointer ${department === dept.id
                                        ? 'border-orwion-green bg-orwion-green/5 shadow-sm'
                                        : 'border-slate-100 bg-white hover:border-slate-200'
                                        }`}
                                >
                                    <div className={`w-12 h-12 rounded-full flex items-center justify-center ${dept.color}`}>
                                        <dept.icon className="w-6 h-6" />
                                    </div>
                                    <span className={`font-semibold ${department === dept.id ? 'text-orwion-green' : 'text-slate-600'}`}>
                                        {dept.label}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Message */}
                    <div className="space-y-3">
                        <Label htmlFor="message" className="text-lg font-bold text-slate-700">Talebiniz</Label>
                        <Textarea
                            id="message"
                            placeholder="Havlu rica ediyoruz, televizyon çalışmıyor vb..."
                            className="min-h-[120px] rounded-xl border-slate-200 focus:border-orwion-green focus:ring-orwion-green text-lg p-4"
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            required
                        />
                    </div>

                    <Button
                        type="submit"
                        className="w-full h-14 bg-orwion-green hover:bg-orwion-green-hover text-white text-lg font-bold rounded-xl shadow-lg"
                        disabled={loading || !message.trim()}
                    >
                        {loading ? (
                            <Loader2 className="w-6 h-6 mr-2 animate-spin" />
                        ) : (
                            <Send className="w-6 h-6 mr-2" />
                        )}
                        Talebi Gönder
                    </Button>
                </form>
            </div>
        </div>
    );
}

export default GuestNewRequest;
