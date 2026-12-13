export type ChopMode = 'grid' | 'carousel';
export type FitStrategy = 'smart-pad' | 'cover';

export interface GridPreset {
  id: string;
  label: string;
  cols: number;
  rows: number;
}

export const GRID_PRESETS: readonly GridPreset[] = [
  { id: '3x3', label: '3 × 3 (9 pieces)', cols: 3, rows: 3 },
  { id: '3x2', label: '3 × 2 (6 pieces)', cols: 3, rows: 2 },
  { id: '3x1', label: '3 × 1 (3 pieces)', cols: 3, rows: 1 },
  { id: '2x2', label: '2 × 2 (4 pieces)', cols: 2, rows: 2 },
] as const;

export const TILE_SIZES = [1080, 720] as const;

export interface TileDimensions {
  tileW: number;
  tileH: number;
}

export interface CanvasLayout {
  canvasW: number;
  canvasH: number;
  scaledW: number;
  scaledH: number;
  fitKind: 'crop' | 'pad' | 'exact';
  cropTop: number;
  pasteX: number;
  pasteY: number;
}

export interface TileCropRect {
  index: number;
  row: number;
  col: number;
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
  filename: string;
}

export function getTileDimensions(mode: ChopMode, tileSize = 1080): TileDimensions {
  if (mode === 'carousel') {
    return { tileW: tileSize, tileH: tileSize };
  }
  return { tileW: tileSize, tileH: Math.floor((tileSize * 4) / 3) };
}

export function computeCanvasLayout(
  srcWidth: number,
  srcHeight: number,
  cols: number,
  rows: number,
  tileW: number,
  tileH: number,
  fitStrategy: FitStrategy = 'smart-pad'
): CanvasLayout {
  if (srcWidth <= 0 || srcHeight <= 0) {
    throw new Error('Source image dimensions must be positive');
  }
  if (cols <= 0 || rows <= 0 || tileW <= 0 || tileH <= 0) {
    throw new Error('Grid and tile dimensions must be positive');
  }

  const canvasW = cols * tileW;
  const canvasH = rows * tileH;

  if (fitStrategy === 'cover') {
    const scale = Math.max(canvasW / srcWidth, canvasH / srcHeight);
    const scaledW = Math.round(srcWidth * scale);
    const scaledH = Math.round(srcHeight * scale);
    const pasteX = Math.floor((canvasW - scaledW) / 2);
    const pasteY = Math.floor((canvasH - scaledH) / 2);
    const fitKind = scaledW === canvasW && scaledH === canvasH ? 'exact' : 'crop';
    return {
      canvasW,
      canvasH,
      scaledW,
      scaledH,
      fitKind,
      cropTop: pasteY < 0 ? -pasteY : 0,
      pasteX,
      pasteY,
    };
  }

  // Exact parity with chop_web.py build_canvas()
  const scale = canvasW / srcWidth;
  const scaledW = canvasW;
  const scaledH = Math.round(srcHeight * scale);

  if (scaledH > canvasH) {
    const cropTop = Math.floor((scaledH - canvasH) / 2);
    return {
      canvasW,
      canvasH,
      scaledW,
      scaledH,
      fitKind: 'crop',
      cropTop,
      pasteX: 0,
      pasteY: -cropTop,
    };
  }

  const pasteY = Math.floor((canvasH - scaledH) / 2);
  return {
    canvasW,
    canvasH,
    scaledW,
    scaledH,
    fitKind: scaledH === canvasH ? 'exact' : 'pad',
    cropTop: 0,
    pasteX: 0,
    pasteY,
  };
}

export function formatPieceNumber(index: number): string {
  return String(index).padStart(2, '0');
}

export function formatPieceFilename(index: number): string {
  return `piece_${formatPieceNumber(index)}.png`;
}

export function getPostOrder(mode: ChopMode, count: number): number[] {
  if (count <= 0) return [];
  if (mode === 'carousel') {
    return Array.from({ length: count }, (_, i) => i + 1);
  }
  return Array.from({ length: count }, (_, i) => count - i);
}

export function getPostStepNumber(mode: ChopMode, pieceIndex: number, count: number): number {
  if (mode === 'carousel') {
    return pieceIndex;
  }
  return count - pieceIndex + 1;
}

export function getPostingInstruction(mode: ChopMode, count: number): string {
  const lastLabel = formatPieceNumber(count);
  if (mode === 'grid') {
    return `Post the newest first: ${lastLabel} first, 01 last.`;
  }
  return `Post in order: 01 first, ${lastLabel} last.`;
}

export function sanitizeStem(filename: string): string {
  const base = filename.split(/[\\/]/).pop() ?? '';
  const dotIdx = base.lastIndexOf('.');
  const rawStem = dotIdx > 0 ? base.slice(0, dotIdx) : base;
  const cleaned = rawStem.replace(/[^A-Za-z0-9_-]/g, '_');
  return cleaned || 'image';
}

export function buildArchiveName(
  filename: string,
  mode: ChopMode,
  timestampSec = Math.floor(Date.now() / 1000)
): string {
  return `${sanitizeStem(filename)}_${timestampSec}_${mode}`;
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  const toHex = (n: number) => clamp(n).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function computeTileCropRects(
  cols: number,
  rows: number,
  tileW: number,
  tileH: number
): TileCropRect[] {
  const rects: TileCropRect[] = [];
  let index = 1;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      rects.push({
        index,
        row: r,
        col: c,
        x: c * tileW,
        y: r * tileH,
        width: tileW,
        height: tileH,
        label: formatPieceNumber(index),
        filename: formatPieceFilename(index),
      });
      index += 1;
    }
  }
  return rects;
}
