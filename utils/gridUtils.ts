
import { GridCell, GridState, Direction, Connections } from '../types';

/**
 * Converts HEX to RGBA string for consistency
 */
export const rgbToHex = (r: number, g: number, b: number): string => {
  return '#' + [r, g, b].map(x => x.toString(16).padStart(2, '0')).join('').toUpperCase();
};

/**
 * Samples an image into a GridState
 */
export const sampleImageToGrid = (
  img: HTMLImageElement,
  gridX: number
): GridState => {
  const aspect = img.height / img.width;
  const gridY = Math.round(gridX * aspect);

  const canvas = document.createElement('canvas');
  canvas.width = gridX;
  canvas.height = gridY;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Could not get canvas context');

  // Use nearest-neighbor to avoid blur
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, 0, gridX, gridY);

  const imageData = ctx.getImageData(0, 0, gridX, gridY).data;
  const cells: GridCell[][] = [];

  for (let y = 0; y < gridY; y++) {
    const row: GridCell[] = [];
    for (let x = 0; x < gridX; x++) {
      const idx = (y * gridX + x) * 4;
      const r = imageData[idx];
      const g = imageData[idx + 1];
      const b = imageData[idx + 2];
      const a = imageData[idx + 3];

      // If transparent, treat as "empty" or background
      const color = a < 128 ? 'TRANSPARENT' : rgbToHex(r, g, b);

      row.push({
        x,
        y,
        color,
        connections: { n: false, s: false, e: false, w: false },
        hasArrow: null,
      });
    }
    cells.push(row);
  }

  return { width: gridX, height: gridY, cells };
};

/**
 * Simple blob detection using flood fill
 */
export const detectBlobs = (grid: GridState): number[][] => {
  const visited = Array.from({ length: grid.height }, () => Array(grid.width).fill(false));
  const groups: { x: number, y: number }[][] = [];

  for (let y = 0; y < grid.height; y++) {
    for (let x = 0; x < grid.width; x++) {
      const cell = grid.cells[y][x];
      if (!visited[y][x] && cell.color !== 'TRANSPARENT') {
        const group: { x: number, y: number }[] = [];
        const queue: [number, number][] = [[x, y]];
        const color = cell.color;
        visited[y][x] = true;

        while (queue.length > 0) {
          const [currX, currY] = queue.shift()!;
          group.push({ x: currX, y: currY });

          const neighbors = [
            [currX, currY - 1], [currX, currY + 1],
            [currX - 1, currY], [currX + 1, currY]
          ];

          for (const [nx, ny] of neighbors) {
            if (
              nx >= 0 && nx < grid.width &&
              ny >= 0 && ny < grid.height &&
              !visited[ny][nx] &&
              grid.cells[ny][nx].color === color
            ) {
              visited[ny][nx] = true;
              queue.push([nx, ny]);
            }
          }
        }
        groups.push(group);
      }
    }
  }
  return groups.map(g => g.map(p => p.y * grid.width + p.x));
};

/**
 * Randomized DFS Maze Generation for a group of cells
 */
export const generateMazeForGroup = (
  grid: GridState,
  indices: number[],
  breakFactor: number,
  preferOutline: boolean
) => {
  const cellSet = new Set(indices);
  const visited = new Set<number>();
  const stack: number[] = [];

  const getPos = (idx: number) => ({ x: idx % grid.width, y: Math.floor(idx / grid.width) });
  const getIdx = (x: number, y: number) => y * grid.width + x;

  if (indices.length === 0) return;

  // Start at a random cell
  const startIdx = indices[Math.floor(Math.random() * indices.length)];
  stack.push(startIdx);
  visited.add(startIdx);

  while (stack.length > 0) {
    const currentIdx = stack[stack.length - 1];
    const { x, y } = getPos(currentIdx);

    const neighbors = [
      { dir: 'n' as Direction, nx: x, ny: y - 1 },
      { dir: 's' as Direction, nx: x, ny: y + 1 },
      { dir: 'e' as Direction, nx: x, ny: y + 2 }, // Error: should be +1
      { dir: 'w' as Direction, nx: x, ny: y - 2 }  // Error: should be -1
    ].filter(n => {
      // Corrected logic
      const nx = n.dir === 'n' || n.dir === 's' ? x : (n.dir === 'e' ? x + 1 : x - 1);
      const ny = n.dir === 'e' || n.dir === 'w' ? y : (n.dir === 'n' ? y - 1 : y + 1);
      const idx = getIdx(nx, ny);
      return (
        nx >= 0 && nx < grid.width &&
        ny >= 0 && ny < grid.height &&
        cellSet.has(idx) &&
        !visited.has(idx)
      );
    });

    if (neighbors.length > 0) {
      const next = neighbors[Math.floor(Math.random() * neighbors.length)];
      const nx = next.dir === 'n' || next.dir === 's' ? x : (next.dir === 'e' ? x + 1 : x - 1);
      const ny = next.dir === 'e' || next.dir === 'w' ? y : (next.dir === 'n' ? y - 1 : y + 1);
      const nextIdx = getIdx(nx, ny);

      // Connect
      if (Math.random() > breakFactor) {
        grid.cells[y][x].connections[next.dir] = true;
        const oppDir: Direction = next.dir === 'n' ? 's' : next.dir === 's' ? 'n' : next.dir === 'e' ? 'w' : 'e';
        grid.cells[ny][nx].connections[oppDir] = true;
      }

      visited.add(nextIdx);
      stack.push(nextIdx);
    } else {
      stack.pop();
    }
  }

  // Path Cleaning: remove segments with length < 3
  cleanShortPaths(grid, indices);
};

const cleanShortPaths = (grid: GridState, indices: number[]) => {
  const visited = new Set<number>();
  for (const idx of indices) {
    if (visited.has(idx)) continue;
    
    const path: number[] = [];
    const stack = [idx];
    visited.add(idx);

    while (stack.length > 0) {
      const currIdx = stack.pop()!;
      path.push(currIdx);
      const { x, y } = { x: currIdx % grid.width, y: Math.floor(currIdx / grid.width) };
      const cell = grid.cells[y][x];

      const neighbors = [
        { dir: 'n' as Direction, nx: x, ny: y - 1 },
        { dir: 's' as Direction, nx: x, ny: y + 1 },
        { dir: 'e' as Direction, nx: x, ny: y + 1 },
        { dir: 'w' as Direction, nx: x, ny: y - 1 }
      ];

      for (const n of neighbors) {
        const nx = n.dir === 'n' || n.dir === 's' ? x : (n.dir === 'e' ? x + 1 : x - 1);
        const ny = n.dir === 'e' || n.dir === 'w' ? y : (n.dir === 'n' ? y - 1 : y + 1);
        const nIdx = ny * grid.width + nx;
        if (cell.connections[n.dir] && !visited.has(nIdx)) {
          visited.add(nIdx);
          stack.push(nIdx);
        }
      }
    }

    if (path.length < 3) {
      for (const pIdx of path) {
        const { x, y } = { x: pIdx % grid.width, y: Math.floor(pIdx / grid.width) };
        grid.cells[y][x].connections = { n: false, s: false, e: false, w: false };
      }
    }
  }
};
