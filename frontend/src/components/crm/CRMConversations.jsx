import React, { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import { conversationsAPI, whatsappAPI } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { toast } from 'sonner';
import { Send, User, Clock, AlertCircle, MessageSquare, Loader2, Check, CheckCheck, X, Bot } from 'lucide-react';
import { Switch } from '../ui/switch';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { ScrollArea } from '../ui/scroll-area';
import { Avatar, AvatarFallback } from '../ui/avatar';
import { Badge } from '../ui/badge';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter
} from '../ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Label } from '../ui/label';
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from '../ui/tooltip';

/**
 * Renders the delivery status icon for outbound messages.
 * queued   → ⏳ Clock (grey)
 * sent     → ✓  (single tick, grey)
 * delivered → ✓✓ (double tick, grey)
 * read     → ✓✓ (double tick, blue)
 * failed   → ✕  (red X) with tooltip
 */
function MessageStatusIcon({ status, errorMessage }) {
    if (status === 'queued') {
        return <Clock className="w-3 h-3 text-green-100" />;
    }
    if (status === 'sent') {
        return <Check className="w-3 h-3 text-green-200" />;
    }
    if (status === 'delivered') {
        return <CheckCheck className="w-3 h-3 text-green-200" />;
    }
    if (status === 'read') {
        return <CheckCheck className="w-3 h-3 text-blue-300" />;
    }
    if (status === 'failed') {
        return (
            <TooltipProvider>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <X className="w-3 h-3 text-red-300 cursor-help" />
                    </TooltipTrigger>
                    <TooltipContent side="top">
                        <p className="text-xs">{errorMessage || 'Mesaj gönderilemedi'}</p>
                    </TooltipContent>
                </Tooltip>
            </TooltipProvider>
        );
    }
    // received / unknown
    return null;
}

