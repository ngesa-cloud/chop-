import React, { useCallback, useEffect, useRef, useState } from 'react';
import { TopBar } from './components/TopBar';
import { ControlSidebar } from './components/ControlSidebar';
import { ResultStage } from './components/ResultStage';
import { TileLightbox } from './components/TileLightbox';
import { GuideSection } from './components/GuideSection';
import {
  ChopMode,
  FitStrategy,
  GRID_PRESETS,
} from './utils/chopLogic';
import {
  ChopResult,
  LoadedImageSource,
  SlicedPiece,
  buildPiecesZipBlob,
  loadImageFromFile,
  loadImageFromUrl,
  revokeChopResult,
  sliceImageSource,
  triggerBlobDownload,
} from './utils/imageProcessor';
import { SampleArtwork } from './data/samples';

export default function App() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const requestIdRef = useRef(0);
  const sourceRef = useRef<LoadedImageSource | null>(null);
  const resultRef = useRef<ChopResult | null>(null);

  const [source, setSource] = useState<LoadedImageSource | null>(null);
  const [result, setResult] = useState<ChopResult | null>(null);
  const [mode, setMode] = useState<ChopMode>('grid');
  const [presetId, setPresetId] = useState<string>('3x3');
  const [tileSize, setTileSize] = useState<number>(1080);
  const [fitStrategy, setFitStrategy] = useState<FitStrategy>('smart-pad');
  const [fillHex, setFillHex] = useState<string>('#121212');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isDownloadingZip, setIsDownloadingZip] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useEffect(() => {
    return () => {
      if (sourceRef.current?.revokeOnCleanup) {
        URL.revokeObjectURL(sourceRef.current.url);
      }
      revokeChopResult(resultRef.current);
    };
  }, []);

  const getPreset = useCallback((id: string) => {
    return GRID_PRESETS.find((p) => p.id === id) ?? GRID_PRESETS[0];
  }, []);

  const runSlice = useCallback(
    async (
      targetSource: LoadedImageSource,
      nextMode: ChopMode,
      nextPresetId: string,
      nextTileSize: number,
      nextFitStrategy: FitStrategy,
      nextFillHex: string
    ) => {
      const reqId = ++requestIdRef.current;
      const preset = getPreset(nextPresetId);
      setIsProcessing(true);
      setErrorMessage(null);

      try {
        const sliced = await sliceImageSource(targetSource, {
          mode: nextMode,
          cols: preset.cols,
          rows: preset.rows,
          tileSize: nextTileSize,
          fitStrategy: nextFitStrategy,
          fillHex: nextFillHex,
        });

        if (reqId !== requestIdRef.current) {
          revokeChopResult(sliced);
          return;
        }

        revokeChopResult(resultRef.current);
        resultRef.current = sliced;
        setResult(sliced);
        setLightboxIndex(null);
      } catch (err) {
        if (reqId === requestIdRef.current) {
          setErrorMessage(
            err instanceof Error ? err.message : 'Could not process image.'
          );
        }
      } finally {
        if (reqId === requestIdRef.current) {
          setIsProcessing(false);
        }
      }
    },
    [getPreset]
  );

  const replaceSource = useCallback((nextSource: LoadedImageSource) => {
    if (sourceRef.current?.revokeOnCleanup) {
      URL.revokeObjectURL(sourceRef.current.url);
    }
    sourceRef.current = nextSource;
    setSource(nextSource);
    setFillHex(nextSource.sampledHex);
  }, []);

  const handleFileSelected = useCallback(
    async (file: File) => {
      setErrorMessage(null);
      setIsProcessing(true);
      try {
        const loaded = await loadImageFromFile(file);
        replaceSource(loaded);
        await runSlice(
          loaded,
          mode,
          presetId,
          tileSize,
          fitStrategy,
          loaded.sampledHex
        );
      } catch (err) {
        setIsProcessing(false);
        setErrorMessage(
          err instanceof Error ? err.message : 'Could not load image file.'
        );
      }
    },
    [fitStrategy, mode, presetId, replaceSource, runSlice, tileSize]
  );

  const handleSampleSelected = useCallback(
    async (sample: SampleArtwork) => {
      setErrorMessage(null);
      setIsProcessing(true);
      try {
        const loaded = await loadImageFromUrl(sample.url, sample.filename);
        replaceSource(loaded);
        await runSlice(
          loaded,
          mode,
          presetId,
          tileSize,
          fitStrategy,
          loaded.sampledHex
        );
      } catch (err) {
        setIsProcessing(false);
        setErrorMessage(
          err instanceof Error ? err.message : 'Could not load sample image.'
        );
      }
    },
    [fitStrategy, mode, presetId, replaceSource, runSlice, tileSize]
  );

  const handleModeChange = (nextMode: ChopMode) => {
    setMode(nextMode);
    if (source) {
      void runSlice(source, nextMode, presetId, tileSize, fitStrategy, fillHex);
    }
  };

  const handlePresetChange = (nextPresetId: string) => {
    setPresetId(nextPresetId);
    if (source) {
      void runSlice(source, mode, nextPresetId, tileSize, fitStrategy, fillHex);
    }
  };

  const handleTileSizeChange = (nextTileSize: number) => {
    setTileSize(nextTileSize);
    if (source) {
      void runSlice(source, mode, presetId, nextTileSize, fitStrategy, fillHex);
    }
  };

  const handleFitStrategyChange = (nextStrategy: FitStrategy) => {
    setFitStrategy(nextStrategy);
    if (source) {
      void runSlice(source, mode, presetId, tileSize, nextStrategy, fillHex);
    }
  };

  const handleFillHexChange = (nextHex: string) => {
    setFillHex(nextHex);
    if (source) {
      void runSlice(source, mode, presetId, tileSize, fitStrategy, nextHex);
    }
  };

  const handleResetFillHex = () => {
    if (!source) return;
    setFillHex(source.sampledHex);
    void runSlice(
      source,
      mode,
      presetId,
      tileSize,
      fitStrategy,
      source.sampledHex
    );
  };

  const handleChopSubmit = () => {
    if (!source) {
      fileInputRef.current?.click();
      return;
    }
    void runSlice(source, mode, presetId, tileSize, fitStrategy, fillHex).then(
      () => {
        if (window.innerWidth < 1024) {
          document
            .getElementById('result-stage')
            ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
    );
  };

  const handleDownloadPiece = (piece: SlicedPiece) => {
    triggerBlobDownload(piece.blob, piece.filename);
  };

  const handleDownloadAllZip = async () => {
    if (!result || isDownloadingZip) return;
    setIsDownloadingZip(true);
    setErrorMessage(null);
    try {
      const zipBlob = await buildPiecesZipBlob(result.pieces);
      triggerBlobDownload(zipBlob, `${result.archiveName}.zip`);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Failed to create ZIP archive.'
      );
    } finally {
      setIsDownloadingZip(false);
    }
  };

  const openFilePicker = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0B0C] text-zinc-100">
      <TopBar onUploadClick={openFilePicker} />

      <main
        id="studio"
        className="mx-auto flex w-full max-w-[1360px] flex-1 flex-col gap-6 px-6 py-8 lg:flex-row lg:items-start"
      >
        <ControlSidebar
          fileInputRef={fileInputRef}
          source={source}
          mode={mode}
          presetId={presetId}
          tileSize={tileSize}
          fitStrategy={fitStrategy}
          fillHex={fillHex}
          isProcessing={isProcessing}
          onFileSelected={handleFileSelected}
          onSampleSelected={handleSampleSelected}
          onModeChange={handleModeChange}
          onPresetChange={handlePresetChange}
          onTileSizeChange={handleTileSizeChange}
          onFitStrategyChange={handleFitStrategyChange}
          onFillHexChange={handleFillHexChange}
          onResetFillHex={handleResetFillHex}
          onChopSubmit={handleChopSubmit}
        />

        <ResultStage
          result={result}
          isProcessing={isProcessing}
          isDownloadingZip={isDownloadingZip}
          errorMessage={errorMessage}
          onDismissError={() => setErrorMessage(null)}
          onUploadClick={openFilePicker}
          onSampleSelected={handleSampleSelected}
          onDownloadPiece={handleDownloadPiece}
          onDownloadAllZip={handleDownloadAllZip}
          onInspectPiece={(index) => setLightboxIndex(index)}
        />
      </main>

      <GuideSection />

      <footer className="border-t border-zinc-800/80 bg-[#0B0B0C]">
        <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-4 px-6 py-5 text-xs text-zinc-500">
          <span>Chop UI · Client-side image slicing</span>
          <span>Exports lossless PNG tiles &amp; ZIP bundles</span>
        </div>
      </footer>

      {result && (
        <TileLightbox
          result={result}
          pieceIndex={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
          onSelectIndex={setLightboxIndex}
          onDownloadPiece={handleDownloadPiece}
        />
      )}
    </div>
  );
}
