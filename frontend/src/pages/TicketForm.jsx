import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ticketsAPI, companiesAPI, assetsAPI, usersAPI } from '../lib/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Badge } from '../components/ui/badge';
import { Alert, AlertDescription } from '../components/ui/alert';
import { Skeleton } from '../components/ui/skeleton';
import { formatDateTime, getStatusColor, getStatusLabel, getPriorityColor, getPriorityLabel } from '../lib/utils';
import { toast } from 'sonner';
import { ArrowLeft, Save, Loader2, Building2, Calendar, User, AlertTriangle } from 'lucide-react';

export function TicketForm() {
    const navigate = useNavigate();
    const { id } = useParams();
    const { user, isAdmin, isCustomer } = useAuth();
    const isEdit = !!id;

    const [loading, setLoading] = useState(isEdit);
    const [saving, setSaving] = useState(false);
    const [companies, setCompanies] = useState([]);
    const [assets, setAssets] = useState([]);
    const [technicians, setTechnicians] = useState([]);
    const [ticket, setTicket] = useState(null);
    const [error, setError] = useState('');

    const [formData, setFormData] = useState({
        title: '',
        description: '',
        company_id: user?.company_id || '',
        asset_id: '',
        priority: 'medium',
        status: 'pending',
        assigned_to: ''
    });

    useEffect(() => {
        loadData();
    }, [id]);

    const loadData = async () => {
        try {
            const promises = [companiesAPI.getAll()];
            if (isAdmin) promises.push(usersAPI.getTechnicians());
            if (isEdit) promises.push(ticketsAPI.getOne(id));

            const results = await Promise.all(promises);
            setCompanies(results[0].data);

            if (isAdmin) setTechnicians(results[1]?.data || []);

            if (isEdit) {
                const ticketData = isAdmin ? results[2].data : results[1].data;
                setTicket(ticketData);
                setFormData({
                    title: ticketData.title,
                    description: ticketData.description,
                    company_id: ticketData.company_id,
                    asset_id: ticketData.asset_id || '',
                    priority: ticketData.priority,
                    status: ticketData.status,
                    assigned_to: ticketData.assigned_to || ''
                });

                const assetsRes = await assetsAPI.getAll({ company_id: ticketData.company_id });
                setAssets(assetsRes.data);
            } else if (user?.company_id) {
                const assetsRes = await assetsAPI.getAll({ company_id: user.company_id });
                setAssets(assetsRes.data);
            }
        } catch (err) {
            console.error(err);
            setError('Veri yüklenirken hata oluştu');
        } finally {
            setLoading(false);
        }
    };

    const handleCompanyChange = async (companyId) => {
        setFormData({ ...formData, company_id: companyId, asset_id: '' });
        try {
            const res = await assetsAPI.getAll({ company_id: companyId });
            setAssets(res.data);
        } catch (err) {
            console.error(err);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSaving(true);

        try {
            if (isEdit) {
                await ticketsAPI.update(id, {
                    status: formData.status,
                    assigned_to: formData.assigned_to || null,
                    priority: formData.priority
                });
                toast.success('Talep güncellendi');
            } else {
                await ticketsAPI.create({
                    title: formData.title,
                    description: formData.description,
                    company_id: formData.company_id,
                    asset_id: formData.asset_id || null,
                    priority: formData.priority
                });
                toast.success('Talep oluşturuldu');
            }
            navigate('/tickets');
        } catch (err) {
            setError(err.response?.data?.detail || 'İşlem başarısız oldu');
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="max-w-3xl mx-auto space-y-4">
                <Skeleton className="h-10 w-32" />
                <Skeleton className="h-96 w-full" />
            </div>
        );
    }

    return (
        <div className="max-w-3xl mx-auto" data-testid="ticket-form-page">
            <Button
                variant="ghost"
                onClick={() => navigate('/tickets')}
                className="mb-4"
                data-testid="back-btn"
            >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Geri
            </Button>

            <Card>
                <CardHeader>
                    <CardTitle className="font-heading text-xl">
                        {isEdit ? 'Talep Detayı' : 'Yeni Servis Talebi'}
                    </CardTitle>
                    <CardDescription>
                        {isEdit ? 'Talep bilgilerini görüntüleyin ve güncelleyin' : 'Teknik destek talebi oluşturun'}
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {isEdit && ticket && (
                        <div className="mb-6 p-4 bg-slate-50 rounded-lg space-y-2">
                            <div className="flex flex-wrap gap-4 text-sm">
                                <div className="flex items-center gap-2 text-slate-600">
                                    <Building2 className="w-4 h-4" />
                                    {ticket.company_name}
                                </div>
                                <div className="flex items-center gap-2 text-slate-600">
                                    <Calendar className="w-4 h-4" />
                                    {formatDateTime(ticket.created_at)}
                                </div>
                                <div className="flex items-center gap-2 text-slate-600">
                                    <User className="w-4 h-4" />
                                    {ticket.created_by_name}
                                </div>
                            </div>
                            <div className="flex gap-2">
                                <Badge className={getStatusColor(ticket.status)}>{getStatusLabel(ticket.status)}</Badge>
                                <Badge variant="outline" className={getPriorityColor(ticket.priority)}>{getPriorityLabel(ticket.priority)}</Badge>
                            </div>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-5">
                        {error && (
                            <Alert variant="destructive">
                                <AlertTriangle className="w-4 h-4" />
                                <AlertDescription>{error}</AlertDescription>
                            </Alert>
                        )}

                        {!isEdit && (
                            <>
                                <div className="space-y-2">
                                    <Label htmlFor="title">Başlık *</Label>
                                    <Input
                                        id="title"
                                        value={formData.title}
                                        onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                                        placeholder="Sorunu kısaca açıklayın"
                                        required
                                        data-testid="title-input"
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="description">Açıklama *</Label>
                                    <Textarea
                                        id="description"
                                        value={formData.description}
                                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                        placeholder="Sorunu detaylı olarak açıklayın"
                                        rows={4}
                                        required
                                        data-testid="description-input"
                                    />
                                </div>

                                {isAdmin && (
                                    <div className="space-y-2">
                                        <Label htmlFor="company">Şirket *</Label>
                                        <Select value={formData.company_id} onValueChange={handleCompanyChange}>
                                            <SelectTrigger data-testid="company-select">
                                                <SelectValue placeholder="Şirket seçin" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {companies.map(company => (
                                                    <SelectItem key={company.id} value={company.id}>
                                                        {company.name}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                )}

                                {assets.length > 0 && (
                                    <div className="space-y-2">
                                        <Label htmlFor="asset">İlgili Varlık (Opsiyonel)</Label>
                                        <Select value={formData.asset_id} onValueChange={(v) => setFormData({ ...formData, asset_id: v })}>
                                            <SelectTrigger data-testid="asset-select">
                                                <SelectValue placeholder="Varlık seçin" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {assets.map(asset => (
                                                    <SelectItem key={asset.id} value={asset.id}>
                                                        {asset.name} - {asset.serial_number}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                )}
                            </>
                        )}

                        <div className="space-y-2">
                            <Label htmlFor="priority">Öncelik</Label>
                            <Select value={formData.priority} onValueChange={(v) => setFormData({ ...formData, priority: v })}>
                                <SelectTrigger data-testid="priority-select">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="low">Düşük</SelectItem>
                                    <SelectItem value="medium">Orta</SelectItem>
                                    <SelectItem value="high">Yüksek</SelectItem>
                                    <SelectItem value="urgent">Acil</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        {isEdit && isAdmin && (
                            <>
                                <div className="space-y-2">
                                    <Label htmlFor="status">Durum</Label>
                                    <Select value={formData.status} onValueChange={(v) => setFormData({ ...formData, status: v })}>
                                        <SelectTrigger data-testid="status-select">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="pending">Beklemede</SelectItem>
                                            <SelectItem value="assigned">Atandı</SelectItem>
                                            <SelectItem value="in_progress">Devam Ediyor</SelectItem>
                                            <SelectItem value="completed">Tamamlandı</SelectItem>
                                            <SelectItem value="cancelled">İptal Edildi</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="assigned_to">Teknisyen Ata</Label>
                                    <Select value={formData.assigned_to} onValueChange={(v) => setFormData({ ...formData, assigned_to: v })}>
                                        <SelectTrigger data-testid="technician-select">
                                            <SelectValue placeholder="Teknisyen seçin" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {technicians.map(tech => (
                                                <SelectItem key={tech.id} value={tech.id}>
                                                    {tech.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </>
                        )}

                        {isEdit && ticket?.description && (
                            <div className="space-y-2">
                                <Label>Talep Açıklaması</Label>
                                <div className="p-4 bg-slate-50 rounded-lg text-sm text-slate-600">
                                    {ticket.description}
                                </div>
                            </div>
                        )}

                        <div className="flex gap-3 pt-4">
                            <Button
                                type="submit"
                                className="bg-orwion-green hover:bg-orwion-green-hover"
                                disabled={saving}
                                data-testid="submit-btn"
                            >
                                {saving ? (
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                ) : (
                                    <Save className="w-4 h-4 mr-2" />
                                )}
                                {isEdit ? 'Güncelle' : 'Oluştur'}
                            </Button>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => navigate('/tickets')}
                                data-testid="cancel-btn"
                            >
                                İptal
                            </Button>
                        </div>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}

export default TicketForm;