export function CRMConversations() {
    const { activeCompanyId, user } = useAuth();
    const [conversations, setConversations] = useState([]);
    const [messages, setMessages] = useState([]);
    const [activeGuest, setActiveGuest] = useState(null);
    const [newMessage, setNewMessage] = useState('');
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);

    // Template Dialog State
    const [templateDialogOpen, setTemplateDialogOpen] = useState(false);
    const [templates, setTemplates] = useState([]);
    const [selectedTemplate, setSelectedTemplate] = useState(null);
    const [variables, setVariables] = useState({});

    const scrollRef = useRef(null);
    const chatViewportRef = useRef(null);
    const socketRef = useRef(null);
    const activeGuestRef = useRef(activeGuest);

    // Keep ref in sync with state for socket callback closure
    useEffect(() => {
        activeGuestRef.current = activeGuest;
    }, [activeGuest]);

    useEffect(() => {
        fetchConversations();
    }, [activeCompanyId]);

    // --- Socket.io real-time connection ---
    useEffect(() => {
        // Determine the company room to join — fall back to the user's own companyId
        const companyRoom = activeCompanyId || user?.companyId;
        if (!companyRoom) return;

        const BACKEND_URL = import.meta.env.VITE_API_URL
            ? import.meta.env.VITE_API_URL.replace('/api', '')
            : 'http://localhost:8001';

        console.log('[WS] Connecting to', `${BACKEND_URL}/ws`, 'for company', companyRoom);

        const socket = io(`${BACKEND_URL}/ws`, {
            transports: ['websocket'],
            forceNew: true,
            reconnectionAttempts: 5,
        });
        socketRef.current = socket;

        socket.on('connect', () => {
            console.log('[WS] Connected, joining company room:', companyRoom);
            socket.emit('join-company', { companyId: companyRoom });
        });

        socket.on('connect_error', (err) => {
            console.error('[WS] Connection error:', err.message);
        });

        // ── Inbound: anlık mesaj gelince state'e ekle (re-fetch yok) ──────────
        socket.on('new-message', (data) => {
            const currentGuest = activeGuestRef.current;

            if (currentGuest && data.guestId === currentGuest.id) {
                // Aktif sohbet: mesajı doğrudan state'e ekle
                setMessages(prev => [...prev, data.message]);

                // Okundu olarak işaretle (fire-and-forget)
                conversationsAPI.markAsRead(data.guestId).catch(() => { });

                // Conversation listesindeki son mesaj zamanını ve unreadCount'u güncelle
                setConversations(prev =>
                    prev.map(c =>
                        c.guestId === data.guestId
                            ? { ...c, lastMessageAt: data.message.createdAt, unreadCount: 0, lastMessagePreview: data.message.content?.substring(0, 80) }
                            : c
                    )
                );
            } else {
                // Farklı bir sohbet: unreadCount artır ve toast göster
                setConversations(prev =>
                    prev.map(c =>
                        c.guestId === data.guestId
                            ? {
                                ...c,
                                lastMessageAt: data.message.createdAt,
                                unreadCount: (c.unreadCount || 0) + 1,
                                lastMessagePreview: data.message.content?.substring(0, 80),
                            }
                            : c
                    )
                );
                toast.info(
                    `📩 ${data.message?.guestName || 'Misafir'} (Oda ${data.message?.guestRoom || '?'}): ${(data.message?.content || '').substring(0, 60)}`
                );
            }
        });

        // ── Outbound: mesaj durumu değişince ikonu güncelle ───────────────────
        socket.on('message-status-update', (data) => {
            console.log('[WS] message-status-update:', data);
            setMessages(prev =>
                prev.map(msg =>
                    msg.twilioMessageSid === data.twilioMessageSid
                        ? { ...msg, status: data.status }
                        : msg
                )
            );
        });

        socket.on('notification', (data) => {
            toast.info(`${data.title}: ${data.body}`, { duration: 6000 });
        });

        return () => {
            socket.disconnect();
        };
    }, [activeCompanyId]);

    // Aktif sohbet değişince mesajları çek ve okundu işaretle
    useEffect(() => {
        if (activeGuest) {
            fetchMessages(activeGuest.id);

            // Okunmamışları okundu yap
            conversationsAPI.markAsRead(activeGuest.id).catch(() => { });

            // Lokal state'de hemen sıfırla (API sonucunu bekleme)
            setConversations(prev =>
                prev.map(c =>
                    c.guestId === activeGuest.id ? { ...c, unreadCount: 0 } : c
                )
            );
        }
    }, [activeGuest]);

    // Polling fallback: re-fetch messages every 5s for reliable status updates
    useEffect(() => {
        if (!activeGuest) return;
        const interval = setInterval(() => {
            fetchMessages(activeGuest.id);
        }, 5000);
        return () => clearInterval(interval);
    }, [activeGuest]);

    const scrollToBottom = () => {
        requestAnimationFrame(() => {
            const viewport = chatViewportRef.current;
            if (viewport) {
                viewport.scrollTop = viewport.scrollHeight;
            }
        });
    };

    const prevMessageCountRef = useRef(0);
    useEffect(() => {
        if (messages.length !== prevMessageCountRef.current) {
            scrollToBottom();
            prevMessageCountRef.current = messages.length;
        }
    }, [messages]);

    const fetchConversations = async () => {
        try {
            setLoading(true);
            const res = await conversationsAPI.getAll();
            setConversations(res.data);
            if (res.data.length > 0 && !activeGuest) {
                setActiveGuest(res.data[0].guest);
            }
        } catch (error) {
            toast.error('Görüşmeler yüklenirken bir hata oluştu');
        } finally {
            setLoading(false);
        }
    };

    const fetchMessages = async (guestId) => {
        try {
            const res = await conversationsAPI.getMessages(guestId);
            setMessages(res.data);
        } catch (error) {
            toast.error('Mesajlar yüklenemedi');
        }
    };

    const handleSendMessage = async (e) => {
        if (e) e.preventDefault();
        if (!newMessage.trim() || !activeGuest) return;

        setSending(true);
        try {
            await conversationsAPI.sendMessage(activeGuest.id, newMessage);
            setNewMessage('');
            await fetchMessages(activeGuest.id);
            // Conversation lastMessageAt güncelle
            setConversations(prev =>
                prev.map(c =>
                    c.guestId === activeGuest.id ? { ...c, lastMessageAt: new Date().toISOString() } : c
                )
            );
        } catch (error) {
            if (error.response?.status === 403) {
                toast.error(error.response?.data?.message || '24 saat kuralı ihlali.');
            } else {
                toast.error('Mesaj gönderilemedi');
            }
        } finally {
            setSending(false);
        }
    };

    const handleToggleAi = async (checked) => {
        if (!activeGuest) return;
        try {
            await conversationsAPI.toggleAi(activeGuest.id, checked);
            setConversations(prev =>
                prev.map(c =>
                    c.guestId === activeGuest.id ? { ...c, aiEnabled: checked } : c
                )
            );
            toast.success(checked ? 'AI aktif edildi' : 'AI devre dışı bırakıldı');
        } catch {
            toast.error('AI durumu değiştirilemedi');
        }
    };

    // --- 24-Hour Rule Logic ---
    const activeConversation = conversations.find(c => c.guestId === activeGuest?.id);
    let is24HourRuleViolated = false;
    if (activeConversation?.lastMessageAt) {
        const lastMessageDate = new Date(activeConversation.lastMessageAt);
        const diffInHours = (new Date() - lastMessageDate) / (1000 * 60 * 60);
        is24HourRuleViolated = diffInHours > 24;
    } else {
        is24HourRuleViolated = true;
    }

    // --- Template Handling ---
    const openTemplateDialog = async () => {
        try {
            const res = await whatsappAPI.getTemplates(activeCompanyId);
            setTemplates(res.data.filter(t => t.translations.some(tr => tr.status === 'APPROVED')));
            setTemplateDialogOpen(true);
        } catch (error) {
            toast.error('Şablonlar yüklenemedi');
        }
    };

    const handleTemplateSelected = (templateId) => {
        const tpl = templates.find(t => t.id === templateId);
        setSelectedTemplate(tpl);

        if (tpl?.variables) {
            const initialVars = {};
            tpl.variables.forEach(v => {
                if (v === 'guestName') initialVars[v] = activeGuest?.name || '';
                else if (v === 'roomNumber') initialVars[v] = activeGuest?.roomNumber || '';
                else initialVars[v] = '';
            });
            setVariables(initialVars);
        } else {
            setVariables({});
        }
    };

    const handleSendTemplate = async () => {
        if (!selectedTemplate || !activeGuest) return;

        const approvedTranslation = selectedTemplate.translations.find(t => t.status === 'APPROVED');
        if (!approvedTranslation) {
            toast.error('Onaylı bir dil sürümü bulunamadı.');
            return;
        }

        try {
            setSending(true);
            await conversationsAPI.sendTemplateMessage(
                activeGuest.id,
                selectedTemplate.id,
                approvedTranslation.id,
                variables
            );
            toast.success('Şablon mesajı başarıyla gönderildi');
            setTemplateDialogOpen(false);
            setSelectedTemplate(null);
            await fetchMessages(activeGuest.id);
            setConversations(prev =>
                prev.map(c =>
                    c.guestId === activeGuest.id ? { ...c, lastMessageAt: new Date().toISOString() } : c
                )
            );
        } catch (error) {
            toast.error('Şablon gönderimi başarısız oldu');
        } finally {
            setSending(false);
        }
    };

    const formatTime = (isoString) => {
        const date = new Date(isoString);
        return date.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
    };

    return (
        <div className="flex h-[75vh] w-full border rounded-xl overflow-hidden bg-white shadow-sm">
            {/* Sidebar (Contacts) */}
            <div className="w-1/3 border-r flex flex-col bg-slate-50/50">
                <div className="p-4 border-b bg-white">
                    <h2 className="font-semibold text-slate-800 flex items-center">
                        <MessageSquare className="w-5 h-5 mr-2 text-orwion-green" />
                        Görüşmeler
                    </h2>
                </div>
                <ScrollArea className="flex-1">
                    {loading ? (
                        <div className="flex items-center justify-center h-32">
                            <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
                        </div>
                    ) : conversations.length === 0 ? (
                        <div className="p-6 text-center text-slate-500">
                            Henüz bir WhatsApp mesajlaşması yok. Misafirlerinize şablon mesajı göndererek başlayabilirsiniz.
                        </div>
                    ) : (
                        conversations.map((conv) => {
                            const hasUnread = (conv.unreadCount || 0) > 0;
                            const isActive = activeGuest?.id === conv.guestId;

                            return (
                                <div
                                    key={conv.guestId}
                                    onClick={() => setActiveGuest(conv.guest)}
                                    className={`p-4 border-b cursor-pointer transition-all hover:bg-slate-100 flex items-start gap-3 ${isActive
                                        ? 'bg-green-50/70 border-l-4 border-l-orwion-green'
                                        : hasUnread
                                            ? 'bg-green-50/40 border-l-4 border-l-orwion-green'
                                            : 'border-l-4 border-l-transparent'
                                        }`}
                                >
                                    <div className="relative shrink-0">
                                        <Avatar className={`w-10 h-10 shadow-sm ${hasUnread ? 'ring-2 ring-orwion-green ring-offset-1' : 'border border-white'}`}>
                                            <AvatarFallback className="bg-orwion-green text-white font-medium text-sm">
                                                {conv.guest.name.charAt(0)}
                                            </AvatarFallback>
                                        </Avatar>
                                        {hasUnread && (
                                            <span className="absolute -top-0.5 -right-0.5 w-3 h-3 bg-orwion-green rounded-full border-2 border-white animate-pulse" />
                                        )}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex justify-between items-baseline mb-0.5">
                                            <h3 className={`text-sm truncate ${hasUnread ? 'font-bold text-slate-900' : 'font-semibold text-slate-700'}`}>
                                                {conv.guest.name}
                                            </h3>
                                            <div className="flex items-center gap-1.5 shrink-0 ml-1">
                                                {hasUnread && (
                                                    <span className="bg-orwion-green text-white text-[10px] font-bold rounded-full min-w-[20px] h-5 flex items-center justify-center leading-none px-1">
                                                        {conv.unreadCount > 9 ? '9+' : conv.unreadCount}
                                                    </span>
                                                )}
                                                <span className="text-[10px] text-slate-400">
                                                    {formatTime(conv.lastMessageAt)}
                                                </span>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2 mb-1">
                                            <Badge variant="outline" className="text-[10px] h-4 py-0 px-1 border-slate-200 text-slate-500 bg-white">Oda {conv.guest.roomNumber}</Badge>
                                        </div>
                                        {conv.lastMessagePreview && (
                                            <p className={`text-xs truncate ${hasUnread ? 'text-slate-700 font-medium' : 'text-slate-400'}`}>
                                                {conv.lastMessagePreview}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            );
                        })
                    )}
                </ScrollArea>
            </div>

            {/* Chat Window */}
            <div className="w-2/3 flex flex-col bg-[#FDFDFD]">
                {activeGuest ? (
                    <>
                        <div className="p-4 border-b bg-white flex justify-between items-center shadow-sm z-10">
                            <div className="flex items-center gap-3">
                                <Avatar>
                                    <AvatarFallback className="bg-orwion-green/10 text-orwion-green font-semibold">
                                        {activeGuest.name.charAt(0)}
                                    </AvatarFallback>
                                </Avatar>
                                <div>
                                    <h3 className="font-semibold text-slate-800">{activeGuest.name}</h3>
                                    <p className="text-xs text-slate-500">Oda: {activeGuest.roomNumber} | Tel: {activeGuest.phone?.startsWith('+') ? activeGuest.phone : `+${activeGuest.phone}`}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                {is24HourRuleViolated && (
                                    <Badge variant="destructive" className="bg-amber-100 text-amber-800 border-amber-200 hover:bg-amber-100 items-center">
                                        <Clock className="w-3 h-3 mr-1" />
                                        24 Saat Aşımı
                                    </Badge>
                                )}
                                <div className="flex items-center gap-2">
                                    <Bot className={`w-4 h-4 ${(activeConversation?.aiEnabled ?? true) ? 'text-green-600' : 'text-slate-400'}`} />
                                    <span className={`text-xs font-medium ${(activeConversation?.aiEnabled ?? true) ? 'text-green-700' : 'text-slate-400'}`}>
                                        AI
                                    </span>
                                    <Switch
                                        checked={activeConversation?.aiEnabled ?? true}
                                        onCheckedChange={handleToggleAi}
                                        className="data-[state=checked]:bg-green-500"
                                    />
                                </div>
                            </div>
                        </div>

                        <div
                            className="flex-1 p-4 bg-[url('/bg-chat.png')] bg-repeat bg-slate-50 overflow-y-auto"
                            ref={chatViewportRef}
                        >
                            <div className="flex flex-col space-y-3 min-h-full justify-end" ref={scrollRef}>
                                {messages.map((msg) => (
                                    <div key={msg.id} className={`flex ${msg.direction === 'outbound' ? 'justify-end' : 'justify-start'}`}>
                                        <div
                                            className={`max-w-[70%] rounded-xl p-3 shadow-sm relative ${msg.direction === 'outbound'
                                                ? 'bg-orwion-green text-white rounded-br-none'
                                                : 'bg-white border border-slate-100 text-slate-800 rounded-bl-none'
                                                }`}
                                        >
                                            <p className="text-sm whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                                            <div className={`flex items-center justify-end gap-1 mt-1 ${msg.direction === 'outbound' ? 'text-green-100' : 'text-slate-400'}`}>
                                                <span className="text-[10px]">{formatTime(msg.createdAt)}</span>
                                                {msg.direction === 'outbound' && (
                                                    <MessageStatusIcon
                                                        status={msg.status}
                                                        errorMessage={msg.errorMessage}
                                                    />
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="p-4 bg-white border-t">
                            {is24HourRuleViolated ? (
                                <div className="flex flex-col gap-2">
                                    <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-sm text-amber-800 flex items-start">
                                        <AlertCircle className="w-4 h-4 mr-2 mt-0.5 shrink-0" />
                                        <p>Misafirin son mesajının üzerinden 24 saatten fazla zaman geçmiş. Meta politikaları gereği serbest metin mesajı atılamaz, ancak şablon gönderebilirsiniz.</p>
                                    </div>
                                    <Button onClick={openTemplateDialog} className="w-full bg-slate-800 hover:bg-slate-700">
                                        <MessageSquare className="w-4 h-4 mr-2" />
                                        Şablon Mesaj Gönder
                                    </Button>
                                </div>
                            ) : (
                                <form onSubmit={handleSendMessage} className="flex gap-2 relative">
                                    <Input
                                        value={newMessage}
                                        onChange={(e) => setNewMessage(e.target.value)}
                                        placeholder="Bir mesaj yazın..."
                                        className="flex-1 pr-12 focus-visible:ring-orwion-green"
                                    />
                                    <Button type="submit" disabled={sending || !newMessage.trim()} className="absolute right-0 top-0 bottom-0 px-3 bg-transparent hover:bg-slate-100 text-orwion-green shadow-none border-none">
                                        {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-5 h-5" />}
                                    </Button>
                                </form>
                            )}
                        </div>
                    </>
                ) : (
                    <div className="flex flex-col items-center justify-center h-full text-slate-400">
                        <MessageSquare className="w-16 h-16 mb-4 opacity-20" />
                        <p className="font-medium text-slate-500">Sol menüden bir görüşme seçin</p>
                    </div>
                )}
            </div>

            {/* Template Send Dialog */}
            <Dialog open={templateDialogOpen} onOpenChange={setTemplateDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Şablon Gönder</DialogTitle>
                        <DialogDescription>
                            24 saat kuralını aşmak için onaylanmış bir WhatsApp şablonu seçin.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4 py-4">
                        <div className="space-y-2">
                            <Label>Şablon Seçiniz</Label>
                            <Select onValueChange={handleTemplateSelected}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Bir şablon seçin..." />
                                </SelectTrigger>
                                <SelectContent>
                                    {templates.map(t => (
                                        <SelectItem key={t.id} value={t.id}>{t.name} ({t.category})</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {selectedTemplate && selectedTemplate.variables?.length > 0 && (
                            <div className="space-y-3 bg-slate-50 p-4 rounded-lg border">
                                <Label className="text-sm font-semibold text-slate-700">Değişkenleri Doldurun</Label>
                                {selectedTemplate.variables.map((v, i) => (
                                    <div key={i} className="flex items-center gap-2">
                                        <Label className="w-1/3 text-xs text-slate-500 font-mono">{"{{" + v + "}}"}</Label>
                                        <Input
                                            className="flex-1 h-8 text-sm"
                                            placeholder={`${v} değeri`}
                                            value={variables[v] || ''}
                                            onChange={(e) => setVariables({ ...variables, [v]: e.target.value })}
                                        />
                                    </div>
                                ))}
                            </div>
                        )}

                        {selectedTemplate && (
                            <div className="mt-2 text-xs text-slate-500 bg-blue-50 p-3 rounded-lg border border-blue-100">
                                <span className="font-semibold text-blue-700">Önizleme (İlk Onaylı Dil):</span><br />
                                {selectedTemplate.translations.find(t => t.status === 'APPROVED')?.content}
                            </div>
                        )}
                    </div>

                    <DialogFooter>
                        <Button variant="outline" onClick={() => setTemplateDialogOpen(false)}>İptal</Button>
                        <Button
                            onClick={handleSendTemplate}
                            disabled={sending || !selectedTemplate}
                            className="bg-orwion-green hover:bg-orwion-green/90"
                        >
                            {sending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                            Şablonu Gönder
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
