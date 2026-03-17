import React, { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Badge } from '../components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import {
    Plus,
    UserPlus,
    Hotel,
    MessageSquare,
    Phone,
    Calendar,
    Search,
    RefreshCw,
    Send,
    CheckCircle,
    Clock,
    User,
    Home,
    Mail,
    AlertTriangle,
    Edit3,
    Trash2,
    ExternalLink,
    ChevronRight,
    MapPin
} from 'lucide-react';
import api, { whatsappAPI } from '../lib/api';
import { ScrollArea } from '../components/ui/scroll-area';
import { Separator } from '../components/ui/separator';

export function CRMGuests() {
    const { activeCompanyId } = useAuth();
    const [guests, setGuests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedGuest, setSelectedGuest] = useState(null);
    const [detailsOpen, setDetailsOpen] = useState(false);
    const [isEdit, setIsEdit] = useState(false);
    const [formData, setFormData] = useState({
        name: '',
        roomNumber: '',
        phone: '',
        email: '',
        checkInDate: new Date().toISOString().split('T')[0],
        checkOutDate: '',
        notes: '',
    });
    const [whatsappPreview, setWhatsappPreview] = useState(null);
    const [previewLoading, setPreviewLoading] = useState(false);

    useEffect(() => {
        fetchGuests();
    }, [activeCompanyId]);

    const fetchGuests = async () => {
        try {
            setLoading(true);
            const res = await api.get('/crm/guests');
            setGuests(res.data);
        } catch (error) {
            // API yoksa boş liste göster
            setGuests([]);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (isEdit) {
                await api.patch(`/crm/guests/${selectedGuest.id}`, formData);
                toast.success('Misafir bilgileri güncellendi');
            } else {
                await api.post('/crm/guests', formData);
                toast.success('Misafir eklendi ve WhatsApp gönderildi');
            }
            setDialogOpen(false);
            resetForm();
            fetchGuests();
        } catch (error) {
            toast.error(error.response?.data?.detail || 'İşlem başarısız');
        }
    };

    const handleEdit = (guest) => {
        setSelectedGuest(guest);
        setIsEdit(true);
        setFormData({
            name: guest.name || '',
            roomNumber: guest.roomNumber || '',
            phone: guest.phone || '',
            email: guest.email || '',
            checkInDate: guest.checkInDate ? new Date(guest.checkInDate).toISOString().split('T')[0] : '',
            checkOutDate: guest.checkOutDate ? new Date(guest.checkOutDate).toISOString().split('T')[0] : '',
            notes: guest.notes || '',
        });
        setDialogOpen(true);
    };

    const handleViewDetails = async (guest) => {
        try {
            const res = await api.get(`/crm/guests/${guest.id}`);
            setSelectedGuest(res.data);
            setDetailsOpen(true);
        } catch (error) {
            toast.error('Misafir detayları alınamadı');
        }
    };

    const handleDelete = async (guest) => {
        if (!window.confirm(`${guest.name} isimli misafiri silmek istediğinize emin misiniz?`)) return;
        try {
            await api.delete(`/crm/guests/${guest.id}`);
            toast.success('Misafir silindi');
            fetchGuests();
            if (detailsOpen) setDetailsOpen(false);
        } catch (error) {
            toast.error('Silme işlemi başarısız');
        }
    };

    const sendWelcomeMessage = async (guestId) => {
        try {
            await api.post(`/crm/guests/${guestId}/welcome`);
            toast.success('Hoşgeldiniz mesajı gönderildi');
            fetchGuests();
        } catch (error) {
            toast.error('Mesaj gönderilemedi');
        }
    };

    const resetForm = () => {
        setFormData({
            name: '',
            roomNumber: '',
            phone: '',
            email: '',
            checkInDate: new Date().toISOString().split('T')[0],
            checkOutDate: '',
            notes: '',
        });
        setWhatsappPreview(null);
    };

    const fetchPreview = async () => {
        if (!formData.name || !formData.roomNumber) return;
        try {
            setPreviewLoading(true);
            const res = await whatsappAPI.previewRule({
                eventName: 'GUEST_CREATED',
                systemData: {
                    name: formData.name,
                    roomNumber: formData.roomNumber,
                    hotelName: 'Orwion Hotel'
                }
            });
            setWhatsappPreview(res.data);
        } catch (error) {
            console.error('Preview error:', error);
        } finally {
            setPreviewLoading(false);
        }
    };

    useEffect(() => {
        if (dialogOpen && !isEdit) {
            const timer = setTimeout(fetchPreview, 500);
            return () => clearTimeout(timer);
        }
    }, [formData.name, formData.roomNumber, dialogOpen, isEdit]);

    const filteredGuests = guests.filter(g =>
        g.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        g.roomNumber?.includes(searchTerm) ||
        g.phone?.includes(searchTerm)
    );

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const checkingOutToday = filteredGuests.filter(g => {
        if (!g.checkOutDate) return false;
        const d = new Date(g.checkOutDate);
        d.setHours(0, 0, 0, 0);
        return d.getTime() === today.getTime();
    });

    const pastGuests = filteredGuests.filter(g => {
        if (!g.checkOutDate) return false;
        const d = new Date(g.checkOutDate);
        d.setHours(0, 0, 0, 0);
        return d.getTime() < today.getTime();
    });

    const activeGuests = filteredGuests.filter(g => {
        if (!g.checkOutDate) return true;
        const d = new Date(g.checkOutDate);
        d.setHours(0, 0, 0, 0);
        return d.getTime() > today.getTime();
    });

    // Helper to get guest status and priority for sorting
    const getGuestStatus = (guest) => {
        if (!guest.checkOutDate) return { label: 'Aktif', priority: 1, color: 'bg-green-50/50' };
        const d = new Date(guest.checkOutDate);
        d.setHours(0, 0, 0, 0);
        const time = d.getTime();
        const todayTime = today.getTime();

        if (time === todayTime) return { label: 'Bugün Çıkış', priority: 0, color: 'bg-amber-50/50' };
        if (time < todayTime) return { label: 'Geçmiş', priority: 2, color: 'bg-slate-50/50 opacity-75' };
        return { label: 'Aktif', priority: 1, color: 'bg-green-50/50' };
    };

    const sortedAllGuests = [...filteredGuests].sort((a, b) => {
        return getGuestStatus(a).priority - getGuestStatus(b).priority;
    });

    const renderGuestTable = (data, isAll = false) => (
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead>Misafir</TableHead>
                    <TableHead>Oda</TableHead>
                    <TableHead>Telefon</TableHead>
                    <TableHead>Giriş/Çıkış</TableHead>
                    <TableHead>WhatsApp</TableHead>
                    <TableHead className="text-right">Talepler</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {data.map((guest) => {
                    const status = getGuestStatus(guest);
                    return (
                        <TableRow
                            key={guest.id}
                            data-testid={`guest-${guest.id}`}
                            className={`${isAll ? status.color : ''} cursor-pointer hover:bg-slate-50 transition-colors`}
                            onClick={() => handleViewDetails(guest)}
                        >
                            <TableCell>
                                <div className="flex items-center gap-3">
                                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${status.priority === 0 ? 'bg-amber-100 text-amber-600' :
                                        status.priority === 2 ? 'bg-slate-200 text-slate-500' : 'bg-orwion-green/10 text-orwion-green'
                                        }`}>
                                        <User className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <p className="font-medium text-slate-800">{guest.name}</p>
                                            {isAll && (
                                                <Badge variant="secondary" className={`text-[10px] h-4 px-1 ${status.priority === 0 ? 'bg-amber-100 text-amber-700' :
                                                    status.priority === 2 ? 'bg-slate-100 text-slate-600' : 'bg-green-100 text-green-700'
                                                    }`}>
                                                    {status.label}
                                                </Badge>
                                            )}
                                        </div>
                                        <div className="flex flex-col gap-1 mt-0.5">
                                            {guest.email && (
                                                <p className="text-xs text-slate-500">{guest.email}</p>
                                            )}
                                            {!activeCompanyId && guest.company?.name && (
                                                <div className="flex items-center">
                                                    <Badge variant="outline" className="text-[10px] font-medium bg-slate-100/50 text-slate-600 border-slate-200 hover:bg-slate-100 transition-colors">
                                                        <Hotel className="w-3 h-3 mr-1.5 opacity-70" />
                                                        {guest.company.name}
                                                    </Badge>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </TableCell>
                            <TableCell>
                                <Badge variant="outline" className="font-mono">
                                    <Home className="w-3 h-3 mr-1" />
                                    {guest.roomNumber}
                                </Badge>
                            </TableCell>
                            <TableCell>
                                <div className="flex items-center gap-1 text-sm">
                                    <Phone className="w-3 h-3 text-slate-400" />
                                    {guest.phone || '-'}
                                </div>
                            </TableCell>
                            <TableCell>
                                <div className="text-sm">
                                    <div className="flex items-center gap-1 text-green-600">
                                        <Calendar className="w-3 h-3" />
                                        {guest.checkInDate && new Date(guest.checkInDate).toLocaleDateString('tr-TR')}
                                    </div>
                                    {guest.checkOutDate && (
                                        <div className={`flex items-center gap-1 mt-1 ${new Date(guest.checkOutDate).toDateString() === new Date().toDateString()
                                            ? "text-amber-600 font-bold animate-pulse"
                                            : new Date(guest.checkOutDate).getTime() < today.getTime()
                                                ? "text-slate-400"
                                                : "text-red-600"
                                            }`}>
                                            <Calendar className="w-3 h-3" />
                                            {new Date(guest.checkOutDate).toLocaleDateString('tr-TR')}
                                            {new Date(guest.checkOutDate).toDateString() === new Date().toDateString() && (
                                                <AlertTriangle className="w-4 h-4 ml-1 text-amber-500 fill-amber-500/10" title="Bugün Çıkış Yapacak" />
                                            )}
                                        </div>
                                    )}
                                </div>
                            </TableCell>
                            <TableCell>
                                {guest.welcomeSent ? (
                                    <Badge className="bg-green-500">
                                        <CheckCircle className="w-3 h-3 mr-1" />
                                        Gönderildi
                                    </Badge>
                                ) : (
                                    <Badge variant="outline" className="text-yellow-600 border-yellow-300">
                                        <Clock className="w-3 h-3 mr-1" />
                                        Bekliyor
                                    </Badge>
                                )}
                            </TableCell>
                            <TableCell className="text-right">
                                <div className="flex items-center justify-end gap-3">
                                    <div className="flex items-center gap-1.5 px-2 py-1 bg-amber-50 rounded-md border border-amber-100" title="Bekleyen Talepler">
                                        <Clock className="w-3.5 h-3.5 text-amber-600" />
                                        <span className="text-xs font-bold text-amber-700">{guest.stats?.pending || 0}</span>
                                    </div>
                                    <div className="flex items-center gap-1.5 px-2 py-1 bg-green-50 rounded-md border border-green-100" title="Tamamlanan Talepler">
                                        <CheckCircle className="w-3.5 h-3.5 text-green-600" />
                                        <span className="text-xs font-bold text-green-700">{guest.stats?.completed || 0}</span>
                                    </div>
                                    <ChevronRight className="w-4 h-4 text-slate-300" />
                                </div>
                            </TableCell>
                        </TableRow>
                    );
                })}
            </TableBody>
        </Table>
    );

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-heading font-bold text-slate-800">Misafirler</h1>
                    <p className="text-slate-500 mt-1">Otel misafir yönetimi ve WhatsApp bildirimleri</p>
                </div>
                <Button
                    onClick={() => {
                        setIsEdit(false);
                        resetForm();
                        setDialogOpen(true);
                    }}
                    className="bg-orwion-green hover:bg-orwion-green/90"
                    data-testid="add-guest-btn"
                >
                    <UserPlus className="w-4 h-4 mr-2" />
                    Yeni Misafir
                </Button>
            </div>

            {/* Info Card */}
            <Card className="bg-gradient-to-r from-green-50 to-emerald-50 border-green-200">
                <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                        <MessageSquare className="w-5 h-5 text-green-600 mt-0.5" />
                        <div>
                            <h3 className="font-semibold text-green-800">Otomatik WhatsApp Bildirimi</h3>
                            <p className="text-sm text-green-700 mt-1">
                                Yeni misafir eklendiğinde otomatik olarak "Hoşgeldiniz" WhatsApp mesajı gönderilir.
                                Misafirler bu mesaja yanıt vererek istek ve şikayetlerini iletebilir.
                            </p>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Search */}
            <div className="flex gap-4">
                <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <Input
                        placeholder="Misafir adı, oda no veya telefon ara..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10"
                        data-testid="search-guests"
                    />
                </div>
            </div>

            {/* Guests Table with Tabs */}
            <Tabs defaultValue="all" className="w-full">
                <TabsList className="grid w-full grid-cols-4 mb-4">
                    <TabsTrigger value="all">Tümü</TabsTrigger>
                    <TabsTrigger value="today" className="relative">
                        Bugün Ayrılacaklar
                        {checkingOutToday.length > 0 && (
                            <Badge className="ml-2 bg-amber-500 hover:bg-amber-500 text-[10px] h-5 px-1.5 min-w-[20px] justify-center">
                                {checkingOutToday.length}
                            </Badge>
                        )}
                    </TabsTrigger>
                    <TabsTrigger value="active">
                        Aktif Konaklayanlar
                        {activeGuests.length > 0 && (
                            <Badge variant="secondary" className="ml-2 text-[10px] h-5 px-1.5 min-w-[20px] justify-center">
                                {activeGuests.length}
                            </Badge>
                        )}
                    </TabsTrigger>
                    <TabsTrigger value="past">Geçmiş Misafirler</TabsTrigger>
                </TabsList>

                <Card>
                    <CardContent className="p-0">
                        {loading ? (
                            <div className="flex items-center justify-center py-12">
                                <RefreshCw className="w-8 h-8 animate-spin text-orwion-green" />
                            </div>
                        ) : (
                            <>
                                <TabsContent value="all" className="mt-0">
                                    {sortedAllGuests.length === 0 ? (
                                        <div className="text-center py-12">
                                            <User className="w-12 h-12 mx-auto text-slate-300 mb-4" />
                                            <h3 className="text-lg font-medium text-slate-600">Henüz misafir yok</h3>
                                        </div>
                                    ) : renderGuestTable(sortedAllGuests, true)}
                                </TabsContent>

                                <TabsContent value="today" className="mt-0">
                                    {checkingOutToday.length === 0 ? (
                                        <div className="text-center py-12">
                                            <Calendar className="w-12 h-12 mx-auto text-slate-300 mb-4" />
                                            <h3 className="text-lg font-medium text-slate-600">Bugün çıkış yapacak misafir yok</h3>
                                        </div>
                                    ) : renderGuestTable(checkingOutToday)}
                                </TabsContent>

                                <TabsContent value="active" className="mt-0">
                                    {activeGuests.length === 0 ? (
                                        <div className="text-center py-12">
                                            <User className="w-12 h-12 mx-auto text-slate-300 mb-4" />
                                            <h3 className="text-lg font-medium text-slate-600">Aktif konaklayan misafir yok</h3>
                                        </div>
                                    ) : renderGuestTable(activeGuests)}
                                </TabsContent>

                                <TabsContent value="past" className="mt-0">
                                    {pastGuests.length === 0 ? (
                                        <div className="text-center py-12">
                                            <Clock className="w-12 h-12 mx-auto text-slate-300 mb-4" />
                                            <h3 className="text-lg font-medium text-slate-600">Geçmiş misafir kaydı yok</h3>
                                        </div>
                                    ) : renderGuestTable(pastGuests)}
                                </TabsContent>
                            </>
                        )}
                    </CardContent>
                </Card>
            </Tabs>

            {/* Add Guest Dialog */}
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>{isEdit ? 'Misafir Bilgilerini Düzenle' : 'Yeni Misafir Ekle'}</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="name">Misafir Adı *</Label>
                            <Input
                                id="name"
                                value={formData.name}
                                onChange={(e) => setFormData(f => ({ ...f, name: e.target.value }))}
                                placeholder="John Smith"
                                required
                                data-testid="input-guest-name"
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="room_number">Oda No *</Label>
                                <Input
                                    id="room_number"
                                    value={formData.roomNumber}
                                    onChange={(e) => setFormData(f => ({ ...f, roomNumber: e.target.value }))}
                                    placeholder="101"
                                    required
                                    data-testid="input-room"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="phone">Telefon (WhatsApp)</Label>
                                <Input
                                    id="phone"
                                    value={formData.phone}
                                    onChange={(e) => setFormData(f => ({ ...f, phone: e.target.value }))}
                                    placeholder="+905551234567"
                                    data-testid="input-phone"
                                />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="email">E-posta</Label>
                            <Input
                                id="email"
                                type="email"
                                value={formData.email}
                                onChange={(e) => setFormData(f => ({ ...f, email: e.target.value }))}
                                placeholder="john@example.com"
                                data-testid="input-email"
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="check_in_date">Giriş Tarihi</Label>
                                <Input
                                    id="check_in_date"
                                    type="date"
                                    value={formData.checkInDate}
                                    onChange={(e) => setFormData(f => ({ ...f, checkInDate: e.target.value }))}
                                    data-testid="input-checkin"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="check_out_date">Çıkış Tarihi</Label>
                                <Input
                                    id="check_out_date"
                                    type="date"
                                    value={formData.checkOutDate}
                                    onChange={(e) => setFormData(f => ({ ...f, checkOutDate: e.target.value }))}
                                    data-testid="input-checkout"
                                />
                            </div>
                        </div>

                        {!isEdit && (
                            <div className="space-y-2">
                                <Label className="text-xs text-slate-500 uppercase tracking-wider">Mesaj Önizleme</Label>
                                <div className="bg-slate-50 rounded-xl border border-slate-200 p-4 relative min-h-[100px]">
                                    {previewLoading ? (
                                        <div className="absolute inset-0 flex items-center justify-center bg-slate-50/50 rounded-xl">
                                            <RefreshCw className="w-5 h-5 animate-spin text-slate-400" />
                                        </div>
                                    ) : whatsappPreview?.content ? (
                                        <div className="space-y-2">
                                            <div className="flex justify-between items-center">
                                                <Badge variant="outline" className="text-[10px] bg-white">
                                                    {whatsappPreview.templateName}
                                                </Badge>
                                                <span className="text-[10px] text-slate-400">{whatsappPreview.language}</span>
                                            </div>
                                            <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                                                {whatsappPreview.content}
                                            </p>
                                        </div>
                                    ) : (
                                        <div className="flex flex-col items-center justify-center h-full text-center py-4">
                                            <MessageSquare className="w-5 h-5 text-slate-300 mb-2" />
                                            <p className="text-xs text-slate-400">
                                                {formData.name && formData.roomNumber ? 'Önizleme yükleniyor...' : 'Önizleme için isim ve oda no girin'}
                                            </p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}

                        <div className="bg-green-50 p-3 rounded-lg border border-green-200">
                            <p className="text-sm text-green-700">
                                <MessageSquare className="w-4 h-4 inline mr-1" />
                                Telefon numarası girilirse misafire otomatik "Hoşgeldiniz" WhatsApp mesajı gönderilecektir.
                            </p>
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                                İptal
                            </Button>
                            <Button type="submit" className="bg-orwion-green hover:bg-orwion-green/90" data-testid="submit-guest">
                                {isEdit ? 'Güncelle' : 'Ekle ve Mesaj Gönder'}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Guest Detail View */}
            <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
                <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col p-0 overflow-hidden">
                    {selectedGuest && (
                        <>
                            <DialogHeader className="p-6 pb-2 border-b">
                                <div className="flex justify-between items-start">
                                    <div className="flex gap-4">
                                        <div className="w-16 h-16 rounded-2xl bg-orwion-green/10 flex items-center justify-center">
                                            <User className="w-8 h-8 text-orwion-green" />
                                        </div>
                                        <div>
                                            <DialogTitle className="text-2xl font-bold">{selectedGuest.name}</DialogTitle>
                                            <div className="flex items-center gap-2 mt-1">
                                                <Badge variant="outline" className="bg-slate-50">
                                                    <Home className="w-3 h-3 mr-1" />
                                                    Oda {selectedGuest.roomNumber}
                                                </Badge>
                                                <div className={`text-xs px-2 py-0.5 rounded-full font-medium ${getGuestStatus(selectedGuest).priority === 0 ? 'bg-amber-100 text-amber-700' :
                                                    getGuestStatus(selectedGuest).priority === 2 ? 'bg-slate-100 text-slate-600' : 'bg-green-100 text-green-700'
                                                    }`}>
                                                    {getGuestStatus(selectedGuest).label}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex gap-2">
                                        <Button variant="outline" size="sm" onClick={() => handleEdit(selectedGuest)}>
                                            <Edit3 className="w-4 h-4 mr-1" />
                                            Düzenle
                                        </Button>
                                        <Button variant="outline" size="sm" className="text-red-600 hover:text-red-700" onClick={() => handleDelete(selectedGuest)}>
                                            <Trash2 className="w-4 h-4" />
                                        </Button>
                                    </div>
                                </div>
                            </DialogHeader>

                            <ScrollArea className="flex-1 p-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                    {/* Left Column: Guest Info */}
                                    <div className="space-y-6">
                                        <div className="space-y-4">
                                            <h3 className="font-semibold text-slate-900 border-l-4 border-orwion-green pl-2">İletişim Bilgileri</h3>
                                            <div className="space-y-3">
                                                <div className="flex items-center gap-3 text-slate-600">
                                                    <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center">
                                                        <Phone className="w-4 h-4" />
                                                    </div>
                                                    <div>
                                                        <p className="text-xs text-slate-400">Telefon</p>
                                                        <p className="text-sm font-medium">{selectedGuest.phone || 'Belirtilmemiş'}</p>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-3 text-slate-600">
                                                    <div className="w-8 h-8 rounded-lg bg-slate-50 flex items-center justify-center">
                                                        <Mail className="w-4 h-4" />
                                                    </div>
                                                    <div>
                                                        <p className="text-xs text-slate-400">E-posta</p>
                                                        <p className="text-sm font-medium">{selectedGuest.email || 'Belirtilmemiş'}</p>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="space-y-4">
                                            <h3 className="font-semibold text-slate-900 border-l-4 border-orwion-green pl-2">Konaklama Bilgileri</h3>
                                            <div className="grid grid-cols-2 gap-4">
                                                <div className="p-3 bg-green-50/50 rounded-xl border border-green-100/50">
                                                    <p className="text-xs text-green-600 font-medium mb-1">Giriş Tarihi</p>
                                                    <p className="font-semibold text-slate-800">{new Date(selectedGuest.checkInDate).toLocaleDateString('tr-TR')}</p>
                                                </div>
                                                <div className={`p-3 rounded-xl border ${getGuestStatus(selectedGuest).priority === 0 ? 'bg-amber-50 border-amber-100' : 'bg-red-50/50 border-red-100/50'
                                                    }`}>
                                                    <p className={`text-xs font-medium mb-1 ${getGuestStatus(selectedGuest).priority === 0 ? 'text-amber-600' : 'text-red-600'
                                                        }`}>Çıkış Tarihi</p>
                                                    <p className="font-semibold text-slate-800">
                                                        {selectedGuest.checkOutDate ? new Date(selectedGuest.checkOutDate).toLocaleDateString('tr-TR') : 'Belirtilmemiş'}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>

                                        {selectedGuest.notes && (
                                            <div className="space-y-4">
                                                <h3 className="font-semibold text-slate-900 border-l-4 border-orwion-green pl-2">Misafir Notları</h3>
                                                <div className="bg-slate-50 p-4 rounded-xl text-sm text-slate-600 italic">
                                                    "{selectedGuest.notes}"
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    {/* Right Column: Guest Requests */}
                                    <div className="space-y-4">
                                        <div className="flex justify-between items-center">
                                            <h3 className="font-semibold text-slate-900 border-l-4 border-orwion-green pl-2">Misafir Talepleri</h3>
                                            <Badge variant="secondary">{selectedGuest.requests?.length || 0} Talep</Badge>
                                        </div>

                                        <div className="space-y-3">
                                            {(!selectedGuest.requests || selectedGuest.requests.length === 0) ? (
                                                <div className="text-center py-12 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200">
                                                    <MessageSquare className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                                                    <p className="text-xs text-slate-400">Henüz bir talep bulunmuyor</p>
                                                </div>
                                            ) : (
                                                selectedGuest.requests.map((req) => (
                                                    <div key={req.id} className="p-3 bg-white border border-slate-100 rounded-xl hover:shadow-sm transition-all group">
                                                        <div className="flex justify-between items-start mb-2">
                                                            <Badge className={
                                                                req.status === 'resolved' || req.status === 'completed' ? 'bg-green-500' :
                                                                    req.status === 'in_progress' ? 'bg-blue-500' : 'bg-amber-500'
                                                            }>
                                                                {req.status === 'resolved' ? 'Tamamlandı' :
                                                                    req.status === 'in_progress' ? 'İşlemde' : 'Bekliyor'}
                                                            </Badge>
                                                            <span className="text-[10px] text-slate-400">
                                                                {new Date(req.createdAt).toLocaleDateString('tr-TR')}
                                                            </span>
                                                        </div>
                                                        <p className="text-sm font-medium text-slate-800 line-clamp-2">{req.originalMessage}</p>
                                                        {req.department && (
                                                            <div className="mt-2 text-[10px] text-slate-500 flex items-center gap-1 uppercase tracking-wider font-semibold">
                                                                <MapPin className="w-3 h-3" />
                                                                {req.department}
                                                            </div>
                                                        )}
                                                    </div>
                                                ))
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </ScrollArea>

                            <div className="p-4 bg-slate-50 border-t flex justify-between items-center">
                                <p className="text-[10px] text-slate-400 italic">Oluşturulma: {new Date(selectedGuest.createdAt).toLocaleString('tr-TR')}</p>
                                <Button variant="secondary" size="sm" onClick={() => setDetailsOpen(false)}>Kapat</Button>
                            </div>
                        </>
                    )}
                </DialogContent>
            </Dialog>
        </div >
    );
}

export default CRMGuests;
