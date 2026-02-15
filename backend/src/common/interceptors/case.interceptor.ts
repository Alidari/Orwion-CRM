import {
    Injectable,
    NestInterceptor,
    ExecutionContext,
    CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

@Injectable()
export class CaseInterceptor implements NestInterceptor {
    intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
        const request = context.switchToHttp().getRequest();

        // Convert snake_case body to camelCase
        if (request.body) {
            request.body = this.toCamel(request.body);
        }

        return next.handle().pipe(
            map((data) => {
                // If data is a StreamableFile or Buffer, skip conversion
                if (data && (data.constructor.name === 'StreamableFile' || data instanceof Buffer)) {
                    return data;
                }
                // Convert camelCase response to snake_case
                return this.toSnake(data);
            }),
        );
    }

    private toCamel(obj: any): any {
        if (obj === null || obj === undefined) return obj;
        if (Array.isArray(obj)) {
            return obj.map((v) => this.toCamel(v));
        } else if (typeof obj === 'object' && obj.constructor === Object) {
            return Object.keys(obj).reduce((result, key) => {
                const camelKey = key.replace(/([-_][a-z])/gi, ($1) =>
                    $1.toUpperCase().replace('-', '').replace('_', ''),
                );
                result[camelKey] = this.toCamel(obj[key]);
                return result;
            }, {});
        }
        return obj;
    }

    private toSnake(obj: any): any {
        if (obj === null || obj === undefined) return obj;
        if (Array.isArray(obj)) {
            return obj.map((v) => this.toSnake(v));
        } else if (typeof obj === 'object' && obj.constructor === Object) {
            return Object.keys(obj).reduce((result, key) => {
                const snakeKey = key.replace(
                    /[A-Z]/g,
                    (letter) => `_${letter.toLowerCase()}`,
                );
                result[snakeKey] = this.toSnake(obj[key]);
                return result;
            }, {});
        }
        return obj;
    }
}
