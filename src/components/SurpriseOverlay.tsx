import { useEffect, useMemo, useRef } from 'react';
import gsap from 'gsap';
import {
  ChevronLeft,
  ChevronRight,
  Gift,
  Heart,
  Image as ImageIcon,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { PERSONALIZATION_CONFIG } from '@/src/config/personalization';
import type { CelebrationPhase, SurprisePhase } from '@/src/types/experience';
import { resolveMemoryImageUrl } from '@/src/utils/memoryArt';

interface SurpriseOverlayProps {
  surprisePhase: SurprisePhase;
  celebrationPhase: CelebrationPhase;
  showFinaleBanner: boolean;
  selectedPhotoIndex: number | null;
  onOpenGift: () => void;
  onAdvanceToGallery: () => void;
  onAdvanceToFinale: () => void;
  onCloseSurprise: () => void;
  onSelectPhoto: (index: number | null) => void;
  onResetGift: () => void;
}

/**
 * Interactive Stage 6 Personal Surprise UI overlay seamlessly paired with the
 * 3D MagicalGiftBox and FloatingPhotoGallery:
 * - Subtle "A LITTLE SURPRISE FOR YOU" + "OPEN YOUR GIFT" prompt
 * - Elegant gilded Personal Letter with smooth GSAP reveal
 * - Compact gallery strip + responsive Expandable Photo Memory Viewer
 * - Emotional Final Message: "Here's to another year of beautiful memories."
 *   followed by glowing "HAPPY NEW YEAR 2027"
 */
export function SurpriseOverlay({
  surprisePhase,
  celebrationPhase,
  showFinaleBanner,
  selectedPhotoIndex,
  onOpenGift,
  onAdvanceToGallery,
  onAdvanceToFinale,
  onCloseSurprise,
  onSelectPhoto,
  onResetGift,
}: SurpriseOverlayProps) {
  const letterRef = useRef<HTMLDivElement | null>(null);
  const viewerRef = useRef<HTMLDivElement | null>(null);
  const finaleRef = useRef<HTMLDivElement | null>(null);

  const photos = PERSONALIZATION_CONFIG.photos;
  const resolvedUrls = useMemo(
    () => photos.map((p) => resolveMemoryImageUrl(p)),
    [photos],
  );

  // Smooth GSAP reveal for Personal Letter
  useEffect(() => {
    if (surprisePhase !== 'letter' || !letterRef.current) return;
    gsap.killTweensOf(letterRef.current);
    gsap.fromTo(
      letterRef.current,
      { opacity: 0, y: 28, scale: 0.94 },
      { opacity: 1, y: 0, scale: 1, duration: 0.85, ease: 'power3.out' },
    );
  }, [surprisePhase]);

  // Smooth GSAP transition when opening or cycling expandable photo viewer
  useEffect(() => {
    if (selectedPhotoIndex === null || !viewerRef.current) return;
    gsap.killTweensOf(viewerRef.current);
    gsap.fromTo(
      viewerRef.current,
      { opacity: 0, scale: 0.95, y: 12 },
      { opacity: 1, scale: 1, y: 0, duration: 0.42, ease: 'power2.out' },
    );
  }, [selectedPhotoIndex]);

  // Smooth GSAP reveal for emotional final greeting
  useEffect(() => {
    if (surprisePhase !== 'finale' || !finaleRef.current) return;
    gsap.killTweensOf(finaleRef.current);
    gsap.fromTo(
      finaleRef.current,
      { opacity: 0, y: 22, scale: 0.92 },
      { opacity: 1, y: 0, scale: 1, duration: 1.05, ease: 'power3.out' },
    );
  }, [surprisePhase]);

  // Keyboard navigation for expandable photo viewer
  useEffect(() => {
    if (selectedPhotoIndex === null) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onSelectPhoto(null);
      } else if (e.key === 'ArrowRight') {
        onSelectPhoto((selectedPhotoIndex + 1) % photos.length);
      } else if (e.key === 'ArrowLeft') {
        onSelectPhoto((selectedPhotoIndex - 1 + photos.length) % photos.length);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [selectedPhotoIndex, photos.length, onSelectPhoto]);

  const hideGiftPrompt =
    celebrationPhase === 'countdown' ||
    (celebrationPhase === 'finale' && showFinaleBanner);

  const activePhoto =
    selectedPhotoIndex !== null ? photos[selectedPhotoIndex] : null;

  return (
    <>
      {/* 1. Subtle idle floating invitation right above the bottom dock */}
      {surprisePhase === 'closed' && !hideGiftPrompt && (
        <div className="pointer-events-none fixed inset-x-0 bottom-[calc(11.9rem+env(safe-area-inset-bottom))] z-20 flex flex-col items-center px-4 text-center sm:bottom-30">
          <p
            className="mb-2 text-[10px] font-medium tracking-[0.34em] text-[#f4dfa8]/92 uppercase sm:text-[11px]"
            style={{ textShadow: '0 2px 14px rgba(5, 6, 22, 0.9)' }}
          >
            {PERSONALIZATION_CONFIG.giftPromptEyebrow}
          </p>
          <button
            type="button"
            onClick={onOpenGift}
            className="hud-btn-gold pointer-events-auto group inline-flex h-11 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full px-6 text-[12px] font-semibold tracking-[0.18em] uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe59e]"
          >
            <Gift className="relative z-10 h-4 w-4 text-[#ffe394] transition-transform duration-200 group-hover:scale-110" strokeWidth={1.85} aria-hidden="true" />
            <span className="relative z-10">{PERSONALIZATION_CONFIG.giftPromptButton}</span>
          </button>
        </div>
      )}

      {/* 2. Premium gilded Personal Letter interface */}
      {surprisePhase === 'letter' && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center bg-[#060618]/52 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Personal New Year message"
        >
          <div
            ref={letterRef}
            className="hud-glass-strong relative w-full max-w-lg rounded-3xl px-6 py-8 text-center sm:px-10 sm:py-10"
          >
            <button
              type="button"
              onClick={onCloseSurprise}
              aria-label="Close letter"
              className="hud-btn-glass absolute right-4 top-4 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe59e]"
            >
              <X className="relative z-10 h-4 w-4" strokeWidth={1.85} />
            </button>

            <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-full border border-[#f0d083]/40 bg-[#f0d083]/12 text-[#ffe396]">
              <Heart className="h-5 w-5" strokeWidth={1.65} aria-hidden="true" />
            </div>

            <p className="mb-2 text-[10px] font-medium tracking-[0.34em] text-[#d9c084] uppercase">
              For {PERSONALIZATION_CONFIG.recipientName}
            </p>

            <h3 className="font-serif text-[clamp(1.75rem,5vw,2.45rem)] font-normal leading-tight text-[#fff5d9]">
              {PERSONALIZATION_CONFIG.letterSalutation}
            </h3>

            <div className="mx-auto my-5 h-px w-20 bg-gradient-to-r from-transparent via-[#f0d083]/60 to-transparent" />

            <p className="mx-auto max-w-md text-[15px] leading-[1.8] tracking-[0.015em] text-[#e8e2f4] sm:text-[16px]">
              {PERSONALIZATION_CONFIG.letterBody}
            </p>

            <div className="mt-6 space-y-0.5">
              <p className="text-[12px] italic text-[#c4bbd8]">
                {PERSONALIZATION_CONFIG.letterClosing}
              </p>
              <p className="font-serif text-[19px] tracking-[0.06em] text-[#f9df98]">
                {PERSONALIZATION_CONFIG.senderName}
              </p>
            </div>

            <div className="mt-8 flex justify-center">
              <button
                type="button"
                onClick={onAdvanceToGallery}
                className="hud-btn-gold inline-flex h-11 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full px-7 text-[12px] font-semibold tracking-[0.16em] uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe59e]"
              >
                <ImageIcon className="relative z-10 h-4 w-4 text-[#ffe394]" strokeWidth={1.8} aria-hidden="true" />
                <span className="relative z-10">View Memories</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. Subtle floating strip during 3D Photo Gallery exploration */}
      {surprisePhase === 'gallery' && selectedPhotoIndex === null && (
        <div className="pointer-events-none fixed inset-x-0 bottom-[calc(6.75rem+env(safe-area-inset-bottom))] z-20 flex flex-col items-center gap-2.5 px-4 sm:bottom-30">
          <p
            className="text-[11px] font-medium tracking-[0.22em] text-[#f3e5c2]/90 uppercase"
            style={{ textShadow: '0 2px 12px rgba(4, 5, 18, 0.92)' }}
          >
            Tap any floating memory frame
          </p>

          <div className="hud-glass pointer-events-auto flex max-w-[94vw] items-center gap-2 overflow-x-auto rounded-full p-1.5">
            {photos.map((photo, idx) => (
              <button
                key={photo.id}
                type="button"
                onClick={() => onSelectPhoto(idx)}
                title={photo.title}
                className="group relative h-11 w-9 shrink-0 cursor-pointer overflow-hidden rounded-lg border border-[#f0d083]/45 transition-[transform,border-color,box-shadow] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:scale-105 hover:border-[#ffe59e] hover:shadow-[0_0_16px_rgba(245,213,131,0.38)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe59e]"
              >
                <img
                  src={resolvedUrls[idx]}
                  alt={photo.title}
                  className="h-full w-full object-cover"
                />
              </button>
            ))}

            <span aria-hidden="true" className="mx-1 h-5 w-px shrink-0 bg-[#f5d583]/22" />

            <button
              type="button"
              onClick={onAdvanceToFinale}
              className="hud-btn-gold inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-4 text-[11px] font-semibold tracking-[0.14em] uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe59e]"
            >
              <Sparkles className="relative z-10 h-3.5 w-3.5 text-[#ffe394]" strokeWidth={1.85} aria-hidden="true" />
              <span className="relative z-10">Continue</span>
            </button>
          </div>
        </div>
      )}

      {/* 4. Responsive Expandable Photo Viewer modal */}
      {activePhoto && selectedPhotoIndex !== null && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#040514]/78 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={activePhoto.title}
          onClick={() => onSelectPhoto(null)}
        >
          <div
            ref={viewerRef}
            onClick={(e) => e.stopPropagation()}
            className="hud-glass-strong relative flex w-full max-w-2xl flex-col overflow-hidden rounded-3xl sm:flex-row"
          >
            <button
              type="button"
              onClick={() => onSelectPhoto(null)}
              aria-label="Close photo viewer"
              className="hud-btn-glass absolute right-3 top-3 z-10 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe59e]"
            >
              <X className="relative z-10 h-4 w-4" strokeWidth={1.9} />
            </button>

            <div className="relative aspect-[4/5] w-full shrink-0 bg-[#17123a] sm:w-[54%]">
              <img
                src={resolvedUrls[selectedPhotoIndex]}
                alt={activePhoto.title}
                className="h-full w-full object-cover"
              />
            </div>

            <div className="flex flex-1 flex-col justify-between p-6 sm:p-7">
              <div>
                <p className="mb-1.5 text-[10px] font-medium tracking-[0.28em] text-[#e7c77a] uppercase">
                  Memory {selectedPhotoIndex + 1} of {photos.length} · {activePhoto.date}
                </p>
                <h3 className="font-serif text-[26px] font-normal leading-tight text-[#fff5d9]">
                  {activePhoto.title}
                </h3>
                <div className="my-4 h-px w-12 bg-[#f0d083]/45" />
                <p className="text-[14px] leading-[1.72] text-[#dfd9ed]">
                  {activePhoto.caption}
                </p>
              </div>

              <div className="mt-6 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onSelectPhoto((selectedPhotoIndex - 1 + photos.length) % photos.length)
                  }
                  aria-label="Previous memory"
                  className="hud-btn-glass inline-flex h-10 cursor-pointer items-center gap-1 whitespace-nowrap rounded-full px-3.5 text-[11px] font-medium tracking-[0.1em] uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe59e]"
                >
                  <ChevronLeft className="relative z-10 h-4 w-4" />
                  <span className="relative z-10">Prev</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSelectPhoto((selectedPhotoIndex + 1) % photos.length)}
                  aria-label="Next memory"
                  className="hud-btn-glass inline-flex h-10 cursor-pointer items-center gap-1 whitespace-nowrap rounded-full px-3.5 text-[11px] font-medium tracking-[0.1em] uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe59e]"
                >
                  <span className="relative z-10">Next</span>
                  <ChevronRight className="relative z-10 h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5. Emotional Final Greeting after Letter & Memories */}
      {surprisePhase === 'finale' && selectedPhotoIndex === null && (
        <div className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-center px-5 text-center">
          <div
            ref={finaleRef}
            className="flex max-w-3xl -translate-y-12 flex-col items-center gap-3 select-none will-change-transform sm:-translate-y-16"
          >
            <p
              className="font-serif text-[clamp(1.25rem,3.4vw,2rem)] font-light italic tracking-[0.04em] text-[#f9efd8]"
              style={{
                textShadow:
                  '0 2px 24px rgba(6, 6, 26, 0.9), 0 0 30px rgba(245, 213, 131, 0.35)',
              }}
            >
              {PERSONALIZATION_CONFIG.finalLeadLine}
            </p>
            <h2
              className="bg-gradient-to-b from-[#fffef6] via-[#fce29a] to-[#df9e43] bg-clip-text font-serif text-[clamp(2.5rem,8vw,5.8rem)] font-normal leading-[1.03] tracking-[0.09em] text-transparent uppercase"
              style={{
                filter:
                  'drop-shadow(0 0 30px rgba(245, 204, 110, 0.56)) drop-shadow(0 0 68px rgba(154, 112, 255, 0.48))',
              }}
            >
              {PERSONALIZATION_CONFIG.finalGreeting}
            </h2>

            <div className="pointer-events-auto mt-4 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={onResetGift}
                className="hud-btn-gold inline-flex h-10 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-4 text-[11px] font-semibold tracking-[0.12em] uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe59e]"
              >
                <RotateCcw className="relative z-10 h-3.5 w-3.5 text-[#ffe394]" strokeWidth={1.85} aria-hidden="true" />
                <span className="relative z-10">Revisit Gift</span>
              </button>
              <button
                type="button"
                onClick={onCloseSurprise}
                className="hud-btn-glass inline-flex h-10 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-4 text-[11px] font-medium tracking-[0.1em] uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe59e]"
              >
                <X className="relative z-10 h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />
                <span className="relative z-10">Explore Island</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
