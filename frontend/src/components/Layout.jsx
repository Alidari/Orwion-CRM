import React, { useState, useCallback } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { notificationsAPI, companiesAPI } from '../lib/api';
import { Button } from './ui/button';
import { ScrollArea } from './ui/scroll-area';
import { Badge } from './ui/badge';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { formatDateTime } from '../lib/utils';
import { useTheme } from 'next-themes';
import { useNotificationSocket } from '../hooks/useNotificationSocket';
import { useNotificationSound } from '../hooks/useNotificationSound';
import { toast } from 'sonner';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue
} from './ui/select';
import {
    LayoutDashboard,
    Server,
    Ticket,
    FileText,
    Users,
    Building2,
    Bell,
    LogOut,
    Menu,
    FileSignature,
    ChevronRight,
    ChevronDown,
    ChevronLeft,
    ShieldCheck,
    Briefcase,
    Hotel,
    Monitor,
    Wine,
    MessageSquare,
    MessageCircle,
    Settings,
    Utensils,
    Star,
    ClipboardList,
    Package,
    UserCheck,
    Wrench,
    Sparkles,
    Laptop,
    Coffee,
    Waves,
    Umbrella,
    Music,
    Building,
    Loader2,
    History,
    BarChart3,
    Sun,
    Moon,
    PanelLeftClose,
    PanelLeftOpen
} from 'lucide-react';

const LOGO_URL = "https://customer-assets.emergentagent.com/job_orwion-manage/artifacts/mvxog26z_750x300beyaz.png";

// Kategorili menü yapısı
const adminMenuStructure = [
    {
        id: 'dashboard',
        label: 'Dashboard',
        icon: LayoutDashboard,
        href: '/dashboard',
        moduleId: 'dashboard',
    },
    {
        id: 'reports',
        label: 'Raporlar',
        icon: BarChart3,
        href: '/reports',
        moduleId: 'dashboard', // Dashboard yetkisi olanlar görsün
    },
    {
        id: 'it-consulting',
        label: 'IT Danışmanlık',
        icon: Monitor,
        moduleId: 'it-consulting', // Ana modül tickets olarak referanslasın (veya ayrı modüller de yapılabilirdi)
        children: [
            { href: '/tickets', label: 'Servis Talepleri', icon: Ticket },
            { href: '/assets', label: 'Varlık Yönetimi', icon: Server },
            { href: '/proposals', label: 'Teklifler', icon: FileText },
            { href: '/service-forms', label: 'Servis Formları', icon: FileSignature },
            { href: '/companies', label: 'Şirketler', icon: Building2 },
            { href: '/users', label: 'Kullanıcılar', icon: Users },
        ]
    },
    {
        id: 'crm',
        label: 'CRM',
        icon: Hotel,
        moduleId: 'crm',
        children: [
            { href: '/crm/guests', label: 'Misafirler', icon: UserCheck },
            { href: '/crm/conversations', label: 'Mesajlar', icon: MessageCircle },
            { href: '/crm/requests', label: 'Talepler', icon: MessageSquare },
            {
                label: 'Departmanlar',
                icon: Building,
                subChildren: [
                    { href: '/crm/dept/front-desk', label: 'Ön Büro', icon: Hotel },
                    { href: '/crm/dept/service', label: 'Servis', icon: Utensils },
                    { href: '/crm/dept/technical', label: 'Teknik', icon: Wrench },
                    { href: '/crm/dept/housekeeping', label: 'HK', icon: Sparkles },
                    { href: '/crm/dept/it', label: 'Bilgi İşlem', icon: Laptop },
                ]
            }
        ]
    },
    {
        id: 'bar-stock',
        label: 'Bar Stok',
        icon: Wine,
        moduleId: 'bar-stock',
        children: [
            { href: '/bar/lobby', label: 'Lobby Bar', icon: Coffee },
            { href: '/bar/servis', label: 'Servis Bar', icon: Utensils },
            { href: '/bar/vitamin', label: 'Vitamin Bar', icon: Wine },
            { href: '/bar/havuz', label: 'Havuz Bar', icon: Waves },
            { href: '/bar/plaj', label: 'Plaj Bar', icon: Umbrella },
            { href: '/bar/amfi', label: 'Amfi Bar', icon: Music },
            { href: '/bar/teras', label: 'Teras Bar', icon: Building },
        ]
    },
    {
        id: 'guestrelation',
        label: 'Guestrelation',
        icon: Star,
        moduleId: 'guestrelation',
        children: [
            { href: '/guest/reservations', label: 'A la Carte Rezervasyon', icon: Utensils },
            { href: '/crm/surveys', label: 'Anketler', icon: ClipboardList },
            { href: '/guest/reviews', label: 'Yorumlar', icon: Star },
        ]
    },


    {
        id: 'audit-logs',
        label: 'İşlem Geçmişi',
        icon: History,
        href: '/audit-logs',
        moduleId: 'settings', // admin ve super_admin görür
    },
    {
        id: 'settings',
        label: 'Ayarlar',
        icon: Settings,
        href: '/settings',
        moduleId: 'settings',
    }
];

