import { Process, Processor, InjectQueue } from '@nestjs/bull';
import type { Job, Queue } from 'bull';
import { Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { WhatsappService } from './whatsapp.service';
import { ConfigService } from '@nestjs/config';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { NotificationService } from '../../notification/notification.service';

// Keyword fallback for when Gemini is unavailable
const KEYWORD_DEPARTMENT_MAP: { keywords: string[]; department: string; priority: string }[] = [
    {
        keywords: ['klima', 'arıza', 'ariza', 'bozuk', 'çalışmıyor', 'calismiyor', 'elektrik', 'tesisat', 'su', 'sıcak', 'soğuk', 'kapı', 'kilit'],
        department: 'Teknik Servis',
        priority: 'high',
    },
    {
        keywords: ['temizlik', 'temizle', 'havlu', 'çarşaf', 'banyosu', 'oda temizliği', 'housekeeping', 'yatak'],
        department: 'Housekeeping',
        priority: 'medium',
    },
    {
        keywords: ['yemek', 'menü', 'restoran', 'kahvaltı', 'akşam yemeği', 'oda servisi', 'sipariş', 'içecek'],
        department: 'F&B',
        priority: 'medium',
    },
    {
        keywords: ['rezervasyon', 'iptal', 'uzatma', 'check-in', 'check-out', 'çıkış', 'giriş'],
        department: 'Rezervasyon',
        priority: 'medium',
    },
    {
        keywords: ['şikayet', 'sorun', 'problem', 'rahatsız', 'kötü', 'berbat', 'kabul etmiyorum', 'memnun değilim'],
        department: 'Şikayet',
        priority: 'high',
    },
];

const GREETING_KEYWORDS = ['merhaba', 'günaydın', 'iyi akşam', 'iyi günler', 'selam', 'hello', 'hi', 'hey', 'good morning', 'good evening'];
const REQUEST_TRIGGER_KEYWORDS = ['yardım', 'yardim', 'lazım', 'lazim', 'istiyorum', 'bozuk', 'sorun', 'problem', 'arıza', 'talep', 'rica', 'lütfen', 'lutfen', 'help', 'please', 'need', 'request'];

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

        // 1. Try Gemini AI analysis
        if (this.genAI) {
            analysis = await this.analyzeWithGemini(content, guestName, roomNumber);
        }

        // 2. Fallback to keyword analysis if Gemini fails
        if (!analysis) {
            this.logger.warn(`[AI Processor] Gemini unavailable. Falling back to keyword analysis for message ${messageId}`);
            analysis = this.analyzeWithKeywords(content);
        }

        this.logger.log(`[AI Processor] Analysis result: intent=${analysis.intent}, category=${analysis.category}, priority=${analysis.priority}`);

        // 3. Create GuestRequest if needed
        if (analysis.intent === 'guestRequest' || analysis.intent === 'complaint') {
            await this.createGuestRequest(companyId, guestId, guestName, roomNumber, content, analysis);
        }

        // 4. Auto-reply for greetings
        if (analysis.intent === 'greeting' && analysis.shouldAutoReply && analysis.suggestedReply) {
            await this.sendAutoReply(guestId, companyId, analysis.suggestedReply);
        }

        return { success: true, analysis };
    }

    /**
     * Analyze message with Gemini AI — returns structured JSON analysis.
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
  "suggestedReply": "Misafire gönderilebilecek kısa ve kibarca cevap, MİSAFİRİN DİLİNDE (max 200 karakter)",
  "detectedLanguage": "Mesajın yazıldığı dil (Turkish, English, German, Russian, Arabic, vs.)",
  "confirmationReply": "Talep alındı onay mesajı — MİSAFİRİN DİLİNDE, kısa ve samimi (max 250 karakter). Örn TR: Sayın X, talebiniz alınmıştır. Ekibimiz en kısa sürede ilgilenecektir. EN: Dear X, your request has been received. Our team will assist you shortly."
}

Kurallar:
- "arıza, bozuk, çalışmıyor, soğuk, sıcak, kırık" → intent: guestRequest, category: Teknik Servis, priority: high
- "temizlik, havlu, çarşaf, housekeeping" → intent: guestRequest, category: Housekeeping, priority: medium  
- "yemek, menü, oda servisi, restoran" → intent: guestRequest, category: F&B, priority: medium
- "şikayet, kötü, berbat, memnun değil" → intent: complaint, category: Şikayet, priority: high
- "rezervasyon, check-in, check-out, uzatma" → intent: guestRequest, category: Rezervasyon, priority: medium
- "merhaba, günaydın, selam, iyi akşamlar" → intent: greeting, shouldAutoReply: true, priority: low
- "teşekkür, görüşürüz, güle güle" → intent: farewell, shouldAutoReply: false, priority: low
- Acil durumlar (yangın, sağlık, tıbbi) → priority: high, shouldAutoReply: false
- shouldAutoReply sadece greeting için true olabilir
- detectedLanguage: mesajın dilini otomatik algıla
- confirmationReply: intent guestRequest veya complaint ise, misafirin DİLİNDE kibarca "talebiniz alınmıştır" mesajı üret. Misafirin adını kullan.
- suggestedReply ve confirmationReply mutlaka misafirin mesajını yazdığı dilde olmalıdır!

Misafir bilgileri:
- Adı: ${guestName}
- Oda: ${roomNumber}

Mesaj: "${content}"`;

            const result = await model.generateContent(prompt);
            const responseText = result.response.text().trim();

            // Extract JSON from response (sometimes Gemini wraps in markdown code blocks)
            const jsonMatch = responseText.match(/\{[\s\S]*\}/);
            if (!jsonMatch) {
                throw new Error('No JSON found in Gemini response');
            }

            const parsed = JSON.parse(jsonMatch[0]) as GeminiAnalysis;

            // Validate required fields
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
     * Keyword-based fallback analysis when Gemini is unavailable.
     */
    private analyzeWithKeywords(content: string): GeminiAnalysis {
        const lower = content.toLowerCase();

        // Check greeting
        if (GREETING_KEYWORDS.some(kw => lower.includes(kw))) {
            return {
                intent: 'greeting',
                category: 'Genel',
                priority: 'low',
                summary: 'Misafir selamlama mesajı gönderdi',
                shouldAutoReply: true,
                suggestedReply: 'Merhaba! 😊 Size nasıl yardımcı olabiliriz?',
                detectedLanguage: 'Turkish',
                confirmationReply: '',
            };
        }

        // Check for specific department keywords
        for (const mapping of KEYWORD_DEPARTMENT_MAP) {
            if (mapping.keywords.some(kw => lower.includes(kw))) {
                return {
                    intent: 'guestRequest',
                    category: mapping.department,
                    priority: mapping.priority as 'high' | 'medium' | 'low',
                    summary: `${mapping.department} talebi: ${content.substring(0, 80)}`,
                    shouldAutoReply: false,
                    suggestedReply: '',
                    detectedLanguage: 'Turkish',
                    confirmationReply: `Sayın misafirimiz, talebiniz alınmıştır. ${mapping.department} ekibimiz en kısa sürede size yardımcı olacaktır. 🙏`,
                };
            }
        }

        // Generic request trigger keywords
        if (REQUEST_TRIGGER_KEYWORDS.some(kw => lower.includes(kw))) {
            return {
                intent: 'guestRequest',
                category: 'Genel',
                priority: 'medium',
                summary: `Genel talep: ${content.substring(0, 80)}`,
                shouldAutoReply: false,
                suggestedReply: '',
                detectedLanguage: 'Turkish',
                confirmationReply: 'Sayın misafirimiz, talebiniz alınmıştır. Ekibimiz en kısa sürede ilgilenecektir. 🙏',
            };
        }

        // Default: informational / other
        return {
            intent: 'other',
            category: 'Genel',
            priority: 'low',
            summary: `Misafir mesajı: ${content.substring(0, 80)}`,
            shouldAutoReply: false,
            suggestedReply: '',
            detectedLanguage: 'Turkish',
            confirmationReply: '',
        };
    }

    /**
     * Creates a GuestRequest with AI-determined department and priority.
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
            // Check if a recent GuestRequest for same guest was already created (dedup within 5 minutes)
            const recentRequest = await this.prisma.guestRequest.findFirst({
                where: {
                    companyId,
                    guestName,
                    roomNumber,
                    source: 'whatsapp',
                    createdAt: { gte: new Date(Date.now() - 5 * 60 * 1000) },
                },
                orderBy: { createdAt: 'desc' },
            });

            if (recentRequest) {
                this.logger.log(`[AI Processor] Skipping duplicate GuestRequest for guest ${guestName} (recent: ${recentRequest.id})`);
                return;
            }

            // Fetch guest phone for the request record
            const guest = await this.prisma.guest.findUnique({
                where: { id: guestId },
                select: { phone: true },
            });

            const guestRequest = await this.prisma.guestRequest.create({
                data: {
                    guestName,
                    roomNumber,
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

            this.logger.log(`[AI Processor] Created GuestRequest ${guestRequest.id} — dept: ${analysis.category}, priority: ${analysis.priority}`);

            // ── Şirketin admin/manager kullanıcılarına bildirim gönder ──────
            const staffUsers = await this.prisma.user.findMany({
                where: {
                    companyId,
                    role: { in: ['admin', 'manager', 'superadmin', 'super_admin', 'hotel_manager'] },
                },
                select: { id: true },
            });

            const priorityLabel = analysis.priority === 'high' ? '🔴 Yüksek' :
                analysis.priority === 'medium' ? '🟡 Orta' : '🟢 Düşük';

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

            this.logger.log(`[AI Processor] Sent notifications to ${staffUsers.length} staff user(s)`);

            // ── Misafire WhatsApp onay mesajı gönder (AI'ın dilinde) + tracking link ─────
            if (analysis.confirmationReply && guest?.phone) {
                try {
                    const frontendUrl = this.configService.get('FRONTEND_URL') || 'http://localhost:3000';
                    const trackingUrl = `${frontendUrl}/track/${guestRequest.trackingToken}`;
                    const messageWithLink = `${analysis.confirmationReply}\n\n📋 Talebinizi takip edin: ${trackingUrl}`;

                    await this.whatsappService.sendMessage(
                        guest.phone,
                        messageWithLink,
                        companyId,
                        guestId,
                    );
                    this.logger.log(`[AI Processor] Sent confirmation reply to guest ${guestName} in ${analysis.detectedLanguage || 'unknown'} language`);
                } catch (replyError) {
                    this.logger.warn(`[AI Processor] Failed to send confirmation reply: ${replyError.message}`);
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
