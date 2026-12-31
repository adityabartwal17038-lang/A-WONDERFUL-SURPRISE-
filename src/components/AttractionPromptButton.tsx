import {
  BedDouble,
  Flame,
  Guitar,
  Heart,
  Home,
  Images,
  LogOut,
  Mail,
  Music,
  Music2,
  Ship,
  Sparkles,
} from 'lucide-react';
import { ISLAND_ATTRACTIONS, type AttractionId, type HouseActivity } from '@/src/config/attractions';

interface AttractionPromptButtonProps {
  nearbyAttraction: AttractionId | null;
  activeAttraction: AttractionId | null;
  houseActivity: HouseActivity;
  onTrigger: (id: AttractionId) => void;
  onSetHouseActivity: (act: HouseActivity) => void;
}

const ICONS: Record<AttractionId, typeof Flame> = {
  bonfire: Flame,
  theatre: Music2,
  gallery: Images,
  wheel: Sparkles,
  cruise: Ship,
  house: Home,
  heart_hug: Heart,
  dance_floor: Music,
  small_letter: Mail,
};

const ACCENT_CLASSES: Record<AttractionId, string> = {
  bonfire:
    'border-[#ffbe76]/75 from-[#6d2d1d]/86 via-[#8c3d22]/86 to-[#4a223a]/88 shadow-[0_10px_30px_rgba(4,4,18,0.55),0_0_26px_rgba(255,156,78,0.34),inset_0_1px_0_rgba(255,244,218,0.32)] hover:border-[#ffe2a8] hover:shadow-[0_14px_36px_rgba(4,4,18,0.62),0_0_36px_rgba(255,176,96,0.48),inset_0_1px_0_rgba(255,250,234,0.48)]',
  theatre:
    'border-[#dfacff]/75 from-[#432070]/86 via-[#60298c]/86 to-[#272059]/88 shadow-[0_10px_30px_rgba(4,4,18,0.55),0_0_26px_rgba(209,140,255,0.36),inset_0_1px_0_rgba(255,244,226,0.32)] hover:border-[#f4d8ff] hover:shadow-[0_14px_36px_rgba(4,4,18,0.62),0_0_36px_rgba(220,162,255,0.5),inset_0_1px_0_rgba(255,250,238,0.48)]',
  gallery:
    'border-[#f5d583]/78 from-[#4a371a]/86 via-[#614722]/86 to-[#2b204d]/88 shadow-[0_10px_30px_rgba(4,4,18,0.55),0_0_26px_rgba(245,213,131,0.36),inset_0_1px_0_rgba(255,248,224,0.36)] hover:border-[#ffe9a6] hover:shadow-[0_14px_36px_rgba(4,4,18,0.62),0_0_38px_rgba(245,213,131,0.5),inset_0_1px_0_rgba(255,250,236,0.52)]',
  wheel:
    'border-[#ffa8db]/78 from-[#5c235e]/86 via-[#7c2e78]/86 to-[#2c2564]/88 shadow-[0_10px_30px_rgba(4,4,18,0.55),0_0_28px_rgba(255,146,204,0.38),inset_0_1px_0_rgba(255,244,230,0.34)] hover:border-[#ffd7ec] hover:shadow-[0_14px_36px_rgba(4,4,18,0.62),0_0_38px_rgba(255,168,218,0.52),inset_0_1px_0_rgba(255,250,238,0.5)]',
  cruise:
    'border-[#9ee4ff]/78 from-[#1a3a60]/86 via-[#1e5078]/86 to-[#232556]/88 shadow-[0_10px_30px_rgba(4,4,18,0.55),0_0_26px_rgba(128,218,255,0.36),inset_0_1px_0_rgba(240,250,255,0.34)] hover:border-[#d1f3ff] hover:shadow-[0_14px_36px_rgba(4,4,18,0.62),0_0_38px_rgba(148,226,255,0.5),inset_0_1px_0_rgba(246,252,255,0.5)]',
  house:
    'border-[#f5d583]/78 from-[#4e2a5c]/86 via-[#6c3468]/86 to-[#2a2154]/88 shadow-[0_10px_30px_rgba(4,4,18,0.55),0_0_28px_rgba(245,213,131,0.36),inset_0_1px_0_rgba(255,248,224,0.36)] hover:border-[#ffe8a3] hover:shadow-[0_14px_36px_rgba(4,4,18,0.62),0_0_38px_rgba(245,213,131,0.5),inset_0_1px_0_rgba(255,250,236,0.52)]',
  heart_hug:
    'border-[#ffaad9]/82 from-[#7d215b]/88 via-[#b02f7a]/88 to-[#4a1c5c]/90 shadow-[0_10px_32px_rgba(4,4,18,0.56),0_0_30px_rgba(255,128,200,0.44),inset_0_1px_0_rgba(255,242,248,0.36)] hover:border-[#ffd6ec] hover:shadow-[0_14px_38px_rgba(4,4,18,0.64),0_0_40px_rgba(255,148,210,0.56),inset_0_1px_0_rgba(255,248,252,0.52)]',
  dance_floor:
    'border-[#cfabff]/82 from-[#43217c]/88 via-[#7a2c94]/88 to-[#1f3b70]/90 shadow-[0_10px_32px_rgba(4,4,18,0.56),0_0_30px_rgba(196,138,255,0.44),inset_0_1px_0_rgba(248,242,255,0.36)] hover:border-[#e9d6ff] hover:shadow-[0_14px_38px_rgba(4,4,18,0.64),0_0_40px_rgba(208,158,255,0.56),inset_0_1px_0_rgba(252,248,255,0.52)]',
  small_letter:
    'border-[#ffc6d8]/82 from-[#6d244b]/88 via-[#8f3860]/88 to-[#3e215c]/90 shadow-[0_10px_32px_rgba(4,4,18,0.56),0_0_28px_rgba(255,168,204,0.4),inset_0_1px_0_rgba(255,244,248,0.36)] hover:border-[#ffe2b8] hover:shadow-[0_14px_38px_rgba(4,4,18,0.64),0_0_38px_rgba(255,188,214,0.52),inset_0_1px_0_rgba(255,250,242,0.52)]',
};

