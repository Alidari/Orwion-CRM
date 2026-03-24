import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
    ReactFlow, Background, Controls, MiniMap, Panel,
    useNodesState, useEdgesState, addEdge, MarkerType,
    Handle, Position, getBezierPath
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../ui/dialog';
import { Badge } from '../ui/badge';
import { toast } from 'sonner';
import {
    Plus, Trash2, Play, Zap, Clock, Filter, Bell, MessageSquare,
    Loader2, TestTube2, Save, Shield, GitBranch, Send
} from 'lucide-react';
import { workflowAPI, whatsappAPI } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';

// ─── Constants ───────────────────────────────────────────────────
const TRIGGER_EVENTS = [
    { id: 'GUEST_CREATED', label: 'Yeni Misafir Eklendi', icon: '👤' },
    { id: 'RESERVATION_CREATED', label: 'Yeni Rezervasyon', icon: '📅' },
    { id: 'REQUEST_CREATED', label: 'Yeni Talep Açıldı', icon: '📩' },
    { id: 'REQUEST_RESOLVED', label: 'Talep Çözüldü', icon: '✅' },
    { id: 'GUEST_CHECKOUT', label: 'Check-out Yapıldı', icon: '🚪' },
];

const CONDITION_FIELDS = [
    { id: 'isVip', label: 'VIP Misafir' },
    { id: 'roomNumber', label: 'Oda Numarası' },
    { id: 'department', label: 'Departman' },
    { id: 'priority', label: 'Öncelik' },
    { id: 'source', label: 'Kaynak' },
];

const CONDITION_OPERATORS = [
    { id: 'eq', label: 'eşittir (=)' },
    { id: 'neq', label: 'eşit değil (≠)' },
    { id: 'gt', label: 'büyüktür (>)' },
    { id: 'lt', label: 'küçüktür (<)' },
    { id: 'contains', label: 'içerir' },
    { id: 'exists', label: 'var mı' },
];

const SYSTEM_VARIABLES = [
    { id: 'guestName', label: 'Misafir Adı' },
    { id: 'fullGuestName', label: 'Tam Ad Soyadı' },
    { id: 'roomNumber', label: 'Oda No' },
    { id: 'hotelName', label: 'Otel Adı' },
    { id: 'date', label: 'Tarih' },
    { id: 'time', label: 'Saat' },
    { id: 'guestPhone', label: 'Telefon' },
];

const NODE_STYLES = {
    trigger: { bg: '#f0fdf4', border: '#86efac', icon: Zap, color: '#16a34a', label: 'Tetikleyici' },
    condition: { bg: '#fffbeb', border: '#fcd34d', icon: GitBranch, color: '#d97706', label: 'Koşul' },
    delay: { bg: '#eff6ff', border: '#93c5fd', icon: Clock, color: '#2563eb', label: 'Bekleme' },
    send_template: { bg: '#f0fdf4', border: '#6ee7b7', icon: Send, color: '#059669', label: 'Şablon Gönder' },
    send_notification: { bg: '#faf5ff', border: '#c4b5fd', icon: Bell, color: '#7c3aed', label: 'Bildirim' },
};

// ─── Custom Node Components ──────────────────────────────────────
function WorkflowNode({ id, data }) {
    const style = NODE_STYLES[data.nodeType] || NODE_STYLES.trigger;
    const Icon = style.icon;

    return (
        <div
            onDoubleClick={() => data.onDoubleClick?.(id)}
            className="group cursor-pointer"
            style={{ position: 'relative' }}
        >
            <div
                style={{
                    background: style.bg,
                    border: `2px solid ${style.border}`,
                    borderRadius: 14,
                    padding: '12px 20px',
                    minWidth: 180,
                    boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
                    transition: 'box-shadow 0.2s, transform 0.15s',
                }}
            >
                {/* Top handle */}
                {data.nodeType !== 'trigger' && (
                    <Handle type="target" position={Position.Top}
                        style={{ background: style.border, width: 10, height: 10, border: '2px solid white' }} />
                )}

                <div className="flex items-center gap-2.5">
                    <Icon style={{ color: style.color }} className="w-5 h-5 shrink-0" />
                    <span className="font-semibold text-sm" style={{ color: style.color }}>
                        {data.label}
                    </span>

                    {/* Action buttons */}
                    <div className="flex items-center gap-1 ml-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        {data.nodeType !== 'trigger' && (
                            <button
                                onClick={(e) => { e.stopPropagation(); data.onDelete?.(id); }}
                                className="w-6 h-6 rounded flex items-center justify-center hover:bg-red-50"
                                title="Sil"
                            >
                                <Trash2 className="w-3.5 h-3.5 text-red-400" />
                            </button>
                        )}
                    </div>
                </div>

                {data.subtitle && (
                    <p className="text-[11px] mt-1 opacity-60" style={{ color: style.color }}>{data.subtitle}</p>
                )}

                {/* Bottom handle */}
                <Handle type="source" position={Position.Bottom}
                    style={{ background: style.border, width: 10, height: 10, border: '2px solid white' }} />

                {/* Branch side handle for condition nodes */}
                {data.nodeType === 'condition' && (
                    <Handle type="source" position={Position.Right} id="false"
                        style={{ background: '#fbbf24', width: 10, height: 10, border: '2px solid white', top: '50%' }} />
                )}
            </div>

            {/* Bottom "+" add button — short dashed line + circle */}
            {data.isLast && (
                <div
                    style={{ position: 'absolute', bottom: -44, left: '50%', transform: 'translateX(-50%)', zIndex: 10 }}
                    className="flex flex-col items-center"
                >
                    <div style={{ width: 2, height: 18, background: '#cbd5e1', borderRadius: 1 }} />
                    <button
                        onClick={(e) => { e.stopPropagation(); data.onAddAfter?.(id); }}
                        className="w-6 h-6 rounded-full border-2 border-dashed border-slate-300 flex items-center justify-center hover:border-emerald-400 hover:bg-emerald-50 transition-all bg-white"
                        title="Adım ekle"
                    >
                        <Plus className="w-3 h-3 text-slate-400" />
                    </button>
                </div>
            )}
        </div>
    );
}

