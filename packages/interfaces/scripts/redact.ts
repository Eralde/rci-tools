export const SECRET_KEYS: readonly string[] = [
  'psk',
  'password',
  'pin',
  'secret',
  'key',
  'passkey',
  'puk',
  'passphrase',
];

const secretKeys = new Set(SECRET_KEYS.map((key) => key.toLowerCase()));

export function redact(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(redact);
  }

  if (value === null || typeof value !== 'object') {
    return value;
  }

  return Object.fromEntries(Object.entries(value).map(([key, nestedValue]) => [
    key,
    secretKeys.has(key.toLowerCase()) ? 'REDACTED' : redact(nestedValue),
  ]));
}
