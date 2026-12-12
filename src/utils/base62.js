const ALPHABET = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const BASE = BigInt(ALPHABET.length); // 62n

/**
 * Кодирует неотрицательное целое число (Number или BigInt) в строку Base62 [a-zA-Z0-9].
 * @param {number|bigint} num
 * @returns {string}
 */
function encodeBase62(num) {
  if (typeof num === 'number') {
    if (!Number.isInteger(num) || num < 0) {
      throw new Error('Input must be a non-negative integer');
    }
    num = BigInt(num);
  } else if (typeof num === 'bigint') {
    if (num < 0n) {
      throw new Error('Input must be a non-negative integer');
    }
  } else {
    throw new Error('Input must be a number or BigInt');
  }

  if (num === 0n) {
    return ALPHABET[0];
  }

  let result = '';
  let current = num;
  while (current > 0n) {
    const remainder = Number(current % BASE);
    result = ALPHABET[remainder] + result;
    current = current / BASE;
  }
  return result;
}

/**
 * Декодирует строку Base62 обратно в десятичное число.
 * Возвращает Number, если значение укладывается в Number.MAX_SAFE_INTEGER, иначе BigInt.
 * @param {string} str
 * @returns {number|bigint}
 */
function decodeBase62(str) {
  if (typeof str !== 'string' || str.length === 0) {
    throw new Error('Input must be a non-empty Base62 string');
  }

  let result = 0n;
  for (let i = 0; i < str.length; i++) {
    const charIndex = ALPHABET.indexOf(str[i]);
    if (charIndex === -1) {
      throw new Error(`Invalid Base62 character: ${str[i]}`);
    }
    result = result * BASE + BigInt(charIndex);
  }

  if (result <= BigInt(Number.MAX_SAFE_INTEGER)) {
    return Number(result);
  }
  return result;
}

module.exports = {
  ALPHABET,
  encodeBase62,
  decodeBase62
};
