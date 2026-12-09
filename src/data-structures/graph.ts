// Graph Implementation for SWAPIN
// Used for drop point networks, location relationships, and pathfinding

export interface GraphNode<T> {
  value: T;
  edges: GraphEdge<T>[];
  visited: boolean;
}

export interface GraphEdge<T> {
  to: GraphNode<T>;
  weight?: number;
  label?: string;
}

export type DistributionGraphPoint = {
  id: string;
  name: string;
  city: string;
  point_type: string;
  latitude: number | null;
  longitude: number | null;
};

export const MAX_DISTRIBUTION_EDGE_KM = 25;

export function straightLineDistanceKm(from: DistributionGraphPoint, to: DistributionGraphPoint): number {
  const radians = (degrees: number) => degrees * Math.PI / 180;
  const lat1 = radians(Number(from.latitude));
  const lat2 = radians(Number(to.latitude));
  const deltaLat = lat2 - lat1;
  const deltaLon = radians(Number(to.longitude) - Number(from.longitude));
  const haversine = Math.sin(deltaLat / 2) ** 2
    + Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

/**
 * Build a directed proximity network from real active DB points. Edges model
 * compatible material handoffs in the same city within 25 km by straight-line
 * distance; they do not represent verified roads or travel directions.
 */
export function buildDistributionGraph(points: DistributionGraphPoint[]): Graph<string> {
  const graph = new Graph<string>();
  const geocoded = points.filter(point => point.latitude != null && point.longitude != null
    && Number.isFinite(Number(point.latitude)) && Number.isFinite(Number(point.longitude))
    && Number(point.latitude) >= -90 && Number(point.latitude) <= 90
    && Number(point.longitude) >= -180 && Number(point.longitude) <= 180);
  geocoded.forEach(point => graph.addNode(point.id));

  const isCollection = (type: string) => type === 'drop_off' || type === 'donation';
  const canReceive = (fromType: string, toType: string) =>
    (isCollection(fromType) && (toType === 'tailor' || toType === 'recycler'))
    || (fromType === 'tailor' && toType === 'recycler');

  for (const from of geocoded) {
    for (const to of geocoded) {
      if (from.id === to.id || from.city.trim().toLocaleLowerCase() !== to.city.trim().toLocaleLowerCase()) continue;
      if (!canReceive(from.point_type, to.point_type)) continue;
      const distanceKm = straightLineDistanceKm(from, to);
      if (distanceKm <= MAX_DISTRIBUTION_EDGE_KM) {
        graph.addEdge(from.id, to.id, distanceKm, 'Perkiraan jarak garis lurus');
      }
    }
  }
  return graph;
}

export class Graph<T> {
  private nodes: Map<T, GraphNode<T>> = new Map();

  addNode(value: T): GraphNode<T> {
    if (this.nodes.has(value)) return this.nodes.get(value)!;
    
    const newNode: GraphNode<T> = {
      value,
      edges: [],
      visited: false
    };
    
    this.nodes.set(value, newNode);
    return newNode;
  }

  removeNode(value: T): boolean {
    if (!this.nodes.has(value)) return false;
    
    // Remove all edges pointing to this node
    for (const node of this.nodes.values()) {
      node.edges = node.edges.filter(edge => edge.to.value !== value);
    }
    
    // Remove the node itself
    this.nodes.delete(value);
    return true;
  }

  addEdge(from: T, to: T, weight?: number, label?: string): boolean {
    if (weight !== undefined && (!Number.isFinite(weight) || weight < 0)) return false;
    const fromNode = this.nodes.get(from);
    const toNode = this.nodes.get(to);
    
    if (!fromNode || !toNode) return false;
    
    const newEdge: GraphEdge<T> = {
      to: toNode,
      weight,
      label
    };
    
    fromNode.edges.push(newEdge);
    return true;
  }

  removeEdge(from: T, to: T): boolean {
    const fromNode = this.nodes.get(from);
    if (!fromNode) return false;
    
    const initialLength = fromNode.edges.length;
    fromNode.edges = fromNode.edges.filter(edge => edge.to.value !== to);
    
    return fromNode.edges.length < initialLength;
  }

  getNeighbors(value: T): T[] {
    const node = this.nodes.get(value);
    if (!node) return [];
    
    return node.edges.map(edge => edge.to.value);
  }

  bfs(startValue: T): T[] {
    if (!this.nodes.has(startValue)) return [];
    const result: T[] = [];
    const queue: T[] = [startValue];
    const visited = new Set<T>();
    visited.add(startValue);

    for (let cursor = 0; cursor < queue.length; cursor++) {
      const current = queue[cursor];
      result.push(current);
      const neighbors = this.getNeighbors(current);
      for (const neighbor of neighbors) {
        if (!visited.has(neighbor)) {
          visited.add(neighbor);
          queue.push(neighbor);
        }
      }
    }
    
    return result;
  }

  dfs(startValue: T): T[] {
    if (!this.nodes.has(startValue)) return [];
    const result: T[] = [];
    const stack: T[] = [startValue];
    const visited = new Set<T>();
    visited.add(startValue);
    
    while (stack.length > 0) {
      const current = stack.pop()!;
      result.push(current);
      const neighbors = this.getNeighbors(current);
      for (let index = neighbors.length - 1; index >= 0; index--) {
        const neighbor = neighbors[index];
        if (!visited.has(neighbor)) {
          visited.add(neighbor);
          stack.push(neighbor);
        }
      }
    }
    
    return result;
  }

  dijkstra(start: T, end: T): { path: T[], cost: number } | null {
    if (!this.nodes.has(start) || !this.nodes.has(end)) return null;
    
    const distances: Map<T, number> = new Map();
    const previous: Map<T, T | null> = new Map();
    const unvisited = new Set<T>();
    
    // Initialize distances
    for (const node of this.nodes.keys()) {
      distances.set(node, Infinity);
      previous.set(node, null);
      unvisited.add(node);
    }
    
    distances.set(start, 0);
    
    while (unvisited.size > 0) {
      // Find node with minimum distance
      let minNode: T | null = null;
      let minDistance = Infinity;
      
      for (const node of unvisited) {
      const distance = distances.get(node) ?? Infinity;
        if (distance < minDistance) {
          minDistance = distance;
          minNode = node;
        }
      }
      
      if (minNode === null || minDistance === Infinity) break;
      
      if (minNode === end) {
        const path: T[] = [];
        let current: T | null = end;
        while (current !== null) {
          path.push(current);
          current = previous.get(current) ?? null;
        }
        path.reverse();
        if (path[0] !== start) return null;
        return { path, cost: distances.get(end) ?? Infinity };
      }
      
      unvisited.delete(minNode!);
      
      const neighbors = this.getNeighbors(minNode!);
      for (const neighbor of neighbors) {
        if (!unvisited.has(neighbor)) continue;
        
        const edge = this.getEdge(minNode!, neighbor);
        const weight = edge?.weight ?? 1;
        const newDistance = (distances.get(minNode!) ?? Infinity) + weight;
        
        if (newDistance < (distances.get(neighbor) ?? Infinity)) {
          distances.set(neighbor, newDistance);
          previous.set(neighbor, minNode!);
        }
      }
    }
    
    return null;
  }

  getEdge(from: T, to: T): GraphEdge<T> | undefined {
    const fromNode = this.nodes.get(from);
    if (!fromNode) return undefined;
    
    return fromNode.edges.find(edge => edge.to.value === to);
  }

  dfsWithPath(startValue: T, endValue: T): T[] | null {
    const visited = new Set<T>();
    const path: T[] = [];
    
    const dfsHelper = (current: T): boolean => {
      if (!this.nodes.has(current)) return false;
      
      visited.add(current);
      path.push(current);
      
      if (current === endValue) return true;
      
      const neighbors = this.getNeighbors(current);
      for (const neighbor of neighbors) {
        if (!visited.has(neighbor)) {
          if (dfsHelper(neighbor)) return true;
        }
      }
      
      path.pop();
      return false;
    };
    
    if (dfsHelper(startValue)) return path;
    return null;
  }

  resetVisited(): void {
    for (const node of this.nodes.values()) {
      node.visited = false;
    }
  }

  getNodes(): T[] {
    return Array.from(this.nodes.keys());
  }

  getNode(value: T): GraphNode<T> | undefined {
    return this.nodes.get(value);
  }

  traverseBFS(callback: (value: T) => void): void {
    const start = this.nodes.keys().next().value;
    if (start === undefined) return;
    const result = this.bfs(start);
    result.forEach(callback);
  }

  traverseDFS(callback: (value: T) => void): void {
    const start = this.nodes.keys().next().value;
    if (start === undefined) return;
    const result = this.dfs(start);
    result.forEach(callback);
  }
}

