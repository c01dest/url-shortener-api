/**
 * Узел двусвязного списка для LRU-кэша.
 */
class DoublyLinkedNode {
  constructor(key, value) {
    this.key = key;
    this.value = value;
    this.prev = null;
    this.next = null;
  }
}

/**
 * In-memory LRU-кэш (Least Recently Used) на базе двусвязного списка и хэш-таблицы (Map).
 * Сложность операций get, put, delete составляет O(1).
 */
class LRUCache {
  /**
   * @param {number} capacity Максимальное количество хранимых элементов
   */
  constructor(capacity = 100) {
    if (!Number.isInteger(capacity) || capacity <= 0) {
      throw new Error('Capacity must be a positive integer');
    }
    this.capacity = capacity;
    this.map = new Map();

    // Фиктивные граничные узлы (head <-> ... <-> tail)
    this.head = new DoublyLinkedNode(null, null);
    this.tail = new DoublyLinkedNode(null, null);
    this.head.next = this.tail;
    this.tail.prev = this.head;
  }

  get size() {
    return this.map.size;
  }

  _addToFront(node) {
    node.prev = this.head;
    node.next = this.head.next;
    this.head.next.prev = node;
    this.head.next = node;
  }

  _removeNode(node) {
    node.prev.next = node.next;
    node.next.prev = node.prev;
    node.prev = null;
    node.next = null;
  }

  _moveToFront(node) {
    this._removeNode(node);
    this._addToFront(node);
  }

  /**
   * Получает значение по ключу и помечает элемент как недавно использованный.
   * @param {string} key
   * @returns {*|null}
   */
  get(key) {
    const node = this.map.get(key);
    if (!node) {
      return null;
    }
    this._moveToFront(node);
    return node.value;
  }

  /**
   * Добавляет или обновляет элемент в кэше. При превышении capacity вытесняет самый старый элемент.
   * @param {string} key
   * @param {*} value
   */
  put(key, value) {
    const existing = this.map.get(key);
    if (existing) {
      existing.value = value;
      this._moveToFront(existing);
      return;
    }

    const newNode = new DoublyLinkedNode(key, value);
    this.map.set(key, newNode);
    this._addToFront(newNode);

    if (this.map.size > this.capacity) {
      const lruNode = this.tail.prev;
      this._removeNode(lruNode);
      this.map.delete(lruNode.key);
    }
  }

  /**
   * Удаляет элемент из кэша по ключу.
   * @param {string} key
   * @returns {boolean}
   */
  delete(key) {
    const node = this.map.get(key);
    if (!node) {
      return false;
    }
    this._removeNode(node);
    this.map.delete(key);
    return true;
  }

  /**
   * Полностью очищает кэш.
   */
  clear() {
    this.map.clear();
    this.head.next = this.tail;
    this.tail.prev = this.head;
  }
}

module.exports = LRUCache;
