import { randomBytes } from 'node:crypto';

// Synthetic per-run keys so the API's call-data cipher can start in tests.
// They are generated fresh each run and never written anywhere.
process.env.CALL_DATA_ENCRYPTION_KEY = randomBytes(32).toString('base64');
process.env.CALL_DATA_HASH_KEY = randomBytes(32).toString('base64');
