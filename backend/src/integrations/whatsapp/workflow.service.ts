import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { NotificationService } from '../../notification/notification.service';
import { CreateWorkflowDto, UpdateWorkflowDto } from './workflow.dto';
import { InjectQueue } from '@nestjs/bull';
import type { Queue } from 'bull';

@Injectable()
export class WorkflowService {
    private readonly logger = new Logger(WorkflowService.name);

    constructor(
        private prisma: PrismaService,
        private notificationService: NotificationService,
        @InjectQueue('whatsapp-outbound') private outboundQueue: Queue,
    ) {}

    /**
     * Get effective workflows for a company.
     * Returns company-specific workflows if they exist, otherwise system defaults.
     */
    async getEffectiveWorkflows(companyId: string) {
        // Get company-specific workflows
        const companyWorkflows = await this.prisma.whatsappWorkflow.findMany({
            where: { companyId },
            include: { steps: { orderBy: { stepOrder: 'asc' } } },
            orderBy: { createdAt: 'desc' },
        });

        // Get system defaults
        const defaults = await this.prisma.whatsappWorkflow.findMany({
            where: { companyId: null, isDefault: true },
            include: { steps: { orderBy: { stepOrder: 'asc' } } },
            orderBy: { createdAt: 'desc' },
        });

        // For each trigger event, prefer company-specific over default
        const companyTriggers = new Set(companyWorkflows.map(w => w.triggerEvent));
        const effective = [
            ...companyWorkflows,
            ...defaults.filter(d => !companyTriggers.has(d.triggerEvent)),
        ];

        return effective.map(w => ({
            ...w,
            isInherited: w.companyId === null,
        }));
    }

    /**
     * Get all system default workflows (SuperAdmin)
     */
    async getSystemDefaults() {
        return this.prisma.whatsappWorkflow.findMany({
            where: { companyId: null, isDefault: true },
            include: { steps: { orderBy: { stepOrder: 'asc' } } },
            orderBy: { createdAt: 'desc' },
        });
    }

    /**
     * Create a workflow
     */
    async create(dto: CreateWorkflowDto) {
        const { steps, ...workflowData } = dto;

        return this.prisma.whatsappWorkflow.create({
            data: {
                name: workflowData.name,
                description: workflowData.description,
                triggerEvent: workflowData.triggerEvent,
                isActive: workflowData.isActive ?? true,
                isDefault: workflowData.isDefault ?? false,
                companyId: workflowData.companyId || null,
                steps: {
                    create: steps.map(s => ({
                        stepOrder: s.stepOrder,
                        type: s.type,
                        config: s.config,
                    })),
                },
            },
            include: { steps: { orderBy: { stepOrder: 'asc' } } },
        });
    }

    /**
     * Update a workflow (replace steps entirely)
     */
    async update(id: string, dto: UpdateWorkflowDto) {
        const existing = await this.prisma.whatsappWorkflow.findUnique({ where: { id } });
        if (!existing) throw new NotFoundException('Workflow not found');

        const { steps, ...updateData } = dto;

        // If steps are provided, delete old and create new
        if (steps) {
            await this.prisma.whatsappWorkflowStep.deleteMany({
                where: { workflowId: id },
            });
        }

        return this.prisma.whatsappWorkflow.update({
            where: { id },
            data: {
                ...updateData,
                ...(steps ? {
                    steps: {
                        create: steps.map(s => ({
                            stepOrder: s.stepOrder,
                            type: s.type,
                            config: s.config,
                        })),
                    },
                } : {}),
            },
            include: { steps: { orderBy: { stepOrder: 'asc' } } },
        });
    }

    /**
     * Delete a workflow
     */
    async remove(id: string) {
        const existing = await this.prisma.whatsappWorkflow.findUnique({ where: { id } });
        if (!existing) throw new NotFoundException('Workflow not found');

        // Delete steps first (FK constraint), then the workflow
        return this.prisma.$transaction([
            this.prisma.whatsappWorkflowStep.deleteMany({ where: { workflowId: id } }),
            this.prisma.whatsappWorkflow.delete({ where: { id } }),
        ]);
    }

