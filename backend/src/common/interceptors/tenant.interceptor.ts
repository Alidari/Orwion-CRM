import {
    Injectable,
    NestInterceptor,
    ExecutionContext,
    CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';

@Injectable()
export class TenantInterceptor implements NestInterceptor {
    intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
        const request = context.switchToHttp().getRequest();
        const user = request.user;
        const companyIdFromHeader = request.headers['x-company-id'];

        if (user && user.role === 'super_admin' && companyIdFromHeader) {
            // Only super_admin can switch hotel context
            user.effectiveCompanyId = companyIdFromHeader;
        } else if (user) {
            // All other roles (admin, technician, customer) are locked to their own company
            user.effectiveCompanyId = user.companyId;
        }

        return next.handle();
    }
}
