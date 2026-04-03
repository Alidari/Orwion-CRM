import { Injectable, ExecutionContext } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

/**
 * E2E / Playwright: çoklu register/login isteklerinde 429 üretmemek için.
 * - jest e2e: setup-env ile .env.test → NODE_ENV=test
 * - Manuel / run-e2e.sh: E2E_THROTTLE_OFF=1 (yarn start ile NODE_ENV bazen development kalır)
 */
@Injectable()
export class TestAwareThrottlerGuard extends ThrottlerGuard {
    protected async shouldSkip(_context: ExecutionContext): Promise<boolean> {
        if (process.env.NODE_ENV === 'test') return true;
        const off = process.env.E2E_THROTTLE_OFF;
        if (off === '1' || off === 'true') return true;
        return super.shouldSkip(_context);
    }
}
