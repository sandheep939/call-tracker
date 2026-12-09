import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  randomBytes,
} from 'node:crypto';

import { normalizePhoneNumber } from '@/domain/call-sync/phone-number';

const KEY_BYTES = 32;
const NONCE_BYTES = 12;
const FORMAT_VERSION = 'v1';

function decodeKey(name: string, value: string | undefined): Buffer {
  const key = value ? Buffer.from(value, 'base64') : Buffer.alloc(0);
  if (key.length !== KEY_BYTES) {
    throw new Error(
      `${name} must be set to base64 of ${KEY_BYTES} random bytes (generate with: openssl rand -base64 32).`,
    );
  }
  return key;
}

/**
 * Application-level protection for phone numbers and contact names:
 * AES-256-GCM encryption (authenticated, random nonce per value) and an
 * HMAC-SHA256 hash of the normalized number for lookups and de-duplication.
 * Stored format: `v1.<nonce>.<auth tag>.<ciphertext>`, each part base64url.
 */
export class CallDataCipher {
  private constructor(
    private readonly encryptionKey: Buffer,
    private readonly hashKey: Buffer,
  ) {}

  static fromBase64Keys(
    encryptionKey: string | undefined,
    hashKey: string | undefined,
  ): CallDataCipher {
    return new CallDataCipher(
      decodeKey('CALL_DATA_ENCRYPTION_KEY', encryptionKey),
      decodeKey('CALL_DATA_HASH_KEY', hashKey),
    );
  }

  encrypt(plaintext: string): string {
    const nonce = randomBytes(NONCE_BYTES);
    const cipher = createCipheriv('aes-256-gcm', this.encryptionKey, nonce);
    const ciphertext = Buffer.concat([
      cipher.update(plaintext, 'utf8'),
      cipher.final(),
    ]);
    return [FORMAT_VERSION, nonce, cipher.getAuthTag(), ciphertext]
      .map((part) =>
        typeof part === 'string' ? part : part.toString('base64url'),
      )
      .join('.');
  }

  decrypt(stored: string): string {
    const [version, nonce, tag, ciphertext] = stored.split('.');
    if (
      version !== FORMAT_VERSION ||
      !nonce ||
      !tag ||
      ciphertext === undefined
    ) {
      throw new Error('Unsupported call-data ciphertext format.');
    }
    const decipher = createDecipheriv(
      'aes-256-gcm',
      this.encryptionKey,
      Buffer.from(nonce, 'base64url'),
    );
    decipher.setAuthTag(Buffer.from(tag, 'base64url'));
    return Buffer.concat([
      decipher.update(Buffer.from(ciphertext, 'base64url')),
      decipher.final(),
    ]).toString('utf8');
  }

  hashPhoneNumber(raw: string): string {
    return createHmac('sha256', this.hashKey)
      .update(normalizePhoneNumber(raw))
      .digest('hex');
  }
}
