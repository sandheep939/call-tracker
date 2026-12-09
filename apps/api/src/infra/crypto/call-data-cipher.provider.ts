import { serverEnv } from '@call-tracker/env/server';

import { CallDataCipher } from '@/infra/crypto/call-data-cipher';
import { CALL_DATA_CIPHER } from '@/infra/crypto/call-data-cipher.constants';

/** Fails application startup when the call-data keys are missing or invalid. */
export const callDataCipherProvider = {
  provide: CALL_DATA_CIPHER,
  useFactory: () =>
    CallDataCipher.fromBase64Keys(
      serverEnv.CALL_DATA_ENCRYPTION_KEY,
      serverEnv.CALL_DATA_HASH_KEY,
    ),
};
