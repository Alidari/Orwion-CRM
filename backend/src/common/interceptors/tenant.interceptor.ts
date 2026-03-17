import {
    Injectable,
    NestInterceptor,
    ExecutionContext,
    CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { ClsService } from 'nestjs-cls';

@Injectable()
export class TenantInterceptor implements NestInterceptor {
    constructor(private readonly cls: ClsService) { }

    intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
        const request = context.switchToHttp().getRequest();
        const user = request.user;
        const companyIdFromHeader = request.headers['x-company-id'];

        if (user && user.role === 'super_admin') {
            user.effectiveCompanyId = companyIdFromHeader || null;
        } else if (user) {
            user.effectiveCompanyId = user.companyId;
        }

        // Write user context to CLS for audit logging
        if (user) {
            this.cls.set('userId', user.id || null);
            this.cls.set('userName', user.name || null);
            this.cls.set('companyId', user.companyId || null);
        }

        return next.handle();
    }
}
