import React, { useState } from 'react';
import { ImagePlus, Scissors, RotateCcw } from 'lucide-react';
import {
  ChopMode,
  FitStrategy,
  GRID_PRESETS,
  TILE_SIZES,
} from '../utils/chopLogic';
import { LoadedImageSource } from '../utils/imageProcessor';
import { SAMPLE_ARTWORKS, SampleArtwork } from '../data/samples';

interface ControlSidebarProps {
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  source: LoadedImageSource | null;
  mode: ChopMode;
  presetId: string;
  tileSize: number;
  fitStrategy: FitStrategy;
  fillHex: string;
  isProcessing: boolean;
  onFileSelected: (file: File) => void;
  onSampleSelected: (sample: SampleArtwork) => void;
  onModeChange: (mode: ChopMode) => void;
  onPresetChange: (presetId: string) => void;
  onTileSizeChange: (tileSize: number) => void;
  onFitStrategyChange: (strategy: FitStrategy) => void;
  onFillHexChange: (hex: string) => void;
  onResetFillHex: () => void;
  onChopSubmit: () => void;
}

export function ControlSidebar({
  fileInputRef,
  source,
  mode,
  presetId,
  tileSize,
  fitStrategy,
  fillHex,
  isProcessing,
  onFileSelected,
  onSampleSelected,
  onModeChange,
  onPresetChange,
  onTileSizeChange,
  onFitStrategyChange,
  onFillHexChange,
  onResetFillHex,
  onChopSubmit,
}: ControlSidebarProps) {
  const [isDragging, setIsDragging] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileSelected(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onFileSelected(file);
    }
  };

  return (
    <aside className="w-full lg:w-[380px] shrink-0 space-y-6">
      <div className="rounded-xl border border-zinc-800 bg-[#141416] p-5 space-y-5">
        {/* Image Upload Dropzone */}
        <div>
          <div className="mb-2 flex items-baseline justify-between gap-2">
            <label
              htmlFor="chop-file-input"
              className="text-sm font-semibold text-zinc-100"
            >
              Source image
            </label>
            {source && (
              <span className="text-xs font-mono tabular-nums text-zinc-400">
                {source.width} × {source.height} px
              </span>
            )}
          </div>

          <input
            ref={fileInputRef}
            id="chop-file-input"
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="sr-only"
          />

          <label
            htmlFor="chop-file-input"
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`group flex cursor-pointer items-center gap-3.5 rounded-lg border border-dashed p-3.5 transition-colors focus-within:ring-2 focus-within:ring-emerald-500 ${
              isDragging
                ? 'border-emerald-500 bg-emerald-500/10'
                : 'border-zinc-700 bg-[#101012] hover:border-zinc-500'
            }`}
          >
            {source ? (
              <img
                src={source.url}
                alt={source.name}
                referrerPolicy="no-referrer"
                className="h-14 w-14 shrink-0 rounded object-cover border border-zinc-800 bg-zinc-900"
              />
            ) : (
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded border border-zinc-800 bg-zinc-900 text-zinc-400 group-hover:text-zinc-200">
                <ImagePlus className="h-5 w-5" aria-hidden="true" />
              </div>
            )}

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-zinc-100">
                {source ? source.name : 'Choose or drop an image'}
              </p>
              <p className="mt-0.5 text-xs text-zinc-400">
                {source
                  ? 'Click or drop a new file to replace'
                  : 'PNG, JPG, WebP · Processed locally'}
              </p>
            </div>
          </label>
        </div>

        {/* Mode Selector */}
        <div>
          <span
            id="chop-mode-label"
            className="mb-2 block text-sm font-semibold text-zinc-100"
          >
            Slicing mode
          </span>
          <div
            role="group"
            aria-labelledby="chop-mode-label"
            className="grid grid-cols-2 gap-1 rounded-lg bg-[#0E0E10] p-1 border border-zinc-800"
          >
            <button
              type="button"
              onClick={() => onModeChange('grid')}
              aria-pressed={mode === 'grid'}
              className={`min-h-[40px] rounded-md px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                mode === 'grid'
                  ? 'bg-zinc-100 text-zinc-950'
                  : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              Profile grid (3:4)
            </button>
            <button
              type="button"
              onClick={() => onModeChange('carousel')}
              aria-pressed={mode === 'carousel'}
              className={`min-h-[40px] rounded-md px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                mode === 'carousel'
                  ? 'bg-zinc-100 text-zinc-950'
                  : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              Carousel (1:1)
            </button>
          </div>
          <p className="mt-1.5 text-xs text-zinc-400">
            {mode === 'grid'
              ? 'Portrait 3:4 tiles · Post 09 first so 01 sits top-left.'
              : 'Square 1:1 tiles · Post 01 first through last.'}
          </p>
        </div>

        {/* Grid Preset & Tile Size */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="grid-preset-select"
              className="mb-1.5 block text-xs font-medium text-zinc-300"
            >
              Grid layout
            </label>
            <select
              id="grid-preset-select"
              value={presetId}
              onChange={(e) => onPresetChange(e.target.value)}
              className="min-h-[40px] w-full rounded-lg border border-zinc-700 bg-[#101012] px-3 py-2 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            >
              {GRID_PRESETS.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="tile-size-select"
              className="mb-1.5 block text-xs font-medium text-zinc-300"
            >
              Tile width
            </label>
            <select
              id="tile-size-select"
              value={tileSize}
              onChange={(e) => onTileSizeChange(Number(e.target.value))}
              className="min-h-[40px] w-full rounded-lg border border-zinc-700 bg-[#101012] px-3 py-2 text-sm text-zinc-100 tabular-nums focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            >
              {TILE_SIZES.map((size) => (
                <option key={size} value={size}>
                  {size} px
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Fit & Edge Padding */}
        <div className="space-y-2.5 border-t border-zinc-800/80 pt-4">
          <div className="flex items-center justify-between gap-2">
            <span
              id="fit-strategy-label"
              className="text-xs font-medium text-zinc-300"
            >
              Canvas framing
            </span>
            <span className="text-xs text-zinc-500">
              {fitStrategy === 'smart-pad' ? 'Preserves full width' : 'Fills all tiles'}
            </span>
          </div>

          <div
            role="group"
            aria-labelledby="fit-strategy-label"
            className="grid grid-cols-2 gap-1 rounded-lg bg-[#0E0E10] p-1 border border-zinc-800"
          >
            <button
              type="button"
              onClick={() => onFitStrategyChange('smart-pad')}
              aria-pressed={fitStrategy === 'smart-pad'}
              className={`min-h-[38px] rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                fitStrategy === 'smart-pad'
                  ? 'bg-zinc-800 text-zinc-100'
                  : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              Smart pad (0,0)
            </button>
            <button
              type="button"
              onClick={() => onFitStrategyChange('cover')}
              aria-pressed={fitStrategy === 'cover'}
              className={`min-h-[38px] rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                fitStrategy === 'cover'
                  ? 'bg-zinc-800 text-zinc-100'
                  : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              Center crop
            </button>
          </div>

          {fitStrategy === 'smart-pad' && (
            <div className="flex items-center justify-between gap-3 pt-1">
              <label
                htmlFor="edge-fill-color"
                className="text-xs text-zinc-400"
              >
                Padding color
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="edge-fill-color"
                  type="color"
                  value={fillHex}
                  onChange={(e) => onFillHexChange(e.target.value)}
                  aria-label="Padding fill color"
                  className="h-7 w-7 cursor-pointer rounded border border-zinc-700 bg-transparent p-0"
                />
                <span className="font-mono text-xs uppercase tabular-nums text-zinc-300">
                  {fillHex}
                </span>
                {source && fillHex.toLowerCase() !== source.sampledHex.toLowerCase() && (
                  <button
                    type="button"
                    onClick={onResetFillHex}
                    title="Reset to top-left pixel color"
                    aria-label="Reset padding color to sampled top-left pixel"
                    className="inline-flex items-center gap-1 rounded px-1.5 py-1 text-xs text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    Auto
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Primary Action */}
        <button
          type="button"
          onClick={onChopSubmit}
          disabled={!source || isProcessing}
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
        >
          <Scissors className="h-4 w-4" aria-hidden="true" />
          {isProcessing ? 'Slicing image...' : 'Chop image'}
        </button>
      </div>

      {/* Quick Sample Artworks */}
      <section
        id="samples"
        aria-labelledby="samples-heading"
        className="rounded-xl border border-zinc-800 bg-[#141416] p-5"
      >
        <div className="mb-3 flex items-baseline justify-between gap-2">
          <h2 id="samples-heading" className="text-sm font-semibold text-zinc-100">
            Sample artworks
          </h2>
          <span className="text-xs text-zinc-400">One-click test</span>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          {SAMPLE_ARTWORKS.map((sample) => {
            const isActive = source?.name === sample.filename;
            return (
              <button
                key={sample.id}
                type="button"
                onClick={() => onSampleSelected(sample)}
                aria-label={`Load sample ${sample.title} (${sample.aspectLabel})`}
                aria-pressed={isActive}
                className={`group text-left rounded-lg border p-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                  isActive
                    ? 'border-emerald-500 bg-emerald-500/10'
                    : 'border-zinc-800 bg-[#101012] hover:border-zinc-600'
                }`}
              >
                <div className="aspect-square w-full overflow-hidden rounded bg-zinc-900">
                  <img
                    src={sample.url}
                    alt={sample.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                  />
                </div>
                <p className="mt-1.5 truncate text-xs font-medium text-zinc-200">
                  {sample.title}
                </p>
                <p className="truncate text-[11px] text-zinc-400">
                  {sample.aspectLabel}
                </p>
              </button>
            );
          })}
        </div>
      </section>
    </aside>
  );
}
