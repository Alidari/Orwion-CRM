import React, { useState, useEffect, useCallback } from 'react';
import { reportsAPI } from '../lib/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
    PieChart, Pie, Cell, AreaChart, Area
} from 'recharts';
import {
    BarChart3, PieChart as PieChartIcon, LineChart as LineChartIcon,
    Download, RefreshCw, TrendingUp, Clock, CheckCircle2, AlertCircle,
    Users, FileDown, Layers
} from 'lucide-react';
import { toast } from 'sonner';
import * as XLSX from 'xlsx';

const COLORS = ['#1B3A57', '#66a345', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

const PERIOD_OPTIONS = [
    { label: 'Son 7 Gün', value: '7' },
    { label: 'Son 30 Gün', value: '30' },
    { label: 'Son 90 Gün', value: '90' },
    { label: 'Son 6 Ay', value: '180' },
];

// KPI Card Component
function KpiCard({ icon: Icon, label, value, color, sub }) {
    return (
        <Card className="border-0 shadow-sm ring-1 ring-slate-200/50 dark:ring-slate-800 bg-card relative overflow-hidden">
            <div className={`absolute inset-0 opacity-5 dark:opacity-10 ${color}`} />
            <CardContent className="pt-5 pb-4">
                <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">{label}</span>
                    <div className={`p-2 rounded-lg ${color} bg-opacity-10`}>
                        <Icon className={`w-4 h-4 ${color.replace('bg-', 'text-')}`} />
                    </div>
                </div>
                <p className="text-3xl font-bold text-slate-800 dark:text-white">{value ?? '—'}</p>
                {sub && <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{sub}</p>}
            </CardContent>
        </Card>
    );
}

export default function Reports() {
    const [ticketStats, setTicketStats] = useState([]);
    const [requestStats, setRequestStats] = useState([]);
    const [activityData, setActivityData] = useState([]);
    const [deptPerformance, setDeptPerformance] = useState([]);
    const [resolutionTime, setResolutionTime] = useState([]);
    const [loading, setLoading] = useState(true);

    // KPI computed values
    const totalTickets = ticketStats.reduce((acc, s) => acc + s.value, 0);
    const openTickets = ticketStats.find(s => s.status === 'pending')?.value ?? 0;
    const inProgressTickets = ticketStats.find(s => s.status === 'in_progress')?.value ?? 0;
    const totalRequests = requestStats.reduce((acc, s) => acc + s.value, 0);

    const loadData = useCallback(async () => {
        try {
            setLoading(true);
            const [tickets, requests, activity, deptPerf, resolution] = await Promise.all([
                reportsAPI.getTicketsSummary(),
                reportsAPI.getGuestRequestsSummary(),
                reportsAPI.getMonthlyActivity(),
                reportsAPI.getDepartmentPerformance(),
                reportsAPI.getResolutionTimeStats(),
            ]);
            setTicketStats(tickets.data);
            setRequestStats(requests.data);
            setActivityData(activity.data);
            setDeptPerformance(deptPerf.data);
            setResolutionTime(resolution.data);
        } catch (error) {
            toast.error('Rapor verileri yüklenemedi');
            console.error(error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadData();
    }, [loadData]);

    // CSV export (legacy)
    const handleExportCsv = (data, filename) => {
        if (!data || data.length === 0) return;
        const keys = Object.keys(data[0]);
        const csv = [
            keys.join(','),
            ...data.map(row => keys.map(k => `"${row[k]}"`).join(','))
        ].join('\n');
        const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `${filename}.csv`;
        link.click();
    };

    // Excel export with SheetJS
    const handleExportExcel = async (type) => {
        try {
            toast.loading('Excel raporu hazırlanıyor...');
            const res = await reportsAPI.getExportData(type);
            const data = res.data;
            if (!data || data.length === 0) { toast.dismiss(); toast.error('Dışa aktarılacak veri bulunamadı.'); return; }
            const ws = XLSX.utils.json_to_sheet(data);
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, type === 'tickets' ? 'Servis Talepleri' : 'Misafir İstekleri');
            XLSX.writeFile(wb, `orwion-${type}-raporu-${new Date().toISOString().split('T')[0]}.xlsx`);
            toast.dismiss();
            toast.success('Excel raporu indirildi!');
        } catch (err) {
            toast.dismiss();
            toast.error('Excel oluşturulurken hata oluştu.');
            console.error(err);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <RefreshCw className="w-8 h-8 animate-spin text-orwion-green" />
            </div>
        );
    }

    return (
        <div className="space-y-6 max-w-7xl mx-auto">

            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <BarChart3 className="w-8 h-8 text-orwion-green" />
                        Analitik Raporlar
                    </h1>
                    <p className="text-slate-500 dark:text-slate-400 mt-1">Operasyonel performansınızı ve talep dağılımını analiz edin.</p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                    <Button variant="outline" onClick={loadData} className="gap-2">
                        <RefreshCw className="w-4 h-4" /> Yenile
                    </Button>
                    <Button variant="outline" onClick={() => handleExportExcel('tickets')} className="gap-2 border-emerald-200 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-400">
                        <FileDown className="w-4 h-4" /> Talepleri Excel
                    </Button>
                    <Button variant="outline" onClick={() => handleExportExcel('requests')} className="gap-2 border-blue-200 text-blue-700 hover:bg-blue-50 dark:border-blue-800 dark:text-blue-400">
                        <FileDown className="w-4 h-4" /> İstekleri Excel
                    </Button>
                </div>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <KpiCard
                    icon={Layers}
                    label="Toplam Servis Talebi"
                    value={totalTickets}
                    color="bg-blue-500"
                    sub="Tüm zamanlar"
                />
                <KpiCard
                    icon={AlertCircle}
                    label="Açık Talepler"
                    value={openTickets + inProgressTickets}
                    color="bg-amber-500"
                    sub={`${openTickets} bekleyen, ${inProgressTickets} devam eden`}
                />
                <KpiCard
                    icon={CheckCircle2}
                    label="Tamamlanan"
                    value={ticketStats.find(s => s.status === 'completed')?.value ?? 0}
                    color="bg-emerald-500"
                    sub="Çözüme kavuşan talepler"
                />
                <KpiCard
                    icon={Users}
                    label="Misafir İstekleri"
                    value={totalRequests}
                    color="bg-purple-500"
                    sub="CRM'den gelen toplam istek"
                />
            </div>

            {/* Row 1: Pie + Bar */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

                {/* Ticket Status Pie */}
                <Card className="border-0 shadow-sm ring-1 ring-slate-200/50 dark:ring-slate-800 overflow-hidden bg-card">
                    <CardHeader className="flex flex-row items-center justify-between pb-2 bg-slate-50/50 dark:bg-slate-800/50">
                        <div>
                            <CardTitle className="text-lg flex items-center gap-2 dark:text-white">
                                <PieChartIcon className="w-5 h-5 text-blue-500" />
                                Talep Durum Dağılımı
                            </CardTitle>
                            <CardDescription>Servis taleplerinin güncel durumları</CardDescription>
                        </div>
                        <Button variant="ghost" size="sm" onClick={() => handleExportCsv(ticketStats, 'talep-dagilimi')}>
                            <Download className="w-4 h-4" />
                        </Button>
                    </CardHeader>
                    <CardContent className="pt-6">
                        {ticketStats.length > 0 ? (
                            <div className="h-[300px] w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={ticketStats}
                                            cx="50%"
                                            cy="50%"
                                            innerRadius={60}
                                            outerRadius={100}
                                            paddingAngle={5}
                                            dataKey="value"
                                        >
                                            {ticketStats.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                            ))}
                                        </Pie>
                                        <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                                        <Legend verticalAlign="bottom" height={36} />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                        ) : (
                            <div className="h-[300px] flex items-center justify-center text-slate-400 dark:text-slate-600">Veri bulunamadı</div>
                        )}
                    </CardContent>
                </Card>

                {/* Dept Requests Bar */}
                <Card className="border-0 shadow-sm ring-1 ring-slate-200/50 dark:ring-slate-800 overflow-hidden bg-card">
                    <CardHeader className="flex flex-row items-center justify-between pb-2 bg-slate-50/50 dark:bg-slate-800/50">
                        <div>
                            <CardTitle className="text-lg flex items-center gap-2 dark:text-white">
                                <TrendingUp className="w-5 h-5 text-orwion-green" />
                                Departman Bazlı Talepler
                            </CardTitle>
                            <CardDescription>Misafir isteklerinin departmanlara dağılımı</CardDescription>
                        </div>
                        <Button variant="ghost" size="sm" onClick={() => handleExportCsv(requestStats, 'departman-talepleri')}>
                            <Download className="w-4 h-4" />
                        </Button>
                    </CardHeader>
                    <CardContent className="pt-6">
                        {requestStats.length > 0 ? (
                            <div className="h-[300px] w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={requestStats}>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                                        <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748B' }} />
                                        <Tooltip cursor={{ fill: '#F1F5F9' }} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                                        <Bar dataKey="value" name="Talep Sayısı" fill="#66a345" radius={[4, 4, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        ) : (
                            <div className="h-[300px] flex items-center justify-center text-slate-400 dark:text-slate-600">Veri bulunamadı</div>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Row 2: Monthly Activity (full width) */}
            <Card className="border-0 shadow-sm ring-1 ring-slate-200/50 dark:ring-slate-800 overflow-hidden bg-card">
                <CardHeader className="flex flex-row items-center justify-between pb-2 bg-slate-50/50 dark:bg-slate-800/50">
                    <div>
                        <CardTitle className="text-lg flex items-center gap-2 dark:text-white">
                            <LineChartIcon className="w-5 h-5 text-indigo-500" />
                            Aylık Aktivite Trendi
                        </CardTitle>
                        <CardDescription>Son 6 aydaki servis ve misafir talebi hacmi</CardDescription>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => handleExportCsv(activityData, 'aylik-aktivite')}>
                        <Download className="w-4 h-4" />
                    </Button>
                </CardHeader>
                <CardContent className="pt-6">
                    <div className="h-[300px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={activityData}>
                                <defs>
                                    <linearGradient id="colorTicket" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#1B3A57" stopOpacity={0.15} />
                                        <stop offset="95%" stopColor="#1B3A57" stopOpacity={0} />
                                    </linearGradient>
                                    <linearGradient id="colorRequest" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#66a345" stopOpacity={0.15} />
                                        <stop offset="95%" stopColor="#66a345" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748B' }} />
                                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748B' }} />
                                <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                                <Legend verticalAlign="top" align="right" height={36} />
                                <Area type="monotone" dataKey="ticket" name="Servis Talepleri" stroke="#1B3A57" strokeWidth={2} fillOpacity={1} fill="url(#colorTicket)" />
                                <Area type="monotone" dataKey="request" name="Misafir İstekleri" stroke="#66a345" strokeWidth={2} fillOpacity={1} fill="url(#colorRequest)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </CardContent>
            </Card>

            {/* Row 3: Dept Performance + Resolution Time */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

                {/* Dept Performance */}
                <Card className="border-0 shadow-sm ring-1 ring-slate-200/50 dark:ring-slate-800 overflow-hidden bg-card">
                    <CardHeader className="flex flex-row items-center justify-between pb-2 bg-slate-50/50 dark:bg-slate-800/50">
                        <div>
                            <CardTitle className="text-lg flex items-center gap-2 dark:text-white">
                                <BarChart3 className="w-5 h-5 text-purple-500" />
                                Departman Performansı
                            </CardTitle>
                            <CardDescription>Talep sayısı ve ortalama çözüm süresi (saat)</CardDescription>
                        </div>
                        <Button variant="ghost" size="sm" onClick={() => handleExportCsv(deptPerformance, 'departman-performans')}>
                            <Download className="w-4 h-4" />
                        </Button>
                    </CardHeader>
                    <CardContent className="pt-6">
                        {deptPerformance.length > 0 ? (
                            <div className="h-[280px] w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={deptPerformance} layout="vertical">
                                        <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E2E8F0" />
                                        <XAxis type="number" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                                        <YAxis type="category" dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#64748B' }} width={80} />
                                        <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                                        <Legend />
                                        <Bar dataKey="totalRequests" name="Talep Sayısı" fill="#8b5cf6" radius={[0, 4, 4, 0]} />
                                        <Bar dataKey="avgResolutionHours" name="Ort. Çözüm (saat)" fill="#06b6d4" radius={[0, 4, 4, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        ) : (
                            <div className="h-[280px] flex flex-col items-center justify-center text-slate-400 dark:text-slate-600 gap-2">
                                <BarChart3 className="w-8 h-8 opacity-30" />
                                <span className="text-sm">Henüz departman verisi yok</span>
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Resolution Time Dist */}
                <Card className="border-0 shadow-sm ring-1 ring-slate-200/50 dark:ring-slate-800 overflow-hidden bg-card">
                    <CardHeader className="flex flex-row items-center justify-between pb-2 bg-slate-50/50 dark:bg-slate-800/50">
                        <div>
                            <CardTitle className="text-lg flex items-center gap-2 dark:text-white">
                                <Clock className="w-5 h-5 text-amber-500" />
                                Çözüm Süresi Dağılımı
                            </CardTitle>
                            <CardDescription>Tamamlanan taleplerin çözüm süre aralıkları</CardDescription>
                        </div>
                        <Button variant="ghost" size="sm" onClick={() => handleExportCsv(resolutionTime, 'cozum-suresi')}>
                            <Download className="w-4 h-4" />
                        </Button>
                    </CardHeader>
                    <CardContent className="pt-6">
                        {resolutionTime.some(r => r.value > 0) ? (
                            <div className="h-[280px] w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={resolutionTime}>
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                                        <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748B' }} />
                                        <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                                        <Bar dataKey="value" name="Talep Sayısı" radius={[4, 4, 0, 0]}>
                                            {resolutionTime.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                            ))}
                                        </Bar>
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        ) : (
                            <div className="h-[280px] flex flex-col items-center justify-center text-slate-400 dark:text-slate-600 gap-2">
                                <Clock className="w-8 h-8 opacity-30" />
                                <span className="text-sm">Tamamlanmış talep bulunamadı</span>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