const customerNavItems = [
    { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, moduleId: 'dashboard' },
    { href: '/tickets', label: 'Servis Talepleri', icon: Ticket, moduleId: 'it-consulting' },
    { href: '/assets', label: 'Varlıklarım', icon: Server, moduleId: 'it-consulting' },
    { href: '/proposals', label: 'Teklifler', icon: FileText, moduleId: 'it-consulting' },
    { href: '/service-forms', label: 'Servis Formları', icon: FileSignature, moduleId: 'it-consulting' },
    { href: '/settings', label: 'Ayarlar', icon: Settings, moduleId: 'settings' },
];

const technicianMenuStructure = [
    { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, moduleId: 'dashboard' },
    { href: '/tickets', label: 'İş Emirleri', icon: Ticket, moduleId: 'it-consulting' },
    { href: '/service-forms', label: 'Servis Formları', icon: FileSignature, moduleId: 'it-consulting' },
    { href: '/settings', label: 'Ayarlar', icon: Settings, moduleId: 'settings' },
];

// Helper to filter items based on user role AND activeModules
const getFilteredMenu = (user, activeModules, isSuperAdmin) => {
    let menuBasis = [];
    if (user?.role === 'admin') {
        menuBasis = adminMenuStructure;
    } else if (user?.role === 'technician') {
        menuBasis = technicianMenuStructure;
    } else if (user?.role === 'customer') {
        menuBasis = customerNavItems;
    }

    if (isSuperAdmin) {
        return menuBasis; // Super admin her şeyi görsün
    }

    return menuBasis.filter(item => {
        if (!item.moduleId) return true; // Eğer modüle bağlı değilse hep göster (örn. Dashboard, Ayarlar)
        if (item.moduleId === 'settings') return true; // Ayarlar modülü her zaman gösterilsin

        return activeModules.includes(item.moduleId);
    }).map(item => {
        // Alt menü elemanlarında modül spesifik filtreler varsa (Opsiyonel ilerletilebilir)
        if (item.children) {
            const filteredChildren = item.children.filter(child => {
                // Eğer alt öğenin kendi moduleId'i varsa onu kontrol et, yoksa ana öğenin moduleId'ini kullan
                const childModuleId = child.moduleId || item.moduleId;
                if (!childModuleId) return true;
                return activeModules.includes(childModuleId);
            });
            return { ...item, children: filteredChildren };
        }
        return item;
    });
};

