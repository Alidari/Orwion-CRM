import React, { useState, useCallback, useMemo } from 'react';
import { useSidebarConfig } from '../hooks/useSidebarConfig';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { normalizeModules, AVAILABLE_MODULES } from '../pages/Settings';
import { notificationsAPI, companiesAPI, departmentsAPI, barStockAPI } from '../lib/api';
import { Button } from './ui/button';
import { ScrollArea } from './ui/scroll-area';
import { Badge } from './ui/badge';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from './ui/dialog';
import { Input } from './ui/input';
import { Switch } from './ui/switch';
import { formatDateTime } from '../lib/utils';
import { useNotificationSocket } from '../hooks/useNotificationSocket';
import { useNotificationSound } from '../hooks/useNotificationSound';
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "./ui/tooltip";
import { toast } from 'sonner';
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
    PanelLeftClose,
    PanelLeftOpen,
    Plus,
    Pencil,
    Trash2,
    X,
    Check,
    ChevronsUpDown,
} from 'lucide-react';

const LOGO_URL = "https://customer-assets.emergentagent.com/job_orwion-manage/artifacts/mvxog26z_750x300beyaz.png";

// Lucide icon string → component map (for dynamic icons from API)
const ICON_MAP = {
    Hotel, Coffee, Utensils, Wrench, Sparkles, Laptop, Wine, Waves,
    Umbrella, Music, Building, Building2, Star, Server, Monitor, UserCheck,
    MessageSquare, MessageCircle, Package, ClipboardList, FileText, FileSignature,
    Ticket, LayoutDashboard, Settings, History, BarChart3, Bell,
};
const resolveIcon = (iconName) => ICON_MAP[iconName] || Building;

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
        moduleId: 'dashboard',
    },
    {
        id: 'it-consulting',
        label: 'IT Danışmanlık',
        icon: Monitor,
        moduleId: 'it-consulting',
        children: [
            { href: '/tickets', label: 'Servis Talepleri', icon: Ticket, subModuleId: 'tickets' },
            { href: '/assets', label: 'Varlık Yönetimi', icon: Server, subModuleId: 'assets' },
            { href: '/proposals', label: 'Teklifler', icon: FileText, subModuleId: 'proposals' },
            { href: '/service-forms', label: 'Servis Formları', icon: FileSignature, subModuleId: 'service-forms' },
            { href: '/companies', label: 'Şirketler', icon: Building2, superAdminOnly: true },
            { href: '/users', label: 'Kullanıcılar', icon: Users },
        ]
    },
    {
        id: 'crm',
        label: 'CRM',
        icon: Hotel,
        moduleId: 'crm',
        children: [
            { href: '/crm/guests', label: 'Misafirler', icon: UserCheck, subModuleId: 'crm-guests' },
            { href: '/crm/conversations', label: 'Mesajlar', icon: MessageCircle, subModuleId: 'crm-conversations' },
            { href: '/crm/requests', label: 'Talepler', icon: MessageSquare, subModuleId: 'crm-requests' },
            {
                label: 'Departmanlar',
                icon: Building,
                subModuleId: 'crm-requests',
                _dynamic: 'departments',
                subChildren: []
            }
        ]
    },
    {
        id: 'bar-stock',
        label: 'Bar Stok',
        icon: Wine,
        moduleId: 'bar-stock',
        _dynamic: 'bars',
        children: []
    },
    {
        id: 'guestrelation',
        label: 'Guestrelation',
        icon: Star,
        moduleId: 'guestrelation',
        children: [
            { href: '/guest/reservations', label: 'A la Carte Rezervasyon', icon: Utensils, subModuleId: 'guestrelation-reservations' },
            { href: '/crm/surveys', label: 'Anketler', icon: ClipboardList, subModuleId: 'surveys' },
            { href: '/guest/reviews', label: 'Yorumlar', icon: Star, subModuleId: 'guestrelation-reviews' },
        ]
    },


    {
        id: 'audit-logs',
        label: 'İşlem Geçmişi',
        icon: History,
        href: '/audit-logs',
        moduleId: 'audit-logs',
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
    { href: '/tickets', label: 'Servis Talepleri', icon: Ticket, moduleId: 'it-consulting', subModuleId: 'tickets' },
    { href: '/crm/requests', label: 'Hizmet Taleplerim', icon: MessageSquare, moduleId: 'guest-services' },
    { href: '/assets', label: 'Varlıklarım', icon: Server, moduleId: 'it-consulting', subModuleId: 'assets' },
    { href: '/proposals', label: 'Teklifler', icon: FileText, moduleId: 'it-consulting', subModuleId: 'proposals' },
    { href: '/service-forms', label: 'Servis Formları', icon: FileSignature, moduleId: 'it-consulting', subModuleId: 'service-forms' },
    {
        id: 'guestrelation',
        label: 'İmkanlar',
        icon: Star,
        moduleId: 'guestrelation',
        children: [
            { href: '/guest/reservations', label: 'A la Carte Rezervasyon', icon: Utensils, subModuleId: 'guestrelation-reservations' },
            { href: '/crm/surveys', label: 'Anketler', icon: ClipboardList, subModuleId: 'surveys' },
            { href: '/guest/reviews', label: 'Yorum Bırak', icon: Star, subModuleId: 'guestrelation-reviews' },
        ]
    },
    { href: '/settings', label: 'Ayarlar', icon: Settings, moduleId: 'settings' },
];

