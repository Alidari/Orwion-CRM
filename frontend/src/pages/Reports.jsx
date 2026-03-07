import React, { useState, useEffect } from 'react';
import { reportsAPI } from '../lib/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
    PieChart, Pie, Cell, LineChart, Line, AreaChart, Area
} from 'recharts';
import {
    BarChart3, PieChart as PieChartIcon, LineChart as LineChartIcon,
    Download, RefreshCw, Calendar, Filter, TrendingUp, Info
} from 'lucide-react';
import { toast } from 'sonner';

const COLORS = ['#1B3A57', '#66a345', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

export default function Reports() {
    const [ticketStats, setTicketStats] = useState([]);
    const [requestStats, setRequestStats] = useState([]);
    const [activityData, setActivityData] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            setLoading(true);
            const [tickets, requests, activity] = await Promise.all([
                reportsAPI.getTicketsSummary(),
                reportsAPI.getGuestRequestsSummary(),
                reportsAPI.getMonthlyActivity()
            ]);
            setTicketStats(tickets.data);
            setRequestStats(requests.data);
            setActivityData(activity.data);
        } catch (error) {
            toast.error('Rapor verileri yüklenemedi');
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleExportCsv = (data, filename) => {
        if (!data || data.length === 0) return;
        const keys = Object.keys(data[0]);
        const csv = [
            keys.join(','),
            ...data.map(row => keys.map(k => `"${row[k]}"`).join(','))
        ].join('\n');

        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `${filename}.csv`;
        link.click();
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
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <BarChart3 className="w-8 h-8 text-orwion-green" />
                        Analitik Raporlar
                    </h1>
                    <p className="text-slate-500 dark:text-slate-400 mt-1">Operasyonel performansınızı ve talep dağılımını analiz edin.</p>
                </div>
                <div className="flex items-center gap-2">
                    <Button variant="outline" onClick={loadData} className="gap-2">
                        <RefreshCw className="w-4 h-4" /> Yenile
                    </Button>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Ticket Status Distribution */}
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
                                        <Tooltip
                                            contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                                        />
                                        <Legend verticalAlign="bottom" height={36} />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                        ) : (
                            <div className="h-[300px] flex items-center justify-center text-slate-400">Veri bulunamadı</div>
                        )}
                    </CardContent>
                </Card>

                {/* Guest Requests by Department */}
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
                                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748B' }} />
                                        <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748B' }} />
                                        <Tooltip
                                            cursor={{ fill: '#F1F5F9' }}
                                            contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                                        />
                                        <Bar dataKey="value" name="Talep Sayısı" fill="#66a345" radius={[4, 4, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        ) : (
                            <div className="h-[300px] flex items-center justify-center text-slate-400">Veri bulunamadı</div>
                        )}
                    </CardContent>
                </Card>

                {/* Monthly Activity (Full Width) */}
                <Card className="lg:col-span-2 border-0 shadow-sm ring-1 ring-slate-200/50 dark:ring-slate-800 overflow-hidden bg-card">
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
                        <div className="h-[350px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={activityData}>
                                    <defs>
                                        <linearGradient id="colorTicket" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#1B3A57" stopOpacity={0.1} />
                                            <stop offset="95%" stopColor="#1B3A57" stopOpacity={0} />
                                        </linearGradient>
                                        <linearGradient id="colorRequest" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#66a345" stopOpacity={0.1} />
                                            <stop offset="95%" stopColor="#66a345" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748B' }} />
                                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748B' }} />
                                    <Tooltip
                                        contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                                    />
                                    <Legend verticalAlign="top" align="right" height={36} />
                                    <Area
                                        type="monotone"
                                        dataKey="ticket"
                                        name="Servis Talepleri"
                                        stroke="#1B3A57"
                                        strokeWidth={2}
                                        fillOpacity={1}
                                        fill="url(#colorTicket)"
                                    />
                                    <Area
                                        type="monotone"
                                        dataKey="request"
                                        name="Misafir İstekleri"
                                        stroke="#66a345"
                                        strokeWidth={2}
                                        fillOpacity={1}
                                        fill="url(#colorRequest)"
                                    />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>
            </div>

            <div className="bg-amber-50 dark:bg-amber-900/20 rounded-xl p-4 border border-amber-100 dark:border-amber-900/30 flex items-start gap-3">
                <Info className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                <div className="text-sm text-amber-800 dark:text-amber-200">
                    <p className="font-semibold">İpucu: Detaylı Analiz</p>
                    <p>Grafiklerin üzerine gelerek rakamları görebilirsiniz. CSV butonlarını kullanarak verileri Excel'de incelemek üzere indirebilirsiniz.</p>
                </div>
            </div>
        </div>
    );
}
