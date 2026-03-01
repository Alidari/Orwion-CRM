import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ticketsAPI, companiesAPI } from '../lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Input } from '../components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Skeleton } from '../components/ui/skeleton';
import { formatDateTime, getStatusColor, getStatusLabel, getPriorityColor, getPriorityLabel } from '../lib/utils';
import { Plus, Search, Filter, Ticket, ChevronRight, Building2 } from 'lucide-react';

export function Tickets() {
    const { isAdmin, isCustomer, activeCompanyId } = useAuth();
    const [searchParams, setSearchParams] = useSearchParams();
    const [tickets, setTickets] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || 'all');
    const [companyFilter, setCompanyFilter] = useState('all');

    useEffect(() => {
        loadData();
    }, [statusFilter, companyFilter, activeCompanyId]);

    const loadData = async () => {
        try {
            const params = {};
            if (statusFilter && statusFilter !== 'all') params.status = statusFilter;
            if (companyFilter && companyFilter !== 'all') params.companyId = companyFilter;

            const [ticketsRes, companiesRes] = await Promise.all([
                ticketsAPI.getAll(params),
                isAdmin ? companiesAPI.getAll() : Promise.resolve({ data: [] })
            ]);

            setTickets(ticketsRes.data);
            setCompanies(companiesRes.data);
        } catch (error) {
            console.error('Load error:', error);
        } finally {
            setLoading(false);
        }
    };

    const filteredTickets = tickets.filter(ticket =>
        ticket.title.toLowerCase().includes(search.toLowerCase()) ||
        ticket.company?.name?.toLowerCase().includes(search.toLowerCase())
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
        <div className="space-y-6" data-testid="tickets-page">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="font-heading text-2xl font-bold text-slate-800">Servis Talepleri</h1>
                    <p className="text-slate-500 text-sm mt-1">Teknik destek taleplerini yönetin</p>
                </div>
                <Link to="/tickets/new">
                    <Button className="bg-orwion-green hover:bg-orwion-green-hover" data-testid="create-ticket-btn">
                        <Plus className="w-4 h-4 mr-2" />
                        Yeni Talep
                    </Button>
                </Link>
            </div>

            {/* Filters */}
            <Card>
                <CardContent className="p-4">
                    <div className="flex flex-col sm:flex-row gap-4">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            <Input
                                placeholder="Talep ara..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="pl-10"
                                data-testid="search-input"
                            />
                        </div>
                        <Select value={statusFilter} onValueChange={setStatusFilter}>
                            <SelectTrigger className="w-full sm:w-48" data-testid="status-filter">
                                <SelectValue placeholder="Durum Filtrele" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Tüm Durumlar</SelectItem>
                                <SelectItem value="pending">Beklemede</SelectItem>
                                <SelectItem value="assigned">Atandı</SelectItem>
                                <SelectItem value="in_progress">Devam Ediyor</SelectItem>
                                <SelectItem value="completed">Tamamlandı</SelectItem>
                                <SelectItem value="cancelled">İptal Edildi</SelectItem>
                            </SelectContent>
                        </Select>
                        {isAdmin && (
                            <Select value={companyFilter} onValueChange={setCompanyFilter}>
                                <SelectTrigger className="w-full sm:w-48" data-testid="company-filter">
                                    <SelectValue placeholder="Şirket Filtrele" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Tüm Şirketler</SelectItem>
                                    {companies.map(company => (
                                        <SelectItem key={company.id} value={company.id}>
                                            {company.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        )}
                    </div>
                </CardContent>
            </Card>

            {/* Tickets List */}
            <div className="space-y-4">
                {filteredTickets.length > 0 ? (
                    filteredTickets.map((ticket) => (
                        <Link key={ticket.id} to={`/tickets/${ticket.id}`} data-testid={`ticket-row-${ticket.id}`}>
                            <Card className="hover:shadow-md transition-shadow cursor-pointer">
                                <CardContent className="p-4 md:p-6">
                                    <div className="flex flex-col md:flex-row md:items-center gap-4">
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 mb-1">
                                                <h3 className="font-semibold text-slate-800 truncate">{ticket.title}</h3>
                                            </div>
                                            <p className="text-sm text-slate-500 line-clamp-1">{ticket.description}</p>
                                            <div className="flex flex-wrap items-center gap-2 mt-2 text-xs text-slate-400">
                                                <span className="flex items-center gap-1">
                                                    <Building2 className="w-3 h-3" />
                                                    {ticket.company?.name}
                                                </span>
                                                <span>•</span>
                                                <span>{formatDateTime(ticket.createdAt)}</span>
                                                {ticket.assignedTo?.name && (
                                                    <>
                                                        <span>•</span>
                                                        <span>Teknisyen: {ticket.assignedTo.name}</span>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <div className="flex flex-col items-end gap-1">
                                                <Badge className={getStatusColor(ticket.status)}>
                                                    {getStatusLabel(ticket.status)}
                                                </Badge>
                                                <Badge variant="outline" className={getPriorityColor(ticket.priority)}>
                                                    {getPriorityLabel(ticket.priority)}
                                                </Badge>
                                            </div>
                                            <ChevronRight className="w-5 h-5 text-slate-300" />
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        </Link>
                    ))
                ) : (
                    <Card>
                        <CardContent className="p-12 text-center">
                            <Ticket className="w-12 h-12 mx-auto mb-4 text-slate-300" />
                            <h3 className="font-semibold text-slate-600 mb-1">Talep Bulunamadı</h3>
                            <p className="text-sm text-slate-400 mb-4">
                                {search ? 'Arama kriterlerine uygun talep bulunamadı.' : 'Henüz servis talebi oluşturulmamış.'}
                            </p>
                            <Link to="/tickets/new">
                                <Button className="bg-orwion-green hover:bg-orwion-green-hover" data-testid="empty-create-btn">
                                    <Plus className="w-4 h-4 mr-2" />
                                    İlk Talebi Oluştur
                                </Button>
                            </Link>
                        </CardContent>
                    </Card>
                )}
            </div>
        </div>
    );
}

export default Tickets;
