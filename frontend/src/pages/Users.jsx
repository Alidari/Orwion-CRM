import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { usersAPI, companiesAPI } from '../lib/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../components/ui/dialog';
import { Skeleton } from '../components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { formatDate } from '../lib/utils';
import { toast } from 'sonner';
import { Plus, Search, Users as UsersIcon, Trash2, Loader2, ShieldCheck, Wrench, User } from 'lucide-react';

export function Users() {
    const { isAdmin, isSuperAdmin, user: currentUser } = useAuth();
    const [users, setUsers] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [dialogOpen, setDialogOpen] = useState(false);
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(null);

    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        role: 'customer',
        companyId: '',
        phone: ''
    });

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const [usersRes, companiesRes] = await Promise.all([
                usersAPI.getAll(),
                companiesAPI.getAll()
            ]);
            setUsers(usersRes.data);
            setCompanies(companiesRes.data);
        } catch (error) {
            console.error('Load error:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleCreateUser = async (e) => {
        e.preventDefault();
        setSaving(true);

        try {
            await usersAPI.create(formData);
            toast.success('Kullanıcı oluşturuldu');
            setDialogOpen(false);
            setFormData({ name: '', email: '', password: '', role: 'customer', companyId: '', phone: '' });
            loadData();
        } catch (err) {
            toast.error(err.response?.data?.detail || 'Oluşturma başarısız oldu');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (userId) => {
        if (userId === currentUser?.id) {
            toast.error('Kendi hesabınızı silemezsiniz');
            return;
        }
        if (!window.confirm('Bu kullanıcıyı silmek istediğinizden emin misiniz?')) return;

        setDeleting(userId);
        try {
            await usersAPI.delete(userId);
            toast.success('Kullanıcı silindi');
            loadData();
        } catch (err) {
            toast.error('Silme işlemi başarısız oldu');
        } finally {
            setDeleting(null);
        }
    };

    const getRoleIcon = (role) => {
        switch (role) {
            case 'admin':
                return <ShieldCheck className="w-4 h-4" />;
            case 'technician':
                return <Wrench className="w-4 h-4" />;
            default:
                return <User className="w-4 h-4" />;
        }
    };

    const getRoleLabel = (role) => {
        switch (role) {
            case 'admin':
                return 'Admin';
            case 'technician':
                return 'Teknisyen';
            default:
                return 'Müşteri';
        }
    };

    const getRoleColor = (role) => {
        switch (role) {
            case 'admin':
                return 'bg-purple-100 text-purple-800';
            case 'technician':
                return 'bg-blue-100 text-blue-800';
            default:
                return 'bg-slate-100 text-slate-800';
        }
    };

    const filteredUsers = users.filter(user =>
        user.name.toLowerCase().includes(search.toLowerCase()) ||
        user.email.toLowerCase().includes(search.toLowerCase())
    );

    const getCompanyName = (companyId) => {
        return companies.find(c => c.id === companyId)?.name || '-';
    };

    if (!isAdmin) {
        return (
            <Card>
                <CardContent className="p-12 text-center">
                    <ShieldCheck className="w-12 h-12 mx-auto mb-4 text-slate-300" />
                    <h3 className="font-semibold text-slate-600 mb-1">Erişim Reddedildi</h3>
                    <p className="text-sm text-slate-400">Bu sayfaya erişim yetkiniz yok.</p>
                </CardContent>
            </Card>
        );
    }

    if (loading) {
        return (
            <div className="space-y-4">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-64 w-full" />
            </div>
        );
    }

    return (
        <div className="space-y-6" data-testid="users-page">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="font-heading text-2xl font-bold text-slate-800">Kullanıcı Yönetimi</h1>
                    <p className="text-slate-500 text-sm mt-1">Sistem kullanıcılarını yönetin</p>
                </div>
                <Button
                    className="bg-orwion-green hover:bg-orwion-green-hover"
                    onClick={() => setDialogOpen(true)}
                    data-testid="create-user-btn"
                >
                    <Plus className="w-4 h-4 mr-2" />
                    Yeni Kullanıcı
                </Button>
            </div>

            {/* Search */}
            <Card>
                <CardContent className="p-4">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <Input
                            placeholder="Kullanıcı ara..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="pl-10"
                            data-testid="search-input"
                        />
                    </div>
                </CardContent>
            </Card>

            {/* Users Table */}
            <Card>
                <CardContent className="p-0">
                    {filteredUsers.length > 0 ? (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Kullanıcı</TableHead>
                                    <TableHead>Rol</TableHead>
                                    <TableHead className="hidden md:table-cell">Şirket</TableHead>
                                    <TableHead className="hidden lg:table-cell">Kayıt Tarihi</TableHead>
                                    <TableHead className="w-20"></TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredUsers.map((user) => (
                                    <TableRow key={user.id} data-testid={`user-row-${user.id}`}>
                                        <TableCell>
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-full bg-orwion-green/10 flex items-center justify-center text-orwion-green font-semibold">
                                                    {user.name.charAt(0).toUpperCase()}
                                                </div>
                                                <div>
                                                    <p className="font-medium text-slate-800">{user.name}</p>
                                                    <p className="text-sm text-slate-500">{user.email}</p>
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <Badge className={`${getRoleColor(user.role)} flex items-center gap-1 w-fit`}>
                                                {getRoleIcon(user.role)}
                                                {getRoleLabel(user.role)}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="hidden md:table-cell text-slate-600">
                                            {getCompanyName(user.companyId)}
                                        </TableCell>
                                        <TableCell className="hidden lg:table-cell text-slate-500">
                                            {formatDate(user.createdAt)}
                                        </TableCell>
                                        <TableCell>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => handleDelete(user.id)}
                                                disabled={deleting === user.id || user.id === currentUser?.id}
                                                data-testid={`delete-user-${user.id}`}
                                            >
                                                {deleting === user.id ? (
                                                    <Loader2 className="w-4 h-4 animate-spin" />
                                                ) : (
                                                    <Trash2 className="w-4 h-4 text-red-500" />
                                                )}
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    ) : (
                        <div className="p-12 text-center">
                            <UsersIcon className="w-12 h-12 mx-auto mb-4 text-slate-300" />
                            <h3 className="font-semibold text-slate-600 mb-1">Kullanıcı Bulunamadı</h3>
                            <p className="text-sm text-slate-400">
                                {search ? 'Arama kriterlerine uygun kullanıcı bulunamadı.' : 'Henüz kullanıcı eklenmemiş.'}
                            </p>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Create User Dialog */}
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Yeni Kullanıcı</DialogTitle>
                        <DialogDescription>
                            Sisteme yeni bir kullanıcı ekleyin
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleCreateUser} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="name">Ad Soyad *</Label>
                            <Input
                                id="name"
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                required
                                data-testid="user-name-input"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="email">E-posta *</Label>
                            <Input
                                id="email"
                                type="email"
                                value={formData.email}
                                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                required
                                data-testid="user-email-input"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="password">Şifre *</Label>
                            <Input
                                id="password"
                                type="password"
                                value={formData.password}
                                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                required
                                data-testid="user-password-input"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="role">Rol *</Label>
                            <Select value={formData.role} onValueChange={(v) => setFormData({ ...formData, role: v })}>
                                <SelectTrigger data-testid="user-role-select">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="admin">Admin</SelectItem>
                                    <SelectItem value="technician">Teknisyen</SelectItem>
                                    <SelectItem value="customer">Müşteri</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        {(formData.role === 'customer' || isSuperAdmin) && (
                            <div className="space-y-2">
                                <Label htmlFor="company">Şirket</Label>
                                <Select value={formData.companyId} onValueChange={(v) => setFormData({ ...formData, companyId: v })}>
                                    <SelectTrigger data-testid="user-company-select">
                                        <SelectValue placeholder="Şirket seçin" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {companies.filter(c => c.type !== 'system').map(company => (
                                            <SelectItem key={company.id} value={company.id}>
                                                {company.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        )}
                        <div className="space-y-2">
                            <Label htmlFor="phone">Telefon</Label>
                            <Input
                                id="phone"
                                value={formData.phone}
                                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                                data-testid="user-phone-input"
                            />
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                                İptal
                            </Button>
                            <Button
                                type="submit"
                                className="bg-orwion-green hover:bg-orwion-green-hover"
                                disabled={saving}
                                data-testid="user-submit-btn"
                            >
                                {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Plus className="w-4 h-4 mr-2" />}
                                Oluştur
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
}

export default Users;