const technicianMenuStructure = [
    { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, moduleId: 'dashboard' },
    { href: '/tickets', label: 'İş Emirleri', icon: Ticket, moduleId: 'it-consulting', subModuleId: 'tickets' },
    {
        id: 'crm',
        label: 'CRM',
        icon: Hotel,
        moduleId: 'crm',
        children: [
            { href: '/crm/guests', label: 'Misafirler', icon: UserCheck, subModuleId: 'crm-guests' },
            { href: '/crm/conversations', label: 'Mesajlar', icon: MessageCircle, subModuleId: 'crm-conversations' },
            { href: '/crm/requests', label: 'Talepler', icon: MessageSquare, subModuleId: 'crm-requests' },
        ]
    },
    { href: '/crm/requests', label: 'Talep Listesi', icon: MessageSquare, moduleId: 'guest-services' },
    { href: '/service-forms', label: 'Servis Formları', icon: FileSignature, moduleId: 'it-consulting', subModuleId: 'service-forms' },
    {
        id: 'bar-stock',
        label: 'Bar Stok',
        icon: Wine,
        moduleId: 'bar-stock',
        _dynamic: 'bars',
        children: []
    },
    {
        id: 'guestrelation',
        label: 'Guestrelation',
        icon: Star,
        moduleId: 'guestrelation',
        children: [
            { href: '/guest/reservations', label: 'A la Carte Rezervasyon', icon: Utensils, subModuleId: 'guestrelation-reservations' },
            { href: '/crm/surveys', label: 'Anketler', icon: ClipboardList, subModuleId: 'surveys' },
            { href: '/guest/reviews', label: 'Yorumlar', icon: Star, subModuleId: 'guestrelation-reviews' },
        ]
    },
];

// Helper to filter items based on user role, activeModules AND user-level allowedModules
// isSuperAdmin: false → modül filtreleme yap | isActualSuperAdmin: true → superAdminOnly öğeleri göster
const getFilteredMenu = (user, activeModules, isSuperAdmin, allowedModules, isActualSuperAdmin) => {
    let menuBasis = [];
    if (user?.role === 'admin' || user?.role === 'super_admin') {
        menuBasis = adminMenuStructure;
    } else if (user?.role === 'technician') {
        menuBasis = technicianMenuStructure;
    } else if (user?.role === 'customer') {
        menuBasis = customerNavItems;
    }

    const realSuperAdmin = isActualSuperAdmin ?? isSuperAdmin;

    // Super admin + Tüm Oteller → filtreleme yapma
    if (isSuperAdmin) {
        return menuBasis;
    }

    // Kullanıcı bazında override varsa onu kullan, yoksa otel modüllerini kullan
    const effectiveModules = allowedModules || activeModules;

    // Parent'a ait child modül var mı? (AVAILABLE_MODULES'deki eşleşmeyi kullan)
    const hasSubs = (parentId) => {
        const parentMod = AVAILABLE_MODULES.find(m => m.id === parentId);
        if (!parentMod?.children) return false;
        return parentMod.children.some(c => effectiveModules.includes(c.id));
    };

    return menuBasis.filter(item => {
        if (!item.moduleId) return true;
        if (item.moduleId === 'settings') return true;
        if (item.moduleId === 'dashboard') return true;

        if (!effectiveModules.includes(item.moduleId)) return false;

        // Düz öğeler için sub-module kontrolü
        if (item.subModuleId && hasSubs(item.moduleId)) {
            return effectiveModules.includes(item.subModuleId);
        }

        return true;
    }).map(item => {
        if (item.children) {
            const parentModuleId = item.moduleId;
            const parentHasSubs = parentModuleId ? hasSubs(parentModuleId) : false;

            const filteredChildren = item.children.filter(child => {
                // superAdminOnly → gerçek super admin ise göster (simülasyonda da)
                if (child.superAdminOnly && !realSuperAdmin) return false;
                // Alt modül kontrolü: granüler giriş varsa ona bak
                if (parentHasSubs && child.subModuleId) {
                    return effectiveModules.includes(child.subModuleId);
                }
                const childModuleId = child.moduleId || parentModuleId;
                if (!childModuleId) return true;
                return effectiveModules.includes(childModuleId);
            });
            return { ...item, children: filteredChildren };
        }
        return item;
    });
};

