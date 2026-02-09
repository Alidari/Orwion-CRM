import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { serviceFormsAPI, ticketsAPI } from '../lib/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../components/ui/dialog';
import { Skeleton } from '../components/ui/skeleton';
import { formatDateTime, getStatusColor, getStatusLabel } from '../lib/utils';
import { toast } from 'sonner';
import { Plus, Search, FileSignature, ChevronRight, Building2, Calendar, User, Loader2, PenTool } from 'lucide-react';

export function ServiceForms() {
    const { isAdmin, isTechnician, isCustomer } = useAuth();
    const navigate = useNavigate();
    const [forms, setForms] = useState([]);
    const [tickets, setTickets] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [dialogOpen, setDialogOpen] = useState(false);
    const [signDialogOpen, setSignDialogOpen] = useState(false);
    const [selectedForm, setSelectedForm] = useState(null);
    const [saving, setSaving] = useState(false);
    const canvasRef = useRef(null);
    const [isDrawing, setIsDrawing] = useState(false);

    const [formData, setFormData] = useState({
        ticket_id: '',
        work_description: '',
        parts_used: [],
        labor_hours: 0,
        technician_notes: ''
    });

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const [formsRes, ticketsRes] = await Promise.all([
                serviceFormsAPI.getAll(),
                (isAdmin || isTechnician) ? ticketsAPI.getAll({ status: 'in_progress' }) : Promise.resolve({ data: [] })
            ]);
            setForms(formsRes.data);
            setTickets(ticketsRes.data);
        } catch (error) {
            console.error('Load error:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleCreateForm = async (e) => {
        e.preventDefault();
        setSaving(true);

        try {
            await serviceFormsAPI.create(formData);
            toast.success('Servis formu oluşturuldu');
            setDialogOpen(false);
            setFormData({ ticket_id: '', work_description: '', parts_used: [], labor_hours: 0, technician_notes: '' });
            loadData();
        } catch (err) {
            toast.error(err.response?.data?.detail || 'Oluşturma başarısız oldu');
        } finally {
            setSaving(false);
        }
    };

    const openSignDialog = (form) => {
        setSelectedForm(form);
        setSignDialogOpen(true);
        setTimeout(() => {
            const canvas = canvasRef.current;
            if (canvas) {
                const ctx = canvas.getContext('2d');
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                ctx.lineWidth = 2;
                ctx.lineCap = 'round';
                ctx.strokeStyle = '#1B3A57';
            }
        }, 100);
    };

    const startDrawing = (e) => {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        const rect = canvas.getBoundingClientRect();
        const x = (e.clientX || e.touches?.[0]?.clientX) - rect.left;
        const y = (e.clientY || e.touches?.[0]?.clientY) - rect.top;
        ctx.beginPath();
        ctx.moveTo(x, y);
        setIsDrawing(true);
    };

    const draw = (e) => {
        if (!isDrawing) return;
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        const rect = canvas.getBoundingClientRect();
        const x = (e.clientX || e.touches?.[0]?.clientX) - rect.left;
        const y = (e.clientY || e.touches?.[0]?.clientY) - rect.top;
        ctx.lineTo(x, y);
        ctx.stroke();
    };

    const stopDrawing = () => {
        setIsDrawing(false);
    };

    const clearSignature = () => {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    };

    const handleSign = async () => {
        const canvas = canvasRef.current;
        const signature = canvas.toDataURL('image/png');
        
        setSaving(true);
        try {
            await serviceFormsAPI.sign(selectedForm.id, signature);
            toast.success('Form imzalandı');
            setSignDialogOpen(false);
            loadData();
        } catch (err) {
            toast.error('İmzalama başarısız oldu');
        } finally {
            setSaving(false);
        }
    };

    const filteredForms = forms.filter(form =>
        form.ticket_title?.toLowerCase().includes(search.toLowerCase()) ||
        form.company_name?.toLowerCase().includes(search.toLowerCase())
    );

    if (loading) {
        return (
            <div className="space-y-4">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-64 w-full" />
            </div>
        );
    }

    return (
        <div className="space-y-6" data-testid="service-forms-page">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="font-heading text-2xl font-bold text-slate-800">Servis Formları</h1>
                    <p className="text-slate-500 text-sm mt-1">Dijital servis formlarını yönetin</p>
                </div>
                {(isAdmin || isTechnician) && tickets.length > 0 && (
                    <Button 
                        className="bg-orwion-green hover:bg-orwion-green-hover" 
                        onClick={() => setDialogOpen(true)}
                        data-testid="create-form-btn"
                    >
                        <Plus className="w-4 h-4 mr-2" />
                        Yeni Form
                    </Button>
                )}
            </div>

            {/* Search */}
            <Card>
                <CardContent className="p-4">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <Input
                            placeholder="Form ara..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="pl-10"
                            data-testid="search-input"
                        />
                    </div>
                </CardContent>
            </Card>

            {/* Forms List */}
            <div className="space-y-4">
                {filteredForms.length > 0 ? (
                    filteredForms.map((form) => (
                        <Card key={form.id} className="hover:shadow-md transition-shadow" data-testid={`form-row-${form.id}`}>
                            <CardContent className="p-4 md:p-6">
                                <div className="flex flex-col md:flex-row md:items-center gap-4">
                                    <div className="flex-1 min-w-0">
                                        <h3 className="font-semibold text-slate-800 truncate mb-1">{form.ticket_title}</h3>
                                        <p className="text-sm text-slate-500 line-clamp-2 mb-2">{form.work_description}</p>
                                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                                            <span className="flex items-center gap-1">
                                                <Building2 className="w-3 h-3" />
                                                {form.company_name}
                                            </span>
                                            <span className="flex items-center gap-1">
                                                <User className="w-3 h-3" />
                                                {form.technician_name}
                                            </span>
                                            <span className="flex items-center gap-1">
                                                <Calendar className="w-3 h-3" />
                                                {formatDateTime(form.created_at)}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <Badge className={getStatusColor(form.status)}>
                                            {getStatusLabel(form.status)}
                                        </Badge>
                                        {form.status === 'draft' && (
                                            <Button
                                                size="sm"
                                                className="bg-orwion-green hover:bg-orwion-green-hover"
                                                onClick={() => openSignDialog(form)}
                                                data-testid={`sign-btn-${form.id}`}
                                            >
                                                <PenTool className="w-4 h-4 mr-1" />
                                                İmzala
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    ))
                ) : (
                    <Card>
                        <CardContent className="p-12 text-center">
                            <FileSignature className="w-12 h-12 mx-auto mb-4 text-slate-300" />
                            <h3 className="font-semibold text-slate-600 mb-1">Servis Formu Bulunamadı</h3>
                            <p className="text-sm text-slate-400">
                                {search ? 'Arama kriterlerine uygun form bulunamadı.' : 'Henüz servis formu oluşturulmamış.'}
                            </p>
                        </CardContent>
                    </Card>
                )}
            </div>

            {/* Create Form Dialog */}
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogContent className="max-w-lg">
                    <DialogHeader>
                        <DialogTitle>Yeni Servis Formu</DialogTitle>
                        <DialogDescription>
                            Servis formu oluşturmak için bilgileri doldurun
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleCreateForm} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="ticket">İlgili Talep *</Label>
                            <Select value={formData.ticket_id} onValueChange={(v) => setFormData({ ...formData, ticket_id: v })}>
                                <SelectTrigger data-testid="ticket-select">
                                    <SelectValue placeholder="Talep seçin" />
                                </SelectTrigger>
                                <SelectContent>
                                    {tickets.map(ticket => (
                                        <SelectItem key={ticket.id} value={ticket.id}>
                                            {ticket.title}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="work_description">Yapılan İşler *</Label>
                            <Textarea
                                id="work_description"
                                value={formData.work_description}
                                onChange={(e) => setFormData({ ...formData, work_description: e.target.value })}
                                placeholder="Yapılan işleri detaylı olarak açıklayın"
                                rows={4}
                                required
                                data-testid="work-description-input"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="labor_hours">Çalışma Süresi (Saat)</Label>
                            <Input
                                id="labor_hours"
                                type="number"
                                min={0}
                                step={0.5}
                                value={formData.labor_hours}
                                onChange={(e) => setFormData({ ...formData, labor_hours: parseFloat(e.target.value) || 0 })}
                                data-testid="labor-hours-input"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="technician_notes">Teknisyen Notları</Label>
                            <Textarea
                                id="technician_notes"
                                value={formData.technician_notes}
                                onChange={(e) => setFormData({ ...formData, technician_notes: e.target.value })}
                                placeholder="Ek notlar"
                                rows={2}
                                data-testid="technician-notes-input"
                            />
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                                İptal
                            </Button>
                            <Button
                                type="submit"
                                className="bg-orwion-green hover:bg-orwion-green-hover"
                                disabled={saving || !formData.ticket_id}
                                data-testid="form-submit-btn"
                            >
                                {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Plus className="w-4 h-4 mr-2" />}
                                Oluştur
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Signature Dialog */}
            <Dialog open={signDialogOpen} onOpenChange={setSignDialogOpen}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>Dijital İmza</DialogTitle>
                        <DialogDescription>
                            Servis formunu onaylamak için imzanızı atın
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                        <div className="border-2 border-dashed border-slate-300 rounded-lg overflow-hidden">
                            <canvas
                                ref={canvasRef}
                                width={400}
                                height={200}
                                className="signature-canvas w-full cursor-crosshair"
                                onMouseDown={startDrawing}
                                onMouseMove={draw}
                                onMouseUp={stopDrawing}
                                onMouseLeave={stopDrawing}
                                onTouchStart={startDrawing}
                                onTouchMove={draw}
                                onTouchEnd={stopDrawing}
                                data-testid="signature-canvas"
                            />
                        </div>
                        <Button
                            variant="outline"
                            onClick={clearSignature}
                            className="w-full"
                            data-testid="clear-signature-btn"
                        >
                            Temizle
                        </Button>
                    </div>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={() => setSignDialogOpen(false)}>
                            İptal
                        </Button>
                        <Button
                            onClick={handleSign}
                            className="bg-orwion-green hover:bg-orwion-green-hover"
                            disabled={saving}
                            data-testid="confirm-sign-btn"
                        >
                            {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <PenTool className="w-4 h-4 mr-2" />}
                            İmzala ve Onayla
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}

export default ServiceForms;
