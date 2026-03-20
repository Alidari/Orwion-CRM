import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Textarea } from '../components/ui/textarea';
import { Label } from '../components/ui/label';
import {
    ArrowLeft,
    Star,
    Send,
    Loader2,
    CheckCircle2,
    Heart
} from 'lucide-react';
import api from '../lib/api';
import { toast } from 'sonner';

export function GuestLeaveReview() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [rating, setRating] = useState(0);
    const [hoverRating, setHoverRating] = useState(0);
    const [content, setContent] = useState('');
    const [loading, setLoading] = useState(false);
    const [submitted, setSubmitted] = useState(false);

    const ratingLabels = {
        1: 'Kötü',
        2: 'Fena Değil',
        3: 'İyi',
        4: 'Çok İyi',
        5: 'Mükemmel'
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (rating === 0) {
            toast.error('Lütfen bir puan seçiniz.');
            return;
        }
        if (!content.trim()) {
            toast.error('Lütfen yorumunuzu yazınız.');
            return;
        }

        setLoading(true);
        try {
            await api.post('/guest/reviews', {
                platform: 'guest_portal',
                guestName: user?.name || 'Misafir',
                rating,
                content: content.trim(),
                title: `Oda ${user?.roomNumber || ''} - Misafir Değerlendirmesi`,
                date: new Date().toISOString().split('T')[0],
            });
            setSubmitted(true);
        } catch (err) {
            toast.error('Yorumunuz gönderilemedi. Lütfen tekrar deneyiniz.');
        } finally {
            setLoading(false);
        }
    };

    if (submitted) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
                <Card className="border-0 shadow-lg max-w-md w-full overflow-hidden">
                    <div className="h-2 bg-gradient-to-r from-green-400 to-emerald-500" />
                    <CardContent className="p-8 text-center space-y-5">
                        <div className="w-20 h-20 mx-auto bg-green-100 rounded-full flex items-center justify-center">
                            <CheckCircle2 className="w-10 h-10 text-green-600" />
                        </div>
                        <div className="space-y-2">
                            <h2 className="text-2xl font-bold text-slate-800">Teşekkür Ederiz!</h2>
                            <p className="text-slate-500">
                                Değerli görüşünüz bizim için çok önemli. Geri bildiriminiz için teşekkür ederiz.
                            </p>
                        </div>
                        <div className="flex justify-center gap-1">
                            {[1, 2, 3, 4, 5].map((star) => (
                                <Star
                                    key={star}
                                    className={`w-6 h-6 ${star <= rating ? 'fill-yellow-400 text-yellow-400' : 'text-slate-200'}`}
                                />
                            ))}
                        </div>
                        <Button
                            onClick={() => navigate('/guest/dashboard')}
                            className="bg-orwion-green hover:bg-orwion-green/90 w-full h-12 text-lg font-semibold rounded-xl"
                        >
                            Ana Sayfaya Dön
                        </Button>
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-50 pb-20">
            {/* Header */}
            <div className="bg-gradient-to-br from-amber-500 to-orange-600 text-white p-6 pt-10 pb-16 relative overflow-hidden">
                <div className="relative z-10">
                    <Button
                        variant="ghost"
                        onClick={() => navigate('/guest/dashboard')}
                        className="text-white/80 hover:text-white hover:bg-white/10 mb-3 -ml-2"
                    >
                        <ArrowLeft className="w-4 h-4 mr-2" /> Geri Dön
                    </Button>
                    <h1 className="text-2xl font-bold">Yorum Bırak</h1>
                    <p className="text-white/70 text-sm mt-1">Konaklamanızı değerlendirin</p>
                </div>
                <Heart className="absolute -bottom-4 -right-4 w-32 h-32 text-white/10 rotate-12" />
            </div>

            {/* Content */}
            <div className="px-4 -mt-8 relative z-10">
                <Card className="border-0 shadow-lg overflow-hidden">
                    <div className="h-1 bg-gradient-to-r from-amber-400 to-orange-500" />
                    <CardContent className="p-6">
                        <form onSubmit={handleSubmit} className="space-y-6">
                            {/* Star Rating */}
                            <div className="space-y-3 text-center">
                                <Label className="text-lg font-bold text-slate-700 block">
                                    Deneyiminizi nasıl değerlendirirsiniz?
                                </Label>
                                <div className="flex justify-center gap-2">
                                    {[1, 2, 3, 4, 5].map((star) => (
                                        <button
                                            key={star}
                                            type="button"
                                            onClick={() => setRating(star)}
                                            onMouseEnter={() => setHoverRating(star)}
                                            onMouseLeave={() => setHoverRating(0)}
                                            className="transition-transform hover:scale-125 active:scale-95 p-1"
                                        >
                                            <Star
                                                className={`w-10 h-10 transition-colors ${
                                                    star <= (hoverRating || rating)
                                                        ? 'fill-yellow-400 text-yellow-400'
                                                        : 'text-slate-200'
                                                }`}
                                            />
                                        </button>
                                    ))}
                                </div>
                                {(hoverRating || rating) > 0 && (
                                    <p className="text-sm font-semibold text-amber-600 animate-in fade-in">
                                        {ratingLabels[hoverRating || rating]}
                                    </p>
                                )}
                            </div>

                            {/* Review Text */}
                            <div className="space-y-3">
                                <Label htmlFor="review" className="text-lg font-bold text-slate-700">
                                    Yorumunuz
                                </Label>
                                <Textarea
                                    id="review"
                                    placeholder="Konaklamanız hakkında düşüncelerinizi paylaşın... Neler beğendiniz? Neyi geliştirebiliriz?"
                                    className="min-h-[140px] rounded-xl border-slate-200 focus:border-amber-400 focus:ring-amber-400 text-base p-4 resize-none"
                                    value={content}
                                    onChange={(e) => setContent(e.target.value)}
                                    required
                                />
                                <p className="text-xs text-slate-400 text-right">
                                    {content.length} karakter
                                </p>
                            </div>

                            {/* Submit */}
                            <Button
                                type="submit"
                                className="w-full h-14 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white text-lg font-bold rounded-xl shadow-lg disabled:opacity-50"
                                disabled={loading || rating === 0 || !content.trim()}
                            >
                                {loading ? (
                                    <Loader2 className="w-6 h-6 mr-2 animate-spin" />
                                ) : (
                                    <Send className="w-6 h-6 mr-2" />
                                )}
                                Yorumu Gönder
                            </Button>
                        </form>
                    </CardContent>
                </Card>

                {/* Info Note */}
                <p className="text-center text-xs text-slate-400 mt-4 px-4">
                    Yorumunuz otel yönetimine iletilecektir. Geri bildiriminiz hizmet kalitemizi artırmamıza yardımcı olur.
                </p>
            </div>
        </div>
    );
}

export default GuestLeaveReview;
