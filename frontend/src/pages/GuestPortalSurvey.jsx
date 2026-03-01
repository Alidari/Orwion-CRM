import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import {
    Star,
    ArrowLeft,
    CheckCircle2,
    Send,
    MessageSquare,
    Loader2
} from 'lucide-react';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';

export function GuestPortalSurvey() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const [survey, setSurvey] = useState(null);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [responses, setResponses] = useState({});

    useEffect(() => {
        fetchSurvey();
    }, [id]);

    const fetchSurvey = async () => {
        try {
            setLoading(true);
            const res = await api.get(`/surveys/${id}`);
            setSurvey(res.data);

            // Initialize responses
            const initial = {};
            res.data.questions.forEach(q => {
                initial[q.id] = q.type === 'rating' ? 5 : '';
            });
            setResponses(initial);
        } catch (error) {
            toast.error('Anket yüklenemedi');
            navigate('/guest/dashboard');
        } finally {
            setLoading(false);
        }
    };

    const handleRatingChange = (questionId, rating) => {
        setResponses({ ...responses, [questionId]: rating });
    };

    const handleTextChange = (questionId, text) => {
        setResponses({ ...responses, [questionId]: text });
    };

    const handleSubmit = async () => {
        try {
            setSubmitting(true);
            const data = {
                surveyId: id,
                guestId: user.id,
                roomNumber: user.roomNumber,
                responses: Object.entries(responses).map(([qId, val]) => ({
                    questionId: qId,
                    rating: typeof val === 'number' ? val : null,
                    textAnswer: typeof val === 'string' ? val : null
                }))
            };

            await api.post('/surveys/submit', data);
            setSubmitted(true);
            toast.success('Görüşleriniz için teşekkür ederiz!');
        } catch (error) {
            toast.error('Gönderim sırasında bir hata oluştu');
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
                <div className="flex flex-col items-center gap-4">
                    <Loader2 className="w-10 h-10 text-orwion-green animate-spin" />
                    <p className="text-slate-500 font-medium animate-pulse">Anket yükleniyor...</p>
                </div>
            </div>
        );
    }

    if (submitted) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
                <Card className="w-full max-w-md border-none shadow-2xl rounded-3xl overflow-hidden text-center p-8 space-y-6">
                    <div className="flex justify-center">
                        <div className="w-20 h-20 bg-orwion-green/10 rounded-full flex items-center justify-center">
                            <CheckCircle2 className="w-10 h-10 text-orwion-green animate-in zoom-in-50 duration-500" />
                        </div>
                    </div>
                    <div className="space-y-2">
                        <h2 className="text-2xl font-black text-slate-900 tracking-tight">Teşekkür Ederiz!</h2>
                        <p className="text-slate-500 leading-relaxed">
                            Geri bildirimleriniz bizim için çok değerli. Hizmetlerimizi iyileştirmek için kullanacağız.
                        </p>
                    </div>
                    <Button
                        onClick={() => navigate('/guest/dashboard')}
                        className="w-full bg-slate-900 hover:bg-slate-800 text-white h-14 rounded-2xl font-bold text-lg transition-all active:scale-95"
                    >
                        Ana Sayfaya Dön
                    </Button>
                </Card>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-50">
            {/* Header */}
            <div className="bg-white px-6 py-4 flex items-center gap-4 sticky top-0 z-10 border-b border-slate-100 shadow-sm">
                <Button variant="ghost" size="icon" onClick={() => navigate('/guest/dashboard')} className="rounded-xl text-slate-400">
                    <ArrowLeft className="w-6 h-6" />
                </Button>
                <div className="flex-1">
                    <h1 className="font-bold text-slate-900 truncate">{survey.title}</h1>
                    <p className="text-xs text-slate-400">Memnuniyet Anketi</p>
                </div>
            </div>

            <div className="max-w-xl mx-auto p-6 space-y-6 pb-24">
                <div className="space-y-2">
                    <h2 className="text-2xl font-black text-slate-900 tracking-tight leading-tight">
                        Fikriniz bizim için <span className="text-orwion-green">değerli.</span>
                    </h2>
                    <p className="text-slate-500 text-sm leading-relaxed">
                        {survey.description || 'Lütfen aşağıdaki soruları cevaplayarak deneyiminizi iyileştirmemize yardımcı olun.'}
                    </p>
                </div>

                <div className="space-y-4">
                    {survey.questions.map((q, index) => (
                        <Card key={q.id} className="border-none shadow-[0_4px_20px_rgba(0,0,0,0.03)] rounded-2xl overflow-hidden">
                            <CardContent className="p-6 space-y-4">
                                <div className="space-y-1">
                                    <span className="text-[10px] font-black text-orwion-green uppercase tracking-widest leading-none">Soru {index + 1}</span>
                                    <h3 className="text-lg font-bold text-slate-800 leading-tight">{q.text}</h3>
                                </div>

                                {q.type === 'rating' ? (
                                    <div className="flex justify-between items-center pt-2">
                                        {[1, 2, 3, 4, 5].map((star) => (
                                            <button
                                                key={star}
                                                type="button"
                                                onClick={() => handleRatingChange(q.id, star)}
                                                className="group transition-transform active:scale-90"
                                            >
                                                <Star
                                                    className={`w-10 h-10 transition-colors ${responses[q.id] >= star
                                                            ? 'fill-amber-400 text-amber-400'
                                                            : 'text-slate-200 group-hover:text-amber-200'
                                                        }`}
                                                />
                                            </button>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="relative group">
                                        <Textarea
                                            placeholder="Düşüncelerinizi buraya yazabilirsiniz..."
                                            value={responses[q.id]}
                                            onChange={(e) => handleTextChange(q.id, e.target.value)}
                                            className="min-h-[120px] bg-slate-50/50 border-slate-100 rounded-xl focus:border-orwion-green/30 focus:bg-white transition-all text-slate-800 resize-none pt-4"
                                        />
                                        <div className="absolute right-4 bottom-4 text-slate-300 group-focus-within:text-orwion-green transition-colors">
                                            <MessageSquare className="w-5 h-5" />
                                        </div>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    ))}
                </div>

                {/* Submit Button */}
                <div className="fixed bottom-0 left-0 w-full p-6 bg-white/80 backdrop-blur-md border-t border-slate-100 flex gap-4 max-w-xl mx-auto right-0 z-20">
                    <Button
                        onClick={handleSubmit}
                        disabled={submitting}
                        className="flex-1 bg-orwion-green hover:bg-orwion-green/90 text-white h-14 rounded-2xl font-bold text-lg shadow-lg shadow-orwion-green/20 gap-3 group transition-all"
                    >
                        {submitting ? (
                            <Loader2 className="w-6 h-6 animate-spin" />
                        ) : (
                            <>
                                <span>Gönder</span>
                                <Send className="w-5 h-5 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                            </>
                        )}
                    </Button>
                </div>
            </div>
        </div>
    );
}

export default GuestPortalSurvey;
