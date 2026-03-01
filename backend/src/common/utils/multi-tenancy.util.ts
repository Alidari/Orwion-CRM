import { ForbiddenException } from '@nestjs/common';

export class MultiTenancyUtil {
    /**
     * Applies companyId filtering to a Prisma where input object.
     * Super admins bypass the filter unless a specific companyId is provided in the query.
     */
    static applyIsolation(where: any, user: any, queryCompanyId?: string) {
        if (user.role !== 'admin') {
            where.companyId = user.companyId;
        } else if (queryCompanyId) {
            where.companyId = queryCompanyId;
        }
        return where;
    }

    /**
     * Checks if a resource belongs to the user's company.
     * Throws ForbiddenException if unauthorized.
     */
    static checkOwnership(resource: any, user: any) {
        if (user.role === 'admin') return;

        if (!resource || resource.companyId !== user.companyId) {
            throw new ForbiddenException('You do not have permission to access or modify this resource.');
        }
    }

    /**
     * Ensures data being created or updated belongs to the user's company.
     */
    static enforceCompany(data: any, user: any) {
        if (user.role !== 'admin') {
            data.companyId = user.companyId;
        }
        return data;
    }
}