export function Layout({ children }) {
    const { user, logout, isAdmin, isSuperAdmin, isTechnician, activeCompanyId, setCompanyContext, activeModules, allowedModules } = useAuth();
    const location = useLocation();
    const navigate = useNavigate();
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(() => localStorage.getItem('sidebarCollapsed') === 'true');
    // Mevcut sayfaya göre hangi menü grubunun açık başlayacağını belirle
    const [expandedMenus, setExpandedMenus] = useState(() => {
        const path = window.location.pathname;
        const initial = [];
        // Check static menus + dynamic path patterns
        const allMenus = [...adminMenuStructure, ...technicianMenuStructure];
        for (const menu of allMenus) {
            if (!menu.children || !menu.id) continue;
            const isActive = menu.children.some(child => {
                if (child.href && path.startsWith(child.href)) return true;
                if (child.subChildren) return child.subChildren.some(sub => path.startsWith(sub.href));
                return false;
            });
            if (isActive && !initial.includes(menu.id)) {
                initial.push(menu.id);
            }
        }
        // Also check dynamic patterns
        if (path.startsWith('/crm/dept/') && !initial.includes('crm')) initial.push('crm');
        if (path.startsWith('/bar/') && !initial.includes('bar-stock')) initial.push('bar-stock');
        return initial;
    });
    const [notifications, setNotifications] = useState([]);
    const [companies, setCompanies] = useState([]);
    const [hotelPickerOpen, setHotelPickerOpen] = useState(false);
    const [showDemoHotels, setShowDemoHotels] = useState(false);
    const { playNotificationSound } = useNotificationSound();

    // Dynamic sidebar data from API
    const { departments, bars, refetch: refetchSidebar } = useSidebarConfig();

    // Sidebar management state
    const [sidebarDialog, setSidebarDialog] = useState({ open: false, type: null, mode: 'add', item: null });
    const [sidebarFormName, setSidebarFormName] = useState('');
    const [sidebarFormIcon, setSidebarFormIcon] = useState('Building');
    const [sidebarSaving, setSidebarSaving] = useState(false);

    // Available icons for picker
    const SIDEBAR_ICON_OPTIONS = [
        { name: 'Hotel', icon: Hotel },
        { name: 'Building', icon: Building },
        { name: 'Coffee', icon: Coffee },
        { name: 'Utensils', icon: Utensils },
        { name: 'Wine', icon: Wine },
        { name: 'Wrench', icon: Wrench },
        { name: 'Sparkles', icon: Sparkles },
        { name: 'Laptop', icon: Laptop },
        { name: 'Star', icon: Star },
        { name: 'Waves', icon: Waves },
        { name: 'Umbrella', icon: Umbrella },
        { name: 'Music', icon: Music },
        { name: 'Server', icon: Server },
        { name: 'Monitor', icon: Monitor },
        { name: 'UserCheck', icon: UserCheck },
        { name: 'MessageSquare', icon: MessageSquare },
        { name: 'Package', icon: Package },
        { name: 'ClipboardList', icon: ClipboardList },
        { name: 'Ticket', icon: Ticket },
        { name: 'BarChart3', icon: BarChart3 },
    ];

    const openSidebarAdd = (type) => {
        setSidebarDialog({ open: true, type, mode: 'add', item: null });
        setSidebarFormName('');
        setSidebarFormIcon(type === 'bar' ? 'Wine' : 'Building');
    };
    const openSidebarEdit = (type, item) => {
        setSidebarDialog({ open: true, type, mode: 'edit', item });
        setSidebarFormName(item.name);
        setSidebarFormIcon(item.icon || 'Building');
    };
    const closeSidebarDialog = () => {
        setSidebarDialog({ open: false, type: null, mode: 'add', item: null });
        setSidebarFormName('');
        setSidebarFormIcon('Building');
    };

    const handleSidebarSave = async () => {
        if (!sidebarFormName.trim()) return;
        setSidebarSaving(true);
        try {
            const { type, mode, item } = sidebarDialog;
            if (type === 'department') {
                if (mode === 'add') {
                    await departmentsAPI.create({ name: sidebarFormName.trim(), icon: sidebarFormIcon });
                    toast.success('Departman eklendi');
                } else {
                    await departmentsAPI.update(item.id, { name: sidebarFormName.trim(), icon: sidebarFormIcon });
                    toast.success('Departman güncellendi');
                }
            } else if (type === 'bar') {
                if (mode === 'add') {
                    await barStockAPI.createBar({ name: sidebarFormName.trim(), icon: sidebarFormIcon });
                    toast.success('Bar eklendi');
                } else {
                    await barStockAPI.updateBar(item.id, { name: sidebarFormName.trim(), icon: sidebarFormIcon });
                    toast.success('Bar güncellendi');
                }
            }
            closeSidebarDialog();
            refetchSidebar();
        } catch (err) {
            toast.error(err.response?.data?.message || 'İşlem başarısız');
        } finally {
            setSidebarSaving(false);
        }
    };

    const handleSidebarDelete = async (type, item) => {
        if (!confirm(`"${item.name}" silinecek. Emin misiniz?`)) return;
        try {
            if (type === 'department') {
                await departmentsAPI.delete(item.id);
                toast.success('Departman silindi');
            } else {
                await barStockAPI.deleteBar(item.id);
                toast.success('Bar silindi');
            }
            refetchSidebar();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Silme başarısız');
        }
    };

    // Inject dynamic data (departments/bars) into menu structure
    const injectDynamicData = useCallback((menuItems) => {
        return menuItems.map(item => {
            // Bar Stok: inject bars as children
            if (item._dynamic === 'bars') {
                return {
                    ...item,
                    _dynamicType: 'bar',
                    children: bars.map(bar => ({
                        href: `/bar/${bar.slug}`,
                        label: bar.name,
                        icon: resolveIcon(bar.icon),
                        subModuleId: `bar-stock/${bar.slug}`,
                        _dynamicItem: bar,
                    })),
                };
            }
            // CRM: inject departments into subChildren
            if (item.children) {
                return {
                    ...item,
                    children: item.children.map(child => {
                        if (child._dynamic === 'departments') {
                            return {
                                ...child,
                                _dynamicType: 'department',
                                subChildren: departments.map(dept => ({
                                    href: `/crm/dept/${dept.slug}`,
                                    label: dept.name,
                                    icon: resolveIcon(dept.icon),
                                    _dynamicItem: dept,
                                })),
                            };
                        }
                        return child;
                    }),
                };
            }
            return item;
        });
    }, [departments, bars]);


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
            const res = await companiesAPI.getAll(true); // always include demo, filter in UI
            setCompanies(res.data || []);
        } catch (error) {
            console.error('Companies load error', error);
        }
    };

    // Derive active company object and filtered lists for hotel picker
    const activeCompany = useMemo(() => {
        if (!activeCompanyId) return null;
        return companies.find(c => c.id === activeCompanyId) || null;
    }, [activeCompanyId, companies]);

    // Super admin + belirli otel seçiliyse → o otelin modüllerine göre filtrele (simülasyon)
    const selectedHotelModules = useMemo(() => {
        if (!isSuperAdmin || !activeCompanyId || !activeCompany) return null;
        try {
            const raw = typeof activeCompany.activeModules === 'string'
                ? JSON.parse(activeCompany.activeModules)
                : (activeCompany.activeModules || []);
            return normalizeModules(raw);
        } catch { return null; }
    }, [isSuperAdmin, activeCompanyId, activeCompany]);

    // Active menu items derived from role, company permissions, user-level overrides, and dynamic data
    // Super admin + "Tüm Oteller" → tüm modüller | Super admin + belirli otel → o otelin modülleri
    const activeMenuItems = useMemo(() => {
        const effectiveSuperAdmin = isSuperAdmin && !selectedHotelModules;
        const effectiveModules = selectedHotelModules || activeModules;
        const filtered = getFilteredMenu(user, effectiveModules, effectiveSuperAdmin, allowedModules, isSuperAdmin);
        return injectDynamicData(filtered);
    }, [user, activeModules, isSuperAdmin, allowedModules, selectedHotelModules, injectDynamicData]);

    const realHotels = useMemo(() => companies.filter(c => !c.isDemo), [companies]);
    const demoHotels = useMemo(() => companies.filter(c => c.isDemo), [companies]);

    const handleHotelSwitch = (companyId) => {
        const newId = companyId === 'all' ? null : companyId;
        setCompanyContext(newId);
        setHotelPickerOpen(false);
        const target = companyId === 'all' ? null : companies.find(c => c.id === companyId);
        toast.success(
            companyId === 'all'
                ? 'Tüm otellerin verileri yükleniyor'
                : `${target?.name || 'Otel'} seçildi`,
            { icon: <Loader2 className="w-4 h-4 animate-spin" />, duration: 2000 }
        );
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

    // Sidebar öğelerini işle (Hem düz hem kategorili yapıları destekler)
    const renderNavItems = () => (
        <nav className="px-3 space-y-1">
            {activeMenuItems.map((item) => (
                <div key={item.id || item.href}>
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
                                                <div className="group/item relative flex items-center">
                                                    <Link
                                                        to={child.href}
                                                        onClick={() => setSidebarOpen(false)}
                                                        data-testid={`nav-${child.href.replace(/\//g, '-')}`}
                                                        className={`flex-1 flex items-center gap-2 px-3 py-2 rounded-md text-sm transition-all ${isPathActive(child.href)
                                                            ? 'bg-white/10 text-white'
                                                            : 'text-white/60 hover:bg-white/5 hover:text-white'
                                                            }`}
                                                    >
                                                        <child.icon className="w-4 h-4" />
                                                        <span>{child.label}</span>
                                                    </Link>
                                                    {isAdmin && child._dynamicItem && (
                                                        <div className="absolute right-1 hidden group-hover/item:flex items-center gap-0.5">
                                                            <button
                                                                onClick={(e) => { e.stopPropagation(); openSidebarEdit(item._dynamicType, child._dynamicItem); }}
                                                                className="p-1 rounded hover:bg-white/20 text-white/40 hover:text-white"
                                                                title="Düzenle"
                                                            >
                                                                <Pencil className="w-3 h-3" />
                                                            </button>
                                                            <button
                                                                onClick={(e) => { e.stopPropagation(); handleSidebarDelete(item._dynamicType, child._dynamicItem); }}
                                                                className="p-1 rounded hover:bg-red-500/30 text-white/40 hover:text-red-300"
                                                                title="Sil"
                                                            >
                                                                <Trash2 className="w-3 h-3" />
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                            ) : child.subChildren ? (
                                                // Departmanlar gibi iç içe menü
                                                <div>
                                                    <div className="flex items-center gap-2 px-3 py-2 text-sm text-white/50">
                                                        <child.icon className="w-4 h-4" />
                                                        <span>{child.label}</span>
                                                    </div>
                                                    <div className="ml-4 space-y-1">
                                                        {child.subChildren.map((sub, subIdx) => (
                                                            <div key={subIdx} className="group/item relative flex items-center">
                                                                <Link
                                                                    to={sub.href}
                                                                    onClick={() => setSidebarOpen(false)}
                                                                    data-testid={`nav-${sub.href.replace(/\//g, '-')}`}
                                                                    className={`flex-1 flex items-center gap-2 px-3 py-1.5 rounded-md text-xs transition-all ${isPathActive(sub.href)
                                                                        ? 'bg-white/10 text-white'
                                                                        : 'text-white/50 hover:bg-white/5 hover:text-white'
                                                                        }`}
                                                                >
                                                                    <sub.icon className="w-3 h-3" />
                                                                    <span>{sub.label}</span>
                                                                </Link>
                                                                {isAdmin && sub._dynamicItem && (
                                                                    <div className="absolute right-1 hidden group-hover/item:flex items-center gap-0.5">
                                                                        <button
                                                                            onClick={(e) => { e.stopPropagation(); openSidebarEdit(child._dynamicType, sub._dynamicItem); }}
                                                                            className="p-1 rounded hover:bg-white/20 text-white/40 hover:text-white"
                                                                            title="Düzenle"
                                                                        >
                                                                            <Pencil className="w-3 h-3" />
                                                                        </button>
                                                                        <button
                                                                            onClick={(e) => { e.stopPropagation(); handleSidebarDelete(child._dynamicType, sub._dynamicItem); }}
                                                                            className="p-1 rounded hover:bg-red-500/30 text-white/40 hover:text-red-300"
                                                                            title="Sil"
                                                                        >
                                                                            <Trash2 className="w-3 h-3" />
                                                                        </button>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        ))}
                                                        {/* + Ekle butonu (departman) */}
                                                        {isAdmin && child._dynamicType && (
                                                            <button
                                                                onClick={() => openSidebarAdd(child._dynamicType)}
                                                                className="flex items-center gap-2 px-3 py-1.5 rounded-md text-xs text-white/30 hover:text-white/60 border border-dashed border-white/20 hover:border-white/40 transition-all w-full mt-1"
                                                            >
                                                                <Plus className="w-3 h-3" />
                                                                <span>Ekle</span>
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            ) : null}
                                        </div>
                                    ))}
                                    {/* + Ekle butonu (bar-stock children seviyesinde) */}
                                    {isAdmin && item._dynamicType && (
                                        <button
                                            onClick={() => openSidebarAdd(item._dynamicType)}
                                            className="flex items-center gap-2 px-3 py-2 rounded-md text-sm text-white/30 hover:text-white/60 border border-dashed border-white/20 hover:border-white/40 transition-all w-full mt-1"
                                        >
                                            <Plus className="w-3.5 h-3.5" />
                                            <span>Ekle</span>
                                        </button>
                                    )}
                                </div>
                            )}
                        </>
                    )}
                </div>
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
        const simpleItems = isTechnician ? technicianMenuStructure : customerNavItems;
        const found = simpleItems.find(i => path.startsWith(i.href));
        if (found) return found.label;

        return 'Portal';
    };

    return (
        <TooltipProvider>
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
                        renderNavItems()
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
                <header className="h-16 bg-white border-b border-slate-200 flex items-center px-4 md:px-6 justify-between sticky top-0 z-30 shadow-sm overflow-x-hidden">
                    <div className="flex items-center gap-4 flex-1 min-w-0 overflow-hidden">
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

                        {/* Spacer */}
                        <div className="flex-1" />
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                        <Badge variant="outline" className="hidden sm:flex gap-1 items-center">
                            {isAdmin ? <ShieldCheck className="w-3 h-3" /> : <Briefcase className="w-3 h-3" />}
                            {isAdmin ? 'Admin' : isTechnician ? 'Teknisyen' : 'Müşteri'}
                        </Badge>

                        {/* Notifications Bell */}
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

                        {/* Hotel Picker — rightmost in header */}
                        {isSuperAdmin && (
                            <Popover open={hotelPickerOpen} onOpenChange={setHotelPickerOpen}>
                                <PopoverTrigger asChild>
                                    <button
                                        data-testid="hotel-picker-trigger"
                                        className="flex items-center gap-2 px-2 py-1.5 rounded-xl border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition-all duration-200 cursor-pointer group"
                                    >
                                        <div className="w-8 h-8 rounded-lg overflow-hidden bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center flex-shrink-0 shadow-sm">
                                            {activeCompany?.logoUrl ? (
                                                <img src={activeCompany.logoUrl} alt={activeCompany.name} className="w-full h-full object-cover" />
                                            ) : (
                                                <Hotel className="w-4 h-4 text-white" />
                                            )}
                                        </div>
                                        <div className="hidden sm:flex flex-col items-start min-w-0">
                                            <span className="text-[10px] font-medium text-slate-400 leading-tight">Aktif Otel</span>
                                            <Tooltip>
                                                <TooltipTrigger asChild>
                                                    <span className="text-xs font-semibold text-slate-700 truncate max-w-[120px] leading-tight">
                                                        {activeCompany?.name || 'Tüm Oteller'}
                                                    </span>
                                                </TooltipTrigger>
                                                <TooltipContent side="bottom" className="max-w-[300px] break-words">
                                                    {activeCompany?.name || 'Tüm Oteller'}
                                                </TooltipContent>
                                            </Tooltip>
                                        </div>
                                        <ChevronsUpDown className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600 transition-colors flex-shrink-0" />
                                    </button>
                                </PopoverTrigger>
                                <PopoverContent className="w-80 p-0 rounded-xl shadow-2xl border-slate-100 overflow-hidden" align="end" sideOffset={8}>
                                    <div className="px-4 py-3 border-b border-slate-100">
                                        <h3 className="text-sm font-semibold text-slate-800">Otel Seçimi</h3>
                                        <p className="text-[11px] text-slate-400 mt-0.5">Gösterilecek oteli değiştirin</p>
                                    </div>
                                    <div className="max-h-[320px] overflow-y-auto">
                                        <div className="p-1.5">
                                            <button
                                                onClick={() => handleHotelSwitch('all')}
                                                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-150 text-left ${!activeCompanyId ? 'bg-emerald-50 border border-emerald-200 shadow-sm' : 'hover:bg-slate-50 border border-transparent'}`}
                                            >
                                                <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${!activeCompanyId ? 'bg-gradient-to-br from-emerald-400 to-teal-600 shadow-md shadow-emerald-200' : 'bg-slate-100'}`}>
                                                    <Building2 className={`w-4 h-4 ${!activeCompanyId ? 'text-white' : 'text-slate-500'}`} />
                                                </div>
                                                <div className="flex-1 min-w-0 overflow-hidden">
                                                    <span className={`text-sm font-medium block truncate ${!activeCompanyId ? 'text-emerald-700' : 'text-slate-700'}`}>Tüm Oteller</span>
                                                    <span className="text-[11px] text-slate-400">Genel görünüm</span>
                                                </div>
                                                {!activeCompanyId && <Check className="w-4 h-4 text-emerald-600 flex-shrink-0" />}
                                            </button>
                                        </div>
                                        <div className="px-4 py-1.5">
                                            <div className="flex items-center gap-2">
                                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Oteller</span>
                                                <div className="flex-1 h-px bg-slate-100" />
                                            </div>
                                        </div>
                                        <TooltipProvider delayDuration={300}>
                                            <div className="p-1.5 pt-0 space-y-0.5">
                                                {realHotels.map(hotel => (
                                                    <button key={hotel.id} onClick={() => handleHotelSwitch(hotel.id)}
                                                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-150 text-left overflow-hidden ${activeCompanyId === hotel.id ? 'bg-emerald-50 border border-emerald-200 shadow-sm' : 'hover:bg-slate-50 border border-transparent'}`}
                                                    >
                                                        <div className={`w-9 h-9 rounded-lg overflow-hidden flex items-center justify-center flex-shrink-0 ${activeCompanyId === hotel.id ? 'bg-gradient-to-br from-emerald-400 to-teal-600 shadow-md shadow-emerald-200' : 'bg-slate-100'}`}>
                                                            {hotel.logoUrl ? <img src={hotel.logoUrl} alt={hotel.name} className="w-full h-full object-cover" /> : <Hotel className={`w-4 h-4 ${activeCompanyId === hotel.id ? 'text-white' : 'text-slate-500'}`} />}
                                                        </div>
                                                        <div className="flex-1 min-w-0 overflow-hidden">
                                                            <Tooltip>
                                                                <TooltipTrigger asChild>
                                                                    <span className={`text-sm font-medium block truncate ${activeCompanyId === hotel.id ? 'text-emerald-700' : 'text-slate-700'}`}>{hotel.name}</span>
                                                                </TooltipTrigger>
                                                                <TooltipContent side="right" className="max-w-[300px] break-words">
                                                                    {hotel.name}
                                                                </TooltipContent>
                                                            </Tooltip>
                                                            <span className="text-[11px] text-slate-400">{hotel.type === 'hotel' ? 'Otel' : hotel.type}</span>
                                                        </div>
                                                        {activeCompanyId === hotel.id && <Check className="w-4 h-4 text-emerald-600 flex-shrink-0" />}
                                                    </button>
                                                ))}
                                            </div>

                                            {showDemoHotels && demoHotels.length > 0 && (
                                                <>
                                                    <div className="px-4 py-1.5">
                                                        <div className="flex items-center gap-2">
                                                            <span className="text-[10px] font-bold text-amber-500 uppercase tracking-widest">Demo Oteller</span>
                                                            <div className="flex-1 h-px bg-amber-100" />
                                                        </div>
                                                    </div>
                                                    <div className="p-1.5 pt-0 space-y-0.5">
                                                        {demoHotels.map(hotel => (
                                                            <button key={hotel.id} onClick={() => handleHotelSwitch(hotel.id)}
                                                                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-150 text-left overflow-hidden ${activeCompanyId === hotel.id ? 'bg-amber-50 border border-amber-200 shadow-sm' : 'hover:bg-slate-50 border border-transparent'}`}
                                                            >
                                                                <div className={`w-9 h-9 rounded-lg overflow-hidden flex items-center justify-center flex-shrink-0 ${activeCompanyId === hotel.id ? 'bg-gradient-to-br from-amber-400 to-orange-500 shadow-md shadow-amber-200' : 'bg-amber-50'}`}>
                                                                    {hotel.logoUrl ? <img src={hotel.logoUrl} alt={hotel.name} className="w-full h-full object-cover" /> : <Hotel className={`w-4 h-4 ${activeCompanyId === hotel.id ? 'text-white' : 'text-amber-500'}`} />}
                                                                </div>
                                                                <div className="flex-1 min-w-0 overflow-hidden">
                                                                    <Tooltip>
                                                                        <TooltipTrigger asChild>
                                                                            <span className={`text-sm font-medium block truncate ${activeCompanyId === hotel.id ? 'text-amber-700' : 'text-slate-700'}`}>{hotel.name}</span>
                                                                        </TooltipTrigger>
                                                                        <TooltipContent side="right" className="max-w-[300px] break-words">
                                                                            {hotel.name}
                                                                        </TooltipContent>
                                                                    </Tooltip>
                                                                    <span className="text-[11px] text-amber-500">Demo</span>
                                                                </div>
                                                                {activeCompanyId === hotel.id && <Check className="w-4 h-4 text-amber-600 flex-shrink-0" />}
                                                            </button>
                                                        ))}
                                                    </div>
                                                </>
                                            )}
                                        </TooltipProvider>
                                    </div>
                                    {demoHotels.length > 0 && (
                                        <div className="px-4 py-2.5 border-t border-slate-100 bg-slate-50/50">
                                            <label className="flex items-center justify-between cursor-pointer">
                                                <span className="text-[11px] font-medium text-slate-500">Demo otelleri göster</span>
                                                <Switch
                                                    checked={showDemoHotels}
                                                    onCheckedChange={setShowDemoHotels}
                                                    className="scale-75"
                                                />
                                            </label>
                                        </div>
                                    )}
                                </PopoverContent>
                            </Popover>
                        )}
                    </div>
                </header>

                {/* Page Content */}
                <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
                    <div className="animate-fade-in">
                        {children}
                    </div>
                </main>
            </div>

            {/* Sidebar Quick Add/Edit Dialog */}
            <Dialog open={sidebarDialog.open} onOpenChange={(open) => !open && closeSidebarDialog()}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>
                            {sidebarDialog.mode === 'add'
                                ? (sidebarDialog.type === 'department' ? 'Yeni Departman' : 'Yeni Bar')
                                : (sidebarDialog.type === 'department' ? 'Departman Düzenle' : 'Bar Düzenle')
                            }
                        </DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <div>
                            <label className="text-sm font-medium mb-1.5 block">İsim</label>
                            <Input
                                placeholder={sidebarDialog.type === 'department' ? 'Departman adı...' : 'Bar adı...'}
                                value={sidebarFormName}
                                onChange={(e) => setSidebarFormName(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleSidebarSave()}
                                autoFocus
                            />
                        </div>
                        <div>
                            <label className="text-sm font-medium mb-1.5 block">İkon</label>
                            <div className="grid grid-cols-5 gap-2">
                                {SIDEBAR_ICON_OPTIONS.map(({ name, icon: IconComp }) => (
                                    <button
                                        key={name}
                                        type="button"
                                        onClick={() => setSidebarFormIcon(name)}
                                        className={`flex flex-col items-center gap-1 p-2 rounded-lg border transition-all text-xs
                                            ${sidebarFormIcon === name
                                                ? 'border-primary bg-primary/10 text-primary ring-2 ring-primary/30'
                                                : 'border-border hover:border-primary/50 hover:bg-muted text-muted-foreground'
                                            }`}
                                        title={name}
                                    >
                                        <IconComp className="w-5 h-5" />
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={closeSidebarDialog}>İptal</Button>
                        <Button onClick={handleSidebarSave} disabled={sidebarSaving || !sidebarFormName.trim()}>
                            {sidebarSaving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                            {sidebarDialog.mode === 'add' ? 'Ekle' : 'Kaydet'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
        </TooltipProvider>
    );
}

export default Layout;
