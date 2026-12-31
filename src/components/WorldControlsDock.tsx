import { Heart, Home, Mail, RotateCcw, Sparkles } from 'lucide-react';
import type { CelebrationPhase } from '@/src/types/experience';

interface WorldControlsDockProps {
  celebrationPhase: CelebrationPhase;
  isHouseOpen: boolean;
  isLetterOpen: boolean;
  isLoveMeActive: boolean;
  onOpenHouse: () => void;
  onOpenSmallLetter: () => void;
  onToggleLoveMe: () => void;
  onReplayCharacters: () => void;
  onStartCountdown: () => void;
}

/**
 * Minimal top-left world controls:
 * - Prominent New Year 2027 Countdown trigger
 * - Direct press button to open "Our House" from anywhere on the island
 * - Direct press button to open "A Small Letter" right beside Our House
 * - Romantic "Love Me" button that fills the sky with little hearts forming her face
 * - Compact icon-only Reset Couple button beside them
 */
export function WorldControlsDock({
  celebrationPhase,
  isHouseOpen,
  isLetterOpen,
  isLoveMeActive,
  onOpenHouse,
  onOpenSmallLetter,
  onToggleLoveMe,
  onReplayCharacters,
  onStartCountdown,
}: WorldControlsDockProps) {
  return (
    <div className="pointer-events-none fixed left-4 top-4 z-30 flex flex-wrap items-center gap-2 sm:left-7 sm:top-7">
      <button
        type="button"
        onClick={onStartCountdown}
        disabled={celebrationPhase === 'countdown'}
        title="Start the New Year 2027 countdown & fireworks finale"
        className={`pointer-events-auto inline-flex h-11 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full px-4 text-[11px] font-semibold tracking-[0.12em] uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f1d18a]/85 ${
          celebrationPhase === 'countdown'
            ? 'hud-btn-active cursor-default opacity-90'
            : 'hud-btn-gold'
        }`}
      >
        <Sparkles className="relative z-10 h-3.5 w-3.5 text-[#ffe394]" strokeWidth={1.9} aria-hidden="true" />
        <span className="relative z-10">{celebrationPhase === 'countdown' ? 'Counting...' : 'Countdown'}</span>
      </button>

      <button
        type="button"
        onClick={onOpenHouse}
        title={isHouseOpen ? 'Exit Our House' : 'Open Our House'}
        className={`pointer-events-auto inline-flex h-11 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full px-4 text-[11px] font-semibold tracking-[0.12em] uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5cf82]/85 ${
          isHouseOpen ? 'hud-btn-active' : 'hud-btn-glass'
        }`}
      >
        <Home className="relative z-10 h-3.5 w-3.5 text-[#ffe19c]" strokeWidth={1.9} aria-hidden="true" />
        <span className="relative z-10">{isHouseOpen ? 'Exit House' : 'Our House'}</span>
      </button>

      <button
        type="button"
        onClick={onOpenSmallLetter}
        title={isLetterOpen ? 'Close A Small Letter' : 'Write or read A Small Letter'}
        className={`pointer-events-auto inline-flex h-11 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full px-4 text-[11px] font-semibold tracking-[0.12em] uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffb8d2]/85 ${
          isLetterOpen ? 'hud-btn-active' : 'hud-btn-rose'
        }`}
      >
        <Mail className="relative z-10 h-3.5 w-3.5 text-[#ffcadc]" strokeWidth={1.9} aria-hidden="true" />
        <span className="relative z-10">Small Letter</span>
      </button>

      <button
        type="button"
        onClick={onToggleLoveMe}
        title={isLoveMeActive ? 'Close heart sky portrait' : 'Fill the sky with little hearts forming your face'}
        className={`pointer-events-auto inline-flex h-11 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full px-4 text-[11px] font-semibold tracking-[0.12em] uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff9ed0]/90 ${
          isLoveMeActive
            ? 'hud-btn-active shadow-[0_0_26px_rgba(255,118,184,0.62)]'
            : 'hud-btn-rose shadow-[0_0_20px_rgba(255,118,184,0.38)]'
        }`}
      >
        <Heart
          className={`relative z-10 h-3.5 w-3.5 ${
            isLoveMeActive
              ? 'fill-[#ff6fb4] text-[#ffd4e8] animate-pulse'
              : 'fill-[#ff8cc4]/80 text-[#ffd7e8]'
          }`}
          strokeWidth={1.9}
          aria-hidden="true"
        />
        <span className="relative z-10">{isLoveMeActive ? 'Close Hearts' : 'Love Me'}</span>
      </button>

      <button
        type="button"
        onClick={onReplayCharacters}
        aria-label="Bring couple back to central plaza"
        title="Bring couple back to the central plaza"
        className="hud-btn-glass pointer-events-auto flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f1d18a]/80"
      >
        <RotateCcw className="relative z-10 h-4 w-4 text-[#f3dfb0]" strokeWidth={1.8} aria-hidden="true" />
      </button>
    </div>
  );
}
