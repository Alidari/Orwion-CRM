import {
    ExceptionFilter,
    Catch,
    ArgumentsHost,
    HttpException,
    HttpStatus,
    Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Request, Response } from 'express';
import * as Sentry from '@sentry/nestjs';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
    private readonly logger = new Logger(HttpExceptionFilter.name);

    catch(exception: any, host: ArgumentsHost) {
        const ctx = host.switchToHttp();
        const response = ctx.getResponse<Response>();
        const request = ctx.getRequest<Request>();

        let status = HttpStatus.INTERNAL_SERVER_ERROR;
        let message: string | string[] = 'Internal server error';
        let detail: string = '';

        if (exception instanceof HttpException) {
            status = exception.getStatus();
            const res: any = exception.getResponse();
            message = typeof res === 'object' ? res.message || res : res;
        } else if (exception instanceof Prisma.PrismaClientKnownRequestError) {
            // Prisma error handling
            switch (exception.code) {
                case 'P2002': {
                    status = HttpStatus.CONFLICT;
                    const target = (exception.meta?.target as string[]) || [];
                    message = 'Bu kayıt zaten mevcut.';
                    detail = `${target.join(', ')} alanı benzersiz olmalıdır.`;
                    break;
                }
                case 'P2025': {
                    status = HttpStatus.NOT_FOUND;
                    message = 'Kayıt bulunamadı.';
                    detail = exception.message;
                    break;
                }
                case 'P2003': {
                    status = HttpStatus.BAD_REQUEST;
                    message = 'İlişkili kayıt hatası.';
                    detail = 'Geçersiz bir referans verilmiş olabilir.';
                    break;
                }
                default:
                    status = HttpStatus.INTERNAL_SERVER_ERROR;
                    message = 'Veritabanı hatası oluştu.';
                    detail = exception.message;
            }
        } else if (exception instanceof Error) {
            message = exception.message;
        }

        // Log the error
        if (status >= 500) {
            this.logger.error(
                `${request.method} ${request.url} ${status} - ${message}`,
                exception.stack,
            );

            // ─── Sentry: 5XX hatalarını raporla ───
            Sentry.withScope((scope) => {
                scope.setTag('status_code', status.toString());
                scope.setExtra('url', request.url);
                scope.setExtra('method', request.method);
                scope.setExtra('body', request.body);
                const user = (request as any).user;
                if (user) {
                    scope.setUser({ id: user.sub, email: user.email, username: user.name });
                    scope.setTag('companyId', user.companyId);
                }
                Sentry.captureException(exception);
            });
        } else {
            this.logger.warn(
                `${request.method} ${request.url} ${status} - ${message}`,
            );

            // ─── Sentry: Twilio webhook 401'leri yapılandırma sorununa işaret eder ───
            const isTwilioWebhook = request.url?.includes('/integrations/whatsapp/webhooks');
            if (status === 401 && isTwilioWebhook) {
                Sentry.withScope((scope) => {
                    scope.setTag('type', 'twilio_webhook_auth_failure');
                    scope.setTag('status_code', '401');
                    scope.setExtra('url', request.url);
                    scope.setExtra('hint', 'Check APP_URL env var — must match the URL Twilio sends callbacks to');
                    scope.setLevel('warning');
                    Sentry.captureException(exception);
                });
            }
        }

        response.status(status).json({
            statusCode: status,
            timestamp: new Date().toISOString(),
            path: request.url,
            message: message,
            detail: detail || (typeof message === 'string' ? message : message[0]),
        });
    }
}
