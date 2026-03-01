import React, { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Badge } from '../components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Textarea } from '../components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import {
    Plus,
    Star,
    MessageSquare,
    ExternalLink,
    Calendar,
    RefreshCw,
    ThumbsUp,
    ThumbsDown,
    TrendingUp,
    Globe,
    Download,
    Loader2
} from 'lucide-react';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';

const PLATFORMS = [
    { id: 'google', name: 'Google', color: 'bg-blue-500', icon: '🔍' },
    { id: 'tripadvisor', name: 'TripAdvisor', color: 'bg-green-500', icon: '🦉' },
    { id: 'holidaycheck', name: 'HolidayCheck', color: 'bg-orange-500', icon: '☀️' },
    { id: 'booking', name: 'Booking.com', color: 'bg-blue-600', icon: '🏨' },
];

export function GuestReviews() {
    const { activeCompanyId } = useAuth();
    const [reviews, setReviews] = useState([]);
    const [loading, setLoading] = useState(true);
    const [fetchingGoogle, setFetchingGoogle] = useState(false);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [selectedPlatform, setSelectedPlatform] = useState('all');
    const [stats, setStats] = useState({
        total: 0,
        average: 0,
        positive: 0,
        negative: 0,
    });
    const [formData, setFormData] = useState({
        platform: 'google',
        guest_name: '',
        rating: 5,
        title: '',
        content: '',
        date: new Date().toISOString().split('T')[0],
        response: '',
        url: '',
    });

    useEffect(() => {
        fetchReviews();
    }, [selectedPlatform, activeCompanyId]);

    const fetchGoogleReviews = async () => {
        try {
            setFetchingGoogle(true);
            const res = await api.get('/guest/reviews/fetch-google');
            toast.success(`${res.data.new_reviews} yeni Google yorumu eklendi`);
            fetchReviews();
        } catch (error) {
            toast.error(error.response?.data?.detail || 'Google yorumları çekilemedi');
        } finally {
            setFetchingGoogle(false);
        }
    };

    const fetchReviews = async () => {
        try {
            setLoading(true);
            const params = selectedPlatform !== 'all' ? { platform: selectedPlatform } : {};
            const res = await api.get('/guest/reviews', { params });
            setReviews(res.data.reviews || []);
            setStats(res.data.stats || { total: 0, average: 0, positive: 0, negative: 0 });
        } catch (error) {
            setReviews([]);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await api.post('/guest/reviews', formData);
            toast.success('Yorum eklendi');
            setDialogOpen(false);
            resetForm();
            fetchReviews();
        } catch (error) {
            toast.error('İşlem başarısız');
        }
    };

    const resetForm = () => {
        setFormData({
            platform: 'google',
            guest_name: '',
            rating: 5,
            title: '',
            content: '',
            date: new Date().toISOString().split('T')[0],
            response: '',
            url: '',
        });
    };

    const getPlatformInfo = (id) => PLATFORMS.find(p => p.id === id) || PLATFORMS[0];

    const renderStars = (rating) => {
        return Array.from({ length: 5 }, (_, i) => (
            <Star
                key={i}
                className={`w-4 h-4 ${i < rating ? 'fill-yellow-400 text-yellow-400' : 'text-slate-300'}`}
            />
        ));
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-heading font-bold text-slate-800">Yorumlar</h1>
                    <p className="text-slate-500 mt-1">Platform yorumları takibi ve yönetimi</p>
                </div>
                <div className="flex gap-2">
                    <Button
                        variant="outline"
                        onClick={fetchGoogleReviews}
                        disabled={fetchingGoogle}
                        data-testid="fetch-google-btn"
                    >
                        {fetchingGoogle ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Download className="w-4 h-4 mr-2" />}
                        Google Yorumları Çek
                    </Button>
                    <Button onClick={() => setDialogOpen(true)} className="bg-orwion-green hover:bg-orwion-green/90" data-testid="add-review-btn">
                        <Plus className="w-4 h-4 mr-2" />
                        Manuel Ekle
                    </Button>
                </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Card>
                    <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-slate-500">Toplam Yorum</p>
                                <p className="text-2xl font-bold text-slate-800">{stats.total}</p>
                            </div>
                            <MessageSquare className="w-8 h-8 text-slate-300" />
                        </div>
                    </CardContent>
                </Card>
                <Card className="border-l-4 border-l-yellow-500">
                    <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-slate-500">Ortalama Puan</p>
                                <div className="flex items-center gap-2">
                                    <p className="text-2xl font-bold text-yellow-600">{stats.average?.toFixed(1) || '0.0'}</p>
                                    <Star className="w-5 h-5 fill-yellow-400 text-yellow-400" />
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>
                <Card className="border-l-4 border-l-green-500">
                    <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-slate-500">Olumlu</p>
                                <p className="text-2xl font-bold text-green-600">{stats.positive}</p>
                            </div>
                            <ThumbsUp className="w-8 h-8 text-green-300" />
                        </div>
                    </CardContent>
                </Card>
                <Card className="border-l-4 border-l-red-500">
                    <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-slate-500">Olumsuz</p>
                                <p className="text-2xl font-bold text-red-600">{stats.negative}</p>
                            </div>
                            <ThumbsDown className="w-8 h-8 text-red-300" />
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Platform Tabs */}
            <Tabs value={selectedPlatform} onValueChange={setSelectedPlatform}>
                <TabsList className="grid grid-cols-5 w-full max-w-2xl">
                    <TabsTrigger value="all" data-testid="tab-all">
                        <Globe className="w-4 h-4 mr-2" />
                        Tümü
                    </TabsTrigger>
                    {PLATFORMS.map(platform => (
                        <TabsTrigger key={platform.id} value={platform.id} data-testid={`tab-${platform.id}`}>
                            <span className="mr-1">{platform.icon}</span>
                            <span className="hidden sm:inline">{platform.name}</span>
                        </TabsTrigger>
                    ))}
                </TabsList>

                <TabsContent value={selectedPlatform} className="mt-4">
                    {loading ? (
                        <div className="flex items-center justify-center py-12">
                            <RefreshCw className="w-8 h-8 animate-spin text-orwion-green" />
                        </div>
                    ) : reviews.length === 0 ? (
                        <Card>
                            <CardContent className="p-12 text-center">
                                <Star className="w-12 h-12 mx-auto text-slate-300 mb-4" />
                                <h3 className="text-lg font-medium text-slate-600">Henüz yorum yok</h3>
                                <p className="text-slate-400 mt-1">Manuel olarak yorum ekleyebilirsiniz</p>
                            </CardContent>
                        </Card>
                    ) : (
                        <div className="grid gap-4">
                            {reviews.map((review) => {
                                const platform = getPlatformInfo(review.platform);
                                return (
                                    <Card key={review.id} className="overflow-hidden">
                                        <div className={`h-1 ${platform.color}`} />
                                        <CardContent className="p-4">
                                            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                                                <div className="flex-1">
                                                    <div className="flex items-center gap-3 mb-2">
                                                        <Badge className={`${platform.color} text-white`}>
                                                            {platform.icon} {platform.name}
                                                        </Badge>
                                                        <div className="flex">{renderStars(review.rating)}</div>
                                                        <span className="text-sm text-slate-500">
                                                            {new Date(review.date).toLocaleDateString('tr-TR')}
                                                        </span>
                                                    </div>
                                                    <h3 className="font-semibold text-slate-800">{review.title || review.guest_name}</h3>
                                                    <p className="text-slate-600 mt-2">{review.content}</p>
                                                    {review.response && (
                                                        <div className="mt-3 p-3 bg-blue-50 rounded-lg border border-blue-100">
                                                            <p className="text-xs text-blue-600 mb-1">Otel Yanıtı:</p>
                                                            <p className="text-sm text-blue-800">{review.response}</p>
                                                        </div>
                                                    )}
                                                </div>
                                                {review.url && (
                                                    <a
                                                        href={review.url}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="text-blue-500 hover:text-blue-600"
                                                    >
                                                        <ExternalLink className="w-5 h-5" />
                                                    </a>
                                                )}
                                            </div>
                                        </CardContent>
                                    </Card>
                                );
                            })}
                        </div>
                    )}
                </TabsContent>
            </Tabs>

            {/* Add Review Dialog */}
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogContent className="max-w-lg">
                    <DialogHeader>
                        <DialogTitle>Yeni Yorum Ekle</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Platform</Label>
                                <Select value={formData.platform} onValueChange={(v) => setFormData(f => ({ ...f, platform: v }))}>
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {PLATFORMS.map(p => (
                                            <SelectItem key={p.id} value={p.id}>{p.icon} {p.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label>Puan</Label>
                                <Select value={String(formData.rating)} onValueChange={(v) => setFormData(f => ({ ...f, rating: parseInt(v) }))}>
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {[5, 4, 3, 2, 1].map(r => (
                                            <SelectItem key={r} value={String(r)}>{'⭐'.repeat(r)}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Misafir Adı</Label>
                                <Input
                                    value={formData.guest_name}
                                    onChange={(e) => setFormData(f => ({ ...f, guest_name: e.target.value }))}
                                    placeholder="John S."
                                    data-testid="input-guest"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>Tarih</Label>
                                <Input
                                    type="date"
                                    value={formData.date}
                                    onChange={(e) => setFormData(f => ({ ...f, date: e.target.value }))}
                                />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label>Başlık</Label>
                            <Input
                                value={formData.title}
                                onChange={(e) => setFormData(f => ({ ...f, title: e.target.value }))}
                                placeholder="Harika bir tatil"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Yorum İçeriği *</Label>
                            <Textarea
                                value={formData.content}
                                onChange={(e) => setFormData(f => ({ ...f, content: e.target.value }))}
                                placeholder="Yorum metni..."
                                rows={3}
                                required
                                data-testid="input-content"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Otel Yanıtı</Label>
                            <Textarea
                                value={formData.response}
                                onChange={(e) => setFormData(f => ({ ...f, response: e.target.value }))}
                                placeholder="Yanıtınız..."
                                rows={2}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Yorum Linki</Label>
                            <Input
                                value={formData.url}
                                onChange={(e) => setFormData(f => ({ ...f, url: e.target.value }))}
                                placeholder="https://..."
                            />
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>İptal</Button>
                            <Button type="submit" className="bg-orwion-green hover:bg-orwion-green/90" data-testid="submit-review">
                                Ekle
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
}

export default GuestReviews;
