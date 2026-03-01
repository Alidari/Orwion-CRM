import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Badge } from '../components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import {
    Plus,
    Save,
    Download,
    FileSpreadsheet,
    FileText,
    Trash2,
    RefreshCw,
    Wine,
    Coffee,
    Utensils,
    Waves,
    Umbrella,
    Music,
    Building,
    Calculator,
    Calendar,
    Euro,
    Banknote
} from 'lucide-react';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';

const BAR_CONFIG = {
    'lobby': { name: 'Lobby Bar', icon: Coffee, color: 'bg-amber-500' },
    'servis': { name: 'Servis Bar', icon: Utensils, color: 'bg-blue-500' },
    'vitamin': { name: 'Vitamin Bar', icon: Wine, color: 'bg-green-500' },
    'havuz': { name: 'Havuz Bar', icon: Waves, color: 'bg-cyan-500' },
    'plaj': { name: 'Plaj Bar', icon: Umbrella, color: 'bg-orange-500' },
    'amfi': { name: 'Amfi Bar', icon: Music, color: 'bg-purple-500' },
    'teras': { name: 'Teras Bar', icon: Building, color: 'bg-slate-600' },
};

const DEFAULT_PRODUCTS = [
    { name: 'Efes Pilsen', unit: 'Şişe' },
    { name: 'Efes Fıçı', unit: 'Litre' },
    { name: 'Tuborg', unit: 'Şişe' },
    { name: 'Corona', unit: 'Şişe' },
    { name: 'Heineken', unit: 'Şişe' },
    { name: 'Vodka', unit: 'Şişe' },
    { name: 'Rakı', unit: 'Şişe' },
    { name: 'Viski', unit: 'Şişe' },
    { name: 'Cin', unit: 'Şişe' },
    { name: 'Rom', unit: 'Şişe' },
    { name: 'Tekila', unit: 'Şişe' },
    { name: 'Şarap Kırmızı', unit: 'Şişe' },
    { name: 'Şarap Beyaz', unit: 'Şişe' },
    { name: 'Kola', unit: 'Şişe' },
    { name: 'Fanta', unit: 'Şişe' },
    { name: 'Sprite', unit: 'Şişe' },
    { name: 'Soda', unit: 'Şişe' },
    { name: 'Meyve Suyu', unit: 'Litre' },
    { name: 'Su', unit: 'Şişe' },
    { name: 'Çay', unit: 'Bardak' },
    { name: 'Kahve', unit: 'Fincan' },
];

