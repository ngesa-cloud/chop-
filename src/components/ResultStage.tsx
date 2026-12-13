import React, { useState } from 'react';
import {
  AlertCircle,
  Download,
  Expand,
  Grid3X3,
  Layers,
  Upload,
  X,
} from 'lucide-react';
import {
  formatPieceNumber,
  getPostStepNumber,
  getPostingInstruction,
} from '../utils/chopLogic';
import { ChopResult, SlicedPiece } from '../utils/imageProcessor';
import { SAMPLE_ARTWORKS, SampleArtwork } from '../data/samples';

interface ResultStageProps {
  result: ChopResult | null;
  isProcessing: boolean;
  isDownloadingZip: boolean;
  errorMessage: string | null;
  onDismissError: () => void;
  onUploadClick: () => void;
  onSampleSelected: (sample: SampleArtwork) => void;
  onDownloadPiece: (piece: SlicedPiece) => void;
  onDownloadAllZip: () => void;
  onInspectPiece: (index: number) => void;
}

export function ResultStage({
  result,
  isProcessing,
  isDownloadingZip,
  errorMessage,
  onDismissError,
  onUploadClick,
  onSampleSelected,
  onDownloadPiece,
  onDownloadAllZip,
  onInspectPiece,
}: ResultStageProps) {
  const [activeTab, setActiveTab] = useState<'tiles' | 'overlay'>('tiles');

  return (
    <div id="result-stage" className="min-w-0 flex-1 space-y-5">
      {errorMessage && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-xl border border-red-500/40 bg-red-950/40 px-4 py-3 text-sm text-red-200"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={onDismissError}
            aria-label="Dismiss error"
            className="rounded p-1 text-red-300 hover:bg-red-900/50 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {!result && !isProcessing && (
        <section
          aria-label="Getting started"
          className="flex min-h-[540px] flex-col items-center justify-center rounded-xl border border-zinc-800 bg-[#141416] px-6 py-12 text-center"
        >
          <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-xl border border-zinc-800 bg-[#101012] text-zinc-300">
            <Grid3X3 className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="max-w-md text-2xl font-bold tracking-tight text-zinc-100 [text-wrap:balance]">
            Slice any image into a seamless Instagram grid
          </h1>
          <p className="mt-2.5 max-w-md text-sm leading-relaxed text-zinc-400">
            Upload a photograph or pick a sample below. Wide images are padded automatically using their top-left corner color so no artwork gets lost.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onUploadClick}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-emerald-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              Upload Image
            </button>
            <button
              type="button"
              onClick={() => onSampleSelected(SAMPLE_ARTWORKS[0])}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-zinc-700 bg-[#101012] px-5 py-2.5 text-sm font-semibold text-zinc-200 transition-colors hover:border-zinc-500 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            >
              Try {SAMPLE_ARTWORKS[0].title}
            </button>
          </div>
        </section>
      )}

      {isProcessing && !result && (
        <section
          aria-busy="true"
          aria-label="Slicing image"
          className="flex min-h-[540px] flex-col items-center justify-center rounded-xl border border-zinc-800 bg-[#141416] p-8 text-center"
        >
          <p className="text-sm font-medium text-zinc-200">
            Slicing high-resolution PNG pieces...
          </p>
        </section>
      )}

      {result && (
        <section
          aria-label="Sliced output"
          aria-busy={isProcessing}
          className="rounded-xl border border-zinc-800 bg-[#141416] p-5 sm:p-6 space-y-5"
        >
          {/* Result Summary & ZIP CTA */}
          <div className="flex flex-col gap-4 border-b border-zinc-800/80 pb-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-xl font-bold tracking-tight text-zinc-100 tabular-nums">
                Done: {result.tileW}×{result.tileH} per piece
              </h1>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-zinc-400 tabular-nums">
                <span>{result.pieces.length} PNG pieces</span>
                <span aria-hidden="true">·</span>
                <span>
                  {result.canvasW} × {result.canvasH} px master
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {result.fitKind === 'pad'
                    ? `Smart padded (${result.fillHex})`
                    : result.fitKind === 'crop'
                    ? 'Center cropped'
                    : 'Exact aspect fit'}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onDownloadAllZip}
              disabled={isDownloadingZip}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-zinc-100 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-white disabled:opacity-60 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              {isDownloadingZip ? 'Packing ZIP...' : 'Download all as ZIP'}
            </button>
          </div>

          {/* Post Order & View Switcher */}
          <div className="flex flex-col gap-3 rounded-lg border border-zinc-800 bg-[#101012] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p
                data-testid="post-order-sequence"
                className="font-mono text-sm font-medium tracking-wide text-emerald-400 tabular-nums"
              >
                {result.postOrder.map((n) => formatPieceNumber(n)).join(' → ')}
              </p>
              <p className="mt-1 text-xs text-zinc-400">
                {getPostingInstruction(result.mode, result.pieces.length)}
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Preview mode"
              className="inline-flex self-start rounded-lg border border-zinc-800 bg-[#141416] p-1 shrink-0"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'tiles'}
                onClick={() => setActiveTab('tiles')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                  activeTab === 'tiles'
                    ? 'bg-zinc-800 text-zinc-100'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                <Grid3X3 className="h-3.5 w-3.5" aria-hidden="true" />
                Sliced grid
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'overlay'}
                onClick={() => setActiveTab('overlay')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                  activeTab === 'overlay'
                    ? 'bg-zinc-800 text-zinc-100'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                Source fit
              </button>
            </div>
          </div>

          {/* Active Tab View */}
          {activeTab === 'tiles' ? (
            <div
              data-testid="sliced-tiles-grid"
              style={{
                gridTemplateColumns: `repeat(${result.cols}, minmax(0, 1fr))`,
              }}
              className="mx-auto grid max-w-[520px] gap-2"
            >
              {result.pieces.map((piece, idx) => {
                const postStep = getPostStepNumber(
                  result.mode,
                  piece.index,
                  result.pieces.length
                );
                return (
                  <article
                    key={piece.filename}
                    className="group rounded-lg border border-zinc-800 bg-[#101012] p-1.5 transition-colors hover:border-zinc-700"
                  >
                    <button
                      type="button"
                      onClick={() => onInspectPiece(idx)}
                      aria-label={`Inspect piece ${piece.label}`}
                      className={`relative block w-full overflow-hidden rounded bg-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                        result.mode === 'grid' ? 'aspect-[3/4]' : 'aspect-square'
                      }`}
                    >
                      <img
                        src={piece.url}
                        alt={`Piece ${piece.label} (${piece.width} by ${piece.height})`}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute left-1.5 top-1.5 rounded bg-black/75 px-1.5 py-0.5 font-mono text-xs font-semibold text-white tabular-nums">
                        {piece.label}
                      </span>
                      <span className="absolute right-1.5 top-1.5 rounded bg-black/75 p-1 text-zinc-200 opacity-0 transition-opacity group-hover:opacity-100">
                        <Expand className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </button>

                    <div className="mt-1.5 flex items-center justify-between gap-2 px-1 py-0.5">
                      <span className="text-xs text-zinc-400 tabular-nums">
                        Post #{postStep}
                      </span>
                      <button
                        type="button"
                        onClick={() => onDownloadPiece(piece)}
                        aria-label={`Save ${piece.filename}`}
                        className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-emerald-400 transition-colors hover:bg-emerald-500/10 hover:text-emerald-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                      >
                        <Download className="h-3 w-3" aria-hidden="true" />
                        Save
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="mx-auto max-w-[520px]">
              <div className="relative overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950">
                <img
                  src={result.previewUrl}
                  alt="Master canvas with cut-line overlay"
                  referrerPolicy="no-referrer"
                  className="block w-full h-auto"
                />
                {/* Hairline Cut Grid Overlay */}
                <div
                  aria-hidden="true"
                  style={{
                    gridTemplateColumns: `repeat(${result.cols}, minmax(0, 1fr))`,
                    gridTemplateRows: `repeat(${result.rows}, minmax(0, 1fr))`,
                  }}
                  className="pointer-events-none absolute inset-0 grid"
                >
                  {result.pieces.map((piece) => (
                    <div
                      key={piece.filename}
                      className="relative border border-emerald-400/50"
                    >
                      <span className="absolute left-2 top-2 rounded bg-black/75 px-1.5 py-0.5 font-mono text-xs font-semibold text-white tabular-nums">
                        {piece.label}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <p className="mt-2.5 text-center text-xs text-zinc-400">
                Master canvas ({result.canvasW} × {result.canvasH} px) showing exact cut boundaries.
              </p>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
