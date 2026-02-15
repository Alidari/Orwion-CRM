import React, { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Badge } from '../components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import {
    Plus,
    UserPlus,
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
    Mail
} from 'lucide-react';
import api from '../lib/api';

export function CRMGuests() {
    const [guests, setGuests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [formData, setFormData] = useState({
        name: '',
        roomNumber: '',
        phone: '',
        email: '',
        checkInDate: new Date().toISOString().split('T')[0],
        checkOutDate: '',
        notes: '',
    });

    useEffect(() => {
        fetchGuests();
    }, []);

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
            await api.post('/crm/guests', formData);
            toast.success('Misafir eklendi ve WhatsApp gönderildi');
            setDialogOpen(false);
            resetForm();
            fetchGuests();
        } catch (error) {
            toast.error(error.response?.data?.detail || 'İşlem başarısız');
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
    };

    const filteredGuests = guests.filter(g =>
        g.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        g.roomNumber?.includes(searchTerm) ||
        g.phone?.includes(searchTerm)
    );

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-heading font-bold text-slate-800">Misafirler</h1>
                    <p className="text-slate-500 mt-1">Otel misafir yönetimi ve WhatsApp bildirimleri</p>
                </div>
                <Button onClick={() => setDialogOpen(true)} className="bg-orwion-green hover:bg-orwion-green/90" data-testid="add-guest-btn">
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

            {/* Guests Table */}
            <Card>
                <CardContent className="p-0">
                    {loading ? (
                        <div className="flex items-center justify-center py-12">
                            <RefreshCw className="w-8 h-8 animate-spin text-orwion-green" />
                        </div>
                    ) : filteredGuests.length === 0 ? (
                        <div className="text-center py-12">
                            <User className="w-12 h-12 mx-auto text-slate-300 mb-4" />
                            <h3 className="text-lg font-medium text-slate-600">Henüz misafir yok</h3>
                            <p className="text-slate-400 mt-1">Yeni misafir ekleyerek başlayın</p>
                        </div>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Misafir</TableHead>
                                    <TableHead>Oda</TableHead>
                                    <TableHead>Telefon</TableHead>
                                    <TableHead>Giriş/Çıkış</TableHead>
                                    <TableHead>WhatsApp</TableHead>
                                    <TableHead>İşlemler</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredGuests.map((guest) => (
                                    <TableRow key={guest.id} data-testid={`guest-${guest.id}`}>
                                        <TableCell>
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-full bg-orwion-green/10 flex items-center justify-center">
                                                    <User className="w-5 h-5 text-orwion-green" />
                                                </div>
                                                <div>
                                                    <p className="font-medium text-slate-800">{guest.name}</p>
                                                    {guest.email && (
                                                        <p className="text-xs text-slate-500">{guest.email}</p>
                                                    )}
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
                                                    <div className="flex items-center gap-1 text-red-600 mt-1">
                                                        <Calendar className="w-3 h-3" />
                                                        {new Date(guest.checkOutDate).toLocaleDateString('tr-TR')}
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
                                        <TableCell>
                                            {!guest.welcomeSent && guest.phone && (
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => sendWelcomeMessage(guest.id)}
                                                    data-testid={`send-welcome-${guest.id}`}
                                                >
                                                    <Send className="w-4 h-4 mr-1" />
                                                    Mesaj Gönder
                                                </Button>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>

            {/* Add Guest Dialog */}
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>Yeni Misafir Ekle</DialogTitle>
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
                                Ekle ve Mesaj Gönder
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
}

export default CRMGuests;
