// Stack Implementation for SWAPIN
// Used for undo/redo functionality and transaction history

export class Stack<T> {
  private items: T[] = [];
  private maxSize: number | null = null;

  constructor(maxSize?: number) {
    if (maxSize !== undefined) {
      this.maxSize = maxSize;
    }
  }

  push(item: T): boolean {
    if (this.maxSize !== null && this.items.length >= this.maxSize) {
      return false; // Stack overflow
    }
    this.items.push(item);
    return true;
  }

  pop(): T | undefined {
    return this.items.pop();
  }

  peek(): T | undefined {
    return this.items[this.items.length - 1];
  }

  get size(): number {
    return this.items.length;
  }

  get isEmpty(): boolean {
    return this.items.length === 0;
  }

  get isFull(): boolean {
    return this.maxSize !== null && this.items.length >= this.maxSize;
  }

  clear(): void {
    this.items = [];
  }

  getItems(): T[] {
    return [...this.items];
  }
}

// Stack for undo functionality in clothing operations
export const clothingStack = new Stack<any>(100);

// Stack for transaction history
export const transactionStack = new Stack<any>(50);

// Stack for undo/redo in donation operations
export const donationStack = new Stack<any>(100);

// Usage: Push operations that can be undone
// clothingStack.push({ type: 'edit', clothingId, previousState });
// const undone = clothingStack.pop();

// Export types for TypeScript
export type StackItem<T> = {
  type: string;
  data: T;
  timestamp: number;
};