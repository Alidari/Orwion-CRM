import React, { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '../components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Badge } from '../components/ui/badge';
import {
    Plus,
    Trash2,
    BarChart2,
    Eye,
    Settings,
    CheckCircle2,
    XCircle,
    ChevronRight,
    ClipboardList,
    MoreVertical
} from 'lucide-react';
import api from '../lib/api';
import { ScrollArea } from '../components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { useAuth } from '../context/AuthContext';

export function CRMSurveys() {
    const { activeCompanyId } = useAuth();
    const [surveys, setSurveys] = useState([]);
    const [loading, setLoading] = useState(true);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [statsOpen, setStatsOpen] = useState(false);
    const [selectedSurvey, setSelectedSurvey] = useState(null);
    const [surveyStats, setSurveyStats] = useState(null);

    const [formData, setFormData] = useState({
        title: '',
        description: '',
        questions: [
            { text: 'Genel memnuniyetiniz nedir?', type: 'rating', order: 0 }
        ]
    });

    useEffect(() => {
        fetchSurveys();
    }, [activeCompanyId]);

    const fetchSurveys = async () => {
        try {
            setLoading(true);
            const res = await api.get('/surveys');
            setSurveys(res.data);
        } catch (error) {
            toast.error('Anketler yüklenemedi');
        } finally {
            setLoading(false);
        }
    };

    const handleCreateSurvey = async () => {
        try {
            await api.post('/surveys', formData);
            toast.success('Anket başarıyla oluşturuldu');
            setDialogOpen(false);
            fetchSurveys();
        } catch (error) {
            toast.error('Anket oluşturulamadı');
        }
    };

    const handleToggleStatus = async (survey) => {
        try {
            await api.patch(`/surveys/${survey.id}`, { isActive: !survey.isActive });
            toast.success('Durum güncellendi');
            fetchSurveys();
        } catch (error) {
            toast.error('Giriş yapılamadı');
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Bu anketi silmek istediğinize emin misiniz?')) return;
        try {
            await api.delete(`/surveys/${id}`);
            toast.success('Anket silindi');
            fetchSurveys();
        } catch (error) {
            toast.error('Anket silinemedi');
        }
    };

    const viewStats = async (id) => {
        try {
            const res = await api.get(`/surveys/${id}/stats`);
            setSurveyStats(res.data);
            setStatsOpen(true);
        } catch (error) {
            toast.error('İstatistikler alınamadı');
        }
    };

    const addQuestion = () => {
        setFormData({
            ...formData,
            questions: [...formData.questions, { text: '', type: 'rating', order: formData.questions.length }]
        });
    };

    const updateQuestion = (index, field, value) => {
        const newQuestions = [...formData.questions];
        newQuestions[index][field] = value;
        setFormData({ ...formData, questions: newQuestions });
    };

    const removeQuestion = (index) => {
        const newQuestions = formData.questions.filter((_, i) => i !== index);
        setFormData({ ...formData, questions: newQuestions });
    };

    return (
        <div className="p-6 max-w-7xl mx-auto space-y-6">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Anket Yönetimi</h1>
                    <p className="text-slate-500 mt-1">Misafir memnuniyetini ölçmek için anketler oluşturun ve analiz edin.</p>
                </div>
                <Button onClick={() => setDialogOpen(true)} className="bg-orwion-green hover:bg-orwion-green/90 shadow-lg shadow-orwion-green/20 gap-2 h-11 px-6 rounded-xl transition-all active:scale-95">
                    <Plus className="w-5 h-5" />
                    Yeni Anket Oluştur
                </Button>
            </div>

            <Card className="border-none shadow-xl shadow-slate-200/50 bg-white/80 backdrop-blur-sm overflow-hidden rounded-2xl">
                <Table>
                    <TableHeader className="bg-slate-50/50">
                        <TableRow className="border-slate-100 hover:bg-transparent">
                            <TableHead className="font-bold text-slate-700">Anket Başlığı</TableHead>
                            <TableHead className="font-bold text-slate-700">Durum</TableHead>
                            <TableHead className="font-bold text-slate-700">Katılım</TableHead>
                            <TableHead className="font-bold text-slate-700">Oluşturulma</TableHead>
                            <TableHead className="text-right font-bold text-slate-700 font-sans">İşlemler</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow>
                                <TableCell colSpan={5} className="h-40 text-center">
                                    <div className="flex flex-col items-center gap-2">
                                        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-orwion-green"></div>
                                        <span className="text-slate-400 text-sm">Anketler yükleniyor...</span>
                                    </div>
                                </TableCell>
                            </TableRow>
                        ) : surveys.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={5} className="h-40 text-center text-slate-400">
                                    Henüz anket oluşturulmamış.
                                </TableCell>
                            </TableRow>
                        ) : surveys.map((survey) => (
                            <TableRow key={survey.id} className="border-slate-50 hover:bg-slate-50/50 transition-colors group">
                                <TableCell className="font-medium text-slate-900">
                                    <div className="flex flex-col">
                                        <span>{survey.title}</span>
                                        <span className="text-xs text-slate-400 font-normal">{survey.description || 'Açıklama yok'}</span>
                                    </div>
                                </TableCell>
                                <TableCell>
                                    <Badge
                                        variant={survey.isActive ? "success" : "secondary"}
                                        className={`rounded-full px-3 py-1 cursor-pointer transition-all hover:opacity-80`}
                                        onClick={() => handleToggleStatus(survey)}
                                    >
                                        {survey.isActive ? (
                                            <span className="flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> Yayında</span>
                                        ) : (
                                            <span className="flex items-center gap-1"><XCircle className="w-3 h-3" /> Pasif</span>
                                        )}
                                    </Badge>
                                </TableCell>
                                <TableCell>
                                    <div className="flex items-center gap-2">
                                        <ClipboardList className="w-4 h-4 text-slate-400" />
                                        <span className="text-slate-700 font-semibold">{survey._count?.responses || 0}</span>
                                    </div>
                                </TableCell>
                                <TableCell className="text-slate-500 font-sans">
                                    {new Date(survey.createdAt).toLocaleDateString('tr-TR')}
                                </TableCell>
                                <TableCell className="text-right">
                                    <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <Button variant="ghost" size="icon" className="h-9 w-9 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg" onClick={() => viewStats(survey.id)}>
                                            <BarChart2 className="w-4 h-4" />
                                        </Button>
                                        <Button variant="ghost" size="icon" className="h-9 w-9 text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg" onClick={() => handleDelete(survey.id)}>
                                            <Trash2 className="w-4 h-4" />
                                        </Button>
                                        <ChevronRight className="w-4 h-4 text-slate-300 ml-2" />
                                    </div>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </Card>

            {/* Create Survey Dialog */}
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogContent className="sm:max-w-[700px] max-h-[90vh] flex flex-col p-0 overflow-hidden rounded-2xl border-none shadow-2xl">
                    <DialogHeader className="p-6 bg-slate-50/50 border-b border-slate-100">
                        <DialogTitle className="text-2xl font-bold text-slate-900">Yeni Anket Oluştur</DialogTitle>
                        <DialogDescription>Misafirlerinize yöneltmek istediğiniz soruları buraya ekleyin.</DialogDescription>
                    </DialogHeader>

                    <ScrollArea className="flex-1 p-6">
                        <div className="space-y-6">
                            <div className="grid gap-4">
                                <div className="space-y-2">
                                    <Label className="text-sm font-bold text-slate-700">Anket Başlığı</Label>
                                    <Input
                                        placeholder="Örn: Konaklama Deneyimi Anketi"
                                        value={formData.title}
                                        onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                                        className="h-11 rounded-xl border-slate-200 focus:ring-orwion-green"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-sm font-bold text-slate-700">Açıklama (Opsiyonel)</Label>
                                    <Input
                                        placeholder="Kısa bir açıklama yazın..."
                                        value={formData.description}
                                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                        className="h-11 rounded-xl border-slate-200"
                                    />
                                </div>
                            </div>

                            <div className="space-y-4 pt-4 border-t border-slate-100">
                                <div className="flex justify-between items-center">
                                    <h3 className="font-bold text-slate-900 flex items-center gap-2">
                                        <Settings className="w-4 h-4 text-orwion-green" />
                                        Sorular
                                    </h3>
                                    <Button type="button" variant="outline" size="sm" onClick={addQuestion} className="border-orwion-green text-orwion-green hover:bg-orwion-green/5 rounded-lg h-9">
                                        <Plus className="w-4 h-4 mr-1" /> Soru Ekle
                                    </Button>
                                </div>

                                <div className="space-y-4">
                                    {formData.questions.map((q, index) => (
                                        <div key={index} className="p-4 rounded-xl border border-slate-100 bg-slate-50/30 space-y-3 relative group">
                                            <div className="flex gap-3">
                                                <div className="flex-1 space-y-2">
                                                    <Input
                                                        placeholder={`Soru ${index + 1}`}
                                                        value={q.text}
                                                        onChange={(e) => updateQuestion(index, 'text', e.target.value)}
                                                        className="bg-white border-slate-200 rounded-lg"
                                                    />
                                                </div>
                                                <select
                                                    className="w-32 h-10 rounded-lg border border-slate-200 bg-white text-sm px-2"
                                                    value={q.type}
                                                    onChange={(e) => updateQuestion(index, 'type', e.target.value)}
                                                >
                                                    <option value="rating">Puan (1-5)</option>
                                                    <option value="text">Metin</option>
                                                </select>
                                                <Button size="icon" variant="ghost" className="h-10 w-10 text-slate-300 hover:text-red-600" onClick={() => removeQuestion(index)}>
                                                    <Trash2 className="w-4 h-4" />
                                                </Button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </ScrollArea>

                    <DialogFooter className="p-6 bg-slate-50/50 border-t border-slate-100">
                        <Button variant="outline" onClick={() => setDialogOpen(false)} className="rounded-xl h-11 px-6">Vazgeç</Button>
                        <Button onClick={handleCreateSurvey} className="bg-orwion-green hover:bg-orwion-green/90 rounded-xl h-11 px-8 font-bold">Anketi Yayınla</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Stats Dialog */}
            <Dialog open={statsOpen} onOpenChange={setStatsOpen}>
                <DialogContent className="sm:max-w-[800px] max-h-[90vh] flex flex-col p-0 overflow-hidden rounded-2xl border-none shadow-2xl">
                    <DialogHeader className="p-6 bg-slate-50/50 border-b border-slate-100">
                        <DialogTitle className="text-2xl font-bold flex items-center gap-3">
                            <BarChart2 className="w-7 h-7 text-orwion-green" />
                            {surveyStats?.surveyTitle}
                        </DialogTitle>
                        <DialogDescription>Anket sonuçları ve analizler.</DialogDescription>
                    </DialogHeader>

                    <ScrollArea className="flex-1 p-6">
                        <div className="space-y-8">
                            {surveyStats?.stats.map((stat, index) => (
                                <div key={index} className="space-y-4">
                                    <div className="flex justify-between items-start">
                                        <h4 className="font-bold text-slate-800 text-lg">{stat.questionText}</h4>
                                        <Badge variant="outline" className="rounded-lg bg-slate-50">{stat.totalCount} Yanıt</Badge>
                                    </div>

                                    {stat.type === 'rating' ? (
                                        <div className="space-y-4">
                                            <div className="flex items-end gap-2 mb-2">
                                                <span className="text-4xl font-black text-orwion-green">{stat.average.toFixed(1)}</span>
                                                <span className="text-slate-400 pb-1 font-sans">/ 5.0 Ortalama</span>
                                            </div>
                                            <div className="flex items-center gap-1 h-8">
                                                {[5, 4, 3, 2, 1].map(num => {
                                                    const count = stat.distribution[num] || 0;
                                                    const percentage = stat.totalCount > 0 ? (count / stat.totalCount) * 100 : 0;
                                                    return (
                                                        <div key={num} className="flex-1 flex flex-col justify-end group relative h-full">
                                                            <div
                                                                className="w-full bg-orwion-green/20 group-hover:bg-orwion-green/40 transition-all rounded-sm relative"
                                                                style={{ height: `${percentage || 5}%` }}
                                                            >
                                                                <span className="absolute -top-6 left-1/2 -translate-x-1/2 text-[10px] font-bold text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity">
                                                                    {count}
                                                                </span>
                                                            </div>
                                                            <span className="text-[10px] text-center mt-1 font-bold text-slate-500">{num}⭐</span>
                                                        </div>
                                                    )
                                                })}
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="space-y-2">
                                            {stat.answers?.length > 0 ? (
                                                stat.answers.map((ans, i) => (
                                                    <div key={i} className="p-3 bg-slate-50 rounded-xl text-sm text-slate-600 border border-slate-100 italic">
                                                        "{ans}"
                                                    </div>
                                                ))
                                            ) : (
                                                <p className="text-slate-400 text-sm italic">Henüz metin cevabı yok.</p>
                                            )}
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </ScrollArea>
                </DialogContent>
            </Dialog>
        </div>
    );
}

export default CRMSurveys;