    /**
     * Execute a workflow for a given trigger event.
     * Called by the system when events happen (e.g. guest created).
     */
    async executeForEvent(companyId: string, triggerEvent: string, systemData: Record<string, any>, toPhone?: string, guestId?: string) {
        this.logger.log(`executeForEvent called: trigger=${triggerEvent}, companyId=${companyId}, toPhone=${toPhone || 'none'}`);

        // Find the effective workflow: company-specific first, then default
        let workflow = await this.prisma.whatsappWorkflow.findFirst({
            where: { companyId, triggerEvent, isActive: true },
            include: { steps: { orderBy: { stepOrder: 'asc' } } },
        });

        if (!workflow) {
            workflow = await this.prisma.whatsappWorkflow.findFirst({
                where: { companyId: null, isDefault: true, triggerEvent, isActive: true },
                include: { steps: { orderBy: { stepOrder: 'asc' } } },
            });
        }

        if (!workflow || workflow.steps.length === 0) {
            this.logger.warn(`No active workflow found for ${triggerEvent} in company ${companyId}`);
            return false;
        }

        this.logger.log(`Executing workflow "${workflow.name}" (${workflow.steps.length} steps) for ${triggerEvent}`);

        // Process steps sequentially
        let delayMs = 0;

        for (const step of workflow.steps) {
            let config: any;
            try { config = JSON.parse(step.config); } catch { continue; }

            switch (step.type) {
                case 'condition': {
                    const { field, operator, value } = config;
                    const actual = systemData[field];
                    let pass = false;
                    switch (operator) {
                        case 'eq': pass = actual == value; break;
                        case 'neq': pass = actual != value; break;
                        case 'gt': pass = Number(actual) > Number(value); break;
                        case 'lt': pass = Number(actual) < Number(value); break;
                        case 'contains': pass = String(actual || '').toLowerCase().includes(String(value).toLowerCase()); break;
                        case 'exists': pass = actual !== undefined && actual !== null && actual !== ''; break;
                    }
                    if (!pass) {
                        this.logger.debug(`Condition failed: ${field} ${operator} ${value} (actual: ${actual})`);
                        return false; // stop workflow
                    }
                    break;
                }

                case 'delay': {
                    const { duration, unit } = config;
                    const multiplier = unit === 'hours' ? 3600000 : unit === 'minutes' ? 60000 : 1000;
                    delayMs += duration * multiplier;
                    break;
                }

                case 'send_template': {
                    if (!toPhone) break;
                    const { templateId, variableMapping } = config;
                    if (!templateId) break;

                    const mappedVars: Record<string, string> = {};
                    if (variableMapping) {
                        for (const [tplVar, sysVar] of Object.entries(variableMapping as Record<string, string>)) {
                            // Twilio rejects empty string variables — use fallback
                            mappedVars[tplVar] = String(systemData[sysVar] || '-');
                        }
                    }

                    await this.outboundQueue.add({
                        companyId,
                        templateId,
                        toPhone,
                        mappedVariables: mappedVars,
                        ruleId: workflow.id,
                        sourceId: guestId || '',
                        guestId,
                    }, {
                        delay: delayMs,
                        attempts: 5,
                        backoff: { type: 'exponential', delay: 10000 },
                        removeOnComplete: { count: 50 },
                    });

                    this.logger.log(`Queued template message (delay: ${delayMs}ms) for ${toPhone}`);
                    delayMs = 0; // reset after sending
                    break;
                }

                case 'send_notification': {
                    const { message, targetRoles } = config;
                    // Use configured roles or default to admin/staff/super_admin
                    // Note: roles in DB use snake_case (super_admin, not superadmin)
                    const roles = Array.isArray(targetRoles) && targetRoles.length > 0
                        ? targetRoles
                        : ['admin', 'staff', 'super_admin'];

                    const targetUsers = await this.prisma.user.findMany({
                        where: {
                            companyId,
                            role: { in: roles },
                        },
                        select: { id: true },
                    });

                    for (const u of targetUsers) {
                        await this.notificationService.create({
                            userId: u.id,
                            title: '🔔 Workflow Bildirimi',
                            message: message || 'Otomasyon bildirimi',
                            type: 'workflow',
                        });
                    }

                    this.logger.log(`[Notification] Sent to ${targetUsers.length} users (roles: ${roles.join(',')}, delay: ${delayMs}ms)`);
                    break;
                }
            }
        }

        return true;
    }