// Custom "Add" button edge (between two nodes)
function AddButtonEdge({ id, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, style = {}, data }) {
    const [edgePath, labelX, labelY] = getBezierPath({
        sourceX, sourceY, sourcePosition,
        targetX, targetY, targetPosition,
    });

    return (
        <>
            <path id={id} style={{ ...style, strokeDasharray: '6,4' }} className="react-flow__edge-path" d={edgePath} />
            <foreignObject
                width={28} height={28}
                x={labelX - 14} y={labelY - 14}
                className="overflow-visible"
            >
                <button
                    onClick={() => data?.onAddNode?.()}
                    className="w-7 h-7 rounded-full bg-white border-2 border-slate-300 flex items-center justify-center hover:border-emerald-400 hover:bg-emerald-50 transition-all shadow-sm"
                    title="Adım ekle"
                >
                    <Plus className="w-3.5 h-3.5 text-slate-400" />
                </button>
            </foreignObject>
        </>
    );
}

const nodeTypes = { workflowNode: WorkflowNode };
const edgeTypes = { addButton: AddButtonEdge };

// ─── Node Config Dialog ─────────────────────────────────────────
function NodeConfigDialog({ open, onClose, node, templates, onSave }) {
    const [config, setConfig] = useState({});

    useEffect(() => {
        if (node?.data?.config) {
            try { setConfig(JSON.parse(node.data.config)); } catch { setConfig({}); }
        } else {
            setConfig({});
        }
    }, [node]);

    if (!node) return null;
    const nodeType = node.data?.nodeType;

    const handleSave = () => {
        onSave(node.id, JSON.stringify(config));
        onClose();
    };

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        {(() => {
                            const s = NODE_STYLES[nodeType];
                            const Icon = s?.icon || Zap;
                            return <Icon className="w-5 h-5" style={{ color: s?.color }} />;
                        })()}
                        {NODE_STYLES[nodeType]?.label} Ayarları
                    </DialogTitle>
                </DialogHeader>

                <div className="space-y-4 py-2">
                    {/* Trigger config */}
                    {nodeType === 'trigger' && (
                        <div className="space-y-2">
                            <Label>Tetikleyici Olay</Label>
                            <Select value={config.triggerEvent || ''} onValueChange={v => setConfig(p => ({ ...p, triggerEvent: v }))}>
                                <SelectTrigger><SelectValue placeholder="Olay seçin..." /></SelectTrigger>
                                <SelectContent>
                                    {TRIGGER_EVENTS.map(e => (
                                        <SelectItem key={e.id} value={e.id}>
                                            <span className="flex items-center gap-2">{e.icon} {e.label}</span>
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    )}

                    {/* Condition config */}
                    {nodeType === 'condition' && (
                        <>
                            <div className="space-y-2">
                                <Label>Alan</Label>
                                <Select value={config.field || ''} onValueChange={v => setConfig(p => ({ ...p, field: v }))}>
                                    <SelectTrigger><SelectValue placeholder="Alan seçin..." /></SelectTrigger>
                                    <SelectContent>
                                        {CONDITION_FIELDS.map(f => <SelectItem key={f.id} value={f.id}>{f.label}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label>Operatör</Label>
                                <Select value={config.operator || 'eq'} onValueChange={v => setConfig(p => ({ ...p, operator: v }))}>
                                    <SelectTrigger><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        {CONDITION_OPERATORS.map(o => <SelectItem key={o.id} value={o.id}>{o.label}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>
                            {config.operator !== 'exists' && (
                                <div className="space-y-2">
                                    <Label>Değer</Label>
                                    <Input value={config.value || ''} onChange={e => setConfig(p => ({ ...p, value: e.target.value }))}
                                        placeholder="Karşılaştırılacak değer" />
                                </div>
                            )}
                        </>
                    )}

                    {/* Delay config */}
                    {nodeType === 'delay' && (
                        <div className="flex items-end gap-3">
                            <div className="flex-1 space-y-2">
                                <Label>Süre</Label>
                                <Input type="number" min={1} value={config.duration || ''} placeholder="30"
                                    onChange={e => setConfig(p => ({ ...p, duration: parseInt(e.target.value) || 0 }))} />
                            </div>
                            <div className="flex-1 space-y-2">
                                <Label>Birim</Label>
                                <Select value={config.unit || 'minutes'} onValueChange={v => setConfig(p => ({ ...p, unit: v }))}>
                                    <SelectTrigger><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="seconds">Saniye</SelectItem>
                                        <SelectItem value="minutes">Dakika</SelectItem>
                                        <SelectItem value="hours">Saat</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                    )}

                    {/* Send Template config */}
                    {nodeType === 'send_template' && (
                        <div className="space-y-3">
                            <div className="space-y-2">
                                <Label>WhatsApp Şablonu</Label>
                                <Select value={config.templateId || ''} onValueChange={v => setConfig(p => ({ ...p, templateId: v }))}>
                                    <SelectTrigger><SelectValue placeholder="Şablon seçin..." /></SelectTrigger>
                                    <SelectContent>
                                        {templates.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>
                            {config.templateId && (() => {
                                const tpl = templates.find(t => t.id === config.templateId);
                                if (!tpl) return null;

                                // Show template body text from first translation
                                const firstTranslation = tpl.translations?.[0];
                                const bodyText = firstTranslation?.content || '';

                                let vars = [];
                                try { vars = JSON.parse(tpl?.variables || '[]'); } catch { }

                                return (
                                    <>
                                        {bodyText && (
                                            <div className="p-3 bg-emerald-50 rounded-lg border border-emerald-200">
                                                <Label className="text-xs text-emerald-600 font-medium">Şablon İçeriği</Label>
                                                <p className="text-xs text-emerald-800 mt-1 whitespace-pre-wrap font-mono leading-relaxed">{bodyText}</p>
                                            </div>
                                        )}
                                        {vars.length > 0 && (
                                            <div className="space-y-2 p-3 bg-slate-50 rounded-lg border border-dashed">
                                                <Label className="text-xs text-slate-500">Değişken Eşleme</Label>
                                                {vars.map(v => {
                                                    const mapping = config.variableMapping || {};
                                                    return (
                                                        <div key={v} className="flex items-center gap-2">
                                                            <code className="text-[11px] bg-white px-2 py-0.5 rounded border min-w-[60px]">{`{{${v}}}`}</code>
                                                            <Select value={mapping[v] || ''} onValueChange={sv =>
                                                                setConfig(p => ({ ...p, variableMapping: { ...(p.variableMapping || {}), [v]: sv } }))
                                                            }>
                                                                <SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Eşle..." /></SelectTrigger>
                                                                <SelectContent>
                                                                    {SYSTEM_VARIABLES.map(s => <SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>)}
                                                                </SelectContent>
                                                            </Select>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </>
                                );
                            })()}
                        </div>
                    )}

                    {/* Notification config */}
                    {nodeType === 'send_notification' && (
                        <div className="space-y-3">
                            <div className="space-y-2">
                                <Label>Bildirim Mesajı</Label>
                                <Input value={config.message || ''} placeholder="Personele gönderilecek mesaj..."
                                    onChange={e => setConfig(p => ({ ...p, message: e.target.value }))} />
                            </div>
                            <div className="space-y-2">
                                <Label>Hedef Roller</Label>
                                <p className="text-xs text-muted-foreground">Bildirimin gönderileceği kullanıcı rollerini seçin</p>
                                <div className="flex flex-wrap gap-2">
                                    {[
                                        { id: 'admin', label: 'Admin', color: '#dc2626' },
                                        { id: 'staff', label: 'Personel', color: '#2563eb' },
                                        { id: 'technician', label: 'Teknisyen', color: '#059669' },
                                        { id: 'super_admin', label: 'Süper Admin', color: '#7c3aed' },
                                    ].map(role => {
                                        const selected = (config.targetRoles || ['admin', 'staff', 'super_admin']).includes(role.id);
                                        return (
                                            <button key={role.id} type="button"
                                                onClick={() => {
                                                    const current = config.targetRoles || ['admin', 'staff', 'super_admin'];
                                                    const next = selected
                                                        ? current.filter(r => r !== role.id)
                                                        : [...current, role.id];
                                                    setConfig(p => ({ ...p, targetRoles: next.length > 0 ? next : [role.id] }));
                                                }}
                                                className="px-3 py-1.5 rounded-lg text-xs font-medium border-2 transition-all"
                                                style={{
                                                    borderColor: selected ? role.color : '#e2e8f0',
                                                    background: selected ? `${role.color}10` : 'white',
                                                    color: selected ? role.color : '#94a3b8',
                                                }}>
                                                {selected ? '✓ ' : ''}{role.label}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={onClose}>İptal</Button>
                    <Button onClick={handleSave} className="bg-emerald-600 hover:bg-emerald-700">Kaydet</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

// ─── Add Node Dialog ────────────────────────────────────────────
function AddNodeDialog({ open, onClose, onAdd }) {
    const types = [
        { id: 'condition', ...NODE_STYLES.condition },
        { id: 'delay', ...NODE_STYLES.delay },
        { id: 'send_template', ...NODE_STYLES.send_template },
        { id: 'send_notification', ...NODE_STYLES.send_notification },
    ];

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="max-w-sm">
                <DialogHeader>
                    <DialogTitle>Adım Ekle</DialogTitle>
                    <DialogDescription>Akışa eklemek istediğiniz adımı seçin.</DialogDescription>
                </DialogHeader>
                <div className="grid grid-cols-2 gap-3 py-2">
                    {types.map(t => {
                        const Icon = t.icon;
                        return (
                            <button key={t.id} onClick={() => { onAdd(t.id); onClose(); }}
                                className="flex items-center gap-2 p-3 rounded-xl border-2 text-left hover:shadow-md transition-all"
                                style={{ background: t.bg, borderColor: t.border }}>
                                <Icon className="w-5 h-5" style={{ color: t.color }} />
                                <span className="text-sm font-medium" style={{ color: t.color }}>{t.label}</span>
                            </button>
                        );
                    })}
                </div>
            </DialogContent>
        </Dialog>
    );
}

// ─── Main Component ─────────────────────────────────────────────
export default function WorkflowBuilder({ selectedCompanyId }) {
    const { isSuperAdmin } = useAuth();

    const [workflows, setWorkflows] = useState([]);
    const [templates, setTemplates] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    // Currently editing workflow
    const [activeWorkflow, setActiveWorkflow] = useState(null);

    // React Flow state
    const [nodes, setNodes, onNodesChange] = useNodesState([]);
    const [edges, setEdges, onEdgesChange] = useEdgesState([]);

    // Refs to always have the latest nodes/edges (avoids stale closure in handleSave)
    const nodesRef = useRef(nodes);
    const edgesRef = useRef(edges);
    useEffect(() => { nodesRef.current = nodes; }, [nodes]);
    useEffect(() => { edgesRef.current = edges; }, [edges]);

    // Dialogs
    const [configNode, setConfigNode] = useState(null);
    const [configOpen, setConfigOpen] = useState(false);
    const [addNodeOpen, setAddNodeOpen] = useState(false);
    const [addNodeEdgeId, setAddNodeEdgeId] = useState(null);
    const addAfterNodeIdRef = useRef(null); // tracks which node's bottom '+' was clicked

    // Test
    const [testOpen, setTestOpen] = useState(false);
    const [testResult, setTestResult] = useState(null);
    const [testLoading, setTestLoading] = useState(false);
    const [mockData, setMockData] = useState({
        guestName: 'Ali Veli', roomNumber: '101', hotelName: 'Grand Hotel',
        isVip: 'true', department: 'housekeeping'
    });

    // ── Data Loading ────────────────────────────────────
    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const cid = isSuperAdmin ? selectedCompanyId : null;
            const [wRes, tRes] = await Promise.all([
                cid ? workflowAPI.getAll(cid) : workflowAPI.getDefaults(),
                whatsappAPI.getTemplates(cid),
            ]);
            setWorkflows(wRes.data || []);
            setTemplates(tRes.data || []);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    }, [selectedCompanyId, isSuperAdmin]);

    useEffect(() => { fetchData(); }, [fetchData]);

    // ── Workflow → React Flow conversion ────────────────
    const workflowToFlow = useCallback((wf) => {
        if (!wf) return;

        const steps = (wf.steps || []).sort((a, b) => a.stepOrder - b.stepOrder);

        // Trigger node always first
        const triggerConfig = JSON.stringify({ triggerEvent: wf.triggerEvent });
        const triggerLabel = TRIGGER_EVENTS.find(e => e.id === wf.triggerEvent)?.label || wf.triggerEvent;

        const newNodes = [{
            id: 'trigger',
            type: 'workflowNode',
            position: { x: 300, y: 50 },
            data: {
                nodeType: 'trigger', label: triggerLabel,
                subtitle: 'Tetikleyici Olay', config: triggerConfig,
                onDoubleClick: handleNodeDoubleClick,
                onDelete: handleDeleteNode,
            },
        }];

        const newEdges = [];
        let yPos = 180;

        steps.forEach((step, i) => {
            const nodeId = `step_${step.id || i}`;
            const style = NODE_STYLES[step.type] || NODE_STYLES.output;

            let subtitle = '';
            try {
                const c = JSON.parse(step.config);
                if (step.type === 'condition') subtitle = `${c.field} ${c.operator} ${c.value || ''}`;
                if (step.type === 'delay') subtitle = `${c.duration} ${c.unit || 'dk'}`;
                if (step.type === 'send_template') {
                    const tpl = templates.find(t => t.id === c.templateId);
                    subtitle = tpl?.name || 'Şablon';
                }
                if (step.type === 'send_notification') {
                    const roles = c.targetRoles || ['admin', 'staff', 'super_admin'];
                    subtitle = `${c.message?.substring(0, 25) || ''} (${roles.length} rol)`;
                }
            } catch { }

            newNodes.push({
                id: nodeId,
                type: 'workflowNode',
                position: { x: 300, y: yPos },
                data: {
                    nodeType: step.type, label: style.label,
                    subtitle, config: step.config,
                    onDoubleClick: handleNodeDoubleClick,
                    onDelete: handleDeleteNode,
                },
            });

            // Edge from previous node
            const sourceId = i === 0 ? 'trigger' : `step_${steps[i - 1].id || (i - 1)}`;
            newEdges.push({
                id: `e_${sourceId}_${nodeId}`,
                source: sourceId,
                target: nodeId,
                type: 'addButton',
                animated: true,
                style: { stroke: '#94a3b8', strokeWidth: 2 },
                markerEnd: { type: MarkerType.ArrowClosed, color: '#94a3b8' },
                data: {
                    onAddNode: () => {
                        setAddNodeEdgeId(`e_${sourceId}_${nodeId}`);
                        setAddNodeOpen(true);
                    },
                },
            });

            yPos += 130;
        });

        // Mark last node as last (for the bottom "+" button)
        if (newNodes.length > 0) {
            const lastNode = newNodes[newNodes.length - 1];
            lastNode.data = { ...lastNode.data, isLast: true, onAddAfter: handleAddAfterNode };
        }

        setNodes(newNodes);
        setEdges(newEdges);
    }, [templates]);

    // ── Handlers ────────────────────────────────────
    const handleNodeDoubleClick = useCallback((nodeId) => {
        // Use setTimeout to read nodes outside of React Flow's event cycle
        setTimeout(() => {
            setNodes(currentNodes => {
                const node = currentNodes.find(n => n.id === nodeId);
                if (node) {
                    setConfigNode({ ...node });
                    setConfigOpen(true);
                }
                return currentNodes;
            });
        }, 0);
    }, [setNodes]);

    // ── Add after last node (bottom "+" button) ────────
    const handleAddAfterNode = useCallback((afterNodeId) => {
        setAddNodeEdgeId(null);
        setConfigNode(null);
        addAfterNodeIdRef.current = afterNodeId;
        setAddNodeOpen(true);
    }, []);

    const handleDeleteNode = useCallback((nodeId) => {
        if (nodeId === 'trigger') return;

        setNodes(prev => {
            const deletedNode = prev.find(n => n.id === nodeId);
            const wasLast = deletedNode?.data?.isLast;
            let filtered = prev.filter(n => n.id !== nodeId);

            // If deleted node was last, mark the previous node as last
            if (wasLast && filtered.length > 0) {
                // Find which node pointed to the deleted one via edges
                const incomingEdge = edgesRef.current.find(e => e.target === nodeId);
                const prevNodeId = incomingEdge?.source || filtered[filtered.length - 1].id;
                filtered = filtered.map(n => n.id === prevNodeId
                    ? { ...n, data: { ...n.data, isLast: true, onAddAfter: handleAddAfterNode } }
                    : n
                );
            }
            return filtered;
        });

        setEdges(prev => {
            const incoming = prev.find(e => e.target === nodeId);
            const outgoing = prev.find(e => e.source === nodeId);

            let newEdges = prev.filter(e => e.source !== nodeId && e.target !== nodeId);
            if (incoming && outgoing) {
                newEdges.push({
                    id: `e_${incoming.source}_${outgoing.target}`,
                    source: incoming.source,
                    target: outgoing.target,
                    type: 'addButton',
                    animated: true,
                    style: { stroke: '#94a3b8', strokeWidth: 2 },
                    markerEnd: { type: MarkerType.ArrowClosed, color: '#94a3b8' },
                    data: {
                        onAddNode: () => {
                            setAddNodeEdgeId(`e_${incoming.source}_${outgoing.target}`);
                            setAddNodeOpen(true);
                        },
                    },
                });
            }
            return newEdges;
        });
    }, [handleAddAfterNode]);

    const handleSaveNodeConfig = useCallback((nodeId, newConfig) => {
        setNodes(prev => prev.map(n => {
            if (n.id !== nodeId) return n;

            let subtitle = '';
            const nodeType = n.data.nodeType;
            try {
                const c = JSON.parse(newConfig);
                if (nodeType === 'trigger') {
                    const label = TRIGGER_EVENTS.find(e => e.id === c.triggerEvent)?.label || c.triggerEvent;
                    return { ...n, data: { ...n.data, config: newConfig, label, subtitle: 'Tetikleyici Olay' } };
                }
                if (nodeType === 'condition') subtitle = `${c.field} ${c.operator} ${c.value || ''}`;
                if (nodeType === 'delay') subtitle = `${c.duration} ${c.unit || 'dk'}`;
                if (nodeType === 'send_template') {
                    const tpl = templates.find(t => t.id === c.templateId);
                    subtitle = tpl?.name || 'Şablon';
                }
                if (nodeType === 'send_notification') {
                    const roles = c.targetRoles || ['admin', 'staff', 'super_admin'];
                    subtitle = `${c.message?.substring(0, 25) || ''} (${roles.length} rol)`;
                }
            } catch { }

            return { ...n, data: { ...n.data, config: newConfig, subtitle } };
        }));
    }, [templates]);

    const handleAddNode = useCallback((nodeType) => {
        if (!addNodeEdgeId) return;

        const edge = edges.find(e => e.id === addNodeEdgeId);
        if (!edge) return;

        const sourceNode = nodes.find(n => n.id === edge.source);
        const targetNode = nodes.find(n => n.id === edge.target);
        if (!sourceNode || !targetNode) return;

        const newId = `step_new_${Date.now()}`;
        const style = NODE_STYLES[nodeType];
        const newY = (sourceNode.position.y + targetNode.position.y) / 2;

        const defaultConfig = {
            condition: '{"field":"","operator":"eq","value":""}',
            delay: '{"duration":30,"unit":"minutes"}',
            send_template: '{"templateId":"","variableMapping":{}}',
            send_notification: '{"message":"","targetRoles":["admin","staff","super_admin"]}',
        };

        // Insert new node
        const newNode = {
            id: newId,
            type: 'workflowNode',
            position: { x: sourceNode.position.x, y: newY },
            data: {
                nodeType, label: style.label, subtitle: '',
                config: defaultConfig[nodeType] || '{}',
                onDoubleClick: handleNodeDoubleClick,
                onDelete: handleDeleteNode,
            },
        };

        // Remove old edge, add two new edges
        setEdges(prev => {
            const filtered = prev.filter(e => e.id !== addNodeEdgeId);
            return [
                ...filtered,
                {
                    id: `e_${edge.source}_${newId}`,
                    source: edge.source, target: newId,
                    type: 'addButton', animated: true,
                    style: { stroke: '#94a3b8', strokeWidth: 2 },
                    markerEnd: { type: MarkerType.ArrowClosed, color: '#94a3b8' },
                    data: { onAddNode: () => { setAddNodeEdgeId(`e_${edge.source}_${newId}`); setAddNodeOpen(true); } },
                },
                {
                    id: `e_${newId}_${edge.target}`,
                    source: newId, target: edge.target,
                    type: 'addButton', animated: true,
                    style: { stroke: '#94a3b8', strokeWidth: 2 },
                    markerEnd: { type: MarkerType.ArrowClosed, color: '#94a3b8' },
                    data: { onAddNode: () => { setAddNodeEdgeId(`e_${newId}_${edge.target}`); setAddNodeOpen(true); } },
                },
            ];
        });

        setNodes(prev => {
            // Push target and all nodes below it down
            return [...prev.map(n => {
                if (n.position.y >= newY && n.id !== edge.source) {
                    return { ...n, position: { ...n.position, y: n.position.y + 130 } };
                }
                return n;
            }), newNode];
        });

        setAddNodeEdgeId(null);

        // Auto open config
        setTimeout(() => {
            setConfigNode(newNode);
            setConfigOpen(true);
        }, 100);
    }, [addNodeEdgeId, edges, nodes, templates, handleNodeDoubleClick, handleDeleteNode]);

    // Wrapper that handles both edge-insert and after-last-node append
    const handleAddNodeWrapped = useCallback((nodeType) => {
        const afterNodeId = addAfterNodeIdRef.current;

        if (afterNodeId && !addNodeEdgeId) {
            // Append after node (bottom "+" clicked)
            addAfterNodeIdRef.current = null;

            const currentNodes = nodesRef.current;
            const currentEdges = edgesRef.current;
            const afterNode = currentNodes.find(n => n.id === afterNodeId);
            if (!afterNode) return;

            const newId = `step_new_${Date.now()}`;
            const style = NODE_STYLES[nodeType];
            const newY = afterNode.position.y + 130;

            const defaultConfig = {
                condition: '{"field":"","operator":"eq","value":""}',
                delay: '{"duration":30,"unit":"minutes"}',
                send_template: '{"templateId":"","variableMapping":{}}',
                send_notification: '{"message":"","targetRoles":["admin","staff","super_admin"]}',
            };

            const newNode = {
                id: newId,
                type: 'workflowNode',
                position: { x: afterNode.position.x, y: newY },
                data: {
                    nodeType, label: style.label, subtitle: '',
                    config: defaultConfig[nodeType] || '{}',
                    onDoubleClick: handleNodeDoubleClick,
                    onDelete: handleDeleteNode,
                    isLast: true,
                    onAddAfter: handleAddAfterNode,
                },
            };

            // Add edge from afterNode to newNode
            setEdges(prev => [
                ...prev,
                {
                    id: `e_${afterNodeId}_${newId}`,
                    source: afterNodeId, target: newId,
                    type: 'addButton', animated: true,
                    style: { stroke: '#94a3b8', strokeWidth: 2 },
                    markerEnd: { type: MarkerType.ArrowClosed, color: '#94a3b8' },
                    data: { onAddNode: () => { setAddNodeEdgeId(`e_${afterNodeId}_${newId}`); setAddNodeOpen(true); } },
                },
            ]);

            // Remove isLast from previous last, add new node
            setNodes(prev => [
                ...prev.map(n => n.id === afterNodeId
                    ? { ...n, data: { ...n.data, isLast: false } }
                    : n
                ),
                newNode,
            ]);

            // Auto-open config
            setTimeout(() => {
                setConfigNode(newNode);
                setConfigOpen(true);
            }, 100);
        } else {
            // Edge-based insert (between two nodes)
            handleAddNode(nodeType);
        }
    }, [addNodeEdgeId, handleAddNode, handleNodeDoubleClick, handleDeleteNode, handleAddAfterNode]);

    // ── Save workflow to backend ───────────────────────
    const handleSave = async () => {
        // Read latest state from refs to avoid stale closure
        const currentNodes = nodesRef.current;
        const currentEdges = edgesRef.current;

        const triggerNode = currentNodes.find(n => n.id === 'trigger');
        if (!triggerNode) return;

        let triggerEvent = '';
        try {
            const tc = JSON.parse(triggerNode.data.config);
            triggerEvent = tc.triggerEvent;
        } catch { }

        if (!triggerEvent) {
            toast.error('Tetikleyici olay seçilmeli. Trigger node\'a çift tıklayın.');
            return;
        }

        // Collect steps in edge-order
        const stepNodes = [];
        let currentId = 'trigger';
        while (true) {
            const nextEdge = currentEdges.find(e => e.source === currentId);
            if (!nextEdge) break;
            const nextNode = currentNodes.find(n => n.id === nextEdge.target);
            if (!nextNode) break;
            stepNodes.push(nextNode);
            currentId = nextNode.id;
        }

        const steps = stepNodes.map((n, i) => ({
            stepOrder: i,
            type: n.data.nodeType,
            config: n.data.config || '{}',
        }));

        const payload = {
            name: activeWorkflow?.name || TRIGGER_EVENTS.find(e => e.id === triggerEvent)?.label || triggerEvent,
            description: activeWorkflow?.description || '',
            triggerEvent,
            isActive: true,
            isDefault: isSuperAdmin && !selectedCompanyId,
            companyId: selectedCompanyId || undefined,
            steps,
        };

        setSaving(true);
        try {
            if (activeWorkflow?.id) {
                await workflowAPI.update(activeWorkflow.id, payload);
                toast.success('Akış güncellendi.');
            } else {
                const res = await workflowAPI.create(payload);
                setActiveWorkflow(res.data);
                toast.success('Yeni akış oluşturuldu.');
            }
            fetchData();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Kaydetme başarısız.');
        } finally {
            setSaving(false);
        }
    };

    // ── Test workflow ───────────────────────────────
    const runTest = async () => {
        if (!activeWorkflow?.id) {
            toast.error('Önce akışı kaydedin.');
            return;
        }
        setTestLoading(true);
        try {
            const res = await workflowAPI.test(activeWorkflow.id, mockData);
            setTestResult(res.data);
        } catch { toast.error('Test başarısız.'); }
        finally { setTestLoading(false); }
    };

    // ── Create new / select workflow ───────────────────
    const startNewWorkflow = () => {
        setActiveWorkflow({ name: '', triggerEvent: '' });

        const triggerNode = {
            id: 'trigger', type: 'workflowNode', position: { x: 300, y: 50 },
            data: {
                nodeType: 'trigger', label: 'Tetikleyici Seçin',
                subtitle: 'Çift tıklayarak olay seçin',
                config: JSON.stringify({ triggerEvent: '' }),
                onDoubleClick: handleNodeDoubleClick, onDelete: handleDeleteNode,
            },
        };

        setNodes([
            { ...triggerNode, data: { ...triggerNode.data, isLast: true, onAddAfter: handleAddAfterNode } },
        ]);

        setEdges([]);

        // Auto-open trigger config dialog so user can pick the event
        setTimeout(() => {
            setConfigNode({ ...triggerNode });
            setConfigOpen(true);
        }, 200);
    };

    const selectWorkflow = (wf) => {
        setActiveWorkflow(wf);
        workflowToFlow(wf);
    };

    const deleteWorkflow = async (wf) => {
        if (!window.confirm(`"${wf.name}" akışını silmek istediğinize emin misiniz?`)) return;
        try {
            await workflowAPI.delete(wf.id);
            toast.success('Akış silindi.');
            if (activeWorkflow?.id === wf.id) {
                setActiveWorkflow(null);
                setNodes([]);
                setEdges([]);
            }
            fetchData();
        } catch { toast.error('Silme başarısız.'); }
    };

    // ── Render ───────────────────────────────────────
    if (loading) {
        return (
            <div className="flex items-center justify-center py-12">
                <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
            </div>
        );
    }

    return (
        <div className="space-y-0">
            <div className="flex" style={{ height: 'calc(100vh - 260px)', minHeight: 520 }}>
                {/* ── Left Sidebar ── */}
                <div className="w-72 shrink-0 border border-slate-200 rounded-l-2xl bg-white flex flex-col">
                    {/* Sidebar Header */}
                    <div className="p-4 border-b border-slate-100">
                        <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center">
                                <Zap className="w-4 h-4 text-emerald-600" />
                            </div>
                            <div>
                                <h3 className="text-sm font-semibold text-slate-800">Workflow Editor</h3>
                                <p className="text-[10px] text-slate-400">Otomasyon akışları</p>
                            </div>
                        </div>
                    </div>

                    {/* New Flow Button */}
                    <div className="p-3 border-b border-slate-100">
                        <Button onClick={startNewWorkflow} variant="outline"
                            className="w-full border-dashed border-2 gap-2 h-10 text-slate-500 hover:text-emerald-600 hover:border-emerald-400 hover:bg-emerald-50/50 transition-all">
                            <Plus className="w-4 h-4" /> Yeni Akış
                        </Button>
                    </div>

                    {/* Workflow List */}
                    <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
                        {workflows.map(wf => {
                            const trigger = TRIGGER_EVENTS.find(e => e.id === wf.triggerEvent);
                            const isSelected = activeWorkflow?.id === wf.id;
                            return (
                                <div key={wf.id} onClick={() => selectWorkflow(wf)}
                                    className={`group relative p-3 rounded-xl cursor-pointer transition-all duration-150 ${isSelected
                                        ? 'bg-emerald-50 border-2 border-emerald-300 shadow-sm'
                                        : 'border-2 border-transparent hover:bg-slate-50 hover:border-slate-200'}`}>
                                    <div className="flex items-center gap-2.5">
                                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-base shrink-0 ${
                                            isSelected ? 'bg-emerald-100' : 'bg-slate-100'}`}>
                                            {trigger?.icon || '⚡'}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className={`text-sm font-medium truncate ${
                                                isSelected ? 'text-emerald-800' : 'text-slate-700'}`}>
                                                {wf.name}
                                            </p>
                                            <div className="flex items-center gap-1.5 mt-0.5">
                                                <span className="text-[10px] text-slate-400">
                                                    {wf.steps?.length || 0} adım
                                                </span>
                                                {wf.isDefault && (
                                                    <Badge variant="outline" className="h-4 text-[8px] px-1 text-amber-600 border-amber-200 bg-amber-50">
                                                        <Shield className="w-2 h-2 mr-0.5" /> Varsayılan
                                                    </Badge>
                                                )}
                                                {wf.isInherited && (
                                                    <Badge variant="outline" className="h-4 text-[8px] px-1 text-indigo-500 border-indigo-200 bg-indigo-50">
                                                        Miras
                                                    </Badge>
                                                )}
                                            </div>
                                        </div>
                                        <button
                                            onClick={(e) => { e.stopPropagation(); deleteWorkflow(wf); }}
                                            className="w-7 h-7 rounded-lg flex items-center justify-center opacity-0 group-hover:opacity-100 hover:bg-red-50 transition-all shrink-0"
                                            title="Akışı sil"
                                        >
                                            <Trash2 className="w-3.5 h-3.5 text-red-400" />
                                        </button>
                                    </div>
                                </div>
                            );
                        })}

                        {workflows.length === 0 && (
                            <div className="text-center py-8 px-4">
                                <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-2">
                                    <Zap className="w-5 h-5 text-slate-300" />
                                </div>
                                <p className="text-xs text-slate-400 font-medium">Henüz akış yok</p>
                                <p className="text-[10px] text-slate-300 mt-0.5">Yeni bir akış oluşturun</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* ── Right: Canvas ── */}
                <div className="flex-1 border border-l-0 border-slate-200 rounded-r-2xl bg-[#fafafa] overflow-hidden relative"
                    style={{ backgroundImage: 'radial-gradient(circle, #e2e8f0 1px, transparent 1px)', backgroundSize: '24px 24px' }}>
                    {nodes.length === 0 ? (
                        <div className="flex items-center justify-center h-full">
                            <div className="text-center">
                                <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-4">
                                    <Zap className="w-8 h-8 text-slate-200" />
                                </div>
                                <p className="font-medium text-slate-500">Bir akış seçin veya yeni oluşturun</p>
                                <p className="text-xs text-slate-400 mt-1">Soldan bir akış seçin veya "Yeni Akış" butonuna tıklayın</p>
                            </div>
                        </div>
                    ) : (
                        <ReactFlow
                            nodes={nodes}
                            edges={edges}
                            onNodesChange={onNodesChange}
                            onEdgesChange={onEdgesChange}
                            nodeTypes={nodeTypes}
                            edgeTypes={edgeTypes}
                            fitView
                            fitViewOptions={{ padding: 0.3 }}
                            proOptions={{ hideAttribution: true }}
                            minZoom={0.3}
                            maxZoom={1.5}
                        >
                            <Background variant="dots" gap={24} size={1} color="#d1d5db" />
                            <Controls showInteractive={false}
                                className="!rounded-xl !border-slate-200 !shadow-sm !bg-white" />

                            {/* Top-right: Save & Test */}
                            <Panel position="top-right" className="flex gap-2">
                                {activeWorkflow?.id && (
                                    <Button variant="outline" size="sm"
                                        className="gap-1.5 h-9 bg-white shadow-sm border-slate-200 hover:bg-slate-50"
                                        onClick={() => setTestOpen(true)}>
                                        <TestTube2 className="w-4 h-4 text-slate-500" />
                                        <span className="text-slate-600">Test Et</span>
                                    </Button>
                                )}
                                <Button size="sm"
                                    className="gap-1.5 h-9 bg-slate-900 hover:bg-slate-800 text-white shadow-sm"
                                    onClick={handleSave} disabled={saving}>
                                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                                    Kaydet
                                </Button>
                            </Panel>
                        </ReactFlow>
                    )}
                </div>
            </div>

            {/* ── Dialogs ── */}
            <NodeConfigDialog open={configOpen} onClose={() => setConfigOpen(false)}
                node={configNode} templates={templates} onSave={handleSaveNodeConfig} />

            <AddNodeDialog open={addNodeOpen} onClose={() => setAddNodeOpen(false)}
                onAdd={handleAddNodeWrapped} />

            {/* Test Dialog */}
            <Dialog open={testOpen} onOpenChange={setTestOpen}>
                <DialogContent className="max-w-lg">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <TestTube2 className="w-5 h-5 text-blue-500" />
                            Akış Testi
                        </DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-3">
                            {Object.entries(mockData).map(([key, val]) => (
                                <div key={key} className="space-y-1">
                                    <Label className="text-xs text-slate-500">{key}</Label>
                                    <Input className="h-8 text-xs" value={val}
                                        onChange={e => setMockData(p => ({ ...p, [key]: e.target.value }))} />
                                </div>
                            ))}
                        </div>
                        <Button onClick={runTest} disabled={testLoading} className="w-full bg-slate-900 hover:bg-slate-800 gap-2">
                            {testLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                            Çalıştır
                        </Button>
                        {testResult && (
                            <div className="space-y-2 p-3 bg-slate-50 rounded-lg border">
                                {testResult.results?.map((r, i) => (
                                    <div key={i} className="text-xs py-1.5 px-2 bg-white rounded border">{r.result}</div>
                                ))}
                                {testResult.stopped && <p className="text-xs text-red-500 font-medium">⚠️ Akış durdu.</p>}
                            </div>
                        )}
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}
