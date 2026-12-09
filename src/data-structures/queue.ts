// Queue Implementation for SWAPIN
// Used for request queuing, moderation queue, and request processing

export class Queue<T> {
  private items: (T | undefined)[] = [];
  private head = 0;
  private maxSize: number | null = null;

  constructor(maxSize?: number) {
    if (maxSize !== undefined) {
      this.maxSize = maxSize;
    }
  }

  enqueue(item: T): boolean {
    if (this.maxSize !== null && this.size >= this.maxSize) {
      return false; // Queue overflow
    }
    this.items.push(item);
    return true;
  }

  dequeue(): T | undefined {
    if (this.isEmpty) return undefined;
    const item = this.items[this.head];
    this.items[this.head] = undefined;
    this.head++;
    if (this.head >= 64 && this.head * 2 >= this.items.length) {
      this.items = this.items.slice(this.head);
      this.head = 0;
    }
    return item;
  }

  get front(): T | undefined {
    return this.items[this.head];
  }

  get size(): number {
    return this.items.length - this.head;
  }

  get isEmpty(): boolean {
    return this.size === 0;
  }

  get isFull(): boolean {
    return this.maxSize !== null && this.size >= this.maxSize;
  }

  clear(): void {
    this.items = [];
    this.head = 0;
  }

  getItems(): T[] {
    return this.items.slice(this.head) as T[];
  }
}

// Queue for clothing moderation
export const moderationQueue = new Queue<any>(100);

// Queue for donation verification
export const donationVerificationQueue = new Queue<any>(50);

// Queue for swap request processing
export const swapRequestQueue = new Queue<any>(100);

// Queue for request processing order
export const requestProcessingQueue = new Queue<any>(200);

// Queue types
export type QueueItem<T> = {
  type: string;
  data: T;
  priority?: number;
  timestamp: number;
};
