import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';
import { Footprints, Heart, Music2, Sofa } from 'lucide-react';
import type { CoupleActionMode, CoupleControlState } from '@/src/scene/characters/types';
import type { CelebrationPhase, SurprisePhase } from '@/src/types/experience';

interface CoupleControlsHUDProps {
  coupleControlRef: RefObject<CoupleControlState>;
  activeAction: CoupleActionMode;
  onToggleAction: (mode: Exclude<CoupleActionMode, 'none'>) => void;
  onAutoCancelPose: () => void;
  celebrationPhase: CelebrationPhase;
  surprisePhase: SurprisePhase;
  selectedPhotoIndex: number | null;
  forceHidden?: boolean;
}

const ACTION_BUTTONS: {
  id: Exclude<CoupleActionMode, 'none'>;
  label: string;
  Icon: typeof Heart;
}[] = [
  { id: 'hug', label: 'Hug', Icon: Heart },
  { id: 'dance', label: 'Dance', Icon: Music2 },
  { id: 'sit', label: 'Sit', Icon: Sofa },
  { id: 'run', label: 'Run', Icon: Footprints },
];

/**
 * Interactive hand-in-hand couple controls shown when exploring the island:
 * - Bottom-left translucent virtual joystick (touch + mouse drag with pointer capture)
 * - Keyboard WASD / Arrow keys movement support
 * - Bottom-right 2x2 action pill cluster: Hug, Dance, Sit, Run
 */
