import React, { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Badge } from '../components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Textarea } from '../components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import {
    Plus, Calendar, Clock, Users, Utensils, Phone, RefreshCw, Edit, Trash2, MessageSquare, Upload, Image as ImageIcon
} from 'lucide-react';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';

const RESTAURANTS = [
    { id: 'pruva', name: 'Pruva Restaurant', description: 'Deniz manzaralı ana restoran', color: 'bg-blue-500' },
    { id: 'filika', name: 'Filika Restaurant', description: 'Akdeniz mutfağı', color: 'bg-orange-500' },
    { id: 'italian', name: 'Italian Restaurant', description: 'İtalyan mutfağı', color: 'bg-green-500' },
];

const CATEGORIES = [
    { id: 'starter', name: 'Başlangıç' },
    { id: 'main', name: 'Ana Yemek' },
    { id: 'dessert', name: 'Tatlı' },
    { id: 'drink', name: 'İçecek' },
];

const TIME_SLOTS = ['12:00', '12:30', '13:00', '13:30', '14:00', '19:00', '19:30', '20:00', '20:30', '21:00', '21:30'];

export function GuestReservations() {
    const { activeCompanyId } = useAuth();
    const [reservations, setReservations] = useState([]);
    const [restaurants, setRestaurants] = useState([]);
    const [loading, setLoading] = useState(true);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [menuDialogOpen, setMenuDialogOpen] = useState(false);
    const [menuItemDialogOpen, setMenuItemDialogOpen] = useState(false);
    const [editingReservation, setEditingReservation] = useState(null);
    const [selectedRestaurant, setSelectedRestaurant] = useState(null);
    const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
    const [activeTab, setActiveTab] = useState('reservations');
    const [formData, setFormData] = useState({
        guestName: '', roomNumber: '', phone: '', restaurant: 'pruva',
        date: new Date().toISOString().split('T')[0], time: '19:00', guestsCount: 2, notes: '',
    });
    const [menuItemForm, setMenuItemForm] = useState({ name: '', description: '', price: 0, category: 'main' });

    useEffect(() => { fetchReservations(); fetchRestaurants(); }, [selectedDate, activeCompanyId]);

    const fetchRestaurants = async () => {
        try { const res = await api.get('/restaurants'); setRestaurants(res.data); } catch (e) { console.error(e); }
    };

    const fetchReservations = async () => {
        try {
            setLoading(true);
            const res = await api.get('/guest/reservations', { params: { date: selectedDate } });
            setReservations(res.data);
        } catch (e) { setReservations([]); } finally { setLoading(false); }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (editingReservation) {
                await api.put(`/guest/reservations/${editingReservation.id}`, formData);
                toast.success('Rezervasyon güncellendi');
            } else {
                await api.post('/guest/reservations', formData);
                toast.success('Rezervasyon oluşturuldu ve WhatsApp gönderildi');
            }
            setDialogOpen(false); resetForm(); fetchReservations();
        } catch (error) { toast.error(error.response?.data?.detail || 'İşlem başarısız'); }
    };

    const handleAddMenuItem = async (e) => {
        e.preventDefault();
        if (!selectedRestaurant) return;
        try {
            await api.post(`/restaurants/${selectedRestaurant.id}/menu`, menuItemForm);
            toast.success('Menü öğesi eklendi');
            setMenuItemDialogOpen(false);
            setMenuItemForm({ name: '', description: '', price: 0, category: 'main' });
            fetchRestaurants();
        } catch (e) { toast.error('Ekleme başarısız'); }
    };

    const handleDeleteMenuItem = async (itemId) => {
        if (!window.confirm('Bu menü öğesini silmek istediğinize emin misiniz?')) return;
        try { await api.delete(`/restaurants/menu/${itemId}`); toast.success('Menü öğesi silindi'); fetchRestaurants(); } catch (e) { toast.error('Silme başarısız'); }
    };

    const handleImageUpload = async (itemId, file) => {
        const fd = new FormData(); fd.append('file', file);
        try {
            await api.post(`/restaurants/menu/${itemId}/upload-image`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
            toast.success('Resim yüklendi'); fetchRestaurants();
        } catch (e) { toast.error('Yükleme başarısız'); }
    };

    const handleStatusChange = async (id, status) => {
        try { await api.put(`/guest/reservations/${id}`, { status }); toast.success('Durum güncellendi'); fetchReservations(); } catch (e) { toast.error('Güncelleme başarısız'); }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Rezervasyonu silmek istediğinize emin misiniz?')) return;
        try { await api.delete(`/guest/reservations/${id}`); toast.success('Rezervasyon silindi'); fetchReservations(); } catch (e) { toast.error('Silme başarısız'); }
    };

    const handleEdit = (reservation) => {
        setEditingReservation(reservation);
        setFormData({ guestName: reservation.guestName, roomNumber: reservation.roomNumber, phone: reservation.phone || '', restaurant: reservation.restaurant, date: reservation.date, time: reservation.time, guestsCount: reservation.guestsCount, notes: reservation.notes || '' });
        setDialogOpen(true);
    };

    const resetForm = () => {
        setEditingReservation(null);
        setFormData({ guestName: '', roomNumber: '', phone: '', restaurant: 'pruva', date: selectedDate, time: '19:00', guestsCount: 2, notes: '' });
    };

    const openNewDialog = () => { resetForm(); setFormData(f => ({ ...f, date: selectedDate })); setDialogOpen(true); };
    const openMenuDialog = (restaurant) => { setSelectedRestaurant(restaurant); setMenuDialogOpen(true); };
    const getRestaurantName = (id) => RESTAURANTS.find(r => r.id === id)?.name || id;
    const getCategoryName = (id) => CATEGORIES.find(c => c.id === id)?.name || id;

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-heading font-bold text-slate-800">A la Carte</h1>
                    <p className="text-slate-500 mt-1">Restoran ve rezervasyon yönetimi</p>
                </div>
            </div>

            <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsList className="grid w-full grid-cols-2 max-w-md">
                    <TabsTrigger value="reservations"><Calendar className="w-4 h-4 mr-2" />Rezervasyonlar</TabsTrigger>
                    <TabsTrigger value="restaurants"><Utensils className="w-4 h-4 mr-2" />Restoranlar & Menü</TabsTrigger>
                </TabsList>

                {/* Reservations Tab */}
                <TabsContent value="reservations" className="space-y-4">
                    <div className="flex justify-between items-center">
                        <Input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} className="w-40" />
                        <Button onClick={openNewDialog} className="bg-orwion-green hover:bg-orwion-green/90"><Plus className="w-4 h-4 mr-2" />Yeni Rezervasyon</Button>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <Card><CardContent className="p-4"><p className="text-sm text-slate-500">Toplam</p><p className="text-2xl font-bold text-slate-800">{reservations.length}</p></CardContent></Card>
                        <Card className="border-l-4 border-l-yellow-500"><CardContent className="p-4"><p className="text-sm text-slate-500">Bekleyen</p><p className="text-2xl font-bold text-yellow-600">{reservations.filter(r => r.status === 'pending').length}</p></CardContent></Card>
                        <Card className="border-l-4 border-l-green-500"><CardContent className="p-4"><p className="text-sm text-slate-500">Onaylı</p><p className="text-2xl font-bold text-green-600">{reservations.filter(r => r.status === 'confirmed').length}</p></CardContent></Card>
                        <Card className="border-l-4 border-l-blue-500"><CardContent className="p-4"><p className="text-sm text-slate-500">Toplam Kişi</p><p className="text-2xl font-bold text-blue-600">{reservations.reduce((sum, r) => sum + (r.guestsCount || 0), 0)}</p></CardContent></Card>
                    </div>

                    <Card>
                        <CardContent className="p-0">
                            {loading ? (
                                <div className="flex items-center justify-center py-12"><RefreshCw className="w-8 h-8 animate-spin text-orwion-green" /></div>
                            ) : reservations.length === 0 ? (
                                <div className="text-center py-12"><Utensils className="w-12 h-12 mx-auto text-slate-300 mb-4" /><h3 className="text-lg font-medium text-slate-600">Bu tarihte rezervasyon yok</h3></div>
                            ) : (
                                <Table>
                                    <TableHeader><TableRow><TableHead>Misafir</TableHead><TableHead>Oda</TableHead><TableHead>Restoran</TableHead><TableHead>Saat</TableHead><TableHead>Kişi</TableHead><TableHead>WhatsApp</TableHead><TableHead>Durum</TableHead><TableHead>İşlemler</TableHead></TableRow></TableHeader>
                                    <TableBody>
                                        {reservations.map((r) => (
                                            <TableRow key={r.id}>
                                                <TableCell><div><p className="font-medium">{r.guestName}</p>{r.phone && <p className="text-xs text-slate-500">{r.phone}</p>}</div></TableCell>
                                                <TableCell><Badge variant="outline">{r.roomNumber}</Badge></TableCell>
                                                <TableCell>{getRestaurantName(r.restaurant)}</TableCell>
                                                <TableCell><div className="flex items-center gap-1"><Clock className="w-3 h-3 text-slate-400" />{r.time}</div></TableCell>
                                                <TableCell><div className="flex items-center gap-1"><Users className="w-3 h-3 text-slate-400" />{r.guestsCount}</div></TableCell>
                                                <TableCell>{r.whatsappSent ? <Badge className="bg-green-500"><MessageSquare className="w-3 h-3 mr-1" />Gönderildi</Badge> : <Badge variant="outline">-</Badge>}</TableCell>
                                                <TableCell>
                                                    <Select value={r.status || 'pending'} onValueChange={(v) => handleStatusChange(r.id, v)}>
                                                        <SelectTrigger className="w-[120px] h-8"><SelectValue /></SelectTrigger>
                                                        <SelectContent><SelectItem value="pending">Bekliyor</SelectItem><SelectItem value="confirmed">Onaylı</SelectItem><SelectItem value="completed">Tamamlandı</SelectItem><SelectItem value="cancelled">İptal</SelectItem></SelectContent>
                                                    </Select>
                                                </TableCell>
                                                <TableCell><div className="flex gap-1"><Button variant="ghost" size="icon" onClick={() => handleEdit(r)}><Edit className="w-4 h-4" /></Button><Button variant="ghost" size="icon" className="text-red-500" onClick={() => handleDelete(r.id)}><Trash2 className="w-4 h-4" /></Button></div></TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* Restaurants Tab */}
                <TabsContent value="restaurants" className="space-y-4">
                    <div className="grid md:grid-cols-3 gap-4">
                        {RESTAURANTS.map(restaurant => {
                            const data = restaurants.find(r => r.id === restaurant.id) || restaurant;
                            return (
                                <Card key={restaurant.id} className="overflow-hidden">
                                    <div className={`h-2 ${restaurant.color}`} />
                                    <CardHeader>
                                        <CardTitle className="flex items-center gap-2"><Utensils className="w-5 h-5" />{restaurant.name}</CardTitle>
                                        <CardDescription>{restaurant.description}</CardDescription>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="flex items-center justify-between mb-4">
                                            <Badge variant="outline">{data.itemCount || 0} menü öğesi</Badge>
                                            <Button size="sm" onClick={() => openMenuDialog(data)} data-testid={`menu-${restaurant.id}`}>Menüyü Düzenle</Button>
                                        </div>
                                        {data.menuItems && data.menuItems.slice(0, 3).map(item => (
                                            <div key={item.id} className="flex items-center gap-2 py-2 border-t">
                                                {item.imageUrl ? <img src={item.imageUrl} alt={item.name} className="w-10 h-10 rounded object-cover" /> : <div className="w-10 h-10 rounded bg-slate-100 flex items-center justify-center"><ImageIcon className="w-5 h-5 text-slate-400" /></div>}
                                                <div className="flex-1"><p className="text-sm font-medium">{item.name}</p><p className="text-xs text-slate-500">{item.price} TL</p></div>
                                            </div>
                                        ))}
                                    </CardContent>
                                </Card>
                            );
                        })}
                    </div>
                </TabsContent>
            </Tabs>

            {/* Reservation Dialog */}
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogContent className="max-w-md">
                    <DialogHeader><DialogTitle>{editingReservation ? 'Rezervasyon Düzenle' : 'Yeni Rezervasyon'}</DialogTitle></DialogHeader>
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2"><Label>Misafir Adı *</Label><Input value={formData.guestName} onChange={(e) => setFormData(f => ({ ...f, guestName: e.target.value }))} required /></div>
                            <div className="space-y-2"><Label>Oda No *</Label><Input value={formData.roomNumber} onChange={(e) => setFormData(f => ({ ...f, roomNumber: e.target.value }))} required /></div>
                        </div>
                        <div className="space-y-2"><Label>Telefon (WhatsApp için)</Label><Input value={formData.phone} onChange={(e) => setFormData(f => ({ ...f, phone: e.target.value }))} placeholder="+905551234567" /></div>
                        <div className="space-y-2"><Label>Restoran</Label><Select value={formData.restaurant} onValueChange={(v) => setFormData(f => ({ ...f, restaurant: v }))}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{RESTAURANTS.map(r => <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>)}</SelectContent></Select></div>
                        <div className="grid grid-cols-3 gap-4">
                            <div className="space-y-2"><Label>Tarih</Label><Input type="date" value={formData.date} onChange={(e) => setFormData(f => ({ ...f, date: e.target.value }))} /></div>
                            <div className="space-y-2"><Label>Saat</Label><Select value={formData.time} onValueChange={(v) => setFormData(f => ({ ...f, time: v }))}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{TIME_SLOTS.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent></Select></div>
                            <div className="space-y-2"><Label>Kişi</Label><Input type="number" min="1" value={formData.guestsCount} onChange={(e) => setFormData(f => ({ ...f, guestsCount: parseInt(e.target.value) || 1 }))} /></div>
                        </div>
                        <div className="space-y-2"><Label>Notlar</Label><Textarea value={formData.notes} onChange={(e) => setFormData(f => ({ ...f, notes: e.target.value }))} rows={2} /></div>
                        {formData.phone && <div className="bg-green-50 p-3 rounded-lg border border-green-200"><p className="text-sm text-green-700"><MessageSquare className="w-4 h-4 inline mr-1" />Rezervasyon onayı WhatsApp ile misafire gönderilecek.</p></div>}
                        <DialogFooter><Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>İptal</Button><Button type="submit" className="bg-orwion-green hover:bg-orwion-green/90">{editingReservation ? 'Güncelle' : 'Oluştur'}</Button></DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Menu Dialog */}
            <Dialog open={menuDialogOpen} onOpenChange={setMenuDialogOpen}>
                <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                    <DialogHeader><DialogTitle>{selectedRestaurant?.name} - Menü</DialogTitle></DialogHeader>
                    <div className="space-y-4">
                        <Button onClick={() => setMenuItemDialogOpen(true)} className="bg-orwion-green hover:bg-orwion-green/90"><Plus className="w-4 h-4 mr-2" />Yemek Ekle</Button>
                        {CATEGORIES.map(category => {
                            const items = selectedRestaurant?.menuItems?.filter(i => i.category === category.id) || [];
                            if (items.length === 0) return null;
                            return (
                                <div key={category.id}>
                                    <h3 className="font-semibold text-slate-700 mb-2">{category.name}</h3>
                                    <div className="grid gap-2">
                                        {items.map(item => (
                                            <div key={item.id} className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                                                {item.imageUrl ? <img src={item.imageUrl} alt={item.name} className="w-16 h-16 rounded object-cover" /> : (
                                                    <label className="w-16 h-16 rounded bg-slate-200 flex items-center justify-center cursor-pointer hover:bg-slate-300">
                                                        <Upload className="w-6 h-6 text-slate-400" />
                                                        <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files[0] && handleImageUpload(item.id, e.target.files[0])} />
                                                    </label>
                                                )}
                                                <div className="flex-1"><p className="font-medium">{item.name}</p>{item.description && <p className="text-sm text-slate-500">{item.description}</p>}<p className="text-sm font-semibold text-orwion-green">{item.price} TL</p></div>
                                                <Button variant="ghost" size="icon" className="text-red-500" onClick={() => handleDeleteMenuItem(item.id)}><Trash2 className="w-4 h-4" /></Button>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </DialogContent>
            </Dialog>

            {/* Add Menu Item Dialog */}
            <Dialog open={menuItemDialogOpen} onOpenChange={setMenuItemDialogOpen}>
                <DialogContent className="max-w-md">
                    <DialogHeader><DialogTitle>Yeni Menü Öğesi</DialogTitle></DialogHeader>
                    <form onSubmit={handleAddMenuItem} className="space-y-4">
                        <div className="space-y-2"><Label>Yemek Adı *</Label><Input value={menuItemForm.name} onChange={(e) => setMenuItemForm(f => ({ ...f, name: e.target.value }))} required /></div>
                        <div className="space-y-2"><Label>Açıklama</Label><Textarea value={menuItemForm.description} onChange={(e) => setMenuItemForm(f => ({ ...f, description: e.target.value }))} rows={2} /></div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2"><Label>Fiyat (TL)</Label><Input type="number" step="0.01" value={menuItemForm.price} onChange={(e) => setMenuItemForm(f => ({ ...f, price: parseFloat(e.target.value) || 0 }))} /></div>
                            <div className="space-y-2"><Label>Kategori</Label><Select value={menuItemForm.category} onValueChange={(v) => setMenuItemForm(f => ({ ...f, category: v }))}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{CATEGORIES.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent></Select></div>
                        </div>
                        <DialogFooter><Button type="button" variant="outline" onClick={() => setMenuItemDialogOpen(false)}>İptal</Button><Button type="submit" className="bg-orwion-green hover:bg-orwion-green/90">Ekle</Button></DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
}

export default GuestReservations;
