import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Button } from '../ui/button';
import { Textarea } from '../ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Switch } from '../ui/switch';
import { toast } from 'sonner';
import { Loader2, Plus, Trash2, Wand2, MessageSquare, Briefcase, RefreshCw, CheckCircle2, XCircle, Clock } from 'lucide-react';
import { whatsappAPI, companiesAPI } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { Building2 } from 'lucide-react';

const EVENTS = [
    { id: 'GUEST_CREATED', label: 'Yeni Misafir Eklendi' },
    { id: 'RESERVATION_CREATED', label: 'Yeni Rezervasyon Oluşturuldu' }
];

const SYSTEM_VARIABLES = [
    { id: 'guestName', label: 'Misafir Adı (FirstName/guestName)' },
    { id: 'name', label: 'İsim (name)' },
    { id: 'fullGuestName', label: 'Misafir Adı Soyadı (fullGuestName)' },
    { id: 'roomNumber', label: 'Oda Numarası (roomNumber)' },
    { id: 'hotelName', label: 'Otel Adı (hotelName)' },
    { id: 'date', label: 'Tarih (date)' },
    { id: 'time', label: 'Saat (time)' },
    { id: 'guestsCount', label: 'Kişi Sayısı (guestsCount)' },
    { id: 'restaurantName', label: 'Restoran Adı (restaurantName)' },
    { id: 'guestPhone', label: 'Misafir Telefonu (guestPhone)' }
];

