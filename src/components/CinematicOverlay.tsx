import { type RefObject } from 'react';
import { FastForward } from 'lucide-react';
import { CINEMATIC_SCENES, EXPERIENCE_COPY } from '@/src/config/experienceConfig';

interface CinematicOverlayProps {
  activeSceneIndex: number;
  progressBarElRef: RefObject<HTMLDivElement | null>;
  onSkip: () => void;
}

/**
 * Minimal, unobtrusive overlay displayed only during the 5-scene drone reveal.
 * Renders quiet chapter text, a hairline progress track, and a clean Skip Intro button.
 */
export function CinematicOverlay({
  activeSceneIndex,
  progressBarElRef,
  onSkip,
}: CinematicOverlayProps) {
  const scene = CINEMATIC_SCENES[activeSceneIndex] ?? CINEMATIC_SCENES[0];
  const numberLabel = String(scene.index + 1).padStart(2, '0');

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-5 z-20 flex items-end justify-between gap-4 px-5 sm:bottom-7 sm:px-8">
      {/* Quiet chapter indicator & hairline progress bar (unboxed, anti-slop) */}
      <div className="flex min-w-0 max-w-[65vw] flex-col gap-2">
        <div className="flex items-center gap-2.5 text-[12px] tracking-[0.14em] text-[#e5e0f0]">
          <span className="tabular-nums text-[#f1d18a]">{numberLabel}</span>
          <span aria-hidden="true" className="text-white/30">
            ·
          </span>
          <span className="truncate font-medium">{scene.title}</span>
        </div>

        <div className="relative h-[2px] w-40 overflow-hidden rounded-full bg-white/15 shadow-[0_0_12px_rgba(241,209,138,0.18)] sm:w-56">
          <div
            ref={progressBarElRef}
            className="h-full w-full origin-left rounded-full will-change-transform"
            style={{
              transform: 'scaleX(0)',
              background:
                'linear-gradient(90deg, rgba(145,116,255,0.88) 0%, #dfb45e 62%, #fff1c9 100%)',
            }}
          />
        </div>
      </div>

      {/* Subtle Skip Intro button */}
      <button
        type="button"
        onClick={onSkip}
        className="hud-btn-glass pointer-events-auto inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full px-4 text-[11px] font-medium uppercase tracking-[0.16em] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f1d18a]/80 focus-visible:ring-offset-2 focus-visible:ring-offset-[#050615]"
      >
        <span className="relative z-10">{EXPERIENCE_COPY.skipLabel}</span>
        <FastForward className="relative z-10 h-3.5 w-3.5 text-[#ffe394]" strokeWidth={1.8} aria-hidden="true" />
      </button>
    </div>
  );
}
