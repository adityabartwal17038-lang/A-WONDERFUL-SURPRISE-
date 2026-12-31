import { Volume2, VolumeX } from 'lucide-react';

interface SoundToggleProps {
  isMuted: boolean;
  onToggle: () => void;
}

/**
 * Minimal corner sound toggle prepared for future Web Audio ambiance.
 * Stage 1 intentionally toggles state silently without playing audio.
 */
export function SoundToggle({ isMuted, onToggle }: SoundToggleProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={isMuted ? 'Enable sound preference' : 'Mute sound preference'}
      aria-pressed={!isMuted}
      title={isMuted ? 'Sound off (audio arrives in a later stage)' : 'Sound on (audio arrives in a later stage)'}
      className={`group fixed right-5 top-5 z-30 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f1d18a]/80 focus-visible:ring-offset-2 focus-visible:ring-offset-[#050615] sm:right-7 sm:top-7 ${
        isMuted ? 'hud-btn-glass' : 'hud-btn-active'
      }`}
    >
      {isMuted ? (
        <VolumeX className="relative z-10 h-[18px] w-[18px] transition-transform duration-200 group-hover:scale-110" strokeWidth={1.7} />
      ) : (
        <Volume2 className="relative z-10 h-[18px] w-[18px] text-[#ffe394] transition-transform duration-200 group-hover:scale-110" strokeWidth={1.7} />
      )}
    </button>
  );
}
