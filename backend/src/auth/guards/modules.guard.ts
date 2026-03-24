import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { MODULES_KEY } from '../decorators/modules.decorator';

// Rol bazlı varsayılan modüller
const ROLE_DEFAULT_MODULES: Record<string, string[]> = {
    super_admin: [], // super_admin guard'ı bypass eder
    admin: [
        'dashboard', 'it-consulting', 'crm', 'guest-services',
        'bar-stock', 'guestrelation', 'settings',
    ],
    technician: ['dashboard', 'it-consulting', 'guest-services'],
    customer: ['dashboard', 'it-consulting'],
};

@Injectable()
export class ModulesGuard implements CanActivate {
    constructor(private reflector: Reflector) {}

    canActivate(context: ExecutionContext): boolean {
        const requiredModules = this.reflector.getAllAndOverride<string[]>(MODULES_KEY, [
            context.getHandler(),
            context.getClass(),
        ]);

        // @Modules() yoksa → herkes erişebilir
        if (!requiredModules || requiredModules.length === 0) {
            return true;
        }

        const { user } = context.switchToHttp().getRequest();
        if (!user) return false;

        // super_admin her yere erişir
        if (user.role === 'super_admin') return true;

        // guest kullanıcılar modül kontrolüne tabi değil
        if (user.role === 'guest') return true;

        // Kullanıcının izin listesini belirle: user override > rol varsayılanı
        let userModules: string[];

        if (user.allowedModules) {
            // Kullanıcıya özel override varsa onu kullan
            try {
                userModules = typeof user.allowedModules === 'string'
                    ? JSON.parse(user.allowedModules)
                    : user.allowedModules;
            } catch {
                userModules = ROLE_DEFAULT_MODULES[user.role] || [];
            }
        } else {
            // Override yoksa rol varsayılanı
            userModules = ROLE_DEFAULT_MODULES[user.role] || [];
        }

        // Endpoint'in gerektirdiği modüllerden en az biri kullanıcıda var mı?
        const hasAccess = requiredModules.some(mod => userModules.includes(mod));

        if (!hasAccess) {
            throw new ForbiddenException('Bu modüle erişim yetkiniz bulunmamaktadır.');
        }

        return true;
    }
}

export { ROLE_DEFAULT_MODULES };
