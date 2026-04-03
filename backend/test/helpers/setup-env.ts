import * as path from 'path';
import * as dotenv from 'dotenv';

// Load .env.test if it exists, otherwise fall back to .env
const envTestPath = path.resolve(__dirname, '../../.env.test');
const envPath = path.resolve(__dirname, '../../.env');

const result = dotenv.config({ path: envTestPath });
if (result.error) {
    // Fall back to regular .env
    dotenv.config({ path: envPath });
}
