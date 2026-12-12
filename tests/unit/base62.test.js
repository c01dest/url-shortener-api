const { encodeBase62, decodeBase62 } = require('../../src/utils/base62');

describe('Base62 encoding and decoding module', () => {
  test('encodes and decodes zero correctly', () => {
    const encoded = encodeBase62(0);
    expect(encoded).toBe('a');
    expect(decodeBase62(encoded)).toBe(0);
  });

  test('encodes and decodes boundary values around base 62', () => {
    expect(encodeBase62(61)).toBe('9');
    expect(decodeBase62('9')).toBe(61);

    expect(encodeBase62(62)).toBe('ba');
    expect(decodeBase62('ba')).toBe(62);

    expect(encodeBase62(3843)).toBe('99');
    expect(decodeBase62('99')).toBe(3843);
  });

  test('handles large integers accurately', () => {
    const largeNum = Number.MAX_SAFE_INTEGER; // 9007199254740991
    const encoded = encodeBase62(largeNum);
    expect(typeof encoded).toBe('string');
    expect(encoded.length).toBeGreaterThan(0);
    expect(decodeBase62(encoded)).toBe(largeNum);

    const hugeBigInt = 98765432109876543210987654321n;
    const hugeEncoded = encodeBase62(hugeBigInt);
    expect(decodeBase62(hugeEncoded)).toBe(hugeBigInt);
  });

  test('throws error on invalid inputs', () => {
    expect(() => encodeBase62(-1)).toThrow();
    expect(() => encodeBase62(3.14)).toThrow();
    expect(() => decodeBase62('')).toThrow();
    expect(() => decodeBase62('abc$def')).toThrow();
  });
});
