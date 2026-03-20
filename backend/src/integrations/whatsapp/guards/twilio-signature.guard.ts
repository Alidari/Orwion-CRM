import {
    CanActivate,
    ExecutionContext,
    Injectable,
    Logger,
    UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';
import * as twilio from 'twilio';

/**
 * Validates that incoming requests to Twilio webhook endpoints
 * are genuinely from Twilio, using HMAC-SHA1 signature verification.
 *
 * Twilio signs every request with `X-Twilio-Signature` based on:
 * - Your Auth Token
 * - The full URL of the webhook endpoint
 * - The POST body parameters (sorted alphabetically for urlencoded)
 *
 * Set `SKIP_TWILIO_SIGNATURE=true` in .env to bypass in local/test environments.
 */
@Injectable()
export class TwilioSignatureGuard implements CanActivate {
    private readonly logger = new Logger(TwilioSignatureGuard.name);
    private readonly authToken: string;
    private readonly appUrl: string;
    private readonly skipValidation: boolean;

    constructor(private configService: ConfigService) {
        this.authToken = this.configService.get<string>('TWILIO_AUTH_TOKEN') || '';
        this.appUrl = this.configService.get<string>('APP_URL') || 'http://localhost:8001';
        this.skipValidation = this.configService.get<string>('SKIP_TWILIO_SIGNATURE') === 'true';
    }

    canActivate(context: ExecutionContext): boolean {
        if (this.skipValidation) {
            this.logger.warn('Twilio signature validation is DISABLED (SKIP_TWILIO_SIGNATURE=true)');
            return true;
        }

        if (!this.authToken) {
            this.logger.error('TWILIO_AUTH_TOKEN is not set. Cannot validate Twilio signature.');
            throw new UnauthorizedException('Twilio signature validation misconfigured.');
        }

        const req: Request = context.switchToHttp().getRequest();
        const signature = req.headers['x-twilio-signature'] as string;

        if (!signature) {
            this.logger.warn('Missing X-Twilio-Signature header on webhook request.');
            throw new UnauthorizedException('Missing Twilio signature.');
        }

        // Reconstruct the full URL Twilio used to sign the request
        const url = this.buildWebhookUrl(req);

        // req.body is already parsed as urlencoded via express middleware
        const params = req.body || {};

        // ── DEBUG: imza uyuşmazlığını tespit etmek için ───────────────────
        this.logger.debug(`[Signature Debug] URL used for validation : ${url}`);
        this.logger.debug(`[Signature Debug] X-Twilio-Signature      : ${signature}`);
        this.logger.debug(`[Signature Debug] Body params              : ${JSON.stringify(params)}`);
        this.logger.debug(`[Signature Debug] host header              : ${req.headers['host']}`);
        this.logger.debug(`[Signature Debug] x-forwarded-proto       : ${req.headers['x-forwarded-proto']}`);
        this.logger.debug(`[Signature Debug] x-forwarded-host        : ${req.headers['x-forwarded-host']}`);
        this.logger.debug(`[Signature Debug] originalUrl             : ${req.originalUrl}`);
        // ─────────────────────────────────────────────────────────────────

        const isValid = twilio.validateRequest(this.authToken, signature, url, params);

        if (!isValid) {
            this.logger.warn(`Invalid Twilio signature for URL: ${url}`);
            // Alternatif URL denemeleri — trailing slash veya port farkı olabilir
            const urlWithSlash = url.endsWith('/') ? url : url + '/';
            const isValidWithSlash = twilio.validateRequest(this.authToken, signature, urlWithSlash, params);
            this.logger.warn(`[Signature Debug] With trailing slash valid: ${isValidWithSlash} (${urlWithSlash})`);
            throw new UnauthorizedException('Invalid Twilio signature.');
        }

        this.logger.log(`Twilio signature validated for: ${url}`);
        return true;
    }

    private buildWebhookUrl(req: Request): string {
        // Use the configured APP_URL as the base (must match exactly what Twilio sends to)
        const path = req.originalUrl || req.url;
        // Remove query string — Twilio signs only the base URL for POST
        const basePath = path.split('?')[0];
        return `${this.appUrl}/api${basePath.replace('/api', '')}`;
    }
}
