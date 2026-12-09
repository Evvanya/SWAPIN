// Tree Implementation for SWAPIN
// Used for clothing categories, hierarchical data, and navigation

export class TreeNode<T> {
  value: T;
  children: TreeNode<T>[];
  parent: TreeNode<T> | null;
  depth: number;
  metadata?: Record<string, any>;

  constructor(value: T) {
    this.value = value;
    this.children = [];
    this.parent = null;
    this.depth = 0;
  }
}

export class Tree<T> {
  private root: TreeNode<T> | null = null;
  private size: number = 0;

  constructor(value: T) {
    this.root = new TreeNode<T>(value);
    this.size = 1;
  }

  getRoot(): TreeNode<T> | null {
    return this.root;
  }

  getSize(): number {
    return this.size;
  }

  getHeight(node?: TreeNode<T>): number {
    const target = node || this.root;
    if (!target) return 0;
    
    if (target.children.length === 0) return 1;
    
    return 1 + Math.max(...target.children.map(child => this.getHeight(child)));
  }

  getDepth(node: TreeNode<T>): number {
    let depth = 0;
    let current: TreeNode<T> | null = node;
    
    while (current?.parent) {
      depth++;
      current = current.parent;
    }
    
    return depth;
  }

  add(value: T, parentValue?: T): TreeNode<T> | null {
    const newNode = new TreeNode<T>(value);
    
    if (!this.root) {
      this.root = newNode;
      this.size = 1;
      return newNode;
    }
    
    if (parentValue === undefined) {
      // Add as root's child
      newNode.parent = this.root;
      this.root.children.push(newNode);
      this.size++;
      return newNode;
    }
    
    // Find parent node
    const parentNode = this.findNode(this.root, parentValue);
    if (!parentNode) return null;
    
    newNode.parent = parentNode;
    parentNode.children.push(newNode);
    this.size++;
    return newNode;
  }

  findNode(node: TreeNode<T> | null, value: T): TreeNode<T> | null {
    if (!node) return null;
    if (node.value === value) return node;
    
    for (const child of node.children) {
      const found = this.findNode(child, value);
      if (found) return found;
    }
    
    return null;
  }

  remove(value: T): boolean {
    const nodeToRemove = this.findNode(this.root, value);
    if (!nodeToRemove) return false;

    // Remove from parent's children
    if (nodeToRemove.parent) {
      nodeToRemove.parent.children = nodeToRemove.parent.children.filter(
        child => child !== nodeToRemove
      );
      nodeToRemove.parent = null;
    } else {
      // Removing root
      this.root = null;
      this.size = 0;
      return true;
    }

    const countSubtree = (node: TreeNode<T>): number =>
      1 + node.children.reduce((total, child) => total + countSubtree(child), 0);
    this.size -= countSubtree(nodeToRemove);
    return true;
  }

  traverse(callback: (node: TreeNode<T>, depth: number) => void): void {
    const traverseHelper = (node: TreeNode<T>, depth: number) => {
      callback(node, depth);
      for (const child of node.children) {
        traverseHelper(child, depth + 1);
      }
    };
    
    if (this.root) traverseHelper(this.root, 0);
  }

  search(value: T): TreeNode<T> | null {
    return this.findNode(this.root, value);
  }

  traversalOrder(order: 'preorder' | 'inorder' | 'postorder' = 'preorder'): T[] {
    const result: T[] = [];
    const walk = (node: TreeNode<T>) => {
      if (order === 'preorder') result.push(node.value);
      const middle = Math.ceil(node.children.length / 2);
      if (order === 'inorder') {
        node.children.slice(0, middle).forEach(walk);
        result.push(node.value);
        node.children.slice(middle).forEach(walk);
      } else {
        node.children.forEach(walk);
      }
      if (order === 'postorder') result.push(node.value);
    };
    if (this.root) walk(this.root);
    return result;
  }

  bfsTraversal(): T[] {
    if (!this.root) return [];
    
    const result: T[] = [];
    const queue: TreeNode<T>[] = [this.root];

    for (let cursor = 0; cursor < queue.length; cursor++) {
      const current = queue[cursor];
      result.push(current.value);
      
      for (const child of current.children) {
        queue.push(child);
      }
    }
    
    return result;
  }

  dfsTraversal(): T[] {
    if (!this.root) return [];
    
    const result: T[] = [];
    const stack: TreeNode<T>[] = [this.root];
    
    while (stack.length > 0) {
      const current = stack.pop()!;
      result.push(current.value);
      
      // Add children in reverse order to maintain left-to-right
      for (let i = current.children.length - 1; i >= 0; i--) {
        stack.push(current.children[i]);
      }
    }
    
    return result;
  }

  getAllValues(): T[] {
    const result: T[] = [];
    this.traverse((node) => result.push(node.value));
    return result;
  }
}

// Category hierarchies are created from live clothing_items.category values
// by clothing-categories.ts; this module contains the reusable Tree itself.
