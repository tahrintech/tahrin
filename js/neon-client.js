import { createClient } from 'https://esm.sh/@neon/neon-js@0.10.2';
import { NEON_DATABASE_URL } from './neon-config.js';

let client;

export function getNeonClient() {    
    if (!NEON_DATABASE_URL || NEON_DATABASE_URL.includes('https://ep-silent-fire-bdflc4sv.apirest.c-8.us-east-2.aws.neon.tech/neondb/rest/v1')) {
        throw new Error('Set the public Neon database URL in js/neon-config.js.');
    }

    if (!client) {
        client = createClient(NEON_DATABASE_URL, {
            auth: {
                allowAnonymous: true
            }
        });
    }

    return client;
}
