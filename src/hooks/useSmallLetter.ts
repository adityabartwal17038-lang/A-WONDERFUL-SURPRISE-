import { useCallback, useEffect, useState } from 'react';
import { PERSONALIZATION_CONFIG } from '@/src/config/personalization';

const STORAGE_KEY = 'ny2027_small_letter_v1';

export interface SmallLetterData {
  to: string;
  heading: string;
  body: string;
  from: string;
  updatedAt: string | null;
}

const EMPTY_LETTER: SmallLetterData = {
  to: '',
  heading: 'Happy New Year 2027',
  body: '',
  from: '',
  updatedAt: null,
};

function readStoredLetter(): SmallLetterData {
  if (typeof window === 'undefined') return EMPTY_LETTER;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_LETTER;
    const parsed = JSON.parse(raw) as Partial<SmallLetterData>;
    return {
      to: typeof parsed.to === 'string' ? parsed.to : '',
      heading: typeof parsed.heading === 'string' && parsed.heading.trim()
        ? parsed.heading
        : 'Happy New Year 2027',
      body: typeof parsed.body === 'string' ? parsed.body : '',
      from: typeof parsed.from === 'string' ? parsed.from : '',
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : null,
    };
  } catch {
    return EMPTY_LETTER;
  }
}

/**
 * Persists the user's personal New Year letter typed at "A Small Letter" on the island.
 */
export function useSmallLetter() {
  const [letter, setLetter] = useState<SmallLetterData>(() => readStoredLetter());
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!saveNotice) return;
    const timer = window.setTimeout(() => setSaveNotice(null), 2600);
    return () => window.clearTimeout(timer);
  }, [saveNotice]);

  const saveLetter = useCallback((next: Omit<SmallLetterData, 'updatedAt'>) => {
    const cleaned: SmallLetterData = {
      to: next.to.trim(),
      heading: next.heading.trim() || 'Happy New Year 2027',
      body: next.body.trim(),
      from: next.from.trim(),
      updatedAt: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
    };
    setLetter(cleaned);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cleaned));
      setSaveNotice('Letter saved on this island.');
    } catch {
      setSaveNotice('Saved for this session (browser storage is full).');
    }
  }, []);

  const clearLetter = useCallback(() => {
    setLetter(EMPTY_LETTER);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
    setSaveNotice('Cleared. Ready for a fresh note.');
  }, []);

  const useSampleWish = useCallback((): Omit<SmallLetterData, 'updatedAt'> => {
    return {
      to: PERSONALIZATION_CONFIG.recipientName,
      heading: 'Happy New Year 2027',
      body: PERSONALIZATION_CONFIG.letterBody,
      from: PERSONALIZATION_CONFIG.senderName,
    };
  }, []);

  const hasSavedBody = letter.body.trim().length > 0;

  return {
    letter,
    hasSavedBody,
    saveNotice,
    saveLetter,
    clearLetter,
    useSampleWish,
  };
}
