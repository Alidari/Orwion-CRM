import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { ClsService } from 'nestjs-cls';

// Maps Prisma model name → human-readable Turkish name
const ENTITY_LABELS: Record<string, string> = {
    guest: 'Misafir',
    guestReservation: 'Misafir Rezervasyonu',
    guestRequest: 'Misafir İsteği',
    ticket: 'Servis Talebi',
    reservation: 'Rezervasyon',
    proposal: 'Teklif',
    user: 'Kullanıcı',
    company: 'Şirket',
    asset: 'Varlık',
    serviceForm: 'Servis Formu',
    inventoryItem: 'Envanter Kalemi',
    survey: 'Anket',
    surveyQuestion: 'Anket Sorusu',
    barStock: 'Bar Stoku',
    bar: 'Bar',
    menuItem: 'Menü Öğesi',
    review: 'Yorum',
    whatsappTemplate: 'WhatsApp Şablonu',
    whatsappRule: 'WhatsApp Kuralı',
    whatsappWorkflow: 'WhatsApp Akışı',
    whatsappWorkflowStep: 'WhatsApp Akış Adımı',
    notification: 'Bildirim',
    department: 'Departman',
};

const ACTION_LABELS: Record<string, string> = {
    create: 'oluşturuldu',
    update: 'güncellendi',
    delete: 'silindi',
};

// Models to skip audit logging (too noisy / internal)
const SKIP_MODELS = new Set([
    'auditLog', 'whatsappMessage', 'whatsappConversation',
    'surveyResponse', 'notification',
]);

function getDescription(action: string, model: string, data: any): string {
    const entityLabel = ENTITY_LABELS[model] || model;
    const actionLabel = ACTION_LABELS[action] || action;

    // Try to get a meaningful name from the record
    let name = data?.name || data?.guestName || data?.title || data?.deviceName || '';

    // Specific logic for BarStock
    if (model === 'barStock') {
        const date = data?.date || '';
        let itemNames = '';
        try {
            const items = typeof data?.items === 'string' ? JSON.parse(data.items) : data?.items;
            if (Array.isArray(items) && items.length > 0) {
                itemNames = items.slice(0, 3).map((i: any) => i.productName || i.product_name).filter(Boolean).join(', ');
                if (items.length > 3) itemNames += '...';
            }
        } catch (e) { }

        const productsInfo = itemNames ? ` (${itemNames})` : '';
        return `"${date}" tarihli${productsInfo} ${entityLabel} ${actionLabel}`;
    }

    // Default identifier logic
    const identifier = name || data?.id || '';
    return identifier ? `"${identifier}" adlı ${entityLabel} ${actionLabel}` : `${entityLabel} ${actionLabel}`;
}

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
    private readonly logger = new Logger(PrismaService.name);
    private cls?: ClsService;

    setCls(cls: ClsService) {
        this.cls = cls;
        this.setupAuditExtension();
    }

    private setupAuditExtension() {
        const self = this;

        // Use query middleware for audit logging
        this.$use(async (params, next) => {
            const model = params.model ? params.model.charAt(0).toLowerCase() + params.model.slice(1) : '';
            const action = params.action;

            // Skip audit for certain models or non-mutating actions
            if (
                SKIP_MODELS.has(model) ||
                !['create', 'update', 'delete', 'updateMany', 'deleteMany', 'upsert'].includes(action)
            ) {
                return next(params);
            }

            // Capture old data for update/delete
            let oldData: any = null;
            if ((action === 'update' || action === 'delete') && params.args?.where?.id) {
                try {
                    oldData = await (this as any)[model].findUnique({ where: params.args.where });
                } catch { /* not critical */ }
            }

            const result = await next(params);

            // Write audit log asynchronously (non-blocking)
            setImmediate(async () => {
                try {
                    const userId = self.cls?.get('userId') || null;
                    const userName = self.cls?.get('userName') || null;
                    const companyId = self.cls?.get('companyId') || result?.companyId || oldData?.companyId || null;

                    const newData = ['create', 'update', 'upsert'].includes(action) ? result : null;
                    const entityId = result?.id || oldData?.id || null;

                    const simpleAction = action.replace('Many', '').replace('upsert', 'update');
                    const description = getDescription(simpleAction, model, newData || oldData || {});

                    await (self as any).auditLog.create({
                        data: {
                            action: simpleAction.toUpperCase(),
                            entity: params.model || model,
                            entityId,
                            description,
                            oldData: oldData ? JSON.stringify(oldData) : null,
                            newData: newData ? JSON.stringify(newData) : null,
                            userId,
                            userName,
                            companyId,
                        }
                    });
                } catch (err) {
                    self.logger.warn(`Audit log write failed: ${err.message}`);
                }
            });

            return result;
        });
    }

    async onModuleInit() {
        await this.$connect();
    }

    async onModuleDestroy() {
        await this.$disconnect();
    }
}