export function CoupleControlsHUD({
  coupleControlRef,
  activeAction,
  onToggleAction,
  onAutoCancelPose,
  celebrationPhase,
  surprisePhase,
  selectedPhotoIndex,
  forceHidden = false,
}: CoupleControlsHUDProps) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const pointerVecRef = useRef({ x: 0, y: 0 });
  const keysRef = useRef<Set<string>>(new Set());
  const activeActionRef = useRef(activeAction);
  const onAutoCancelPoseRef = useRef(onAutoCancelPose);
  activeActionRef.current = activeAction;
  onAutoCancelPoseRef.current = onAutoCancelPose;

  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  // Hide cleanly during full-screen modals, photo gallery, theatre, countdown, or wheel ride
  const isObstructed =
    forceHidden ||
    surprisePhase === 'letter' ||
    surprisePhase === 'gallery' ||
    surprisePhase === 'finale' ||
    selectedPhotoIndex !== null ||
    celebrationPhase === 'countdown';

  const commitCombinedVector = useCallback(() => {
    const keys = keysRef.current;
    let kx = 0;
    let ky = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) kx -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) kx += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) ky += 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) ky -= 1;

    if (kx !== 0 && ky !== 0) {
      const inv = 1 / Math.SQRT2;
      kx *= inv;
      ky *= inv;
    }

    const px = pointerVecRef.current.x;
    const py = pointerVecRef.current.y;
    const usePointer = Math.hypot(px, py) > 0.01;
    const fx = usePointer ? px : kx;
    const fy = usePointer ? py : ky;

    coupleControlRef.current.moveX = fx;
    coupleControlRef.current.moveY = fy;

    // Reflect keyboard vector subtly on the thumb knob when not dragging with pointer
    if (!usePointer && padRef.current) {
      const maxR = Math.max(24, padRef.current.clientWidth * 0.34);
      setKnobOffset({ x: kx * maxR, y: -ky * maxR });
    }

    // Clear stationary pose highlight immediately when user starts walking/running
    if (
      Math.hypot(fx, fy) > 0.08 &&
      (activeActionRef.current === 'hug' ||
        activeActionRef.current === 'sit' ||
        activeActionRef.current === 'dance')
    ) {
      coupleControlRef.current.action = 'none';
      onAutoCancelPoseRef.current();
    }
  }, [coupleControlRef]);

  // Reset input vectors cleanly if controls become hidden
  useEffect(() => {
    if (!isObstructed) return;
    keysRef.current.clear();
    pointerVecRef.current.x = 0;
    pointerVecRef.current.y = 0;
    coupleControlRef.current.moveX = 0;
    coupleControlRef.current.moveY = 0;
    activePointerIdRef.current = null;
    setIsDragging(false);
    setKnobOffset({ x: 0, y: 0 });
  }, [isObstructed, coupleControlRef]);

  // Global WASD / Arrow keys listener + blur safety reset
  useEffect(() => {
    if (isObstructed) return;

    const isMovementKey = (code: string) =>
      code === 'KeyW' ||
      code === 'KeyA' ||
      code === 'KeyS' ||
      code === 'KeyD' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight';

    const isEditableTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isEditableTarget(e.target) || !isMovementKey(e.code)) return;
      if (e.code.startsWith('Arrow')) {
        e.preventDefault();
      }
      if (!keysRef.current.has(e.code)) {
        keysRef.current.add(e.code);
        commitCombinedVector();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (!isMovementKey(e.code)) return;
      if (keysRef.current.delete(e.code)) {
        commitCombinedVector();
      }
    };

    const handleBlur = () => {
      keysRef.current.clear();
      pointerVecRef.current.x = 0;
      pointerVecRef.current.y = 0;
      coupleControlRef.current.moveX = 0;
      coupleControlRef.current.moveY = 0;
      activePointerIdRef.current = null;
      setIsDragging(false);
      setKnobOffset({ x: 0, y: 0 });
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, [isObstructed, commitCombinedVector, coupleControlRef]);

  const updatePointerStick = (clientX: number, clientY: number) => {
    const pad = padRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = Math.max(24, rect.width * 0.34);

    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }

    setKnobOffset({ x: dx, y: dy });
    pointerVecRef.current.x = dx / maxR;
    pointerVecRef.current.y = -(dy / maxR);
    commitCombinedVector();
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== null) return;
    activePointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    updatePointerStick(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    updatePointerStick(e.clientX, e.clientY);
  };

  const releasePointerStick = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    activePointerIdRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    pointerVecRef.current.x = 0;
    pointerVecRef.current.y = 0;
    setIsDragging(false);
    setKnobOffset({ x: 0, y: 0 });
    commitCombinedVector();
  };

  if (isObstructed) {
    return null;
  }

  return (
    <>
      {/* Bottom-left translucent frosted-glass virtual joystick */}
      <div className="pointer-events-none fixed bottom-[calc(5.1rem+env(safe-area-inset-bottom))] left-3 z-20 sm:bottom-5 sm:left-5">
        <div
          ref={padRef}
          role="application"
          aria-label="Move couple joystick"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={releasePointerStick}
          onPointerCancel={releasePointerStick}
          className={`pointer-events-auto relative flex h-24 w-24 touch-none select-none items-center justify-center rounded-full border backdrop-blur-xl transition-[border-color,box-shadow,background-color] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] sm:h-[112px] sm:w-[112px] ${
            isDragging
              ? 'border-[#ffe59e]/82 bg-[rgba(34,26,72,0.58)] shadow-[0_12px_34px_rgba(2,4,16,0.56),0_0_32px_rgba(245,213,131,0.36),inset_0_1px_0_rgba(255,248,224,0.34)]'
              : 'border-[#f5d583]/34 bg-[rgba(18,16,48,0.48)] shadow-[0_10px_30px_rgba(2,4,16,0.5),inset_0_1px_0_rgba(255,246,220,0.22),inset_0_-1px_0_rgba(223,180,94,0.12)] hover:border-[#f5d583]/62 hover:shadow-[0_12px_34px_rgba(2,4,16,0.56),0_0_24px_rgba(245,213,131,0.22),inset_0_1px_0_rgba(255,248,224,0.28)]'
          }`}
        >
          {/* Subtle inner gold guide ring */}
          <div className="pointer-events-none h-11 w-11 rounded-full border border-[#f5d583]/22 sm:h-12 sm:w-12" />
          {/* Movable luminous thumb knob */}
          <div
            className={`pointer-events-none absolute h-10 w-10 rounded-full border transition-[transform,border-color,box-shadow,background] duration-75 sm:h-11 sm:w-11 ${
              isDragging
                ? 'border-[#fff2c8] bg-[radial-gradient(circle_at_35%_30%,rgba(255,244,206,0.92),rgba(223,180,94,0.72))] shadow-[0_4px_20px_rgba(4,6,22,0.58),0_0_18px_rgba(245,213,131,0.5)]'
                : 'border-[#f5d583]/62 bg-[radial-gradient(circle_at_35%_30%,rgba(255,246,220,0.68),rgba(196,172,226,0.44))] shadow-[0_4px_18px_rgba(4,6,22,0.55),inset_0_1px_0_rgba(255,250,235,0.48)]'
            }`}
            style={{
              transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
            }}
          />
        </div>
      </div>

      {/* Bottom-right 2x2 action pill grid: Hug, Dance, Sit, Run */}
      <div
        role="group"
        aria-label="Couple actions"
        className="pointer-events-auto fixed bottom-[calc(5.1rem+env(safe-area-inset-bottom))] right-3 z-20 grid grid-cols-2 gap-2 sm:bottom-5 sm:right-5 sm:gap-2.5"
      >
        {ACTION_BUTTONS.map(({ id, label, Icon }) => {
          const isActive = activeAction === id;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={isActive}
              onClick={() => onToggleAction(id)}
              className={`inline-flex h-10 min-w-[74px] cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-[11px] font-medium tracking-[0.06em] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe39a] sm:h-11 sm:min-w-[94px] sm:px-4 sm:text-[12px] ${
                isActive ? 'hud-btn-active' : 'hud-btn-glass'
              }`}
            >
              <Icon
                className={`relative z-10 h-3.5 w-3.5 shrink-0 ${isActive ? 'text-[#ffe394]' : 'text-[#e8d7ad]'}`}
                strokeWidth={1.85}
                aria-hidden="true"
              />
              <span className="relative z-10">{label}</span>
            </button>
          );
        })}
      </div>

      {/* Subtle unobtrusive movement hint on desktop */}
      <p
        className="pointer-events-none fixed bottom-1.5 left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap text-[10px] tracking-[0.14em] text-[#d6d0e8]/62 sm:block"
        style={{ textShadow: '0 1px 10px rgba(4, 5, 18, 0.9)' }}
      >
        Joystick or WASD to move
      </p>
    </>
  );
}
