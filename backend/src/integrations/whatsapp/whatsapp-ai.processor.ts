import { Process, Processor, InjectQueue } from '@nestjs/bull';
import type { Job, Queue } from 'bull';
import { Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { WhatsappService } from './whatsapp.service';
import { ConfigService } from '@nestjs/config';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { NotificationService } from '../../notification/notification.service';

// ─── Keyword fallback: sadece kategori ve öncelik tespiti ─────────────────────
const KEYWORD_DEPARTMENT_MAP: { keywords: string[]; department: string; priority: string }[] = [
    {
        keywords: ['klima', 'arıza', 'ariza', 'bozuk', 'çalışmıyor', 'calismiyor', 'elektrik', 'tesisat', 'su', 'sıcak', 'soğuk', 'kapı', 'kilit', 'fridge', 'broken', 'not working', 'doesnt work', 'heating', 'cooling', 'ac'],
        department: 'Teknik Servis',
        priority: 'high',
    },
    {
        keywords: ['temizlik', 'temizle', 'havlu', 'çarşaf', 'banyosu', 'oda temizliği', 'housekeeping', 'yatak', 'clean', 'towel', 'sheet'],
        department: 'Housekeeping',
        priority: 'medium',
    },
    {
        keywords: ['yemek', 'menü', 'restoran', 'kahvaltı', 'akşam yemeği', 'oda servisi', 'sipariş', 'içecek', 'food', 'menu', 'restaurant', 'breakfast', 'dinner', 'order', 'drink'],
        department: 'F&B',
        priority: 'medium',
    },
    {
        keywords: ['rezervasyon', 'iptal', 'uzatma', 'check-in', 'check-out', 'çıkış', 'giriş', 'reservation', 'cancel', 'extend', 'checkout'],
        department: 'Rezervasyon',
        priority: 'medium',
    },
    {
        keywords: ['şikayet', 'rahatsız', 'kötü', 'berbat', 'kabul etmiyorum', 'memnun değilim', 'complaint', 'terrible', 'awful', 'unacceptable'],
        department: 'Şikayet',
        priority: 'high',
    },
];

const GREETING_KEYWORDS = ['merhaba', 'günaydın', 'iyi akşam', 'iyi günler', 'selam', 'hello', 'hi', 'hey', 'good morning', 'good evening', 'guten tag', 'guten morgen', 'привет', 'добрый'];
const REQUEST_TRIGGER_KEYWORDS = ['yardım', 'lazım', 'istiyorum', 'sorun', 'problem', 'arıza', 'talep', 'lütfen', 'help', 'please', 'need', 'request', 'issue', 'fix', 'working'];

export interface WhatsappAiJobData {
    messageId: string;
    content: string;
    guestId: string;
    guestName: string;
    roomNumber: string;
    companyId: string;
}

interface GeminiAnalysis {
    intent: 'guestRequest' | 'info' | 'greeting' | 'farewell' | 'complaint' | 'other';
    category: string;
    priority: 'high' | 'medium' | 'low';
    summary: string;
    shouldAutoReply: boolean;
    suggestedReply: string;
    detectedLanguage: string;
    confirmationReply: string;
}

@Processor('whatsapp-ai')
export class WhatsappAiProcessor {
    private readonly logger = new Logger(WhatsappAiProcessor.name);
    private genAI: GoogleGenerativeAI | null = null;

    constructor(
        private prisma: PrismaService,
        private whatsappService: WhatsappService,
        private configService: ConfigService,
        private notificationService: NotificationService,
    ) {
        const apiKey = this.configService.get<string>('GEMINI_API_KEY');
        if (apiKey) {
            this.genAI = new GoogleGenerativeAI(apiKey);
        } else {
            this.logger.warn('GEMINI_API_KEY not found. AI analysis will use keyword fallback.');
        }
    }

    @Process('process-inbound')
    async handleInboundMessage(job: Job<WhatsappAiJobData>) {
        const { messageId, content, guestId, guestName, roomNumber, companyId } = job.data;
        this.logger.log(`[AI Processor] Processing inbound message ${messageId} from guest ${guestName} (Room ${roomNumber})`);

        // Check if AI is enabled for this conversation
        const conversation = await this.prisma.whatsappConversation.findFirst({
            where: { companyId, guestId },
            select: { aiEnabled: true },
        });

        if (conversation && !conversation.aiEnabled) {
            this.logger.log(`[AI Processor] AI disabled for guest ${guestName} — skipping analysis`);
            return { success: true, skipped: true, reason: 'ai_disabled' };
        }

        let analysis: GeminiAnalysis | null = null;

        // 1. Try Gemini full analysis (intent + category + reply in guest's language)
        if (this.genAI) {
            analysis = await this.analyzeWithGemini(content, guestName, roomNumber);
        }

        // 2. Fallback to keyword analysis if Gemini fails
        if (!analysis) {
            this.logger.warn(`[AI Processor] Gemini unavailable. Falling back to keyword analysis for message ${messageId}`);
            analysis = this.analyzeWithKeywords(content);
        }

        this.logger.log(`[AI Processor] Analysis: intent=${analysis.intent}, category=${analysis.category}, priority=${analysis.priority}, lang=${analysis.detectedLanguage}`);

        // 3. Create GuestRequest if needed
        if (analysis.intent === 'guestRequest' || analysis.intent === 'complaint') {
            await this.createGuestRequest(companyId, guestId, guestName, roomNumber, content, analysis);
        }

        // 4. Auto-reply for greetings (Gemini already generated the reply in guest's language)
        if (analysis.intent === 'greeting' && analysis.shouldAutoReply && analysis.suggestedReply) {
            await this.sendAutoReply(guestId, companyId, analysis.suggestedReply);
        }

        return { success: true, analysis };
    }

    /**
     * Full Gemini analysis — determines intent, category, priority
     * AND generates confirmationReply in the guest's own language.
     */
    private async analyzeWithGemini(content: string, guestName: string, roomNumber: string): Promise<GeminiAnalysis | null> {
        try {
            const model = this.genAI!.getGenerativeModel({ model: 'gemini-2.0-flash' });

            const prompt = `Sen bir otel müşteri hizmetleri asistanısın. Misafirden gelen WhatsApp mesajını analiz et.
Yanıtın SADECE aşağıdaki JSON formatında olmalıdır, başka hiçbir şey yazma:

{
  "intent": "guestRequest | info | greeting | farewell | complaint | other",
  "category": "Teknik Servis | Housekeeping | F&B | Bilgi | Şikayet | Rezervasyon | Genel",
  "priority": "high | medium | low",
  "summary": "Talebin kısa Türkçe özeti (max 100 karakter)",
  "shouldAutoReply": true | false,
  "suggestedReply": "Greeting ise misafirin dilinde kısa karşılama (max 150 karakter), değilse boş string",
  "detectedLanguage": "Mesajın yazıldığı dil (Turkish, English, German, Russian, Arabic, vs.)",
  "confirmationReply": "Talep alındı onay mesajı — MUTLAKA MİSAFİRİN MESAJINDAKİ DİLDE, kısa ve samimi (max 200 karakter). Misafirin adını kullan. Örn TR: Sayın Ali, talebiniz alınmıştır. EN: Dear Ali, your request has been received."
}

Kurallar:
- intent guestRequest veya complaint ise confirmationReply ZORUNLU — misafirin mesaj dilinde yaz
- shouldAutoReply SADECE greeting için true olabilir
- detectedLanguage: mesajın dilini otomatik algıla, asla tahmin etme
- confirmationReply ve suggestedReply MUTLAKA misafirin yazdığı dilde olmalı

Misafir: ${guestName} | Oda: ${roomNumber}
Mesaj: "${content}"`;

            const result = await model.generateContent(prompt);
            const responseText = result.response.text().trim();

            const jsonMatch = responseText.match(/\{[\s\S]*\}/);
            if (!jsonMatch) throw new Error('No JSON found in Gemini response');

            const parsed = JSON.parse(jsonMatch[0]) as GeminiAnalysis;
            if (!parsed.intent || !parsed.category || !parsed.priority) {
                throw new Error('Invalid Gemini response structure');
            }

            return parsed;
        } catch (error) {
            this.logger.error(`[AI Processor] Gemini analysis failed: ${error.message}`);
            return null;
        }
    }

    /**
     * Keyword-based fallback — only determines intent/category/priority.
     * confirmationReply is left empty; createGuestRequest will call
     * generateReplyWithGemini() to produce a language-aware reply.
     */
    private analyzeWithKeywords(content: string): GeminiAnalysis {
        const lower = content.toLowerCase();

        if (GREETING_KEYWORDS.some(kw => lower.includes(kw))) {
            return {
                intent: 'greeting', category: 'Genel', priority: 'low',
                summary: 'Misafir selamlama mesajı gönderdi',
                shouldAutoReply: true,
                suggestedReply: 'Merhaba! 😊 Size nasıl yardımcı olabiliriz?',
                detectedLanguage: 'unknown',
                confirmationReply: '',
            };
        }

        for (const mapping of KEYWORD_DEPARTMENT_MAP) {
            if (mapping.keywords.some(kw => lower.includes(kw))) {
                return {
                    intent: 'guestRequest', category: mapping.department,
                    priority: mapping.priority as 'high' | 'medium' | 'low',
                    summary: `${mapping.department} talebi: ${content.substring(0, 80)}`,
                    shouldAutoReply: false, suggestedReply: '',
                    detectedLanguage: 'unknown', confirmationReply: '',
                };
            }
        }

        if (REQUEST_TRIGGER_KEYWORDS.some(kw => lower.includes(kw))) {
            return {
                intent: 'guestRequest', category: 'Genel', priority: 'medium',
                summary: `Genel talep: ${content.substring(0, 80)}`,
                shouldAutoReply: false, suggestedReply: '',
                detectedLanguage: 'unknown', confirmationReply: '',
            };
        }

        return {
            intent: 'other', category: 'Genel', priority: 'low',
            summary: `Misafir mesajı: ${content.substring(0, 80)}`,
            shouldAutoReply: false, suggestedReply: '',
            detectedLanguage: 'unknown', confirmationReply: '',
        };
    }

    /**
     * When keyword fallback is used (confirmationReply is empty),
     * ask Gemini to generate just the reply in the guest's language.
     * Much simpler prompt, much faster.
     */
    private async generateReplyWithGemini(originalMessage: string, guestName: string): Promise<string | null> {
        if (!this.genAI) return null;
        try {
            const model = this.genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
            const prompt = `You are a hotel concierge assistant. A guest sent the following message. 
Reply ONLY with a short, warm confirmation that their request was received — in the SAME LANGUAGE as their message.
Use their name. Max 200 characters. No JSON, just plain text.

Guest name: ${guestName}
Guest message: "${originalMessage}"`;

            const result = await model.generateContent(prompt);
            return result.response.text().trim();
        } catch (e) {
            this.logger.warn(`[AI Processor] generateReply fallback failed: ${e.message}`);
            return null;
        }
    }

    /**
     * Creates a GuestRequest and sends AI-generated confirmation to the guest.
     */
    private async createGuestRequest(
        companyId: string,
        guestId: string,
        guestName: string,
        roomNumber: string,
        originalMessage: string,
        analysis: GeminiAnalysis,
    ) {
        try {
            // Dedup: skip if same guest created a request within 5 minutes
            const recentRequest = await this.prisma.guestRequest.findFirst({
                where: {
                    companyId, guestName, roomNumber,
                    source: 'whatsapp',
                    createdAt: { gte: new Date(Date.now() - 5 * 60 * 1000) },
                },
                orderBy: { createdAt: 'desc' },
            });

            if (recentRequest) {
                this.logger.log(`[AI Processor] Skipping duplicate GuestRequest for ${guestName} (recent: ${recentRequest.id})`);
                return;
            }

            const guest = await this.prisma.guest.findUnique({
                where: { id: guestId },
                select: { phone: true },
            });

            const guestRequest = await this.prisma.guestRequest.create({
                data: {
                    guestName, roomNumber,
                    guestPhone: guest?.phone || null,
                    originalMessage,
                    department: analysis.category,
                    priority: analysis.priority,
                    status: 'pending',
                    source: 'whatsapp',
                    aiSummary: analysis.summary || null,
                    companyId,
                },
            });

            this.logger.log(`[AI Processor] Created GuestRequest ${guestRequest.id} — dept: ${analysis.category}`);

            // Notify staff
            const staffUsers = await this.prisma.user.findMany({
                where: { companyId, role: { in: ['admin', 'manager', 'superadmin', 'super_admin', 'hotel_manager'] } },
                select: { id: true },
            });

            const priorityLabel = analysis.priority === 'high' ? '🔴 Yüksek'
                : analysis.priority === 'medium' ? '🟡 Orta' : '🟢 Düşük';

            await Promise.all(
                staffUsers.map(u =>
                    this.notificationService.create({
                        userId: u.id,
                        title: `📱 WhatsApp Misafir Talebi — ${analysis.category}`,
                        message: `${guestName} (Oda ${roomNumber || '?'}): "${originalMessage.substring(0, 100)}${originalMessage.length > 100 ? '...' : ''}" | Öncelik: ${priorityLabel}`,
                        type: 'guest_request',
                    })
                )
            );

            this.logger.log(`[AI Processor] Notified ${staffUsers.length} staff`);

            // ── Misafire onay mesajı + tracking linki ─────────────────────
            if (guest?.phone) {
                try {
                    // If Gemini did full analysis → use its confirmationReply (already in guest's language)
                    // If keyword fallback → ask Gemini to generate just the reply
                    let replyText = analysis.confirmationReply;
                    if (!replyText) {
                        replyText = await this.generateReplyWithGemini(originalMessage, guestName) || '';
                    }

                    if (replyText) {
                        const frontendUrl = this.configService.get('FRONTEND_URL') || 'http://localhost:3000';
                        const trackingUrl = `${frontendUrl}/track/${guestRequest.trackingToken}`;
                        const fullMessage = `${replyText}\n\n📋 ${trackingUrl}`;

                        await this.whatsappService.sendMessage(guest.phone, fullMessage, companyId, guestId);
                        this.logger.log(`[AI Processor] Confirmation sent to ${guestName} (lang: ${analysis.detectedLanguage})`);
                    }
                } catch (replyError) {
                    this.logger.warn(`[AI Processor] Failed to send confirmation: ${replyError.message}`);
                }
            }
        } catch (error) {
            this.logger.error(`[AI Processor] Failed to create GuestRequest: ${error.message}`, error.stack);
        }
    }

    /**
     * Sends an automated reply to the guest (used for greetings).
     */
    private async sendAutoReply(guestId: string, companyId: string, message: string) {
        try {
            const guest = await this.prisma.guest.findUnique({
                where: { id: guestId },
                select: { phone: true },
            });

            if (!guest?.phone) {
                this.logger.warn(`[AI Processor] Cannot send auto-reply: no phone for guest ${guestId}`);
                return;
            }

            await this.whatsappService.sendMessage(guest.phone, message, companyId, guestId);
            this.logger.log(`[AI Processor] Auto-reply sent to guest ${guestId}`);
        } catch (error) {
            this.logger.error(`[AI Processor] Failed to send auto-reply: ${error.message}`);
        }
    }
}
