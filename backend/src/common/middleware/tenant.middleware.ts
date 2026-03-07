import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

@Injectable()
export class TenantMiddleware implements NestMiddleware {
    use(req: Request, res: Response, next: NextFunction) {
        const companyIdFromHeader = req.headers['x-company-id'] as string;
        const user = (req as any).user;

        if (user && user.role === 'admin' && companyIdFromHeader) {
            // Overwrite the user's companyId context for this request
            user.companyId = companyIdFromHeader;
            // Mark that this is a filtered admin request
            user.isFilteredAdmin = true;
        }

        next();
    }
}