export function BarStock() {
    const { activeCompanyId } = useAuth();
    const { barId } = useParams();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [stockItems, setStockItems] = useState([]);
    const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
    const [euroRate, setEuroRate] = useState(36.5); // Varsayılan Euro kuru (Updated)

    const barConfig = BAR_CONFIG[barId] || BAR_CONFIG['lobby'];
    const BarIcon = barConfig.icon;

    useEffect(() => {
        fetchStockData();
    }, [barId, selectedDate, activeCompanyId]);

    const fetchStockData = async () => {
        try {
            setLoading(true);
            const res = await api.get(`/bar-stock/${barId}`, { params: { date: selectedDate } });

            // Veri gelse de gelmese de Euro kurunu güncelle
            if (res.data.euroRate) {
                setEuroRate(res.data.euroRate);
            }

            if (res.data && res.data.items && res.data.items.length > 0) {
                setStockItems(res.data.items);
            } else {
                // Varsayılan ürün listesi
                setStockItems(DEFAULT_PRODUCTS.map(p => ({
                    productName: p.name,
                    unit: p.unit,
                    yesterdayRemaining: 0,
                    received: 0,
                    todayCount: 0,
                    consumption: 0,
                    unitPriceTl: 0,
                    totalCostTl: 0,
                    totalCostEur: 0,
                })));
            }
        } catch (error) {
            // API henüz yoksa varsayılan liste
            setStockItems(DEFAULT_PRODUCTS.map(p => ({
                productName: p.name,
                unit: p.unit,
                yesterdayRemaining: 0,
                received: 0,
                todayCount: 0,
                consumption: 0,
                unitPriceTl: 0,
                totalCostTl: 0,
                totalCostEur: 0,
            })));
        } finally {
            setLoading(false);
        }
    };

    const updateItem = (index, field, value) => {
        const newItems = [...stockItems];
        const numValue = parseFloat(value) || 0;
        newItems[index][field] = numValue;

        // Otomatik hesaplamalar
        const item = newItems[index];
        // Tüketim = Dünden kalan + Çekilen - Bugün sayılan
        item.consumption = (item.yesterdayRemaining || 0) + (item.received || 0) - (item.todayCount || 0);
        if (item.consumption < 0) item.consumption = 0;

        // Toplam maliyet TL
        item.totalCostTl = item.consumption * (item.unitPriceTl || 0);

        // Toplam maliyet Euro
        item.totalCostEur = euroRate > 0 ? item.totalCostTl / euroRate : 0;

        setStockItems(newItems);
    };

    const addNewProduct = () => {
        setStockItems([...stockItems, {
            productName: 'Yeni Ürün',
            unit: 'Adet',
            yesterdayRemaining: 0,
            received: 0,
            todayCount: 0,
            consumption: 0,
            unitPriceTl: 0,
            totalCostTl: 0,
            totalCostEur: 0,
        }]);
    };

    const removeProduct = (index) => {
        const newItems = stockItems.filter((_, i) => i !== index);
        setStockItems(newItems);
    };

    const handleSave = async () => {
        try {
            setSaving(true);
            await api.post(`/bar-stock/${barId}`, {
                date: selectedDate,
                euroRate: euroRate,
                items: stockItems,
            });
            toast.success('Stok kaydedildi');
        } catch (error) {
            toast.error('Kaydetme başarısız');
        } finally {
            setSaving(false);
        }
    };

    const exportToExcel = async () => {
        try {
            const res = await api.get(`/bar-stock/${barId}/export`, {
                params: { date: selectedDate, format: 'xlsx' },
                responseType: 'blob'
            });
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `${barConfig.name}_${selectedDate}.xlsx`);
            document.body.appendChild(link);
            link.click();
            link.remove();
            toast.success('Excel indirildi');
        } catch (error) {
            toast.error('Export başarısız');
        }
    };

    const exportToPDF = async () => {
        try {
            const res = await api.get(`/bar-stock/${barId}/export`, {
                params: { date: selectedDate, format: 'pdf' },
                responseType: 'blob'
            });
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `${barConfig.name}_${selectedDate}.pdf`);
            document.body.appendChild(link);
            link.click();
            link.remove();
            toast.success('PDF indirildi');
        } catch (error) {
            toast.error('Export başarısız');
        }
    };

    // Toplamlar
    const totals = stockItems.reduce((acc, item) => ({
        consumption: acc.consumption + (item.consumption || 0),
        totalTl: acc.totalTl + (item.totalCostTl || 0),
        totalEur: acc.totalEur + (item.totalCostEur || 0),
    }), { consumption: 0, totalTl: 0, totalEur: 0 });

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="flex items-center gap-3">
                    <div className={`p-3 rounded-xl ${barConfig.color} text-white`}>
                        <BarIcon className="w-6 h-6" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-heading font-bold text-slate-800">{barConfig.name}</h1>
                        <p className="text-slate-500">Günlük Stok Sayımı</p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <Input
                        type="date"
                        value={selectedDate}
                        onChange={(e) => setSelectedDate(e.target.value)}
                        className="w-40"
                        data-testid="date-picker"
                    />
                    <Button variant="outline" onClick={exportToExcel} data-testid="export-excel">
                        <FileSpreadsheet className="w-4 h-4 mr-2" />
                        Excel
                    </Button>
                    <Button variant="outline" onClick={exportToPDF} data-testid="export-pdf">
                        <FileText className="w-4 h-4 mr-2" />
                        PDF
                    </Button>
                    <Button onClick={handleSave} disabled={saving} className="bg-orwion-green hover:bg-orwion-green/90" data-testid="save-stock">
                        <Save className="w-4 h-4 mr-2" />
                        {saving ? 'Kaydediliyor...' : 'Kaydet'}
                    </Button>
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card>
                    <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-slate-500">Euro Kuru</p>
                                <div className="flex items-center gap-2 mt-1">
                                    <Euro className="w-4 h-4 text-blue-500" />
                                    <Input
                                        type="number"
                                        step="0.01"
                                        value={euroRate}
                                        onChange={(e) => setEuroRate(parseFloat(e.target.value) || 0)}
                                        className="w-24 h-8"
                                        data-testid="euro-rate"
                                    />
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-slate-500">Toplam Tüketim</p>
                                <p className="text-2xl font-bold text-slate-800">{totals.consumption.toFixed(0)}</p>
                            </div>
                            <Calculator className="w-8 h-8 text-slate-300" />
                        </div>
                    </CardContent>
                </Card>
                <Card className="border-l-4 border-l-green-500">
                    <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-slate-500">Toplam Maliyet (TL)</p>
                                <p className="text-2xl font-bold text-green-600">₺{totals.totalTl.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</p>
                            </div>
                            <Banknote className="w-8 h-8 text-green-300" />
                        </div>
                    </CardContent>
                </Card>
                <Card className="border-l-4 border-l-blue-500">
                    <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm text-slate-500">Toplam Maliyet (EUR)</p>
                                <p className="text-2xl font-bold text-blue-600">€{totals.totalEur.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</p>
                            </div>
                            <Euro className="w-8 h-8 text-blue-300" />
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Stock Table */}
            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <div>
                            <CardTitle>Stok Sayım Tablosu</CardTitle>
                            <CardDescription>{selectedDate} tarihli sayım</CardDescription>
                        </div>
                        <Button variant="outline" size="sm" onClick={addNewProduct} data-testid="add-product">
                            <Plus className="w-4 h-4 mr-2" />
                            Ürün Ekle
                        </Button>
                    </div>
                </CardHeader>
                <CardContent>
                    {loading ? (
                        <div className="flex items-center justify-center py-12">
                            <RefreshCw className="w-8 h-8 animate-spin text-orwion-green" />
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow className="bg-slate-50">
                                        <TableHead className="w-[180px]">Ürün Adı</TableHead>
                                        <TableHead className="w-[80px]">Birim</TableHead>
                                        <TableHead className="w-[100px] text-center">Dünden Kalan</TableHead>
                                        <TableHead className="w-[100px] text-center">Çekilen</TableHead>
                                        <TableHead className="w-[100px] text-center">Bugün Sayılan</TableHead>
                                        <TableHead className="w-[100px] text-center bg-yellow-50">Tüketim</TableHead>
                                        <TableHead className="w-[100px] text-center">Birim Fiyat (TL)</TableHead>
                                        <TableHead className="w-[120px] text-center bg-green-50">Toplam (TL)</TableHead>
                                        <TableHead className="w-[120px] text-center bg-blue-50">Toplam (EUR)</TableHead>
                                        <TableHead className="w-[60px]"></TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {stockItems.map((item, index) => (
                                        <TableRow key={index} className="hover:bg-slate-50">
                                            <TableCell>
                                                <Input
                                                    value={item.productName}
                                                    onChange={(e) => {
                                                        const newItems = [...stockItems];
                                                        newItems[index].productName = e.target.value;
                                                        setStockItems(newItems);
                                                    }}
                                                    className="h-8 text-sm"
                                                    data-testid={`product-name-${index}`}
                                                />
                                            </TableCell>
                                            <TableCell>
                                                <Input
                                                    value={item.unit}
                                                    onChange={(e) => {
                                                        const newItems = [...stockItems];
                                                        newItems[index].unit = e.target.value;
                                                        setStockItems(newItems);
                                                    }}
                                                    className="h-8 text-sm w-20"
                                                />
                                            </TableCell>
                                            <TableCell>
                                                <Input
                                                    type="number"
                                                    value={item.yesterdayRemaining || ''}
                                                    onChange={(e) => updateItem(index, 'yesterdayRemaining', e.target.value)}
                                                    className="h-8 text-sm text-center"
                                                    data-testid={`yesterday-${index}`}
                                                />
                                            </TableCell>
                                            <TableCell>
                                                <Input
                                                    type="number"
                                                    value={item.received || ''}
                                                    onChange={(e) => updateItem(index, 'received', e.target.value)}
                                                    className="h-8 text-sm text-center"
                                                    data-testid={`received-${index}`}
                                                />
                                            </TableCell>
                                            <TableCell>
                                                <Input
                                                    type="number"
                                                    value={item.todayCount || ''}
                                                    onChange={(e) => updateItem(index, 'todayCount', e.target.value)}
                                                    className="h-8 text-sm text-center"
                                                    data-testid={`today-${index}`}
                                                />
                                            </TableCell>
                                            <TableCell className="bg-yellow-50">
                                                <div className="text-center font-semibold text-yellow-700">
                                                    {(item.consumption || 0).toFixed(0)}
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <Input
                                                    type="number"
                                                    step="0.01"
                                                    value={item.unitPriceTl || ''}
                                                    onChange={(e) => updateItem(index, 'unitPriceTl', e.target.value)}
                                                    className="h-8 text-sm text-center"
                                                    data-testid={`price-${index}`}
                                                />
                                            </TableCell>
                                            <TableCell className="bg-green-50">
                                                <div className="text-center font-semibold text-green-700">
                                                    ₺{(item.totalCostTl || 0).toLocaleString('tr-TR', { minimumFractionDigits: 2 })}
                                                </div>
                                            </TableCell>
                                            <TableCell className="bg-blue-50">
                                                <div className="text-center font-semibold text-blue-700">
                                                    €{(item.totalCostEur || 0).toLocaleString('tr-TR', { minimumFractionDigits: 2 })}
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => removeProduct(index)}
                                                    className="h-8 w-8 text-red-500 hover:text-red-600 hover:bg-red-50"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}

export default BarStock;
