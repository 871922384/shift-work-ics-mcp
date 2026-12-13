export class Dinic {
  constructor(nodeCount) {
    this.nodeCount = nodeCount;
    this.graph = Array.from({ length: nodeCount }, () => []);
  }

  addEdge(from, to, capacity) {
    if (!Number.isInteger(capacity) || capacity < 0) {
      throw new Error('Edge capacity must be a non-negative integer.');
    }
    const forward = {
      to,
      cap: capacity,
      originalCap: capacity,
      rev: this.graph[to].length,
    };
    const backward = {
      to: from,
      cap: 0,
      originalCap: 0,
      rev: this.graph[from].length,
    };
    this.graph[from].push(forward);
    this.graph[to].push(backward);
    return forward;
  }

  bfs(source, sink) {
    this.level = new Array(this.nodeCount).fill(-1);
    this.level[source] = 0;
    const queue = [source];
    for (let head = 0; head < queue.length; head += 1) {
      const node = queue[head];
      for (const edge of this.graph[node]) {
        if (edge.cap > 0 && this.level[edge.to] === -1) {
          this.level[edge.to] = this.level[node] + 1;
          queue.push(edge.to);
        }
      }
    }
    return this.level[sink] !== -1;
  }

  dfs(node, sink, pushed) {
    if (pushed === 0) return 0;
    if (node === sink) return pushed;
    const edges = this.graph[node];
    while (this.iter[node] < edges.length) {
      const edge = edges[this.iter[node]];
      if (edge.cap > 0 && this.level[edge.to] === this.level[node] + 1) {
        const amount = this.dfs(edge.to, sink, Math.min(pushed, edge.cap));
        if (amount > 0) {
          edge.cap -= amount;
          this.graph[edge.to][edge.rev].cap += amount;
          return amount;
        }
      }
      this.iter[node] += 1;
    }
    return 0;
  }

  maxFlow(source, sink) {
    let flow = 0;
    while (this.bfs(source, sink)) {
      this.iter = new Array(this.nodeCount).fill(0);
      let pushed = this.dfs(source, sink, Number.MAX_SAFE_INTEGER);
      while (pushed > 0) {
        flow += pushed;
        pushed = this.dfs(source, sink, Number.MAX_SAFE_INTEGER);
      }
    }
    return flow;
  }

  hasAugmentingPath(source, sink) {
    return this.bfs(source, sink);
  }

  reachableFrom(source) {
    this.bfs(source, -1);
    const reachable = [];
    for (let i = 0; i < this.nodeCount; i += 1) {
      if (this.level[i] !== -1) reachable.push(i);
    }
    return reachable;
  }
}