export default function WhatsappSettings() {
    const { user, isSuperAdmin } = useAuth();
    const [companies, setCompanies] = useState([]);
    const [selectedCompanyId, setSelectedCompanyId] = useState(null);

    const [templates, setTemplates] = useState([]);
    const [rules, setRules] = useState([]);
    const [languages, setLanguages] = useState([]);
    const [loading, setLoading] = useState(false);

    const [isRuleFormOpen, setIsRuleFormOpen] = useState(false);
    const [isTemplateFormOpen, setIsTemplateFormOpen] = useState(false);
    const [syncingId, setSyncingId] = useState(null);

    // Form States
    const [newTemplate, setNewTemplate] = useState({
        name: '',
        content: '',
        languageId: '',
        category: 'UTILITY',
        exampleValues: ''
    });
    const [exampleValuesObj, setExampleValuesObj] = useState({});
    const [translating, setTranslating] = useState(false);
    const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
    const [selectedTemplateForBulk, setSelectedTemplateForBulk] = useState(null);
    const [selectedBulkLanguages, setSelectedBulkLanguages] = useState([]);

    const [newRule, setNewRule] = useState({ triggerEvent: '', templateId: '', variableMapping: {} });

    const selectedTemplateForMapping = React.useMemo(() => {
        return templates.find(t => t.id === newRule.templateId);
    }, [newRule.templateId, templates]);

    const templateVariablesForMapping = React.useMemo(() => {
        if (!selectedTemplateForMapping?.variables) return [];
        try {
            return JSON.parse(selectedTemplateForMapping.variables);
        } catch (e) { return []; }
    }, [selectedTemplateForMapping]);

    const detectedVariables = React.useMemo(() => {
        if (!newTemplate.content) return [];
        const matches = newTemplate.content.match(/{{\s*([^}]+)\s*}}/g);
        if (!matches) return [];
        const vars = matches.map(m => m.replace(/{|}/g, '').trim());
        return [...new Set(vars)];
    }, [newTemplate.content]);

    const handleFillExampleTemplate = () => {
        setNewTemplate(prev => ({
            ...prev,
            name: 'Hoş Geldiniz Mesajı',
            content: 'Merhaba {{1}}, {{otelAdi}} otelimize hoş geldiniz! Odanız: {{roomNumber}}. Size keyifli bir tatil dileriz.',
            category: 'MARKETING'
        }));
        setExampleValuesObj({
            "1": "Ahmet Yılmaz",
            "otelAdi": "Orwion",
            "roomNumber": "101"
        });
        toast.info('Örnek şablon dolduruldu.');
    };

    // Initial load: Fetch companies if super_admin
    useEffect(() => {
        if (isSuperAdmin) {
            companiesAPI.getAll().then(res => {
                const comps = res.data || [];
                setCompanies(comps);
                if (comps.length > 0 && !selectedCompanyId) {
                    setSelectedCompanyId(comps[0].id);
                }
            });
        }
    }, [isSuperAdmin, selectedCompanyId]);

    const fetchData = useCallback(async () => {
        if (isSuperAdmin && !selectedCompanyId) return;

        setLoading(true);
        const targetCid = isSuperAdmin ? selectedCompanyId : null;

        try {
            const [tplRes, ruleRes, langRes] = await Promise.all([
                whatsappAPI.getTemplates(targetCid),
                whatsappAPI.getRules(targetCid),
                whatsappAPI.getLanguages(targetCid)
            ]);
            const templatesData = tplRes.data || [];
            setTemplates(templatesData);
            setRules(ruleRes.data || []);
            setLanguages(langRes.data || []);

            setIsTemplateFormOpen(templatesData.length === 0);
            setIsRuleFormOpen((ruleRes.data || []).length === 0);

            if (langRes.data?.length > 0) {
                setNewTemplate(prev => ({ ...prev, languageId: langRes.data[0].id }));
            }

            // Sync pending templates in background
            const pendingSyncs = [];
            templatesData.forEach(tpl => {
                tpl.translations?.forEach(trans => {
                    if (trans.status === 'PENDING') {
                        pendingSyncs.push(whatsappAPI.syncTranslationStatus(tpl.id, trans.id, targetCid));
                    }
                });
            });

            if (pendingSyncs.length > 0) {
                Promise.allSettled(pendingSyncs).then(() => {
                    whatsappAPI.getTemplates(targetCid).then(res => setTemplates(res.data || []));
                });
            }
        } catch (error) {
            console.error('Fetch error:', error);
            toast.error('Veriler yüklenirken hata oluştu.');
        } finally {
            setLoading(false);
        }
    }, [isSuperAdmin, selectedCompanyId]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // --- Template Handlers ---
    const handleAddTemplate = async () => {
        if (!newTemplate.name || !newTemplate.content || !newTemplate.languageId) {
            toast.error('Lütfen şablon adı, içeriği ve dilini doldurun.');
            return;
        }
        setLoading(true);
        try {
            const finalExampleValues = Object.keys(exampleValuesObj).length > 0 ? JSON.stringify(exampleValuesObj) : '';
            const variables = JSON.stringify(detectedVariables);
            const targetCid = isSuperAdmin ? selectedCompanyId : null;

            // 1. Create the template group
            const tplRes = await whatsappAPI.createTemplate({
                name: newTemplate.name,
                category: newTemplate.category,
                exampleValues: finalExampleValues,
                variables: variables
            }, targetCid);

            const templateId = tplRes.data.id;

            // 2. Add the first translation
            await whatsappAPI.addTranslation(templateId, {
                languageId: newTemplate.languageId,
                content: newTemplate.content
            }, targetCid);

            setNewTemplate({ ...newTemplate, name: '', content: '', exampleValues: '' });
            setExampleValuesObj({});
            setIsTemplateFormOpen(false);
            toast.success('Şablon ve ilk çeviri başarıyla oluşturuldu.');
            fetchData();
        } catch (error) {
            console.error('Error creating template:', error);
            toast.error('Şablon oluşturulurken hata.');
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteTemplate = async (id) => {
        if (!window.confirm('Bu şablonu silmek istediğinize emin misiniz? Bağlı kurallar da etkilenecektir.')) return;
        const targetCid = isSuperAdmin ? selectedCompanyId : null;
        try {
            await whatsappAPI.deleteTemplate(id, targetCid);
            setTemplates(templates.filter(t => t.id !== id));
            toast.success('Şablon silindi.');
            fetchData(); // rules might have cascaded
        } catch (error) {
            toast.error('Silme işlemi başarısız.');
        }
    };

    const handleTranslateBulk = async () => {
        if (!selectedTemplateForBulk || selectedBulkLanguages.length === 0) {
            toast.error('Lütfen en az bir dil seçin.');
            return;
        }
        setTranslating(true);
        const targetCid = isSuperAdmin ? selectedCompanyId : null;
        try {
            await whatsappAPI.translateBulk(selectedTemplateForBulk.id, { languageIds: selectedBulkLanguages }, targetCid);
            toast.success('Çeviri işlemleri kuyruğa eklendi. Arka planda tamamlanacaktır.');
            setIsBulkModalOpen(false);
            setSelectedBulkLanguages([]);
            // Refresh later or use polling? For now refresh.
            setTimeout(fetchData, 2000);
        } catch (error) {
            toast.error('Çeviri başlatılamadı.');
        } finally {
            setTranslating(false);
        }
    };

    const handleSyncTranslationStatus = async (templateId, translationId) => {
        setSyncingId(translationId);
        const targetCid = isSuperAdmin ? selectedCompanyId : null;
        try {
            await whatsappAPI.syncTranslationStatus(templateId, translationId, targetCid);
            toast.success('Çeviri durumu güncellendi.');
            fetchData();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Durum kontrolü başarısız.');
        } finally {
            setSyncingId(null);
        }
    };

    // --- Rule Handlers ---
    const handleAddRule = async () => {
        if (!newRule.triggerEvent || !newRule.templateId) {
            toast.error('Lütfen bir olay (event) ve şablon seçin.');
            return;
        }

        // Ensure all variables are mapped
        if (templateVariablesForMapping.length > 0) {
            const missingVars = templateVariablesForMapping.filter(v => !newRule.variableMapping[v]);
            if (missingVars.length > 0) {
                toast.error(`Lütfen tüm değişkenleri eşleştirin: ${missingVars.join(', ')}`);
                return;
            }
        }

        const targetCid = isSuperAdmin ? selectedCompanyId : null;
        try {
            const payload = {
                ...newRule,
                isActive: true,
                variableMapping: JSON.stringify(newRule.variableMapping)
            };
            const res = await whatsappAPI.createRule(payload, targetCid);

            // Attach template details locally so UI renders correctly instantly
            const tpl = templates.find(t => t.id === newRule.templateId);
            const savedRule = { ...res.data, template: tpl };

            setRules([{ ...savedRule }, ...rules]);
            setNewRule({ triggerEvent: '', templateId: '', variableMapping: {} });
            setIsRuleFormOpen(false);
            toast.success('Kural başarıyla oluşturuldu.');
        } catch (error) {
            toast.error(error.response?.data?.message || 'Kural oluşturulurken hata. Aynı olay için kural zaten olabilir.');
        }
    };

    const toggleRuleActive = async (rule, checked) => {
        const targetCid = isSuperAdmin ? selectedCompanyId : null;
        try {
            await whatsappAPI.updateRule(rule.id, { isActive: checked }, targetCid);
            setRules(rules.map(r => r.id === rule.id ? { ...r, isActive: checked } : r));
            toast.success('Kural durumu güncellendi.');
        } catch (error) {
            toast.error('Kural güncellenirken hata.');
        }
    };

    const handleDeleteRule = async (id) => {
        if (!window.confirm('Bu kuralı kaldırmak istediğinize emin misiniz?')) return;
        const targetCid = isSuperAdmin ? selectedCompanyId : null;
        try {
            await whatsappAPI.deleteRule(id, targetCid);
            setRules(rules.filter(r => r.id !== id));
            toast.success('Kural silindi.');
        } catch (error) {
            toast.error('Silme işlemi başarısız.');
        }
    };

    const getEventLabel = (eventId) => {
        return EVENTS.find(e => e.id === eventId)?.label || eventId;
    };

    if (loading && templates.length === 0 && !isSuperAdmin) {
        return <div className="p-8 text-center text-slate-500 flex items-center justify-center"><Loader2 className="w-5 h-5 mr-2 animate-spin" /> Yükleniyor...</div>;
    }

    return (
        <div className="space-y-6">
            {isSuperAdmin && (
                <Card className="border-0 shadow-sm ring-1 ring-indigo-200 bg-indigo-50/30">
                    <CardContent className="p-4">
                        <div className="flex flex-col md:flex-row items-center gap-4">
                            <div className="flex items-center gap-2 text-indigo-700">
                                <Building2 className="w-5 h-5" />
                                <span className="font-semibold text-sm">Yönetilen Otel:</span>
                            </div>
                            <div className="flex-1 w-full max-w-xs">
                                <Select value={selectedCompanyId} onValueChange={setSelectedCompanyId}>
                                    <SelectTrigger className="bg-white border-indigo-100">
                                        <SelectValue placeholder="Otel Seçin..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {companies.map(company => (
                                            <SelectItem key={company.id} value={company.id}>
                                                {company.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            {loading && <Loader2 className="w-4 h-4 text-indigo-400 animate-spin" />}
                            <p className="text-xs text-slate-500 italic md:ml-auto">
                                * Süper Admin olarak seçtiğiniz otelin WhatsApp yapılandırmasını yönetiyorsunuz.
                            </p>
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* Rules Section */}
            <Card className="border-0 shadow-sm ring-1 ring-slate-200/50">
                <CardHeader className="pb-4 border-b border-slate-100 bg-slate-50/50 rounded-t-xl">
                    <div className="flex items-center gap-2">
                        <Briefcase className="w-5 h-5 text-indigo-500" />
                        <div>
                            <CardTitle className="text-lg">Otomasyon Kuralları</CardTitle>
                            <CardDescription>Sistemdeki olaylar tetiklendiğinde hangi şablonun kime gönderileceğini ayarlayın.</CardDescription>
                        </div>
                        <div className="ml-auto">
                            {!isRuleFormOpen && (
                                <Button size="sm" onClick={() => setIsRuleFormOpen(true)} className="bg-indigo-600 hover:bg-indigo-700 text-white">
                                    <Plus className="w-4 h-4 mr-1" /> Yeni Kural Ekle
                                </Button>
                            )}
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="pt-6">
                    {isRuleFormOpen && (
                        <div className="p-4 rounded-lg border border-slate-100 bg-slate-50 relative mb-6">
                            <Button
                                variant="ghost"
                                size="sm"
                                className="absolute top-2 right-2 h-6 w-6 p-0 text-slate-400 hover:text-slate-600 rounded-full"
                                onClick={() => setIsRuleFormOpen(false)}
                            >
                                ✕
                            </Button>

                            <div className="flex flex-col md:flex-row gap-4">
                                <div className="flex-1 space-y-2">
                                    <Label>Sistem Olayı (Event)</Label>
                                    <Select value={newRule.triggerEvent} onValueChange={v => setNewRule({ ...newRule, triggerEvent: v })}>
                                        <SelectTrigger className="bg-white">
                                            <SelectValue placeholder="Bir olay seçin..." />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {EVENTS.map(e => <SelectItem key={e.id} value={e.id}>{e.label}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="flex-1 space-y-2">
                                    <Label>WhatsApp Şablonu</Label>
                                    <Select value={newRule.templateId} onValueChange={v => {
                                        setNewRule({ ...newRule, templateId: v, variableMapping: {} });
                                    }}>
                                        <SelectTrigger className="bg-white">
                                            <SelectValue placeholder="Gönderilecek şablonu seçin..." />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {templates.map(t => <SelectItem key={t.id} value={t.id}>{t.name} ({t.translations?.length || 0} Dil)</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            {templateVariablesForMapping.length > 0 && (
                                <div className="mt-4 p-4 border rounded-lg bg-white space-y-4">
                                    <h5 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                                        <Wand2 className="w-4 h-4 text-indigo-500" />
                                        Şablon Değişkenlerini Eşleştir (Variable Mapping)
                                    </h5>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {templateVariablesForMapping.map(tplVar => (
                                            <div key={tplVar} className="space-y-1.5">
                                                <Label className="text-xs text-slate-500">Değişken: <code className="bg-slate-100 px-1 rounded">{"{{"}{tplVar}{"}}"}</code></Label>
                                                <Select
                                                    value={newRule.variableMapping[tplVar] || ''}
                                                    onValueChange={sysVar => setNewRule(prev => ({
                                                        ...prev,
                                                        variableMapping: { ...prev.variableMapping, [tplVar]: sysVar }
                                                    }))}
                                                >
                                                    <SelectTrigger className="h-9">
                                                        <SelectValue placeholder="Sistem verisi seçin..." />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {SYSTEM_VARIABLES.map(sv => (
                                                            <SelectItem key={sv.id} value={sv.id}>{sv.label}</SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <div className="flex justify-end mt-4">
                                <Button onClick={handleAddRule} className="h-10 bg-indigo-600 hover:bg-indigo-700">
                                    <Plus className="w-4 h-4 mr-2" /> Kuralı Oluştur
                                </Button>
                            </div>
                        </div>
                    )}

                    <div className="space-y-3">
                        {rules.length === 0 ? (
                            <div className="text-center py-6 text-sm text-slate-500 border rounded-lg border-dashed">Henüz bir kural oluşturulmamış.</div>
                        ) : (
                            rules.map(rule => (
                                <div key={rule.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors">
                                    <div className="flex flex-col gap-1">
                                        <div className="flex items-center gap-2">
                                            <span className="font-semibold text-slate-800">{getEventLabel(rule.triggerEvent)}</span>
                                            <span className="text-xs font-mono bg-slate-100 text-slate-500 px-2 py-0.5 rounded">{rule.triggerEvent}</span>
                                        </div>
                                        <div className="text-sm text-slate-600 flex items-center gap-1">
                                            <MessageSquare className="w-3.5 h-3.5" />
                                            {rule.template?.name || 'Bilinmeyen Şablon'}
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-4 mt-4 sm:mt-0">
                                        <div className="flex items-center gap-2">
                                            <Switch
                                                checked={rule.isActive}
                                                onCheckedChange={(c) => toggleRuleActive(rule, c)}
                                            />
                                            <span className="text-sm text-slate-500">{rule.isActive ? 'Aktif' : 'Pasif'}</span>
                                        </div>
                                        <Button variant="ghost" size="icon" onClick={() => handleDeleteRule(rule.id)} className="text-red-500 hover:text-red-600 hover:bg-red-50">
                                            <Trash2 className="w-4 h-4" />
                                        </Button>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </CardContent>
            </Card>

            {/* Templates Section */}
            <Card className="border-0 shadow-sm ring-1 ring-slate-200/50">
                <CardHeader className="pb-4 border-b border-slate-100 bg-slate-50/50 rounded-t-xl">
                    <div className="flex items-center gap-2">
                        <MessageSquare className="w-5 h-5 text-indigo-500" />
                        <div>
                            <CardTitle className="text-lg">Mesaj Şablonları</CardTitle>
                            <CardDescription>Misafirlere otomatik gönderilecek Twilio WhatsApp mesaj metinlerini hazırlayın.</CardDescription>
                        </div>
                        <div className="ml-auto">
                            {!isTemplateFormOpen && (
                                <Button size="sm" onClick={() => setIsTemplateFormOpen(true)} className="bg-indigo-600 hover:bg-indigo-700 text-white">
                                    <Plus className="w-4 h-4 mr-1" /> Yeni Şablon Ekle
                                </Button>
                            )}
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="pt-6">
                    {isTemplateFormOpen && (
                        <div className="p-4 border rounded-lg bg-indigo-50/50 mb-6 space-y-4 relative">
                            <Button
                                variant="ghost"
                                size="sm"
                                className="absolute top-2 right-2 h-6 w-6 p-0 text-indigo-400 hover:text-indigo-600 rounded-full"
                                onClick={() => setIsTemplateFormOpen(false)}
                            >
                                ✕
                            </Button>
                            <div className="flex items-center justify-between mb-4">
                                <h4 className="font-semibold text-indigo-900 text-sm">Yeni Şablon Oluştur</h4>
                                <Button type="button" variant="outline" size="sm" onClick={handleFillExampleTemplate} className="h-8 text-xs text-indigo-600 border-indigo-200 hover:bg-indigo-50">
                                    <Wand2 className="w-3 h-3 mr-1" /> Örnek Şablon Doldur
                                </Button>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label>Şablon Adı</Label>
                                    <Input
                                        placeholder="Örn: Hoş Geldiniz Mesajı"
                                        value={newTemplate.name}
                                        onChange={e => setNewTemplate({ ...newTemplate, name: e.target.value })}
                                        className="bg-white"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label>Dil (Zorunlu)</Label>
                                    <Select value={newTemplate.languageId} onValueChange={v => setNewTemplate({ ...newTemplate, languageId: v })}>
                                        <SelectTrigger className="bg-white">
                                            <SelectValue placeholder="Dil seçin..." />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {languages.map(lang => (
                                                <SelectItem key={lang.id} value={lang.id}>{lang.name} ({lang.code})</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label>Twilio Kategori</Label>
                                    <Select value={newTemplate.category} onValueChange={v => setNewTemplate({ ...newTemplate, category: v })}>
                                        <SelectTrigger className="bg-white">
                                            <SelectValue placeholder="Kategori seçin..." />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="UTILITY">Utility (İşlem)</SelectItem>
                                            <SelectItem value="MARKETING">Marketing (Pazarlama)</SelectItem>
                                            <SelectItem value="AUTHENTICATION">Authentication (Rol/Doğrulama)</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2 md:col-span-2">
                                    <div className="flex items-center justify-between mb-1">
                                        <Label>Mesaj İçeriği</Label>
                                        <span className="text-xs text-slate-500">Değişken kullanımları: {'{{1}}'} = Misafir Adı, {'{{roomNumber}}'} = Oda No vb.</span>
                                    </div>
                                    <Textarea
                                        rows={4}
                                        placeholder="Merhaba {{1}}, otelimize hoş geldiniz! Odalarınız: {{roomNumber}}"
                                        value={newTemplate.content}
                                        onChange={e => setNewTemplate({ ...newTemplate, content: e.target.value })}
                                        className="bg-white resize-none"
                                    />
                                </div>
                            </div>
                            {detectedVariables.length > 0 && (
                                <div className="p-4 border border-indigo-100 bg-white/50 rounded-lg space-y-3">
                                    <div className="flex items-center justify-between">
                                        <Label className="text-indigo-900 font-semibold">Değişkenler İçin Twilio Örnek Verileri</Label>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                        {detectedVariables.map(vr => (
                                            <div key={vr} className="space-y-1.5">
                                                <Label className="text-xs font-mono text-slate-500">{`{{${vr}}}`}</Label>
                                                <Input
                                                    className="h-8 text-sm bg-white"
                                                    placeholder="Örn: Değer"
                                                    value={exampleValuesObj[vr] || ''}
                                                    onChange={e => setExampleValuesObj(prev => ({ ...prev, [vr]: e.target.value }))}
                                                />
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                            <div className="flex items-center justify-end pt-2">
                                <Button variant="outline" className="mr-2" onClick={() => setIsTemplateFormOpen(false)}>İptal</Button>
                                <Button onClick={handleAddTemplate}>
                                    Şablonu Kaydet
                                </Button>
                            </div>
                        </div>
                    )}

                    <div className="space-y-4">
                        <h4 className="font-semibold text-slate-800 text-sm">Mevcut Şablonlar</h4>
                        <div className="space-y-4">
                            {templates.map(tpl => (
                                <Card key={tpl.id} className="border border-slate-200 overflow-hidden group">
                                    <div className="bg-slate-50/80 px-4 py-3 flex justify-between items-center border-b border-slate-200">
                                        <div>
                                            <h5 className="font-semibold text-slate-800 flex items-center gap-2">
                                                {tpl.name}
                                                <span className="text-xs text-slate-400 font-normal bg-white px-2 py-0.5 rounded border border-slate-200">{tpl.category}</span>
                                            </h5>
                                        </div>
                                        <div className="flex gap-2">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                className="h-8 text-indigo-600 border-indigo-200 hover:bg-indigo-50"
                                                onClick={() => {
                                                    setSelectedTemplateForBulk(tpl);
                                                    setIsBulkModalOpen(true);
                                                }}
                                            >
                                                <Wand2 className="w-3.5 h-3.5 mr-1" /> AI ile Çevir
                                            </Button>
                                            <Button variant="ghost" size="icon" onClick={() => handleDeleteTemplate(tpl.id)} className="h-8 w-8 text-slate-400 hover:text-red-500">
                                                <Trash2 className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    </div>

                                    <div className="divide-y divide-slate-100">
                                        {tpl.translations && tpl.translations.map(trans => (
                                            <div key={trans.id} className="p-4 bg-white hover:bg-slate-50/50 transition-colors">
                                                <div className="flex justify-between items-start mb-3">
                                                    <div className="flex items-center gap-3">
                                                        <span className="font-medium text-slate-700 min-w-[80px]">{trans.language?.name}</span>
                                                        <div className="flex gap-2">
                                                            {trans.status === 'APPROVED' && <span className="text-[10px] uppercase font-bold text-green-600 flex items-center bg-green-50 px-2 py-0.5 rounded-full border border-green-100"><CheckCircle2 className="w-2.5 h-2.5 mr-1" />Onaylandı</span>}
                                                            {trans.status === 'REJECTED' && <span className="text-[10px] uppercase font-bold text-red-600 flex items-center bg-red-50 px-2 py-0.5 rounded-full border border-red-100" title={trans.rejectionReason}><XCircle className="w-2.5 h-2.5 mr-1" />Reddedildi</span>}
                                                            {trans.status === 'PENDING' && <span className="text-[10px] uppercase font-bold text-amber-600 flex items-center bg-amber-50 px-2 py-0.5 rounded-full border border-amber-100"><Clock className="w-2.5 h-2.5 mr-1" />Bekliyor</span>}
                                                        </div>
                                                    </div>
                                                    <div className="flex gap-2">
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            onClick={() => handleSyncTranslationStatus(tpl.id, trans.id)}
                                                            disabled={syncingId === trans.id}
                                                            className="h-7 w-7 text-slate-400 hover:text-sky-500"
                                                            title="Sorgula"
                                                        >
                                                            <RefreshCw className={`w-3.5 h-3.5 ${syncingId === trans.id ? 'animate-spin' : ''}`} />
                                                        </Button>
                                                    </div>
                                                </div>
                                                <div className="bg-slate-50/50 p-3 rounded text-sm text-slate-600 whitespace-pre-wrap font-mono border border-slate-100/50">
                                                    {trans.content}
                                                </div>
                                                {trans.status === 'REJECTED' && trans.rejectionReason && (
                                                    <div className="mt-2 text-[11px] text-red-500 bg-red-50/50 p-2 rounded border border-red-100/30">
                                                        <strong>Red Sebebi:</strong> {trans.rejectionReason}
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                        {(!tpl.translations || tpl.translations.length === 0) && (
                                            <div className="p-4 text-center text-xs text-slate-400 italic">Çeviri bulunamadı.</div>
                                        )}
                                    </div>
                                </Card>
                            ))}
                            {templates.length === 0 && (
                                <div className="text-center py-10 text-slate-500 border border-dashed rounded-xl bg-slate-50/30">
                                    <MessageSquare className="w-10 h-10 text-slate-200 mx-auto mb-3" />
                                    <p>Henüz bir şablon oluşturulmamış.</p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Bulk Translation Modal */}
                    {isBulkModalOpen && selectedTemplateForBulk && (
                        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
                            <Card className="w-full max-w-md shadow-2xl border-0 overflow-hidden">
                                <CardHeader className="bg-indigo-600 text-white flex flex-row items-center justify-between pb-6">
                                    <div>
                                        <CardTitle className="text-xl">Yapay Zeka Çevirisi</CardTitle>
                                        <CardDescription className="text-indigo-100">"{selectedTemplateForBulk.name}" şablonu için dilleri seçin</CardDescription>
                                    </div>
                                    <Button variant="ghost" size="icon" onClick={() => setIsBulkModalOpen(false)} className="text-white hover:bg-white/20">
                                        ✕
                                    </Button>
                                </CardHeader>
                                <CardContent className="pt-6 space-y-6">
                                    <div className="space-y-4">
                                        <Label className="text-base font-semibold text-slate-800">Hedef Diller</Label>
                                        <div className="grid grid-cols-2 gap-3 max-h-[300px] overflow-y-auto p-1">
                                            {languages.map(lang => {
                                                const exists = selectedTemplateForBulk.translations?.some(t => t.languageId === lang.id);
                                                return (
                                                    <label key={lang.id} className={`flex items-center gap-3 p-3 rounded-lg border transition-all cursor-pointer ${exists ? 'bg-slate-50 opacity-60' : 'hover:border-indigo-200 hover:bg-indigo-50/30'}`}>
                                                        <input
                                                            type="checkbox"
                                                            disabled={exists}
                                                            checked={selectedBulkLanguages.includes(lang.id)}
                                                            onChange={(e) => {
                                                                if (e.target.checked) setSelectedBulkLanguages([...selectedBulkLanguages, lang.id]);
                                                                else setSelectedBulkLanguages(selectedBulkLanguages.filter(id => id !== lang.id));
                                                            }}
                                                            className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500"
                                                        />
                                                        <div className="flex flex-col">
                                                            <span className="text-sm font-medium text-slate-700">{lang.name}</span>
                                                            <span className="text-[10px] text-slate-400 uppercase tracking-wider">{lang.code}</span>
                                                        </div>
                                                        {exists && <CheckCircle2 className="w-3.5 h-3.5 ml-auto text-green-500" />}
                                                    </label>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-end gap-3 pt-2">
                                        <Button variant="outline" onClick={() => setIsBulkModalOpen(false)}>Vazgeç</Button>
                                        <Button
                                            onClick={handleTranslateBulk}
                                            disabled={translating || selectedBulkLanguages.length === 0}
                                            className="bg-indigo-600 hover:bg-indigo-700 h-11 px-8"
                                        >
                                            {translating ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Wand2 className="w-4 h-4 mr-2" />}
                                            {selectedBulkLanguages.length > 0 ? `${selectedBulkLanguages.length} Dili Çevir` : 'Çeviriyi Başlat'}
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
