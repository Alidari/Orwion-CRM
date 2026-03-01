import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { proposalsAPI, companiesAPI } from '../lib/api';
import { Card, CardContent } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Input } from '../components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Skeleton } from '../components/ui/skeleton';
import { formatDate, formatCurrency, getStatusColor, getStatusLabel } from '../lib/utils';
import { Plus, Search, FileText, ChevronRight, Building2, Calendar, TrendingUp } from 'lucide-react';

export function Proposals() {
    const { isAdmin, activeCompanyId } = useAuth();
    const [searchParams] = useSearchParams();
    const [proposals, setProposals] = useState([]);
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

            const [proposalsRes, companiesRes] = await Promise.all([
                proposalsAPI.getAll(params),
                isAdmin ? companiesAPI.getAll() : Promise.resolve({ data: [] })
            ]);

            setProposals(proposalsRes.data);
            setCompanies(companiesRes.data);
        } catch (error) {
            console.error('Load error:', error);
        } finally {
            setLoading(false);
        }
    };

    const filteredProposals = proposals.filter(proposal =>
        proposal.title.toLowerCase().includes(search.toLowerCase()) ||
        proposal.company?.name?.toLowerCase().includes(search.toLowerCase())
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
        <div className="space-y-6" data-testid="proposals-page">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="font-heading text-2xl font-bold text-slate-800">Teklifler</h1>
                    <p className="text-slate-500 text-sm mt-1">İş tekliflerinizi yönetin</p>
                </div>
                {isAdmin && (
                    <Link to="/proposals/new">
                        <Button className="bg-orwion-green hover:bg-orwion-green-hover" data-testid="create-proposal-btn">
                            <Plus className="w-4 h-4 mr-2" />
                            Yeni Teklif
                        </Button>
                    </Link>
                )}
            </div>

            {/* Filters */}
            <Card>
                <CardContent className="p-4">
                    <div className="flex flex-col sm:flex-row gap-4">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            <Input
                                placeholder="Teklif ara..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="pl-10"
                                data-testid="search-input"
                            />
                        </div>
                        <Select value={statusFilter} onValueChange={setStatusFilter}>
                            <SelectTrigger className="w-full sm:w-48" data-testid="status-filter">
                                <SelectValue placeholder="Durum" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Tüm Durumlar</SelectItem>
                                <SelectItem value="draft">Taslak</SelectItem>
                                <SelectItem value="sent">Gönderildi</SelectItem>
                                <SelectItem value="approved">Onaylandı</SelectItem>
                                <SelectItem value="rejected">Reddedildi</SelectItem>
                                <SelectItem value="expired">Süresi Doldu</SelectItem>
                            </SelectContent>
                        </Select>
                        {isAdmin && (
                            <Select value={companyFilter} onValueChange={setCompanyFilter}>
                                <SelectTrigger className="w-full sm:w-48" data-testid="company-filter">
                                    <SelectValue placeholder="Şirket" />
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

            {/* Proposals List */}
            <div className="space-y-4">
                {filteredProposals.length > 0 ? (
                    filteredProposals.map((proposal) => (
                        <Link key={proposal.id} to={`/proposals/${proposal.id}`} data-testid={`proposal-row-${proposal.id}`}>
                            <Card className="hover:shadow-md transition-shadow cursor-pointer">
                                <CardContent className="p-4 md:p-6">
                                    <div className="flex flex-col md:flex-row md:items-center gap-4">
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 mb-1">
                                                <h3 className="font-semibold text-slate-800 truncate">{proposal.title}</h3>
                                            </div>
                                            <div className="flex flex-wrap items-center gap-3 text-sm text-slate-500">
                                                <span className="flex items-center gap-1">
                                                    <Building2 className="w-3 h-3" />
                                                    {proposal.company?.name}
                                                </span>
                                                <span className="flex items-center gap-1">
                                                    <Calendar className="w-3 h-3" />
                                                    {formatDate(proposal.createdAt)}
                                                </span>
                                                <span className="flex items-center gap-1 text-slate-400">
                                                    {proposal.lineItems?.length || 0} kalem
                                                </span>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-4">
                                            <div className="text-right">
                                                <p className="text-lg font-bold text-orwion-green">
                                                    {formatCurrency(proposal.total)}
                                                </p>
                                                <Badge className={getStatusColor(proposal.status)}>
                                                    {getStatusLabel(proposal.status)}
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
                            <FileText className="w-12 h-12 mx-auto mb-4 text-slate-300" />
                            <h3 className="font-semibold text-slate-600 mb-1">Teklif Bulunamadı</h3>
                            <p className="text-sm text-slate-400 mb-4">
                                {search ? 'Arama kriterlerine uygun teklif bulunamadı.' : 'Henüz teklif oluşturulmamış.'}
                            </p>
                            {isAdmin && (
                                <Link to="/proposals/new">
                                    <Button className="bg-orwion-green hover:bg-orwion-green-hover" data-testid="empty-create-btn">
                                        <Plus className="w-4 h-4 mr-2" />
                                        İlk Teklifi Oluştur
                                    </Button>
                                </Link>
                            )}
                        </CardContent>
                    </Card>
                )}
            </div>
        </div>
    );
}

export default Proposals;
