import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildArchiveName,
  computeCanvasLayout,
  computeTileCropRects,
  formatPieceFilename,
  formatPieceNumber,
  getPostOrder,
  getPostStepNumber,
  getPostingInstruction,
  getTileDimensions,
  rgbToHex,
  sanitizeStem,
} from './chopLogic';

test('getTileDimensions produces 3:4 for grid and 1:1 for carousel', () => {
  assert.deepEqual(getTileDimensions('grid', 1080), { tileW: 1080, tileH: 1440 });
  assert.deepEqual(getTileDimensions('carousel', 1080), { tileW: 1080, tileH: 1080 });
  assert.deepEqual(getTileDimensions('grid', 720), { tileW: 720, tileH: 960 });
});

test('computeCanvasLayout pads wide images vertically in smart-pad mode', () => {
  const layout = computeCanvasLayout(1920, 1080, 3, 3, 1080, 1440, 'smart-pad');
  assert.equal(layout.canvasW, 3240);
  assert.equal(layout.canvasH, 4320);
  assert.equal(layout.scaledW, 3240);
  assert.equal(layout.scaledH, 1823);
  assert.equal(layout.fitKind, 'pad');
  assert.equal(layout.cropTop, 0);
  assert.equal(layout.pasteX, 0);
  assert.equal(layout.pasteY, 1248);
});

test('computeCanvasLayout crops tall images vertically in smart-pad mode', () => {
  const layout = computeCanvasLayout(1000, 3000, 3, 3, 1080, 1440, 'smart-pad');
  assert.equal(layout.canvasW, 3240);
  assert.equal(layout.canvasH, 4320);
  assert.equal(layout.scaledH, 9720);
  assert.equal(layout.fitKind, 'crop');
  assert.equal(layout.cropTop, 2700);
  assert.equal(layout.pasteY, -2700);
});

test('computeCanvasLayout matches exact aspect fit without padding or cropping', () => {
  const layout = computeCanvasLayout(3000, 4000, 3, 3, 1080, 1440, 'smart-pad');
  assert.equal(layout.fitKind, 'exact');
  assert.equal(layout.pasteY, 0);
  assert.equal(layout.cropTop, 0);
});

test('computeCanvasLayout cover strategy scales to fill canvas on wide images', () => {
  const layout = computeCanvasLayout(1920, 1080, 3, 3, 1080, 1440, 'cover');
  assert.equal(layout.fitKind, 'crop');
  assert.equal(layout.scaledH, 4320);
  assert.equal(layout.scaledW, 7680);
  assert.equal(layout.pasteX, -2220);
  assert.equal(layout.pasteY, 0);
});

test('getPostOrder and getPostStepNumber reflect Instagram upload sequence', () => {
  assert.deepEqual(getPostOrder('grid', 9), [9, 8, 7, 6, 5, 4, 3, 2, 1]);
  assert.deepEqual(getPostOrder('carousel', 9), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.equal(getPostStepNumber('grid', 9, 9), 1);
  assert.equal(getPostStepNumber('grid', 1, 9), 9);
  assert.equal(getPostStepNumber('carousel', 1, 9), 1);
  assert.equal(getPostStepNumber('carousel', 9, 9), 9);
});

test('formatting, filenames, and sanitization match chop_web.py', () => {
  assert.equal(formatPieceNumber(1), '01');
  assert.equal(formatPieceNumber(9), '09');
  assert.equal(formatPieceFilename(4), 'piece_04.png');
  assert.equal(sanitizeStem('my cool photo (final).jpg'), 'my_cool_photo__final_');
  assert.equal(sanitizeStem('.png'), '_png');
  assert.equal(buildArchiveName('sunset beach.png', 'grid', 1700000000), 'sunset_beach_1700000000_grid');
  assert.equal(rgbToHex(18, 18, 18), '#121212');
  assert.equal(getPostingInstruction('grid', 9), 'Post the newest first: 09 first, 01 last.');
  assert.equal(getPostingInstruction('carousel', 9), 'Post in order: 01 first, 09 last.');
});

test('computeTileCropRects generates row-major tile rects', () => {
  const rects = computeTileCropRects(3, 2, 1080, 1440);
  assert.equal(rects.length, 6);
  assert.deepEqual(rects[0], {
    index: 1,
    row: 0,
    col: 0,
    x: 0,
    y: 0,
    width: 1080,
    height: 1440,
    label: '01',
    filename: 'piece_01.png',
  });
  assert.deepEqual(rects[5], {
    index: 6,
    row: 1,
    col: 2,
    x: 2160,
    y: 1440,
    width: 1080,
    height: 1440,
    label: '06',
    filename: 'piece_06.png',
  });
});
