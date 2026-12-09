// Linked List Implementation for SWAPIN
// Used for activity history, dynamic lists, and category management

export class ListNode<T> {
  value: T;
  next: ListNode<T> | null = null;
  prev: ListNode<T> | null = null;
  timestamp: number = Date.now();

  constructor(value: T) {
    this.value = value;
  }
}

export class LinkedList<T> {
  private head: ListNode<T> | null = null;
  private tail: ListNode<T> | null = null;
  private size: number = 0;

  constructor(items: T[] = []) {
    for (const item of items) {
      this.append(item);
    }
  }

  get length(): number {
    return this.size;
  }

  get isEmpty(): boolean {
    return this.size === 0;
  }

  append(value: T): ListNode<T> {
    const newNode = new ListNode<T>(value);
    if (!this.head) {
      this.head = newNode;
      this.tail = newNode;
    } else {
      this.tail!.next = newNode;
      newNode.prev = this.tail;
      this.tail = newNode;
    }
    this.size++;
    return newNode;
  }

  prepend(value: T): ListNode<T> {
    const newNode = new ListNode<T>(value);
    if (!this.head) {
      this.head = newNode;
      this.tail = newNode;
    } else {
      newNode.next = this.head;
      this.head.prev = newNode;
      this.head = newNode;
    }
    this.size++;
    return newNode;
  }

  insertAt(index: number, value: T): boolean {
    if (index < 0 || index > this.size) {
      return false;
    }
    if (index === 0) {
      this.prepend(value);
      return true;
    }
    if (index === this.size) {
      this.append(value);
      return true;
    }
    
    let current = this.head;
    let currentIndex = 0;
    while (current && currentIndex < index - 1) {
      current = current.next;
      currentIndex++;
    }
    
    if (!current) return false;
    
    const newNode = new ListNode<T>(value);
    newNode.next = current.next;
    newNode.prev = current;
    if (current.next) current.next.prev = newNode;
    current.next = newNode;
    this.size++;
    return true;
  }

  deleteAt(index: number): T | undefined {
    if (index < 0 || index >= this.size) {
      return undefined;
    }

    let current = this.head;
    for (let currentIndex = 0; current && currentIndex < index; currentIndex++) {
      current = current.next;
    }

    if (!current) return undefined;
    const value = current.value;
    if (current.prev) current.prev.next = current.next;
    else this.head = current.next;
    if (current.next) current.next.prev = current.prev;
    else this.tail = current.prev;
    current.next = null;
    current.prev = null;
    this.size--;
    return value;
  }

  deleteValue(value: T): boolean {
    let current = this.head;
    let index = 0;
    while (current) {
      if (current.value === value) {
        this.deleteAt(index);
        return true;
      }
      current = current.next;
      index++;
    }
    return false;
  }

  search(value: T): number {
    let current = this.head;
    let index = 0;
    while (current) {
      if (current.value === value) {
        return index;
      }
      current = current.next;
      index++;
    }
    return -1;
  }

  /** Return the first matching node without changing the list. */
  searchBy(predicate: (value: T, index: number) => boolean): T | undefined {
    let current = this.head;
    let index = 0;
    while (current) {
      if (predicate(current.value, index)) return current.value;
      current = current.next;
      index++;
    }
    return undefined;
  }

  getAt(index: number): T | undefined {
    if (index < 0 || index >= this.size) return undefined;
    
    let current = this.head;
    let count = 0;
    while (current && count < index) {
      current = current.next;
      count++;
    }
    return current?.value;
  }

  traversal(callback: (value: T, index: number) => void): void {
    let current = this.head;
    let index = 0;
    while (current) {
      callback(current.value, index);
      current = current.next;
      index++;
    }
  }

  toArray(): T[] {
    const result: T[] = [];
    this.traversal(value => result.push(value));
    return result;
  }

  reverse(): void {
    let current = this.head;
    let prevNode: ListNode<T> | null = null;
    this.tail = this.head;
    
    while (current) {
      const nextNode = current.next;
      current.next = prevNode;
      current.prev = nextNode;
      prevNode = current;
      current = nextNode;
    }
    this.head = prevNode;
  }

  getFirst(): T | undefined {
    return this.head?.value;
  }

  getLast(): T | undefined {
    return this.tail?.value;
  }
}

// Activity history using Linked List
export const activityHistory = new LinkedList<any>([]);

// Clothing categories using Linked List
export const categoryList = new LinkedList<string>([]);

// Swap request history
export const swapHistory = new LinkedList<any>([]);

// Donation history
export const donationHistoryList = new LinkedList<any>([]);

// Linked list types
export type ListNodeValue<T> = {
  value: T;
  prev: ListNode<T> | null;
  next: ListNode<T> | null;
  timestamp: number;
};
