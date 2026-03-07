import { Prisma } from '@prisma/client';

export class TenantHelper {
    /**
     * Applies company filtering based on user role and effective company ID.
     * super_admin: can see all or filter by effectiveCompanyId (from header).
     * admin/others: always filtered by their own companyId.
     */
    static applyCompanyFilter(where: any, user: any): any {
        if (user.role === 'super_admin') {
            if (user.effectiveCompanyId) {
                where.companyId = user.effectiveCompanyId;
            }
            // If super_admin and no effectiveCompanyId, no company filter is applied (sees all)
        } else {
            // admin, technician, customer — always scoped to own company
            where.companyId = user.companyId;
        }
        return where;
    }
}