export function Layout({ children }) {
    const { user, logout, isAdmin, isSuperAdmin, isTechnician, activeCompanyId, setCompanyContext, activeModules } = useAuth();
    const { theme, setTheme } = useTheme();
    const location = useLocation();
    const navigate = useNavigate();
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(() => localStorage.getItem('sidebarCollapsed') === 'true');
    const [expandedMenus, setExpandedMenus] = useState(['crm', 'bar-stock']);
    const [notifications, setNotifications] = useState([]);
    const [companies, setCompanies] = useState([]);
    const { playNotificationSound } = useNotificationSound();

    // Active menu items derived from role and company permissions
    const activeMenuItems = getFilteredMenu(user, activeModules, isSuperAdmin);

    React.useEffect(() => {
        if (user) {
            loadNotifications();
            if (isSuperAdmin) loadCompanies();
        }
    }, [user]);

    // WebSocket — real-time notification push (replaces 30s polling)
    const handleSocketNotification = useCallback((notification) => {
        setNotifications(prev => {
            if (prev.some(n => n.id === notification.id)) return prev;
            return [{ ...notification, isRead: false }, ...prev];
        });
        toast(notification.title || 'Yeni Bildirim', {
            description: notification.message,
            duration: 5000,
        });
        playNotificationSound();
    }, [playNotificationSound]);

    useNotificationSocket({
        userId: user?.id,
        companyId: user?.companyId,
        token: localStorage.getItem('token'),
        onNotification: handleSocketNotification,
    });

    const loadCompanies = async () => {
        try {
            const res = await companiesAPI.getAll();
            setCompanies(res.data || []);
        } catch (error) {
            console.error('Companies load error', error);
        }
    };

    const loadNotifications = async () => {
        try {
            const res = await notificationsAPI.getAll();
            setNotifications(res.data || []);
        } catch (error) {
            console.error('Navbar notif load error', error);
        }
    };

    const unreadCount = notifications.filter(n => !n.isRead).length;

    const toggleMenu = (menuId) => {
        setExpandedMenus(prev =>
            prev.includes(menuId)
                ? prev.filter(id => id !== menuId)
                : [...prev, menuId]
        );
    };

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const toggleSidebarCollapse = () => {
        setSidebarCollapsed(prev => {
            const next = !prev;
            localStorage.setItem('sidebarCollapsed', String(next));
            return next;
        });
    };

    const isPathActive = (href) => {
        return location.pathname === href || location.pathname.startsWith(href + '/');
    };

    const isMenuActive = (menu) => {
        if (menu.href) return isPathActive(menu.href);
        if (menu.children) {
            return menu.children.some(child => {
                if (child.href) return isPathActive(child.href);
                if (child.subChildren) return child.subChildren.some(sub => isPathActive(sub.href));
                return false;
            });
        }
        return false;
    };

    // Admin için kategorili menü
    const renderAdminMenu = () => (
        <nav className="px-3 space-y-1">
            {adminMenuStructure.map((item) => (
                <div key={item.id}>
                    {item.href ? (
                        // Tek sayfa linki (Dashboard gibi)
                        <Link
                            to={item.href}
                            onClick={() => setSidebarOpen(false)}
                            data-testid={`nav-${item.id}`}
                            className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ${isPathActive(item.href)
                                ? 'bg-white/15 text-white'
                                : 'text-white/70 hover:bg-white/10 hover:text-white'
                                }`}
                        >
                            <item.icon className="w-5 h-5 flex-shrink-0" />
                            <span className="font-medium">{item.label}</span>
                        </Link>
                    ) : (
                        // Açılır menü
                        <>
                            <button
                                onClick={() => toggleMenu(item.id)}
                                data-testid={`nav-${item.id}`}
                                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ${isMenuActive(item)
                                    ? 'bg-white/15 text-white'
                                    : 'text-white/70 hover:bg-white/10 hover:text-white'
                                    }`}
                            >
                                <item.icon className="w-5 h-5 flex-shrink-0" />
                                <span className="font-medium flex-1 text-left">{item.label}</span>
                                {expandedMenus.includes(item.id) ? (
                                    <ChevronDown className="w-4 h-4" />
                                ) : (
                                    <ChevronRight className="w-4 h-4" />
                                )}
                            </button>

                            {/* Alt menü */}
                            {expandedMenus.includes(item.id) && item.children && (
                                <div className="ml-4 mt-1 space-y-1 border-l border-white/20 pl-2">
                                    {item.children.map((child, idx) => (
                                        <div key={idx}>
                                            {child.href ? (
                                                <Link
                                                    to={child.href}
                                                    onClick={() => setSidebarOpen(false)}
                                                    data-testid={`nav-${child.href.replace(/\//g, '-')}`}
                                                    className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm transition-all ${isPathActive(child.href)
                                                        ? 'bg-white/10 text-white'
                                                        : 'text-white/60 hover:bg-white/5 hover:text-white'
                                                        }`}
                                                >
                                                    <child.icon className="w-4 h-4" />
                                                    <span>{child.label}</span>
                                                </Link>
                                            ) : child.subChildren ? (
                                                // Departmanlar gibi iç içe menü
                                                <div>
                                                    <div className="flex items-center gap-2 px-3 py-2 text-sm text-white/50">
                                                        <child.icon className="w-4 h-4" />
                                                        <span>{child.label}</span>
                                                    </div>
                                                    <div className="ml-4 space-y-1">
                                                        {child.subChildren.map((sub, subIdx) => (
                                                            <Link
                                                                key={subIdx}
                                                                to={sub.href}
                                                                onClick={() => setSidebarOpen(false)}
                                                                data-testid={`nav-${sub.href.replace(/\//g, '-')}`}
                                                                className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs transition-all ${isPathActive(sub.href)
                                                                    ? 'bg-white/10 text-white'
                                                                    : 'text-white/50 hover:bg-white/5 hover:text-white'
                                                                    }`}
                                                            >
                                                                <sub.icon className="w-3 h-3" />
                                                                <span>{sub.label}</span>
                                                            </Link>
                                                        ))}
                                                    </div>
                                                </div>
                                            ) : null}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </>
                    )}
                </div>
            ))}
        </nav>
    );

    // Müşteri/Teknisyen için düz menü
    const renderSimpleMenu = (items) => (
        <nav className="px-3 space-y-1">
            {items.map((item) => (
                <Link
                    key={item.href}
                    to={item.href}
                    onClick={() => setSidebarOpen(false)}
                    data-testid={`nav-${item.href.replace('/', '')}`}
                    className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ${isPathActive(item.href)
                        ? 'bg-white/15 text-white'
                        : 'text-white/70 hover:bg-white/10 hover:text-white'
                        }`}
                >
                    <item.icon className="w-5 h-5 flex-shrink-0" />
                    <span className="font-medium">{item.label}</span>
                    {isPathActive(item.href) && <ChevronRight className="w-4 h-4 ml-auto" />}
                </Link>
            ))}
        </nav>
    );

    // Sayfa başlığını bul
    const getPageTitle = () => {
        const path = location.pathname;

        // Admin menüsünde ara
        for (const menu of adminMenuStructure) {
            if (menu.href === path) return menu.label;
            if (menu.children) {
                for (const child of menu.children) {
                    if (child.href === path) return child.label;
                    if (child.subChildren) {
                        for (const sub of child.subChildren) {
                            if (sub.href === path) return sub.label;
                        }
                    }
                }
            }
        }

        // Müşteri/teknisyen menüsünde ara
        const simpleItems = isTechnician ? technicianNavItems : customerNavItems;
        const found = simpleItems.find(i => path.startsWith(i.href));
        if (found) return found.label;

        return 'Portal';
    };

    return (
        <div className="min-h-screen bg-slate-50 flex">
            {/* Mobile Overlay */}
            {sidebarOpen && (
                <div
                    className="fixed inset-0 bg-black/50 z-40 md:hidden"
                    onClick={() => setSidebarOpen(false)}
                />
            )}

            {/* Sidebar */}
            <aside
                className={`fixed md:sticky top-0 left-0 z-50 h-screen sidebar-gradient flex flex-col transform transition-all duration-300 ease-in-out ${sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
                    } ${sidebarCollapsed ? 'w-[68px]' : 'w-72'}`}
            >
                {/* Logo */}
                <div className={`border-b border-white/10 flex items-center ${sidebarCollapsed ? 'p-3 justify-center' : 'p-4 justify-center'}`}>
                    <Link to="/dashboard" className="block" data-testid="logo-link">
                        {sidebarCollapsed ? (
                            <div className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center">
                                <span className="text-white font-bold text-lg">O</span>
                            </div>
                        ) : (
                            <img
                                src={LOGO_URL}
                                alt="Orwion Teknoloji"
                                className="h-14 w-auto"
                            />
                        )}
                    </Link>
                </div>

                {/* Navigation */}
                <ScrollArea className="flex-1 py-4">
                    {sidebarCollapsed ? (
                        <nav className="px-2 space-y-1">
                            {activeMenuItems.map((item) => {
                                const href = item.href || item.children?.[0]?.href || item.children?.[0]?.subChildren?.[0]?.href;
                                if (!href) return null;
                                return (
                                    <Link
                                        key={item.id}
                                        to={href}
                                        title={item.label}
                                        className={`flex items-center justify-center p-3 rounded-lg transition-all duration-200 ${isMenuActive(item)
                                            ? 'bg-white/15 text-white'
                                            : 'text-white/70 hover:bg-white/10 hover:text-white'
                                            }`}
                                    >
                                        <item.icon className="w-5 h-5" />
                                    </Link>
                                );
                            })}
                        </nav>
                    ) : (
                        isAdmin ? renderAdminMenu() : renderSimpleMenu(isTechnician ? technicianNavItems : customerNavItems)
                    )}
                </ScrollArea>

                {/* User Info */}
                <div className={`border-t border-white/10 ${sidebarCollapsed ? 'p-2' : 'p-4'}`}>
                    {sidebarCollapsed ? (
                        <div className="flex flex-col items-center gap-2">
                            <div className="w-10 h-10 rounded-full bg-orwion-green flex items-center justify-center text-white font-semibold" title={user?.name}>
                                {user?.name?.charAt(0)?.toUpperCase()}
                            </div>
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={handleLogout}
                                title="Çıkış Yap"
                                className="text-white/70 hover:text-white hover:bg-white/10"
                            >
                                <LogOut className="w-4 h-4" />
                            </Button>
                        </div>
                    ) : (
                        <>
                            <div className="flex items-center gap-3 px-3 py-2 mb-2">
                                <div className="w-10 h-10 rounded-full bg-orwion-green flex items-center justify-center text-white font-semibold">
                                    {user?.name?.charAt(0)?.toUpperCase()}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-white font-medium text-sm truncate">{user?.name}</p>
                                    <p className="text-white/60 text-xs truncate">{user?.email}</p>
                                </div>
                            </div>
                            <Button
                                variant="ghost"
                                onClick={handleLogout}
                                data-testid="logout-btn"
                                className="w-full justify-start text-white/70 hover:text-white hover:bg-white/10"
                            >
                                <LogOut className="w-4 h-4 mr-2" />
                                Çıkış Yap
                            </Button>
                        </>
                    )}
                </div>
            </aside>

            {/* Main Content */}
            <div className="flex-1 flex flex-col min-w-0">
                {/* Header */}
                <header className="h-16 bg-white border-b border-slate-200 flex items-center px-4 md:px-6 justify-between sticky top-0 z-30 shadow-sm">
                    <div className="flex items-center gap-4 flex-1">
                        <Button
                            variant="ghost"
                            size="icon"
                            className="md:hidden"
                            onClick={() => setSidebarOpen(true)}
                            data-testid="mobile-menu-btn"
                        >
                            <Menu className="w-5 h-5" />
                        </Button>
                        <Button
                            variant="outline"
                            size="icon"
                            className="hidden md:flex border-slate-200 hover:bg-slate-100 text-slate-600"
                            onClick={toggleSidebarCollapse}
                            title={sidebarCollapsed ? 'Menüyü Genişlet' : 'Menüyü Daralt'}
                        >
                            {sidebarCollapsed ? <PanelLeftOpen className="w-5 h-5" /> : <PanelLeftClose className="w-5 h-5" />}
                        </Button>
                        <div className="hidden md:block">
                            <h1 className="font-heading font-semibold text-lg text-slate-800">
                                {getPageTitle()}
                            </h1>
                        </div>

                        {/* Company Selector for Admin */}
                        {isSuperAdmin && (
                            <div className="ml-4 md:ml-8 flex items-center gap-2">
                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] hidden lg:block">Otel Filtresi:</span>
                                <Select
                                    value={activeCompanyId || "all"}
                                    onValueChange={(val) => {
                                        const newId = val === "all" ? null : val;
                                        setCompanyContext(newId);
                                        toast.success(val === "all" ? 'Tüm otellerin verileri yükleniyor' : 'Otel verileri güncelleniyor...', {
                                            icon: <Loader2 className="w-4 h-4 animate-spin" />,
                                            duration: 2000
                                        });
                                    }}
                                >
                                    <SelectTrigger className="w-[180px] bg-slate-50 border-slate-200 text-xs font-semibold h-9 rounded-xl focus:ring-orwion-green/20">
                                        <SelectValue placeholder="Otel Seçin" />
                                    </SelectTrigger>
                                    <SelectContent className="rounded-xl border-slate-100 shadow-xl">
                                        <SelectItem value="all" className="text-xs font-medium">Tüm Oteller</SelectItem>
                                        {companies.map(c => (
                                            <SelectItem key={c.id} value={c.id} className="text-xs font-medium">
                                                {c.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        )}
                    </div>

                    <div className="flex items-center gap-3">
                        <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                            className="text-slate-600 dark:text-slate-400"
                        >
                            {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                        </Button>
                        <Badge variant="outline" className="hidden sm:flex gap-1 items-center">
                            {isAdmin ? <ShieldCheck className="w-3 h-3" /> : <Briefcase className="w-3 h-3" />}
                            {isAdmin ? 'Admin' : isTechnician ? 'Teknisyen' : 'Müşteri'}
                        </Badge>
                        <Popover>
                            <PopoverTrigger asChild>
                                <Button variant="ghost" size="icon" className="relative" data-testid="notifications-btn">
                                    <Bell className="w-5 h-5 text-slate-600" />
                                    {unreadCount > 0 && (
                                        <span className="absolute -top-1 -right-1 w-5 h-5 bg-orwion-green text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-white">
                                            {unreadCount > 9 ? '9+' : unreadCount}
                                        </span>
                                    )}
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-80 p-0" align="end">
                                <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                                    <h3 className="font-semibold text-slate-800">Bildirimler</h3>
                                    {unreadCount > 0 && (
                                        <Badge variant="secondary" className="bg-orwion-green/10 text-orwion-green border-none">
                                            {unreadCount} Yeni
                                        </Badge>
                                    )}
                                </div>
                                <ScrollArea className="max-h-80">
                                    <div className="flex flex-col">
                                        {notifications.length > 0 ? (
                                            notifications.slice(0, 5).map((notification) => (
                                                <Link
                                                    key={notification.id}
                                                    to={notification.link || '/notifications'}
                                                    className={`p-4 border-b border-slate-50 hover:bg-slate-50 transition-colors flex gap-3 ${!notification.isRead ? 'bg-orwion-green/5' : ''}`}
                                                >
                                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${!notification.isRead ? 'bg-orwion-green text-white' : 'bg-slate-100 text-slate-500'}`}>
                                                        {notification.notificationType === 'ticket' ? <Ticket className="w-4 h-4" /> :
                                                            notification.notificationType === 'proposal' ? <FileText className="w-4 h-4" /> :
                                                                notification.notificationType === 'asset' ? <Server className="w-4 h-4" /> :
                                                                    <Bell className="w-4 h-4" />}
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <p className={`text-sm leading-tight mb-1 ${!notification.isRead ? 'font-semibold text-slate-800' : 'text-slate-600'}`}>
                                                            {notification.title}
                                                        </p>
                                                        <p className="text-xs text-slate-500 line-clamp-2">{notification.message}</p>
                                                        <p className="text-[10px] text-slate-400 mt-1">{formatDateTime(notification.createdAt)}</p>
                                                    </div>
                                                </Link>
                                            ))
                                        ) : (
                                            <div className="p-8 text-center text-slate-500 text-sm">
                                                Bildirim bulunmuyor
                                            </div>
                                        )}
                                    </div>
                                </ScrollArea>
                                <Link
                                    to="/notifications"
                                    className="block p-3 text-center text-sm font-medium text-orwion-green hover:bg-slate-50 transition-colors border-t border-slate-100"
                                >
                                    Tümünü Gör
                                </Link>
                            </PopoverContent>
                        </Popover>
                    </div>
                </header>

                {/* Page Content */}
                <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
                    <div className="animate-fade-in">
                        {children}
                    </div>
                </main>
            </div>
        </div>
    );
}

export default Layout;
