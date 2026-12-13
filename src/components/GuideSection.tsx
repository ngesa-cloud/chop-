import React from 'react';

export function GuideSection() {
  return (
    <section
      aria-label="Slicing formats and posting order"
      className="mx-auto max-w-[1360px] px-6 py-12 border-t border-zinc-800/80"
    >
      <div className="grid gap-8 md:grid-cols-3">
        <article id="post-order" className="space-y-2">
          <h2 className="text-base font-semibold text-zinc-100">
            01. Profile grid posting order
          </h2>
          <p className="text-sm leading-relaxed text-zinc-400">
            Instagram adds new posts to the top-left of your profile. When slicing in Profile grid (3:4) mode, upload{' '}
            <span className="font-mono text-zinc-200">piece_09.png</span> first and work backward to{' '}
            <span className="font-mono text-zinc-200">piece_01.png</span> so the full composition aligns.
          </p>
        </article>

        <article id="formats" className="space-y-2">
          <h2 className="text-base font-semibold text-zinc-100">
            02. Seamless carousel slides
          </h2>
          <p className="text-sm leading-relaxed text-zinc-400">
            Carousel mode exports crisp{' '}
            <span className="font-mono tabular-nums text-zinc-200">1080 × 1080</span>{' '}
            square tiles sequenced{' '}
            <span className="font-mono text-zinc-200">01 → 09</span>{' '}
            left to right. Select them in order in a single multi-image post for edge-to-edge swipeable panoramas.
          </p>
        </article>

        <article className="space-y-2">
          <h2 className="text-base font-semibold text-zinc-100">
            03. Smart edge padding
          </h2>
          <p className="text-sm leading-relaxed text-zinc-400">
            Wide artwork is never clipped on the sides. Chop UI samples the top-left pixel{' '}
            <span className="font-mono text-zinc-200">(0, 0)</span>{' '}
            and fills vertical margins seamlessly, or lets you switch to Center crop anytime.
          </p>
        </article>
      </div>
    </section>
  );
}
