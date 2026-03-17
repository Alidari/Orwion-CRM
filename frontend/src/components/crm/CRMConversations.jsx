import React, { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import { conversationsAPI, whatsappAPI } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { toast } from 'sonner';
import { Send, User, Clock, CheckCircle2, AlertCircle, MessageSquare, Loader2 } from 'lucide-react';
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

export function CRMConversations() {
    const { activeCompanyId } = useAuth();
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
        if (!activeCompanyId) return;

        const BACKEND_URL = import.meta.env.VITE_API_URL
            ? import.meta.env.VITE_API_URL.replace('/api', '')
            : 'http://localhost:8001';

        const socket = io(`${BACKEND_URL}/ws`, {
            transports: ['websocket'],
            reconnectionAttempts: 5,
        });
        socketRef.current = socket;

        socket.on('connect', () => {
            socket.emit('join-company', { companyId: activeCompanyId });
        });

        socket.on('new-message', (data) => {
            // Refresh conversation list always
            fetchConversations();
            // If the active guest matches, refresh chat messages too
            if (activeGuestRef.current && data.guestId === activeGuestRef.current.id) {
                fetchMessages(data.guestId);
            } else {
                // Show toast for messages on other conversations
                toast.info(`📩 ${data.message?.guestName || 'Misafir'} (Oda ${data.message?.guestRoom || '?'}): ${(data.message?.content || '').substring(0, 60)}`);
            }
        });

        socket.on('notification', (data) => {
            toast.info(`${data.title}: ${data.body}`, { duration: 6000 });
        });

        return () => {
            socket.disconnect();
        };
    }, [activeCompanyId]);

    useEffect(() => {
        if (activeGuest) {
            fetchMessages(activeGuest.id);
        }
    }, [activeGuest]);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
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
            await fetchConversations();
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

    // --- 24-Hour Rule Logic ---
    const activeConversation = conversations.find(c => c.guestId === activeGuest?.id);
    let is24HourRuleViolated = false;
    if (activeConversation?.lastMessageAt) {
        const lastMessageDate = new Date(activeConversation.lastMessageAt);
        const diffInHours = (new Date() - lastMessageDate) / (1000 * 60 * 60);
        is24HourRuleViolated = diffInHours > 24;
    } else {
        is24HourRuleViolated = true; // If no active conversation found, assume we can only send a template to initiate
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

        // Initialize variables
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

        // Find the approved translation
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
            await fetchConversations();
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
                        conversations.map((conv) => (
                            <div
                                key={conv.guestId}
                                onClick={() => setActiveGuest(conv.guest)}
                                className={`p-4 border-b cursor-pointer transition-colors hover:bg-slate-100 flex items-start gap-3 ${activeGuest?.id === conv.guestId ? 'bg-green-50/70 border-l-4 border-l-orwion-green' : 'border-l-4 border-l-transparent'}`}
                            >
                                <Avatar className="w-10 h-10 border border-white shadow-sm">
                                    <AvatarFallback className="bg-orwion-green text-white font-medium text-sm">
                                        {conv.guest.name.charAt(0)}
                                    </AvatarFallback>
                                </Avatar>
                                <div className="flex-1 min-w-0">
                                    <div className="flex justify-between items-baseline mb-1">
                                        <h3 className="text-sm font-semibold text-slate-800 truncate">{conv.guest.name}</h3>
                                        <span className="text-xs text-slate-400">
                                            {formatTime(conv.lastMessageAt)}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Badge variant="outline" className="text-[10px] h-4 py-0 px-1 border-slate-200 text-slate-500 bg-white">Oda {conv.guest.roomNumber}</Badge>
                                        <p className="text-xs text-slate-500 truncate flex-1 font-mono">
                                            +{conv.guest.phone}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        ))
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
                                    <p className="text-xs text-slate-500">Oda: {activeGuest.roomNumber} | Tel: +{activeGuest.phone}</p>
                                </div>
                            </div>
                            {is24HourRuleViolated && (
                                <Badge variant="destructive" className="bg-amber-100 text-amber-800 border-amber-200 hover:bg-amber-100 items-center">
                                    <Clock className="w-3 h-3 mr-1" />
                                    24 Saat Aşımı
                                </Badge>
                            )}
                        </div>

                        <ScrollArea className="flex-1 p-4 bg-[url('/bg-chat.png')] bg-repeat bg-slate-50">
                            <div className="flex flex-col space-y-3" ref={scrollRef}>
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
                                                    msg.status === 'read' ? <CheckCircle2 className="w-3 h-3 text-white" /> :
                                                        msg.status === 'delivered' ? <CheckCircle2 className="w-3 h-3 text-green-200" /> :
                                                            msg.status === 'failed' ? <AlertCircle className="w-3 h-3 text-red-300" /> :
                                                                <Clock className="w-3 h-3" />
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </ScrollArea>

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
