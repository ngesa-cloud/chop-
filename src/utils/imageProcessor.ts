import JSZip from 'jszip';
import {
  ChopMode,
  FitStrategy,
  buildArchiveName,
  computeCanvasLayout,
  computeTileCropRects,
  getPostOrder,
  getTileDimensions,
  rgbToHex,
} from './chopLogic';

export interface LoadedImageSource {
  name: string;
  url: string;
  width: number;
  height: number;
  sampledHex: string;
  element: HTMLImageElement;
  revokeOnCleanup: boolean;
}

export interface SlicedPiece {
  index: number;
  row: number;
  col: number;
  label: string;
  filename: string;
  width: number;
  height: number;
  blob: Blob;
  url: string;
}

export interface ChopResult {
  archiveName: string;
  mode: ChopMode;
  cols: number;
  rows: number;
  tileW: number;
  tileH: number;
  canvasW: number;
  canvasH: number;
  fitKind: 'crop' | 'pad' | 'exact';
  fillHex: string;
  postOrder: number[];
  previewUrl: string;
  pieces: SlicedPiece[];
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode image file.'));
    img.src = src;
  });
}

function sampleTopLeftHex(img: HTMLImageElement): string {
  const sampleCanvas = document.createElement('canvas');
  sampleCanvas.width = 1;
  sampleCanvas.height = 1;
  const ctx = sampleCanvas.getContext('2d');
  if (!ctx) return '#121212';
  ctx.drawImage(img, 0, 0, 1, 1, 0, 0, 1, 1);
  const pixel = ctx.getImageData(0, 0, 1, 1).data;
  return rgbToHex(pixel[0], pixel[1], pixel[2]);
}

export async function loadImageFromFile(file: File): Promise<LoadedImageSource> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (PNG, JPG, WebP, or GIF).');
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const element = await loadImageElement(objectUrl);
    const sampledHex = sampleTopLeftHex(element);
    return {
      name: file.name || 'uploaded_image.png',
      url: objectUrl,
      width: element.naturalWidth,
      height: element.naturalHeight,
      sampledHex,
      element,
      revokeOnCleanup: true,
    };
  } catch (err) {
    URL.revokeObjectURL(objectUrl);
    throw err;
  }
}

export async function loadImageFromUrl(url: string, name: string): Promise<LoadedImageSource> {
  const element = await loadImageElement(url);
  const sampledHex = sampleTopLeftHex(element);
  return {
    name,
    url,
    width: element.naturalWidth,
    height: element.naturalHeight,
    sampledHex,
    element,
    revokeOnCleanup: false,
  };
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Failed to encode PNG tile.'));
        return;
      }
      resolve(blob);
    }, 'image/png');
  });
}

export interface ChopOptions {
  mode: ChopMode;
  cols: number;
  rows: number;
  tileSize: number;
  fitStrategy: FitStrategy;
  fillHex: string;
}

export async function sliceImageSource(
  source: LoadedImageSource,
  options: ChopOptions
): Promise<ChopResult> {
  const { mode, cols, rows, tileSize, fitStrategy, fillHex } = options;
  const { tileW, tileH } = getTileDimensions(mode, tileSize);
  const layout = computeCanvasLayout(
    source.width,
    source.height,
    cols,
    rows,
    tileW,
    tileH,
    fitStrategy
  );

  // Build master canvas at full target resolution
  const masterCanvas = document.createElement('canvas');
  masterCanvas.width = layout.canvasW;
  masterCanvas.height = layout.canvasH;
  const masterCtx = masterCanvas.getContext('2d');
  if (!masterCtx) {
    throw new Error('Canvas 2D context is unavailable.');
  }

  masterCtx.fillStyle = fillHex;
  masterCtx.fillRect(0, 0, layout.canvasW, layout.canvasH);
  masterCtx.imageSmoothingEnabled = true;
  masterCtx.imageSmoothingQuality = 'high';
  masterCtx.drawImage(
    source.element,
    layout.pasteX,
    layout.pasteY,
    layout.scaledW,
    layout.scaledH
  );

  // Build scaled preview image for Source Fit overlay inspection
  const previewMaxW = 900;
  const previewScale = Math.min(1, previewMaxW / layout.canvasW);
  const previewCanvas = document.createElement('canvas');
  previewCanvas.width = Math.round(layout.canvasW * previewScale);
  previewCanvas.height = Math.round(layout.canvasH * previewScale);
  const previewCtx = previewCanvas.getContext('2d');
  if (!previewCtx) {
    throw new Error('Preview canvas context is unavailable.');
  }
  previewCtx.imageSmoothingEnabled = true;
  previewCtx.imageSmoothingQuality = 'high';
  previewCtx.drawImage(masterCanvas, 0, 0, previewCanvas.width, previewCanvas.height);
  const previewBlob = await canvasToBlob(previewCanvas);
  const previewUrl = URL.createObjectURL(previewBlob);

  // Slice individual tiles
  const rects = computeTileCropRects(cols, rows, tileW, tileH);
  const tileCanvas = document.createElement('canvas');
  tileCanvas.width = tileW;
  tileCanvas.height = tileH;
  const tileCtx = tileCanvas.getContext('2d');
  if (!tileCtx) {
    URL.revokeObjectURL(previewUrl);
    throw new Error('Tile canvas context is unavailable.');
  }

  const pieces: SlicedPiece[] = [];
  try {
    for (const rect of rects) {
      tileCtx.clearRect(0, 0, tileW, tileH);
      tileCtx.drawImage(
        masterCanvas,
        rect.x,
        rect.y,
        rect.width,
        rect.height,
        0,
        0,
        rect.width,
        rect.height
      );
      const blob = await canvasToBlob(tileCanvas);
      const url = URL.createObjectURL(blob);
      pieces.push({
        index: rect.index,
        row: rect.row,
        col: rect.col,
        label: rect.label,
        filename: rect.filename,
        width: rect.width,
        height: rect.height,
        blob,
        url,
      });
    }
  } catch (err) {
    URL.revokeObjectURL(previewUrl);
    for (const piece of pieces) {
      URL.revokeObjectURL(piece.url);
    }
    throw err;
  }

  return {
    archiveName: buildArchiveName(source.name, mode),
    mode,
    cols,
    rows,
    tileW,
    tileH,
    canvasW: layout.canvasW,
    canvasH: layout.canvasH,
    fitKind: layout.fitKind,
    fillHex,
    postOrder: getPostOrder(mode, pieces.length),
    previewUrl,
    pieces,
  };
}

export function revokeChopResult(result: ChopResult | null) {
  if (!result) return;
  URL.revokeObjectURL(result.previewUrl);
  for (const piece of result.pieces) {
    URL.revokeObjectURL(piece.url);
  }
}

export async function buildPiecesZipBlob(pieces: SlicedPiece[]): Promise<Blob> {
  const zip = new JSZip();
  for (const piece of pieces) {
    zip.file(piece.filename, piece.blob);
  }
  return zip.generateAsync({ type: 'blob' });
}

export function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
