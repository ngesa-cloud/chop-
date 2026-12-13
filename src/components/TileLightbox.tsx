import React, { useEffect } from 'react';
import { ChevronLeft, ChevronRight, Download, X } from 'lucide-react';
import { getPostStepNumber } from '../utils/chopLogic';
import { ChopResult, SlicedPiece } from '../utils/imageProcessor';

interface TileLightboxProps {
  result: ChopResult;
  pieceIndex: number | null;
  onClose: () => void;
  onSelectIndex: (index: number) => void;
  onDownloadPiece: (piece: SlicedPiece) => void;
}

export function TileLightbox({
  result,
  pieceIndex,
  onClose,
  onSelectIndex,
  onDownloadPiece,
}: TileLightboxProps) {
  const isOpen = pieceIndex !== null && pieceIndex >= 0 && pieceIndex < result.pieces.length;

  useEffect(() => {
    if (!isOpen || pieceIndex === null) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft') {
        onSelectIndex((pieceIndex - 1 + result.pieces.length) % result.pieces.length);
      } else if (e.key === 'ArrowRight') {
        onSelectIndex((pieceIndex + 1) % result.pieces.length);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, pieceIndex, result.pieces.length, onClose, onSelectIndex]);

  if (!isOpen || pieceIndex === null) return null;

  const piece = result.pieces[pieceIndex];
  const postStep = getPostStepNumber(result.mode, piece.index, result.pieces.length);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="lightbox-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-xl rounded-xl border border-zinc-800 bg-[#141416] p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2
              id="lightbox-title"
              className="text-base font-semibold text-zinc-100 font-mono tabular-nums"
            >
              {piece.filename}
            </h2>
            <p className="text-xs text-zinc-400 tabular-nums">
              Piece {piece.label} · Post #{postStep} · {piece.width} × {piece.height} px
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-700 text-zinc-300 hover:bg-zinc-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex max-h-[65vh] items-center justify-center overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950 p-2">
          <img
            src={piece.url}
            alt={`Full preview of ${piece.filename}`}
            referrerPolicy="no-referrer"
            className="max-h-[60vh] w-auto rounded object-contain"
          />
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                onSelectIndex(
                  (pieceIndex - 1 + result.pieces.length) % result.pieces.length
                )
              }
              aria-label="Previous piece"
              className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-zinc-700 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              Prev
            </button>
            <button
              type="button"
              onClick={() =>
                onSelectIndex((pieceIndex + 1) % result.pieces.length)
              }
              aria-label="Next piece"
              className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-zinc-700 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
            >
              Next
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onDownloadPiece(piece)}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Save {piece.filename}
          </button>
        </div>
      </div>
    </div>
  );
}
