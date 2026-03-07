import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { TenantHelper } from '../common/utils/tenant-helper';

@Injectable()
export class DashboardService {
    constructor(private prisma: PrismaService) { }

    async getStats(user: any) {
        const isAdmin = user.role === 'admin';
        const where: any = {};
        TenantHelper.applyCompanyFilter(where, user);

        const [
            pendingTickets,
            activeTickets,
            completedTickets,
            totalAssets,
            totalCompanies,
            pendingProposals,
            allAssets
        ] = await Promise.all([
            this.prisma.ticket.count({ where: { ...where, status: 'pending' } }),
            this.prisma.ticket.count({ where: { ...where, status: 'in_progress' } }),
            this.prisma.ticket.count({ where: { ...where, status: 'completed' } }),
            this.prisma.asset.count({ where }),
            isAdmin ? this.prisma.company.count() : 0,
            this.prisma.proposal.count({ where: { ...where, status: 'sent' } }),
            this.prisma.asset.findMany({ where, select: { installationDate: true, warrantyMonths: true } })
        ]);

        // Calculate expiring warranties manually
        const thirtyDaysFromNow = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
        const expiringWarranties = allAssets.filter(asset => {
            const endDate = new Date(asset.installationDate);
            endDate.setMonth(endDate.getMonth() + asset.warrantyMonths);
            return endDate <= thirtyDaysFromNow && endDate >= new Date();
        }).length;

        return {
            pending_tickets: pendingTickets,
            active_tickets: activeTickets,
            completed_tickets: completedTickets,
            total_assets: totalAssets,
            total_companies: totalCompanies,
            expiring_warranties: expiringWarranties,
            pending_proposals: pendingProposals,
            monthly_revenue: 0, // Simplified for now as total is not a column
        };
    }
}
