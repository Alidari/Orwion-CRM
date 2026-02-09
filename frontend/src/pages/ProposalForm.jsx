import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { proposalsAPI, companiesAPI } from '../lib/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Badge } from '../components/ui/badge';
import { Alert, AlertDescription } from '../components/ui/alert';
import { Skeleton } from '../components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { formatDate, formatCurrency, getStatusColor, getStatusLabel } from '../lib/utils';
import { toast } from 'sonner';
import { ArrowLeft, Save, Loader2, AlertTriangle, Trash2, Plus, X, Building2, Calendar, User } from 'lucide-react';

export function ProposalForm() {
    const navigate = useNavigate();
    const { id } = useParams();
    const { isAdmin, isCustomer } = useAuth();
    const isEdit = !!id;

    const [loading, setLoading] = useState(isEdit);
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [companies, setCompanies] = useState([]);
    const [proposal, setProposal] = useState(null);
    const [error, setError] = useState('');

    const [formData, setFormData] = useState({
        title: '',
        company_id: '',
        discount_percent: 0,
        tax_percent: 20,
        notes: '',
        valid_until: '',
        status: 'draft'
    });

    const [lineItems, setLineItems] = useState([
        { description: '', quantity: 1, unit_price: 0, item_type: 'product' }
    ]);

    useEffect(() => {
        loadData();
    }, [id]);

    const loadData = async () => {
        try {
            const [companiesRes] = await Promise.all([
                isAdmin ? companiesAPI.getAll() : Promise.resolve({ data: [] })
            ]);
            setCompanies(companiesRes.data);

            if (isEdit) {
                const proposalRes = await proposalsAPI.getOne(id);
                const proposalData = proposalRes.data;
                setProposal(proposalData);
                setFormData({
                    title: proposalData.title,
                    company_id: proposalData.company_id,
                    discount_percent: proposalData.discount_percent,
                    tax_percent: proposalData.tax_percent,
                    notes: proposalData.notes || '',
                    valid_until: proposalData.valid_until || '',
                    status: proposalData.status
                });
                setLineItems(proposalData.line_items.length > 0 
                    ? proposalData.line_items 
                    : [{ description: '', quantity: 1, unit_price: 0, item_type: 'product' }]
                );
            }
        } catch (err) {
            console.error(err);
            setError('Veri yüklenirken hata oluştu');
        } finally {
            setLoading(false);
        }
    };

    const addLineItem = () => {
        setLineItems([...lineItems, { description: '', quantity: 1, unit_price: 0, item_type: 'product' }]);
    };

    const removeLineItem = (index) => {
        if (lineItems.length > 1) {
            setLineItems(lineItems.filter((_, i) => i !== index));
        }
    };

    const updateLineItem = (index, field, value) => {
        const updated = [...lineItems];
        updated[index][field] = value;
        setLineItems(updated);
    };

    const calculateTotals = () => {
        const subtotal = lineItems.reduce((sum, item) => sum + (item.quantity * item.unit_price), 0);
        const discountAmount = subtotal * (formData.discount_percent / 100);
        const taxable = subtotal - discountAmount;
        const taxAmount = taxable * (formData.tax_percent / 100);
        const total = taxable + taxAmount;
        return { subtotal, discountAmount, taxAmount, total };
    };

    const totals = calculateTotals();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSaving(true);

        const validItems = lineItems.filter(item => item.description.trim());
        if (validItems.length === 0) {
            setError('En az bir kalem eklemelisiniz');
            setSaving(false);
            return;
        }

        try {
            if (isEdit) {
                await proposalsAPI.update(id, { status: formData.status, notes: formData.notes });
                toast.success('Teklif güncellendi');
            } else {
                await proposalsAPI.create({
                    title: formData.title,
                    company_id: formData.company_id,
                    line_items: validItems,
                    discount_percent: formData.discount_percent,
                    tax_percent: formData.tax_percent,
                    notes: formData.notes,
                    valid_until: formData.valid_until || null
                });
                toast.success('Teklif oluşturuldu');
            }
            navigate('/proposals');
        } catch (err) {
            setError(err.response?.data?.detail || 'İşlem başarısız oldu');
        } finally {
            setSaving(false);
        }
    };

    const handleStatusChange = async (status) => {
        try {
            await proposalsAPI.update(id, { status });
            setFormData({ ...formData, status });
            setProposal({ ...proposal, status });
            toast.success('Durum güncellendi');
        } catch (err) {
            toast.error('Güncelleme başarısız oldu');
        }
    };

    const handleDelete = async () => {
        if (!window.confirm('Bu teklifi silmek istediğinizden emin misiniz?')) return;
        
        setDeleting(true);
        try {
            await proposalsAPI.delete(id);
            toast.success('Teklif silindi');
            navigate('/proposals');
        } catch (err) {
            toast.error('Silme işlemi başarısız oldu');
        } finally {
            setDeleting(false);
        }
    };

    if (!isAdmin && !isEdit) {
        navigate('/proposals');
        return null;
    }

    if (loading) {
        return (
            <div className="max-w-4xl mx-auto space-y-4">
                <Skeleton className="h-10 w-32" />
                <Skeleton className="h-96 w-full" />
            </div>
        );
    }

    return (
        <div className="max-w-4xl mx-auto" data-testid="proposal-form-page">
            <Button
                variant="ghost"
                onClick={() => navigate('/proposals')}
                className="mb-4"
                data-testid="back-btn"
            >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Geri
            </Button>

            <Card>
                <CardHeader>
                    <div className="flex items-start justify-between">
                        <div>
                            <CardTitle className="font-heading text-xl">
                                {isEdit ? 'Teklif Detayı' : 'Yeni Teklif'}
                            </CardTitle>
                            <CardDescription>
                                {isEdit ? 'Teklif bilgilerini görüntüleyin' : 'Müşteriniz için yeni teklif oluşturun'}
                            </CardDescription>
                        </div>
                        {isEdit && proposal && (
                            <Badge className={getStatusColor(proposal.status)}>
                                {getStatusLabel(proposal.status)}
                            </Badge>
                        )}
                    </div>
                </CardHeader>
                <CardContent>
                    {isEdit && proposal && (
                        <div className="mb-6 p-4 bg-slate-50 rounded-lg">
                            <div className="flex flex-wrap gap-4 text-sm">
                                <div className="flex items-center gap-2 text-slate-600">
                                    <Building2 className="w-4 h-4" />
                                    {proposal.company_name}
                                </div>
                                <div className="flex items-center gap-2 text-slate-600">
                                    <Calendar className="w-4 h-4" />
                                    {formatDate(proposal.created_at)}
                                </div>
                                <div className="flex items-center gap-2 text-slate-600">
                                    <User className="w-4 h-4" />
                                    {proposal.created_by_name}
                                </div>
                            </div>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-6">
                        {error && (
                            <Alert variant="destructive">
                                <AlertTriangle className="w-4 h-4" />
                                <AlertDescription>{error}</AlertDescription>
                            </Alert>
                        )}

                        {!isEdit && (
                            <>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                    <div className="space-y-2">
                                        <Label htmlFor="title">Teklif Başlığı *</Label>
                                        <Input
                                            id="title"
                                            value={formData.title}
                                            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                                            placeholder="Örn: Network Altyapı Projesi"
                                            required
                                            data-testid="title-input"
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="company">Şirket *</Label>
                                        <Select value={formData.company_id} onValueChange={(v) => setFormData({ ...formData, company_id: v })}>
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
                                </div>

                                {/* Line Items */}
                                <div className="space-y-3">
                                    <div className="flex items-center justify-between">
                                        <Label>Kalemler</Label>
                                        <Button type="button" variant="outline" size="sm" onClick={addLineItem} data-testid="add-item-btn">
                                            <Plus className="w-4 h-4 mr-1" />
                                            Kalem Ekle
                                        </Button>
                                    </div>

                                    <div className="border rounded-lg overflow-hidden">
                                        <Table>
                                            <TableHeader>
                                                <TableRow className="bg-slate-50">
                                                    <TableHead className="w-[40%]">Açıklama</TableHead>
                                                    <TableHead className="w-[15%]">Tür</TableHead>
                                                    <TableHead className="w-[15%] text-center">Miktar</TableHead>
                                                    <TableHead className="w-[20%] text-right">Birim Fiyat</TableHead>
                                                    <TableHead className="w-[10%]"></TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {lineItems.map((item, index) => (
                                                    <TableRow key={index}>
                                                        <TableCell>
                                                            <Input
                                                                value={item.description}
                                                                onChange={(e) => updateLineItem(index, 'description', e.target.value)}
                                                                placeholder="Ürün/Hizmet açıklaması"
                                                                data-testid={`item-desc-${index}`}
                                                            />
                                                        </TableCell>
                                                        <TableCell>
                                                            <Select 
                                                                value={item.item_type} 
                                                                onValueChange={(v) => updateLineItem(index, 'item_type', v)}
                                                            >
                                                                <SelectTrigger data-testid={`item-type-${index}`}>
                                                                    <SelectValue />
                                                                </SelectTrigger>
                                                                <SelectContent>
                                                                    <SelectItem value="product">Ürün</SelectItem>
                                                                    <SelectItem value="labor">İşçilik</SelectItem>
                                                                    <SelectItem value="service">Hizmet</SelectItem>
                                                                </SelectContent>
                                                            </Select>
                                                        </TableCell>
                                                        <TableCell>
                                                            <Input
                                                                type="number"
                                                                min={1}
                                                                value={item.quantity}
                                                                onChange={(e) => updateLineItem(index, 'quantity', parseInt(e.target.value) || 1)}
                                                                className="text-center"
                                                                data-testid={`item-qty-${index}`}
                                                            />
                                                        </TableCell>
                                                        <TableCell>
                                                            <Input
                                                                type="number"
                                                                min={0}
                                                                step={0.01}
                                                                value={item.unit_price}
                                                                onChange={(e) => updateLineItem(index, 'unit_price', parseFloat(e.target.value) || 0)}
                                                                className="text-right"
                                                                data-testid={`item-price-${index}`}
                                                            />
                                                        </TableCell>
                                                        <TableCell>
                                                            <Button
                                                                type="button"
                                                                variant="ghost"
                                                                size="icon"
                                                                onClick={() => removeLineItem(index)}
                                                                disabled={lineItems.length === 1}
                                                                data-testid={`remove-item-${index}`}
                                                            >
                                                                <X className="w-4 h-4" />
                                                            </Button>
                                                        </TableCell>
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                    <div className="space-y-2">
                                        <Label htmlFor="discount">İndirim (%)</Label>
                                        <Input
                                            id="discount"
                                            type="number"
                                            min={0}
                                            max={100}
                                            step={0.1}
                                            value={formData.discount_percent}
                                            onChange={(e) => setFormData({ ...formData, discount_percent: parseFloat(e.target.value) || 0 })}
                                            data-testid="discount-input"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="tax">KDV (%)</Label>
                                        <Input
                                            id="tax"
                                            type="number"
                                            min={0}
                                            max={100}
                                            step={0.1}
                                            value={formData.tax_percent}
                                            onChange={(e) => setFormData({ ...formData, tax_percent: parseFloat(e.target.value) || 0 })}
                                            data-testid="tax-input"
                                        />
                                    </div>
                                </div>
                            </>
                        )}

                        {/* Totals */}
                        {(isEdit ? proposal?.line_items : lineItems.some(i => i.description)) && (
                            <div className="bg-slate-50 rounded-lg p-4 space-y-2">
                                {isEdit && proposal?.line_items && (
                                    <div className="mb-4 space-y-2">
                                        {proposal.line_items.map((item, i) => (
                                            <div key={i} className="flex justify-between text-sm">
                                                <span className="text-slate-600">{item.description} x {item.quantity}</span>
                                                <span>{formatCurrency(item.quantity * item.unit_price)}</span>
                                            </div>
                                        ))}
                                        <hr className="my-2" />
                                    </div>
                                )}
                                <div className="flex justify-between text-sm">
                                    <span className="text-slate-600">Ara Toplam</span>
                                    <span>{formatCurrency(isEdit ? proposal?.subtotal : totals.subtotal)}</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-slate-600">İndirim ({isEdit ? proposal?.discount_percent : formData.discount_percent}%)</span>
                                    <span className="text-red-600">-{formatCurrency(isEdit ? proposal?.discount_amount : totals.discountAmount)}</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-slate-600">KDV ({isEdit ? proposal?.tax_percent : formData.tax_percent}%)</span>
                                    <span>{formatCurrency(isEdit ? proposal?.tax_amount : totals.taxAmount)}</span>
                                </div>
                                <hr />
                                <div className="flex justify-between font-semibold text-lg">
                                    <span>Toplam</span>
                                    <span className="text-orwion-green">{formatCurrency(isEdit ? proposal?.total : totals.total)}</span>
                                </div>
                            </div>
                        )}

                        <div className="space-y-2">
                            <Label htmlFor="notes">Notlar (Opsiyonel)</Label>
                            <Textarea
                                id="notes"
                                value={formData.notes}
                                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                                placeholder="Teklif ile ilgili ek notlar"
                                rows={3}
                                data-testid="notes-input"
                            />
                        </div>

                        {isEdit && isAdmin && (
                            <div className="space-y-2">
                                <Label>Durum Güncelle</Label>
                                <div className="flex flex-wrap gap-2">
                                    {['draft', 'sent', 'approved', 'rejected'].map(status => (
                                        <Button
                                            key={status}
                                            type="button"
                                            variant={formData.status === status ? "default" : "outline"}
                                            size="sm"
                                            onClick={() => handleStatusChange(status)}
                                            className={formData.status === status ? 'bg-orwion-green hover:bg-orwion-green-hover' : ''}
                                            data-testid={`status-btn-${status}`}
                                        >
                                            {getStatusLabel(status)}
                                        </Button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {isCustomer && isEdit && proposal?.status === 'sent' && (
                            <div className="flex gap-3">
                                <Button
                                    type="button"
                                    className="bg-green-600 hover:bg-green-700"
                                    onClick={() => handleStatusChange('approved')}
                                    data-testid="approve-btn"
                                >
                                    Onayla
                                </Button>
                                <Button
                                    type="button"
                                    variant="destructive"
                                    onClick={() => handleStatusChange('rejected')}
                                    data-testid="reject-btn"
                                >
                                    Reddet
                                </Button>
                            </div>
                        )}

                        {isAdmin && (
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
                                    onClick={() => navigate('/proposals')}
                                    data-testid="cancel-btn"
                                >
                                    İptal
                                </Button>
                                {isEdit && (
                                    <Button
                                        type="button"
                                        variant="destructive"
                                        onClick={handleDelete}
                                        disabled={deleting}
                                        className="ml-auto"
                                        data-testid="delete-btn"
                                    >
                                        {deleting ? (
                                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                        ) : (
                                            <Trash2 className="w-4 h-4 mr-2" />
                                        )}
                                        Sil
                                    </Button>
                                )}
                            </div>
                        )}
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}

export default ProposalForm;
