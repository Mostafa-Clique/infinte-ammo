// Grid path-finding toward the player so enemies walk around walls instead of through them.
// Plain TypeScript: BFS distance field over a grid of blocked cells, 8-way moves without corner cutting.

const STEPS: [number, number][] = [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]];

export type RectLike = [number, number, number, number];

export class FlowField {
  readonly cols: number;
  readonly rows: number;
  readonly blocked: Uint8Array;
  readonly dist: Int32Array;
  private queue: Int32Array;

  /** inflate: extra px around each wall so bodies don't scrape corners. */
  constructor(readonly w: number, readonly h: number, readonly cell: number, walls: RectLike[], inflate: number) {
    this.cols = Math.ceil(w / cell);
    this.rows = Math.ceil(h / cell);
    this.blocked = new Uint8Array(this.cols * this.rows);
    this.dist = new Int32Array(this.cols * this.rows).fill(-1);
    this.queue = new Int32Array(this.cols * this.rows);
    for (let r = 0; r < this.rows; r++) {
      for (let c = 0; c < this.cols; c++) {
        const x0 = c * cell; const y0 = r * cell; const x1 = x0 + cell; const y1 = y0 + cell;
        for (const wl of walls) {
          // Cell rectangle overlaps the (inflated) wall rectangle.
          if (x1 > wl[0] - inflate && x0 < wl[0] + wl[2] + inflate && y1 > wl[1] - inflate && y0 < wl[1] + wl[3] + inflate) {
            this.blocked[r * this.cols + c] = 1; break;
          }
        }
      }
    }
  }

  cellOf(x: number, y: number): number {
    const c = Math.min(this.cols - 1, Math.max(0, Math.floor(x / this.cell)));
    const r = Math.min(this.rows - 1, Math.max(0, Math.floor(y / this.cell)));
    return r * this.cols + c;
  }

  /** Recompute distances from the target point. */
  update(tx: number, ty: number): void {
    const { cols, rows, blocked, dist, queue } = this;
    dist.fill(-1);
    let start = this.cellOf(tx, ty);
    if (blocked[start]) start = this.nearestOpen(start);
    let head = 0; let tail = 0;
    dist[start] = 0; queue[tail++] = start;
    while (head < tail) {
      const i = queue[head++];
      const c = i % cols; const r = (i - c) / cols;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if (!dr && !dc) continue;
          const nc = c + dc; const nr = r + dr;
          if (nc < 0 || nr < 0 || nc >= cols || nr >= rows) continue;
          const j = nr * cols + nc;
          if (blocked[j] || dist[j] >= 0) continue;
          if (dr && dc && (blocked[r * cols + nc] || blocked[nr * cols + c])) continue; // no corner cutting
          dist[j] = dist[i] + 1; queue[tail++] = j;
        }
      }
    }
  }

  /** Unit direction to step from (x, y) toward the target, or null if unreachable / already there. */
  direction(x: number, y: number): { x: number; y: number } | null {
    const { cols, rows, dist, blocked } = this;
    let i = this.cellOf(x, y);
    if (blocked[i] || dist[i] < 0) i = this.nearestOpen(i);
    if (dist[i] <= 0) return null;
    const c = i % cols; const r = (i - c) / cols;
    let best = -1; let bd = dist[i];
    // Orthogonal steps first, so ties go straight rather than diagonal.
    for (const [dr, dc] of STEPS) {
      const nc = c + dc; const nr = r + dr;
      if (nc < 0 || nr < 0 || nc >= cols || nr >= rows) continue;
      const j = nr * cols + nc;
      if (dist[j] < 0 || dist[j] >= bd) continue;
      if (dr && dc && (blocked[r * cols + nc] || blocked[nr * cols + c])) continue;
      bd = dist[j]; best = j;
    }
    if (best < 0) return null;
    const bc = best % cols; const br = (best - bc) / cols;
    const dx = (bc + 0.5) * this.cell - x; const dy = (br + 0.5) * this.cell - y;
    const l = Math.hypot(dx, dy) || 1;
    return { x: dx / l, y: dy / l };
  }

  private nearestOpen(i: number): number {
    const c0 = i % this.cols; const r0 = (i - c0) / this.cols;
    for (let rad = 1; rad < 8; rad++) {
      for (let dr = -rad; dr <= rad; dr++) {
        for (let dc = -rad; dc <= rad; dc++) {
          const c = c0 + dc; const r = r0 + dr;
          if (c < 0 || r < 0 || c >= this.cols || r >= this.rows) continue;
          const j = r * this.cols + c;
          if (!this.blocked[j]) return j;
        }
      }
    }
    return i;
  }
}
