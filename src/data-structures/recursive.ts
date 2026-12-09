// Recursive Implementation for SWAPIN
// Used for category traversal, tree operations, and hierarchical data processing

/** Sum a list recursively; an empty suffix is the base case. */
export function recursiveSum(values: number[], index = 0): number {
  if (index >= values.length) return 0;
  return values[index] + recursiveSum(values, index + 1);
}

// Recursive category traversal
export function traverseCategories(
  categories: Record<string, string[]>,
  category: string,
  depth: number = 0
): string[] {
  const result: string[] = [];
  
  if (!categories[category]) {
    return result;
  }
  
  for (const child of categories[category]) {
    result.push(child);
    const children = traverseCategories(categories, child, depth + 1);
    result.push(...children);
  }
  
  return result;
}

// Recursive tree depth calculation
export function calculateTreeDepth<T>(
  node: T | null,
  getChildren: (node: T) => T[]
): number {
  if (!node) return 0;
  
  const children = getChildren(node);
  if (children.length === 0) return 1;
  
  const childDepths = children.map(child => calculateTreeDepth(child, getChildren));
  return 1 + Math.max(...childDepths);
}

// Recursive search in binary tree
export function searchBST<T>(
  node: T | null,
  value: T,
  compare: (a: T, b: T) => number
): T | null {
  if (!node) return null;
  
  if (compare(value, node as T) === 0) {
    return node as T;
  }
  
  if (compare(value, node as T) < 0) {
    return searchBST((node as any).left, value, compare);
  }
  
  return searchBST((node as any).right, value, compare);
}

// Recursive flood fill for image processing
export function floodFill(
  grid: string[][],
  row: number,
  col: number,
  newColor: string,
  oldColor: string = grid[row][col]
): string[][] {
  if (row < 0 || row >= grid.length || col < 0 || col >= grid[0].length) {
    return grid;
  }
  
  if (grid[row][col] !== oldColor) return grid;
  
  grid[row][col] = newColor;
  
  floodFill(grid, row - 1, col, newColor, oldColor);
  floodFill(grid, row + 1, col, newColor, oldColor);
  floodFill(grid, row, col - 1, newColor, oldColor);
  floodFill(grid, row, col + 1, newColor, oldColor);
  
  return grid;
}

// Recursive pagination
export function paginateRecursive<
  T,
>(
  items: T[],
  pageSize: number,
  pageIndex: number,
  accumulator: T[] = []
): T[] {
  if (pageIndex >= Math.ceil(items.length / pageSize)) {
    return accumulator;
  }
  
  const start = pageIndex * pageSize;
  const end = start + pageSize;
  const pageItems = items.slice(start, end);
  
  return paginateRecursive(items, pageSize, pageIndex + 1, [...accumulator, ...pageItems]);
}

// Recursive validation
export function validateRecursive<
  T,
>(
  obj: T extends object ? T : never,
  schema: Record<string, (value: any) => boolean>,
  path: string = ''
): { valid: boolean; errors: string[] } {
  const record = obj as Record<string, unknown>;
  const errors: string[] = [];
  let valid = true;
  
  for (const [key, validator] of Object.entries(schema)) {
    const fullKey = path ? `${path}.${key}` : key;
    if (!(key in record)) {
      errors.push(`Missing required field: ${fullKey}`);
      valid = false;
    } else {
      const isValid = validator(record[key]);
      if (!isValid) {
        errors.push(`Invalid value at ${fullKey}: ${JSON.stringify(record[key])}`);
        valid = false;
      }
    }
  }
  
  // Check for nested objects
  for (const key of Object.keys(record)) {
    if (!(key in schema)) {
      // Recursively validate nested objects
      const nestedSchema: Record<string, (value: any) => boolean> = {};
      // This would need schema specification for nested objects
    }
  }
  
  return { valid, errors };
};

// Recursive utility for SWAPIN
export const recursiveUtils = {
  // Deep clone using recursion
  deepClone<T>(obj: T, hash = new WeakMap<any, any>): T {
    if (obj === null || typeof obj !== 'object') return obj;
    
    if (hash.has(obj)) return obj as T; // Prevent circular reference
    hash.set(obj, obj);
    
    if (Array.isArray(obj)) {
      return obj.map(item => this.deepClone(item, hash)) as unknown as T;
    }
    
    const result: Record<string, any> = {};
    for (const key of Object.keys(obj)) {
      result[key] = this.deepClone((obj as Record<string, any>)[key], hash);
    }
    return result as T;
  },
  
  // Recursive sum
  sum(arr: number[]): number {
    if (arr.length === 0) return 0;
    return arr[0] + this.sum(arr.slice(1));
  },
  
  // Recursive factorial
  factorial(n: number): number {
    if (n <= 1) return 1;
    return n * this.factorial(n - 1);
  },
  
  // Recursive Fibonacci
  fibonacci(n: number): number {
    if (n <= 1) return n;
    return this.fibonacci(n - 1) + this.fibonacci(n - 2);
  }
};
