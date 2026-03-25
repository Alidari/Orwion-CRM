import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { dashboardAPI, ticketsAPI, assetsAPI, proposalsAPI, crmAPI } from '../lib/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Skeleton } from '../components/ui/skeleton';
import { formatDate, formatCurrency, getStatusColor, getStatusLabel, getPriorityColor, getPriorityLabel } from '../lib/utils';
import {
    Ticket,
    Server,
    FileText,
    Building2,
    TrendingUp,
    AlertTriangle,
    Clock,
    CheckCircle2,
    ChevronRight,
    Plus,
    Loader2,
    MessageSquare,
    Wrench
} from 'lucide-react';

export function Dashboard() {
    const { user, isAdmin, isCustomer, activeCompanyId } = useAuth();
    const [stats, setStats] = useState(null);
    const [recentTickets, setRecentTickets] = useState([]);
    const [recentGuestRequests, setRecentGuestRequests] = useState([]);
    const [expiringAssets, setExpiringAssets] = useState([]);
    const [pendingProposals, setPendingProposals] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadDashboardData();
    }, [activeCompanyId]);

    const loadDashboardData = async () => {
        try {
            const [statsRes, ticketsRes, assetsRes, proposalsRes, guestReqRes] = await Promise.all([
                dashboardAPI.getStats(),
                ticketsAPI.getAll({ limit: 5 }),
                assetsAPI.getAll({ status: 'warranty_expiring' }),
                proposalsAPI.getAll({ status: 'sent' }),
                crmAPI.getRequests({ limit: 5 }).catch(() => ({ data: [] }))
            ]);

            setStats(statsRes.data);
            setRecentTickets(ticketsRes.data.slice(0, 5));
            setExpiringAssets(assetsRes.data.slice(0, 5));
            setPendingProposals(proposalsRes.data.slice(0, 5));
            const guestData = Array.isArray(guestReqRes.data) ? guestReqRes.data : (guestReqRes.data?.data || []);
            setRecentGuestRequests(guestData.slice(0, 5));
        } catch (error) {
            console.error('Dashboard data load error:', error);
        } finally {
            setLoading(false);
        }
    };

    const StatCard = ({ title, value, icon: Icon, description, color, href }) => (
        <Link to={href} data-testid={`stat-card-${title.toLowerCase().replace(/\s/g, '-')}`}>
            <Card className="hover:shadow-md transition-shadow cursor-pointer border-t-4" style={{ borderTopColor: color }}>
                <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                        <div>
                            <p className="text-sm font-medium text-slate-500">{title}</p>
                            <p className="text-3xl font-bold text-slate-800 mt-1">{value}</p>
                            {description && (
                                <p className="text-xs text-slate-400 mt-1">{description}</p>
                            )}
                        </div>
                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center`} style={{ backgroundColor: `${color}15` }}>
                            <Icon className="w-6 h-6" style={{ color }} />
                        </div>
                    </div>
                </CardContent>
            </Card>
        </Link>
    );

    if (loading) {
        return (
            <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {[1, 2, 3, 4].map(i => (
                        <Skeleton key={i} className="h-32" />
                    ))}
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-8" data-testid="dashboard">
            {/* Welcome Banner */}
            <div className="bg-gradient-to-r from-orwion-navy to-orwion-grey rounded-2xl p-6 md:p-8 text-white">
                <h1 className="font-heading text-2xl md:text-3xl font-bold mb-2">
                    Hoş Geldiniz, {user?.name}!
                </h1>
                <p className="text-white/80 text-sm md:text-base">
                    {isAdmin
                        ? 'Bugünkü iş akışınıza genel bir bakış.'
                        : 'Servis taleplerinizi ve varlıklarınızı buradan takip edebilirsiniz.'}
                </p>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
                <StatCard
                    title="Bekleyen Talepler"
                    value={stats?.pending_tickets || 0}
                    icon={Clock}
                    color="#f59e0b"
                    href="/tickets?status=pending"
                />
                <StatCard
                    title="Aktif Talepler"
                    value={stats?.active_tickets || 0}
                    icon={Ticket}
                    color="#3b82f6"
                    href="/tickets?status=in_progress"
                />
                <StatCard
                    title="Toplam Varlık"
                    value={stats?.total_assets || 0}
                    icon={Server}
                    color="#66a345"
                    href="/assets"
                />
                {isAdmin ? (
                    <StatCard
                        title="Onaylanan Teklifler"
                        value={formatCurrency(stats?.monthly_revenue || 0)}
                        icon={TrendingUp}
                        color="#8b5cf6"
                        description="Toplam Gelir"
                        href="/proposals?status=approved"
                    />
                ) : (
                    <StatCard
                        title="Garanti Uyarısı"
                        value={stats?.expiring_warranties || 0}
                        icon={AlertTriangle}
                        color="#ef4444"
                        description="30 gün içinde dolacak"
                        href="/assets?status=warranty_expiring"
                    />
                )}
            </div>

            {/* Additional Stats for Admin */}
            {isAdmin && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
                    <StatCard
                        title="Bekleyen Teklifler"
                        value={stats?.pending_proposals || 0}
                        icon={FileText}
                        color="#f59e0b"
                        href="/proposals?status=sent"
                    />
                    <StatCard
                        title="Tamamlanan Talepler"
                        value={stats?.completed_tickets || 0}
                        icon={CheckCircle2}
                        color="#22c55e"
                        href="/tickets?status=completed"
                    />
                    <StatCard
                        title="Toplam Şirket"
                        value={stats?.total_companies || 0}
                        icon={Building2}
                        color="#1B3A57"
                        href="/companies"
                    />
                    <StatCard
                        title="Garanti Uyarısı"
                        value={stats?.expiring_warranties || 0}
                        icon={AlertTriangle}
                        color="#ef4444"
                        description="30 gün içinde dolacak"
                        href="/assets?status=warranty_expiring"
                    />
                </div>
            )}

            {/* Recent Activity Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Recent Tickets */}
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <div>
                            <CardTitle className="font-heading text-lg">Son Servis Talepleri</CardTitle>
                            <CardDescription>En son oluşturulan talepler</CardDescription>
                        </div>
                        <Link to="/tickets">
                            <Button variant="ghost" size="sm" className="text-orwion-green" data-testid="view-all-tickets">
                                Tümü <ChevronRight className="w-4 h-4 ml-1" />
                            </Button>
                        </Link>
                    </CardHeader>
                    <CardContent>
                        {recentTickets.length > 0 ? (
                            <div className="space-y-3">
                                {recentTickets.map((ticket) => (
                                    <Link
                                        key={ticket.id}
                                        to={`/tickets/${ticket.id}`}
                                        className="block p-3 rounded-lg border border-slate-100 hover:border-orwion-green/30 hover:bg-slate-50 transition-all"
                                        data-testid={`ticket-item-${ticket.id}`}
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="flex-1 min-w-0">
                                                <p className="font-medium text-slate-800 truncate">{ticket.title}</p>
                                                <p className="text-sm text-slate-500 truncate">{ticket.company_name}</p>
                                            </div>
                                            <div className="flex flex-col items-end gap-1">
                                                <Badge className={`${getStatusColor(ticket.status)} text-xs`}>
                                                    {getStatusLabel(ticket.status)}
                                                </Badge>
                                                <Badge variant="outline" className={`${getPriorityColor(ticket.priority)} text-xs`}>
                                                    {getPriorityLabel(ticket.priority)}
                                                </Badge>
                                            </div>
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-8 text-slate-500">
                                <Ticket className="w-10 h-10 mx-auto mb-2 opacity-30" />
                                <p>Henüz servis talebi yok</p>
                                <Link to="/tickets/new">
                                    <Button size="sm" className="mt-3 bg-orwion-green hover:bg-orwion-green-hover" data-testid="create-ticket-btn">
                                        <Plus className="w-4 h-4 mr-1" /> Talep Oluştur
                                    </Button>
                                </Link>
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Recent Guest Requests (CRM) */}
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <div>
                            <CardTitle className="font-heading text-lg">Son Misafir Talepleri</CardTitle>
                            <CardDescription>WhatsApp & portal üzerinden gelen talepler</CardDescription>
                        </div>
                        <Link to="/crm/requests">
                            <Button variant="ghost" size="sm" className="text-orwion-green" data-testid="view-all-guest-requests">
                                Tümü <ChevronRight className="w-4 h-4 ml-1" />
                            </Button>
                        </Link>
                    </CardHeader>
                    <CardContent>
                        {recentGuestRequests.length > 0 ? (
                            <div className="space-y-3">
                                {recentGuestRequests.map((req) => (
                                    <Link
                                        key={req.id}
                                        to="/crm/requests"
                                        className="block p-3 rounded-lg border border-slate-100 hover:border-blue-300 hover:bg-blue-50/30 transition-all"
                                        data-testid={`guest-req-item-${req.id}`}
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-2 mb-1">
                                                    <p className="font-medium text-slate-800 truncate text-sm">{req.guestName}</p>
                                                    {req.roomNumber && (
                                                        <span className="text-xs text-slate-400">Oda {req.roomNumber}</span>
                                                    )}
                                                </div>
                                                <p className="text-xs text-slate-500 truncate">{req.originalMessage}</p>
                                            </div>
                                            <div className="flex flex-col items-end gap-1 flex-shrink-0">
                                                <Badge className={`text-xs text-white ${
                                                    req.priority === 'high' ? 'bg-red-500' :
                                                    req.priority === 'medium' ? 'bg-yellow-500' : 'bg-slate-400'
                                                }`}>
                                                    {req.priority === 'high' ? 'Yüksek' : req.priority === 'medium' ? 'Orta' : 'Düşük'}
                                                </Badge>
                                                <Badge variant="outline" className="text-xs">
                                                    {req.source === 'whatsapp' ? '💬 WA' : req.source === 'guest_portal' ? '🌐 Portal' : '✏️ Manuel'}
                                                </Badge>
                                            </div>
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-8 text-slate-500">
                                <MessageSquare className="w-10 h-10 mx-auto mb-2 opacity-30" />
                                <p>Henüz misafir talebi yok</p>
                                <Link to="/crm/requests">
                                    <Button size="sm" className="mt-3 bg-blue-500 hover:bg-blue-600" data-testid="view-crm-btn">
                                        <Wrench className="w-4 h-4 mr-1" /> CRM'e Git
                                    </Button>
                                </Link>
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Expiring Warranties / Pending Proposals */}
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <div>
                            <CardTitle className="font-heading text-lg">
                                {isAdmin ? 'Bekleyen Teklifler' : 'Garanti Uyarıları'}
                            </CardTitle>
                            <CardDescription>
                                {isAdmin ? 'Onay bekleyen teklifler' : 'Yakında dolacak garantiler'}
                            </CardDescription>
                        </div>
                        <Link to={isAdmin ? '/proposals' : '/assets'}>
                            <Button variant="ghost" size="sm" className="text-orwion-green" data-testid="view-all-secondary">
                                Tümü <ChevronRight className="w-4 h-4 ml-1" />
                            </Button>
                        </Link>
                    </CardHeader>
                    <CardContent>
                        {isAdmin ? (
                            pendingProposals.length > 0 ? (
                                <div className="space-y-3">
                                    {pendingProposals.map((proposal) => (
                                        <Link
                                            key={proposal.id}
                                            to={`/proposals/${proposal.id}`}
                                            className="block p-3 rounded-lg border border-slate-100 hover:border-orwion-green/30 hover:bg-slate-50 transition-all"
                                            data-testid={`proposal-item-${proposal.id}`}
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="flex-1 min-w-0">
                                                    <p className="font-medium text-slate-800 truncate">{proposal.title}</p>
                                                    <p className="text-sm text-slate-500 truncate">{proposal.company_name}</p>
                                                </div>
                                                <div className="text-right">
                                                    <p className="font-semibold text-orwion-green">{formatCurrency(proposal.total)}</p>
                                                    <Badge className={`${getStatusColor(proposal.status)} text-xs`}>
                                                        {getStatusLabel(proposal.status)}
                                                    </Badge>
                                                </div>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-8 text-slate-500">
                                    <FileText className="w-10 h-10 mx-auto mb-2 opacity-30" />
                                    <p>Bekleyen teklif yok</p>
                                </div>
                            )
                        ) : (
                            expiringAssets.length > 0 ? (
                                <div className="space-y-3">
                                    {expiringAssets.map((asset) => (
                                        <Link
                                            key={asset.id}
                                            to={`/assets/${asset.id}`}
                                            className="block p-3 rounded-lg border border-slate-100 hover:border-amber-300 hover:bg-amber-50/50 transition-all"
                                            data-testid={`asset-item-${asset.id}`}
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="flex-1 min-w-0">
                                                    <p className="font-medium text-slate-800 truncate">{asset.name}</p>
                                                    <p className="text-sm text-slate-500 truncate">{asset.serial_number}</p>
                                                </div>
                                                <div className="text-right">
                                                    <p className="text-sm text-amber-600 font-medium">
                                                        {formatDate(asset.warranty_end_date)}
                                                    </p>
                                                    <Badge className="bg-amber-100 text-amber-800 text-xs">
                                                        Garanti Bitiyor
                                                    </Badge>
                                                </div>
                                            </div>
                                        </Link>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-8 text-slate-500">
                                    <Server className="w-10 h-10 mx-auto mb-2 opacity-30" />
                                    <p>Garanti uyarısı yok</p>
                                </div>
                            )
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}

export default Dashboard;
