import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Feather,
  Heart,
  Mail,
  PenLine,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import type { SmallLetterData } from '@/src/hooks/useSmallLetter';

interface SmallLetterModalProps {
  isOpen: boolean;
  letter: SmallLetterData;
  hasSavedBody: boolean;
  saveNotice: string | null;
  onSave: (next: Omit<SmallLetterData, 'updatedAt'>) => void;
  onClear: () => void;
  onGetSample: () => Omit<SmallLetterData, 'updatedAt'>;
  onClose: () => void;
}

const MAX_BODY_CHARS = 1600;

/**
 * Cozy interactive modal for "A Small Letter" beside Our House:
 * - Write Mode: warm parchment stationery card where you can type your New Year wish
 * - Keepsake Mode: displays the saved letter beautifully with a wax-seal emblem,
 *   copy button, and quick Edit toggle
 */
export function SmallLetterModal({
  isOpen,
  letter,
  hasSavedBody,
  saveNotice,
  onSave,
  onClear,
  onGetSample,
  onClose,
}: SmallLetterModalProps) {
  const [mode, setMode] = useState<'write' | 'read'>(hasSavedBody ? 'read' : 'write');
  const [to, setTo] = useState(letter.to);
  const [heading, setHeading] = useState(letter.heading);
  const [body, setBody] = useState(letter.body);
  const [from, setFrom] = useState(letter.from);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setTo(letter.to);
    setHeading(letter.heading);
    setBody(letter.body);
    setFrom(letter.from);
    setMode(letter.body.trim().length > 0 ? 'read' : 'write');
    setCopied(false);
  }, [isOpen, letter]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1800);
    return () => window.clearTimeout(timer);
  }, [copied]);

  if (!isOpen) return null;

  const canSave = body.trim().length > 0;

  const handleSave = () => {
    if (!canSave) return;
    onSave({ to, heading, body, from });
    setMode('read');
  };

  const handleCopy = async () => {
    const parts = [
      to.trim() ? `Dear ${to.trim()},` : '',
      heading.trim(),
      body.trim(),
      from.trim() ? `— ${from.trim()}` : '',
    ].filter(Boolean);
    try {
      await navigator.clipboard.writeText(parts.join('\n\n'));
      setCopied(true);
    } catch {
      // Clipboard API may be unavailable inside some embedded frames
    }
  };

  const handleFillSample = () => {
    const sample = onGetSample();
    setTo(sample.to);
    setHeading(sample.heading);
    setBody(sample.body);
    setFrom(sample.from);
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#050516]/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="A Small Letter"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="hud-glass-strong relative flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4 sm:px-7">
          <div>
            <div className="flex items-center gap-2 text-[10px] font-medium tracking-[0.28em] text-[#f2c985] uppercase">
              <Mail className="h-3.5 w-3.5 text-[#ff9fc6]" aria-hidden="true" />
              <span>Beside Our House</span>
            </div>
            <h3 className="font-serif text-[25px] font-normal leading-tight text-[#fff5df]">
              A Small Letter
            </h3>
          </div>

          <div className="flex items-center gap-2">
            {hasSavedBody && (
              <button
                type="button"
                onClick={() => setMode(mode === 'read' ? 'write' : 'read')}
                className="hud-btn-gold inline-flex h-10 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-4 text-[11px] font-semibold tracking-[0.12em] uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe59e]"
              >
                {mode === 'read' ? (
                  <>
                    <PenLine className="relative z-10 h-3.5 w-3.5 text-[#ffe394]" aria-hidden="true" />
                    <span className="relative z-10">Edit</span>
                  </>
                ) : (
                  <>
                    <Mail className="relative z-10 h-3.5 w-3.5 text-[#ffe394]" aria-hidden="true" />
                    <span className="relative z-10">Read</span>
                  </>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close A Small Letter"
              className="hud-btn-glass flex h-10 w-10 cursor-pointer items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe59e]"
            >
              <X className="relative z-10 h-4 w-4" strokeWidth={1.85} />
            </button>
          </div>
        </div>

        {saveNotice && (
          <div className="border-b border-[#f5d583]/25 bg-[#dfb45e]/14 px-6 py-2 text-center text-[12px] text-[#ffe9b5]">
            {saveNotice}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-7">
          {mode === 'write' ? (
            <div className="rounded-2xl border border-[#e3c18d]/65 bg-gradient-to-b from-[#fffaf0] via-[#fcf2df] to-[#f4e4c7] p-5 text-[#38232d] shadow-[inset_0_2px_20px_rgba(148,100,56,0.12),0_12px_36px_rgba(4,4,16,0.4)] sm:p-7">
              <div className="mb-4 flex items-center justify-between gap-2 border-b border-[#c9a16e]/40 pb-3">
                <div className="flex items-center gap-2 text-[11px] font-medium tracking-[0.22em] text-[#8d5a4f] uppercase">
                  <Feather className="h-3.5 w-3.5 text-[#c74f72]" aria-hidden="true" />
                  <span>New Year 2027 Wish</span>
                </div>
                <button
                  type="button"
                  onClick={handleFillSample}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#c99b6a]/50 bg-[#fff5e2] px-3 py-1 text-[10px] font-semibold tracking-[0.12em] text-[#7a453f] uppercase transition-colors hover:border-[#b9774d] hover:bg-[#ffecd0]"
                >
                  <Sparkles className="h-3 w-3 text-[#d48b35]" aria-hidden="true" />
                  <span>Sample</span>
                </button>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1 block text-[10px] font-semibold tracking-[0.2em] text-[#7e544d] uppercase">
                      To
                    </span>
                    <input
                      type="text"
                      value={to}
                      onChange={(e) => setTo(e.target.value)}
                      placeholder="My favorite person..."
                      maxLength={60}
                      className="w-full rounded-xl border border-[#cfa878]/65 bg-white/75 px-3.5 py-2.5 font-serif text-[18px] text-[#351f29] placeholder:text-[#a88c82] focus:border-[#b84f71] focus:outline-none focus:ring-2 focus:ring-[#e8a4ba]/45"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1 block text-[10px] font-semibold tracking-[0.2em] text-[#7e544d] uppercase">
                      Title
                    </span>
                    <input
                      type="text"
                      value={heading}
                      onChange={(e) => setHeading(e.target.value)}
                      placeholder="Happy New Year 2027"
                      maxLength={80}
                      className="w-full rounded-xl border border-[#cfa878]/65 bg-white/75 px-3.5 py-2.5 font-serif text-[18px] text-[#351f29] placeholder:text-[#a88c82] focus:border-[#b84f71] focus:outline-none focus:ring-2 focus:ring-[#e8a4ba]/45"
                    />
                  </label>
                </div>

                <label className="block">
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-[10px] font-semibold tracking-[0.2em] text-[#7e544d] uppercase">
                      Your Letter
                    </span>
                    <span className="text-[11px] text-[#94726a]">
                      {body.length}/{MAX_BODY_CHARS}
                    </span>
                  </div>
                  <textarea
                    value={body}
                    onChange={(e) => setBody(e.target.value.slice(0, MAX_BODY_CHARS))}
                    rows={7}
                    placeholder="Write your heartfelt New Year wish here..."
                    className="w-full resize-none rounded-xl border border-[#cfa878]/65 bg-white/78 px-4 py-3 text-[15px] leading-[1.78] text-[#351f29] placeholder:text-[#a88c82] focus:border-[#b84f71] focus:outline-none focus:ring-2 focus:ring-[#e8a4ba]/45"
                  />
                </label>

                <label className="block max-w-xs">
                  <span className="mb-1 block text-[10px] font-semibold tracking-[0.2em] text-[#7e544d] uppercase">
                    From
                  </span>
                  <input
                    type="text"
                    value={from}
                    onChange={(e) => setFrom(e.target.value)}
                    placeholder="With love..."
                    maxLength={60}
                    className="w-full rounded-xl border border-[#cfa878]/65 bg-white/75 px-3.5 py-2.5 font-serif text-[18px] text-[#351f29] placeholder:text-[#a88c82] focus:border-[#b84f71] focus:outline-none focus:ring-2 focus:ring-[#e8a4ba]/45"
                  />
                </label>
              </div>
            </div>
          ) : (
            <div className="relative rounded-2xl border border-[#e3c18d]/75 bg-gradient-to-b from-[#fffaf1] via-[#fbf0dc] to-[#f2e0be] px-6 py-8 text-center text-[#351f29] shadow-[inset_0_2px_22px_rgba(148,100,56,0.14),0_14px_40px_rgba(4,4,16,0.45)] sm:px-10 sm:py-10">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#f2c4ce] bg-gradient-to-b from-[#e6557d] to-[#b82d57] text-[#fff2f6] shadow-[0_6px_18px_rgba(184,45,87,0.42)]">
                <Heart className="h-5 w-5 fill-current" aria-hidden="true" />
              </div>

              {letter.to.trim() && (
                <p className="mb-1 text-[11px] font-semibold tracking-[0.28em] text-[#9b5d56] uppercase">
                  Dear {letter.to}
                </p>
              )}

              <h4 className="font-serif text-[clamp(1.7rem,4.4vw,2.35rem)] font-medium leading-tight text-[#3d1e2b]">
                {letter.heading || 'Happy New Year 2027'}
              </h4>

              <div className="mx-auto my-5 h-px w-20 bg-gradient-to-r from-transparent via-[#c79564]/75 to-transparent" />

              <p className="mx-auto max-w-lg whitespace-pre-wrap text-left font-serif text-[19px] leading-[1.72] text-[#3a222b] sm:text-center">
                {letter.body}
              </p>

              {(letter.from.trim() || letter.updatedAt) && (
                <div className="mt-7 space-y-1">
                  {letter.from.trim() && (
                    <p className="font-serif text-[21px] italic text-[#7a344c]">
                      — {letter.from}
                    </p>
                  )}
                  {letter.updatedAt && (
                    <p className="text-[10px] tracking-[0.22em] text-[#9b7a6b] uppercase">
                      Saved {letter.updatedAt}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-white/10 px-5 py-4 sm:px-7">
          <div className="flex items-center gap-2">
            {hasSavedBody && (
              <button
                type="button"
                onClick={handleCopy}
                className="hud-btn-glass inline-flex h-10 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-4 text-[11px] font-medium tracking-[0.1em] uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe59e]"
              >
                {copied ? (
                  <>
                    <Check className="relative z-10 h-3.5 w-3.5 text-[#8ef0b5]" aria-hidden="true" />
                    <span className="relative z-10">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="relative z-10 h-3.5 w-3.5" aria-hidden="true" />
                    <span className="relative z-10">Copy</span>
                  </>
                )}
              </button>
            )}
            {(body.trim().length > 0 || hasSavedBody) && (
              <button
                type="button"
                onClick={() => {
                  onClear();
                  setTo('');
                  setHeading('Happy New Year 2027');
                  setBody('');
                  setFrom('');
                  setMode('write');
                }}
                className="hud-btn-glass inline-flex h-10 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-[11px] font-medium tracking-[0.1em] uppercase hover:border-rose-300/60 hover:text-rose-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe59e]"
              >
                <RotateCcw className="relative z-10 h-3.5 w-3.5" aria-hidden="true" />
                <span className="relative z-10">Clear</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {mode === 'write' ? (
              <button
                type="button"
                onClick={handleSave}
                disabled={!canSave}
                className={`inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-full px-5 text-[11px] font-semibold tracking-[0.14em] uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe59e] ${
                  canSave
                    ? 'hud-btn-rose cursor-pointer'
                    : 'cursor-not-allowed border border-white/12 bg-white/5 text-white/35'
                }`}
              >
                <Heart className="relative z-10 h-3.5 w-3.5" aria-hidden="true" />
                <span className="relative z-10">Save Letter</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setMode('write')}
                className="hud-btn-rose inline-flex h-10 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-5 text-[11px] font-semibold tracking-[0.14em] uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe59e]"
              >
                <PenLine className="relative z-10 h-3.5 w-3.5" aria-hidden="true" />
                <span className="relative z-10">Edit Letter</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
