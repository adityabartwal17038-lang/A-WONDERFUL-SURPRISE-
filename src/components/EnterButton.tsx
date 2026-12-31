import { ArrowRight } from 'lucide-react';

interface EnterButtonProps {
  label: string;
  onClick: () => void;
  disabled?: boolean;
}

/**
 * Primary call-to-action button with subtle golden outer aura,
 * smooth horizontal light sheen on hover, and tactile pressed feedback.
 */
export function EnterButton({ label, onClick, disabled = false }: EnterButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="enter-btn group relative inline-flex h-12 cursor-pointer items-center justify-center gap-3 overflow-hidden whitespace-nowrap rounded-full border border-[#f5d583]/68 bg-[linear-gradient(135deg,rgba(46,30,84,0.84)_0%,rgba(22,18,52,0.88)_55%,rgba(16,15,40,0.92)_100%)] px-8 text-[12px] font-semibold uppercase tracking-[0.22em] text-[#fff6dc] shadow-[0_10px_34px_rgba(3,4,16,0.6),0_0_32px_rgba(241,209,138,0.24),inset_0_1px_0_rgba(255,248,224,0.34),inset_0_-1px_0_rgba(223,180,94,0.16)] backdrop-blur-xl transition-[transform,border-color,box-shadow,color,filter] duration-[260ms] ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:border-[#ffe59e] hover:text-[#fffdf5] hover:brightness-105 hover:shadow-[0_14px_40px_rgba(3,4,16,0.68),0_0_46px_rgba(245,213,131,0.44),inset_0_1px_0_rgba(255,250,234,0.5)] active:translate-y-0 active:scale-[0.975] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f1d18a] focus-visible:ring-offset-2 focus-visible:ring-offset-[#050615] disabled:cursor-default disabled:opacity-60 sm:h-[52px] sm:px-9"
    >
      {/* Subtle gliding shimmer sheen triggered on hover/focus */}
      <span
        aria-hidden="true"
        className="enter-btn-sheen pointer-events-none absolute inset-y-0 left-0 w-2/3"
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, rgba(255, 244, 212, 0.24) 50%, transparent 100%)',
        }}
      />

      <span className="relative z-10">{label}</span>
      <ArrowRight
        className="relative z-10 h-4 w-4 text-[#f1d18a] transition-transform duration-200 ease-out group-hover:translate-x-1"
        strokeWidth={1.8}
        aria-hidden="true"
      />
    </button>
  );
}