/**
 * Floating contextual action button(s):
 * - Near any outdoor attraction: shows its glowing entry/sit/ride button
 * - Inside the Cozy House: shows Sleep Together, Play Guitar for Her, & Exit House!
 * - Riding Giant Wheel: shows radiant LOVE U MY PANDA badge alongside Exit Wheel!
 */
export function AttractionPromptButton({
  nearbyAttraction,
  activeAttraction,
  houseActivity,
  onTrigger,
  onSetHouseActivity,
}: AttractionPromptButtonProps) {
  // Inside our cozy house: interactive Bedroom Bed & Chair Guitar Serenade controls!
  if (activeAttraction === 'house') {
    return (
      <div className="pointer-events-none fixed inset-x-0 bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-20 flex flex-col items-center gap-2 px-4 sm:bottom-8">
        <p
          className="text-[10px] font-medium tracking-[0.28em] text-[#ffe8b6]/92 uppercase"
          style={{ textShadow: '0 2px 12px rgba(4, 5, 18, 0.92)' }}
        >
          {houseActivity === 'sleep'
            ? 'Sleeping peacefully together'
            : houseActivity === 'guitar'
              ? 'Playing guitar for her'
              : 'Inside Our House'}
        </p>

        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => onSetHouseActivity(houseActivity === 'sleep' ? 'none' : 'sleep')}
            className={`inline-flex h-11 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full px-4 text-[11px] font-semibold tracking-[0.12em] uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5d583]/85 ${
              houseActivity === 'sleep' ? 'hud-btn-active' : 'hud-btn-glass'
            }`}
          >
            <BedDouble className="relative z-10 h-4 w-4 text-[#f5d5e8]" aria-hidden="true" />
            <span className="relative z-10">{houseActivity === 'sleep' ? 'Wake Up' : 'Sleep Together'}</span>
          </button>

          <button
            type="button"
            onClick={() => onSetHouseActivity(houseActivity === 'guitar' ? 'none' : 'guitar')}
            className={`inline-flex h-11 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full px-4 text-[11px] font-semibold tracking-[0.12em] uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5d583]/85 ${
              houseActivity === 'guitar' ? 'hud-btn-active' : 'hud-btn-glass'
            }`}
          >
            <Guitar className="relative z-10 h-4 w-4 text-[#ffe396]" aria-hidden="true" />
            <span className="relative z-10">{houseActivity === 'guitar' ? 'Stop Guitar' : 'Play Guitar'}</span>
          </button>

          <button
            type="button"
            onClick={() => onTrigger('house')}
            className="hud-btn-glass inline-flex h-11 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-4 text-[11px] font-medium tracking-[0.1em] uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f5d583]/80"
          >
            <LogOut className="relative z-10 h-3.5 w-3.5 text-[#ebd8ae]" aria-hidden="true" />
            <span className="relative z-10">Exit House</span>
          </button>
        </div>
      </div>
    );
  }

  // Radiant glowing "LOVE U MY PANDA" display while crackling crackers burst on the Giant Wheel!
  if (activeAttraction === 'wheel') {
    const def = ISLAND_ATTRACTIONS.wheel;
    return (
      <>
        <div className="pointer-events-none fixed inset-x-0 top-20 z-20 flex justify-center px-4 text-center sm:top-24">
          <p
            className="bg-gradient-to-b from-[#fff5fa] via-[#ffb4d9] to-[#ffd97a] bg-clip-text font-serif text-[clamp(1.75rem,5vw,3.15rem)] font-semibold tracking-[0.12em] text-transparent uppercase"
            style={{
              filter:
                'drop-shadow(0 0 22px rgba(255, 118, 182, 0.72)) drop-shadow(0 0 42px rgba(255, 214, 112, 0.5))',
            }}
          >
            Love U My Panda
          </p>
        </div>

        <div className="pointer-events-none fixed inset-x-0 bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-20 flex flex-col items-center px-4 sm:bottom-8">
          <button
            type="button"
            onClick={() => onTrigger('wheel')}
            className={`pointer-events-auto inline-flex h-12 cursor-pointer items-center gap-2.5 whitespace-nowrap rounded-full border bg-gradient-to-r px-6 text-[12px] font-semibold tracking-[0.14em] text-[#fff8e6] uppercase backdrop-blur-xl transition-[transform,border-color,box-shadow,filter] duration-[220ms] ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:brightness-110 active:translate-y-0 active:scale-[0.975] ${ACCENT_CLASSES.wheel}`}
          >
            <Sparkles className="h-4 w-4 shrink-0" strokeWidth={1.9} aria-hidden="true" />
            <span>{def.activeLabel}</span>
          </button>
        </div>
      </>
    );
  }

  const targetId = activeAttraction ?? nearbyAttraction;
  if (!targetId) return null;

  const def = ISLAND_ATTRACTIONS[targetId];
  const isActive = activeAttraction === targetId;
  const Icon = ICONS[targetId];
  const label = isActive ? def.activeLabel : def.actionLabel;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-20 flex flex-col items-center px-4 sm:bottom-8">
      <p
        className="mb-1.5 text-[10px] font-medium tracking-[0.28em] text-[#f5e7c4]/88 uppercase"
        style={{ textShadow: '0 2px 12px rgba(4, 5, 18, 0.92)' }}
      >
        {isActive
          ? targetId === 'cruise'
            ? 'Proposal Under the Fireworks · Sailing Around Our Island'
            : `At ${def.label}`
          : `Near ${def.label}`}
      </p>
      <button
        type="button"
        onClick={() => onTrigger(targetId)}
        className={`pointer-events-auto inline-flex h-12 cursor-pointer items-center gap-2.5 whitespace-nowrap rounded-full border bg-gradient-to-r px-6 text-[12px] font-semibold tracking-[0.14em] text-[#fff8e6] uppercase backdrop-blur-xl transition-[transform,border-color,box-shadow,filter] duration-[220ms] ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:brightness-110 active:translate-y-0 active:scale-[0.975] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe39a] ${ACCENT_CLASSES[targetId]}`}
      >
        <Icon className="h-4 w-4 shrink-0" strokeWidth={1.9} aria-hidden="true" />
        <span>{label}</span>
      </button>
    </div>
  );
}