    /**
     * Test/preview a workflow without actually sending messages
     */
    async testWorkflow(id: string, mockData: Record<string, any>) {
        const workflow = await this.prisma.whatsappWorkflow.findUnique({
            where: { id },
            include: { steps: { orderBy: { stepOrder: 'asc' } } },
        });

        if (!workflow) throw new NotFoundException('Workflow not found');

        const results: Array<{ step: number; type: string; result: string }> = [];
        let totalDelayMs = 0;

        for (const step of workflow.steps) {
            let config: any;
            try { config = JSON.parse(step.config); } catch { continue; }

            switch (step.type) {
                case 'condition': {
                    const { field, operator, value } = config;
                    const actual = mockData[field];
                    let pass = false;
                    switch (operator) {
                        case 'eq': pass = actual == value; break;
                        case 'neq': pass = actual != value; break;
                        case 'gt': pass = Number(actual) > Number(value); break;
                        case 'lt': pass = Number(actual) < Number(value); break;
                        case 'contains': pass = String(actual || '').toLowerCase().includes(String(value).toLowerCase()); break;
                        case 'exists': pass = actual !== undefined && actual !== null; break;
                    }
                    results.push({
                        step: step.stepOrder,
                        type: 'condition',
                        result: pass ? `✅ Geçti (${field} ${operator} ${value}, gerçek: ${actual})` : `❌ Başarısız (${field} ${operator} ${value}, gerçek: ${actual})`,
                    });
                    if (!pass) return { workflow: workflow.name, results, stopped: true };
                    break;
                }

                case 'delay': {
                    const { duration, unit } = config;
                    const multiplier = unit === 'hours' ? 3600000 : unit === 'minutes' ? 60000 : 1000;
                    totalDelayMs += duration * multiplier;
                    results.push({
                        step: step.stepOrder,
                        type: 'delay',
                        result: `⏱️ ${duration} ${unit} bekle (toplam: ${Math.round(totalDelayMs / 60000)}dk)`,
                    });
                    break;
                }

                case 'send_template': {
                    const { templateId, variableMapping } = config;

                    let templateName = templateId;
                    try {
                        const tpl = await this.prisma.whatsappTemplate.findUnique({ where: { id: templateId } });
                        if (tpl) templateName = tpl.name;
                    } catch {}

                    const mappedVars: Record<string, string> = {};
                    if (variableMapping) {
                        for (const [tplVar, sysVar] of Object.entries(variableMapping as Record<string, string>)) {
                            mappedVars[tplVar] = String(mockData[sysVar] || `[${sysVar}]`);
                        }
                    }

                    results.push({
                        step: step.stepOrder,
                        type: 'send_template',
                        result: `📤 Şablon: "${templateName}" → Değişkenler: ${JSON.stringify(mappedVars)}`,
                    });
                    break;
                }

                case 'send_notification': {
                    results.push({
                        step: step.stepOrder,
                        type: 'send_notification',
                        result: `🔔 Bildirim: "${config.message}" → Hedef: admin/staff kullanıcılar`,
                    });
                    break;
                }
            }
        }

        return { workflow: workflow.name, results, stopped: false };
    }
}
