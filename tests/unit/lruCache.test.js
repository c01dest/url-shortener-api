const LRUCache = require('../../src/utils/lruCache');

describe('In-memory LRUCache (Doubly Linked List + Hash Map)', () => {
  test('stores and retrieves values in O(1)', () => {
    const cache = new LRUCache(3);
    cache.put('aB3x9', 'https://example.com/1');
    cache.put('cD4y0', 'https://example.com/2');

    expect(cache.size).toBe(2);
    expect(cache.get('aB3x9')).toBe('https://example.com/1');
    expect(cache.get('missing')).toBeNull();
  });

  test('evicts the least recently used entry when capacity is exceeded', () => {
    const cache = new LRUCache(2);
    cache.put('k1', 'v1');
    cache.put('k2', 'v2');

    // Обращение к k1 делает k2 самым давно использованным (LRU)
    expect(cache.get('k1')).toBe('v1');

    // Добавление k3 должно вытеснить k2
    cache.put('k3', 'v3');

    expect(cache.size).toBe(2);
    expect(cache.get('k2')).toBeNull();
    expect(cache.get('k1')).toBe('v1');
    expect(cache.get('k3')).toBe('v3');
  });

  test('updates existing key value and promotes it to MRU', () => {
    const cache = new LRUCache(2);
    cache.put('k1', 'old');
    cache.put('k2', 'v2');
    cache.put('k1', 'new');
    cache.put('k3', 'v3');

    expect(cache.get('k1')).toBe('new');
    expect(cache.get('k2')).toBeNull();
  });

  test('deletes specific key from cache cleanly', () => {
    const cache = new LRUCache(3);
    cache.put('k1', 'v1');
    cache.put('k2', 'v2');

    expect(cache.delete('k1')).toBe(true);
    expect(cache.delete('k1')).toBe(false);
    expect(cache.get('k1')).toBeNull();
    expect(cache.size).toBe(1);
  });
});
