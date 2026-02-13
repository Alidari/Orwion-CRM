export class DataMapper {
    /**
     * Maps snake_case keys from frontend to camelCase for Prisma
     * and removes unknown fields.
     */
    static mapAndClean(data: any, mappings: Record<string, string>): any {
        const result = { ...data };

        // Apply mappings
        for (const [snake, camel] of Object.entries(mappings)) {
            if (data[snake] !== undefined && data[camel] === undefined) {
                result[camel] = data[snake];
            }
        }

        // List of fields to definitely remove (all snake_case versions)
        const toRemove = Object.keys(mappings);

        // Also remove some common ones that might not be in mappings but cause issues
        toRemove.push('userId', 'created_at', 'updated_at', 'company_name');

        const cleaned: any = {};
        for (const [key, value] of Object.entries(result)) {
            // Only keep if not in toRemove AND not a known illegal Prisma key
            if (!toRemove.includes(key) && value !== undefined && value !== 'undefined') {
                cleaned[key] = value;
            }
        }

        return cleaned;
    }
}
