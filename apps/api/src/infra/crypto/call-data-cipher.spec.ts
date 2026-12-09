import { randomBytes } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { CallDataCipher } from '@/infra/crypto/call-data-cipher';

const key = () => randomBytes(32).toString('base64');

describe('CallDataCipher', () => {
  const cipher = CallDataCipher.fromBase64Keys(key(), key());

  it('TEST-CALLCRYPTO-001 decrypts what it encrypted', () => {
    const ciphertext = cipher.encrypt('+91 98765 43210');

    expect(ciphertext).not.toContain('98765');
    expect(cipher.decrypt(ciphertext)).toBe('+91 98765 43210');
  });

  it('TEST-CALLCRYPTO-002 produces a different ciphertext each time', () => {
    expect(cipher.encrypt('Ravi')).not.toBe(cipher.encrypt('Ravi'));
  });

  it('TEST-CALLCRYPTO-003 rejects tampered ciphertext', () => {
    const ciphertext = cipher.encrypt('Ravi');
    const lastChar = ciphertext.at(-1) === 'A' ? 'B' : 'A';
    const tampered = `${ciphertext.slice(0, -1)}${lastChar}`;

    expect(() => cipher.decrypt(tampered)).toThrow();
  });

  it('TEST-CALLCRYPTO-004 hashes the same number equally despite formatting', () => {
    expect(cipher.hashPhoneNumber('+91 98765-43210')).toBe(
      cipher.hashPhoneNumber('+919876543210'),
    );
  });

  it('TEST-CALLCRYPTO-005 hashes different numbers differently', () => {
    expect(cipher.hashPhoneNumber('+15550100')).not.toBe(
      cipher.hashPhoneNumber('+15550101'),
    );
  });

  it('TEST-CALLCRYPTO-006 refuses missing or wrong-length keys without echoing them', () => {
    const shortKey = randomBytes(16).toString('base64');

    expect(() => CallDataCipher.fromBase64Keys(undefined, key())).toThrow(
      /CALL_DATA_ENCRYPTION_KEY/,
    );
    expect(() => CallDataCipher.fromBase64Keys(key(), shortKey)).toThrow(
      /CALL_DATA_HASH_KEY/,
    );
    try {
      CallDataCipher.fromBase64Keys(key(), shortKey);
    } catch (error) {
      expect(String(error)).not.toContain(shortKey);
    }
  });
});
