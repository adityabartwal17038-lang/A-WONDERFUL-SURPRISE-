import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Heart,
  Music,
  Pause,
  Play,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { celebrationAudio, type AudioSnapshot } from '@/src/audio/celebrationAudio';
import { ISHQ_WALA_LOVE_MP3 } from '@/src/config/attractions';

interface AudioPlayerControlProps {
  /** Increments on user gesture (e.g. clicking Enter) to start Ishq Wala Love immediately */
  autoStartId?: number;
  /** Pauses background music cleanly while Sound Theatre plays "Tum Ho Toh" */
  isTheatreOpen?: boolean;
}

type AudioSourceMode = 'ishq' | 'local' | 'synth';

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Top-right background music controller playing the bundled "Ishq Wala Love" MP3 directly
 * via native HTML5 audio — zero YouTube or external Google requests.
 * - Starts automatically when allowed and immediately unlocks on first user gesture/Enter.
 * - Supports seeking, volume, mute, play/pause, Midnight Synth fallback, or uploading a custom MP3.
 * - Automatically pauses while Sound Theatre ("Tum Ho Toh") is open so songs never clash.
 */
export function AudioPlayerControl({
  autoStartId = 0,
  isTheatreOpen = false,
}: AudioPlayerControlProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [sourceMode, setSourceMode] = useState<AudioSourceMode>('ishq');
  const [isPlaying, setIsPlaying] = useState(false);
  const [wantPlaying, setWantPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(75);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const [localUrl, setLocalUrl] = useState<string | null>(null);
  const [localName, setLocalName] = useState<string>('Custom Song');
  const [synthSnap, setSynthSnap] = useState<AudioSnapshot>(() => celebrationAudio.getSnapshot());

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const prevAutoStartRef = useRef(autoStartId);

  const activeAudioSrc = sourceMode === 'local' && localUrl ? localUrl : ISHQ_WALA_LOVE_MP3.src;

  useEffect(() => {
    return celebrationAudio.subscribe(setSynthSnap);
  }, []);

  useEffect(() => {
    return () => {
      if (localUrl) URL.revokeObjectURL(localUrl);
    };
  }, [localUrl]);

  const tryPlayAudio = useCallback(() => {
    const el = audioRef.current;
    if (!el) return;
    el.volume = volume / 100;
    el.muted = isMuted;
    const p = el.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        setIsPlaying(true);
      }).catch(() => {
        setIsPlaying(false);
      });
    }
  }, [volume, isMuted]);

  // Keep element volume/mute synchronized
  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    el.volume = Math.max(0, Math.min(1, volume / 100));
    el.muted = isMuted;
  }, [volume, isMuted, activeAudioSrc]);

  // Keep synth melody silent while MP3 mode is selected
  useEffect(() => {
    if (sourceMode !== 'synth' && synthSnap.isPlaying) {
      celebrationAudio.pause();
    }
  }, [sourceMode, synthSnap.isPlaying]);

  // Try starting Ishq Wala Love MP3 on mount, and reliably unlock on first pointer/key gesture
  useEffect(() => {
    if (isMuted || sourceMode === 'synth' || isTheatreOpen || !wantPlaying) return;
    tryPlayAudio();

    const unlock = (e: Event) => {
      const target = e.target as Element | null;
      if (target?.closest?.('[data-audio-mute-toggle]')) return;
      const el = audioRef.current;
      if (!el || isMuted || !wantPlaying || isTheatreOpen) return;
      if (el.paused) {
        tryPlayAudio();
      }
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, [isMuted, sourceMode, isTheatreOpen, wantPlaying, tryPlayAudio]);

  // Start immediately when Enter is clicked on the opening screen
  useEffect(() => {
    if (autoStartId === prevAutoStartRef.current) return;
    prevAutoStartRef.current = autoStartId;
    setSourceMode('ishq');
    setWantPlaying(true);
    setIsMuted(false);
    const el = audioRef.current;
    if (el && !isTheatreOpen) {
      el.muted = false;
      el.volume = Math.max(0, Math.min(1, volume / 100));
      el.play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
  }, [autoStartId, isTheatreOpen, volume]);

  // Pause background MP3 cleanly when Sound Theatre ("Tum Ho Toh") opens and resume on close
  useEffect(() => {
    const el = audioRef.current;
    if (isTheatreOpen) {
      el?.pause();
      if (sourceMode === 'synth') celebrationAudio.pause();
    } else if (!isMuted && sourceMode !== 'synth' && wantPlaying) {
      tryPlayAudio();
    }
  }, [isTheatreOpen, isMuted, sourceMode, wantPlaying, tryPlayAudio]);

  // Reload & start cleanly whenever switching between bundled Ishq MP3 and uploaded local MP3
  useEffect(() => {
    if (sourceMode === 'synth') return;
    const el = audioRef.current;
    if (!el) return;
    setCurrentTime(0);
    setDuration(0);
    el.load();
    if (wantPlaying && !isTheatreOpen) {
      tryPlayAudio();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeAudioSrc]);

  const isAudible =
    sourceMode === 'synth'
      ? synthSnap.isPlaying && !synthSnap.isMuted && !isTheatreOpen
      : isPlaying && !isMuted && !isTheatreOpen && volume > 0;

  // Keep the speaker button ON by default first; clicking it turns audio off immediately
  const isSpeakerOn =
    sourceMode === 'synth'
      ? !isMuted && !synthSnap.isMuted && !isTheatreOpen && (synthSnap.isPlaying || wantPlaying)
      : !isMuted && wantPlaying && !isTheatreOpen && volume > 0;

  const handleToggleMute = () => {
    const nextMuted = isSpeakerOn;
    setIsMuted(nextMuted);

    if (sourceMode === 'synth') {
      celebrationAudio.setMuted(nextMuted);
      if (!nextMuted && !synthSnap.isPlaying && !isTheatreOpen) {
        void celebrationAudio.play();
      }
      return;
    }

    const el = audioRef.current;
    if (!el) return;
    el.muted = nextMuted;
    if (nextMuted) {
      el.pause();
      setIsPlaying(false);
    } else if (!isTheatreOpen) {
      setWantPlaying(true);
      el.volume = Math.max(0.05, volume / 100);
      if (volume === 0) setVolume(65);
      el.play()
        .then(() => setIsPlaying(true))
        .catch(() => {});
    }
  };

  const handleTogglePlay = () => {
    if (sourceMode === 'synth') {
      celebrationAudio.togglePlay();
      return;
    }
    const el = audioRef.current;
    if (!el) return;
    if (el.paused) {
      setWantPlaying(true);
      if (isMuted) setIsMuted(false);
      el.muted = false;
      el.volume = Math.max(0.05, volume / 100);
      if (volume === 0) setVolume(65);
      el.play()
        .then(() => setIsPlaying(true))
        .catch(() => {});
    } else {
      setWantPlaying(false);
      el.pause();
      setIsPlaying(false);
    }
  };

  const handleVolumeChange = (nextVol: number) => {
    setVolume(nextVol);
    const shouldMute = nextVol === 0;
    setIsMuted(shouldMute);
    if (audioRef.current) {
      audioRef.current.volume = nextVol / 100;
      audioRef.current.muted = shouldMute;
    }
    celebrationAudio.setVolume(nextVol / 100);
    celebrationAudio.setMuted(shouldMute);
  };

  const handleSeek = (nextTime: number) => {
    const el = audioRef.current;
    if (!el || !Number.isFinite(nextTime)) return;
    el.currentTime = nextTime;
    setCurrentTime(nextTime);
  };

  const handleSwitchToIshq = () => {
    celebrationAudio.pause();
    setSourceMode('ishq');
    setWantPlaying(true);
    setIsMuted(false);
    window.setTimeout(() => {
      if (!isTheatreOpen) tryPlayAudio();
    }, 40);
  };

  const handleSwitchToSynth = () => {
    audioRef.current?.pause();
    setIsPlaying(false);
    setWantPlaying(false);
    setSourceMode('synth');
    setIsMuted(false);
    celebrationAudio.setMuted(false);
    celebrationAudio.setVolume(volume / 100);
    if (!isTheatreOpen) void celebrationAudio.play();
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (localUrl) URL.revokeObjectURL(localUrl);
    const nextUrl = URL.createObjectURL(file);
    setLocalUrl(nextUrl);
    setLocalName(file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '));
    celebrationAudio.pause();
    setSourceMode('local');
    setWantPlaying(true);
    setIsMuted(false);
  };

  const activeTitle =
    sourceMode === 'ishq'
      ? ISHQ_WALA_LOVE_MP3.title
      : sourceMode === 'local'
        ? localName
        : 'Midnight Synth';

  const activeSubtitle = isTheatreOpen
    ? 'Paused for Sound Theatre'
    : sourceMode === 'ishq'
      ? isPlaying
        ? isMuted
          ? 'Muted · Tap to unmute'
          : 'Background MP3 · Looping'
        : isMuted
          ? 'Muted · Tap to turn on'
          : 'Ready · Speaker is ON'
      : sourceMode === 'local'
        ? isPlaying
          ? 'Custom MP3 Playing'
          : 'Paused'
        : synthSnap.isPlaying
          ? '118 BPM Live Synth'
          : 'Paused';

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div className="fixed right-4 top-4 z-30 flex flex-col items-end gap-2 sm:right-7 sm:top-7">
      {/* Persistent native HTML5 audio element — plays offline/directly with zero YouTube embed */}
      <audio
        ref={audioRef}
        src={activeAudioSrc}
        autoPlay
        loop
        preload="auto"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onLoadedMetadata={(e) => {
          const el = e.currentTarget;
          if (Number.isFinite(el.duration)) setDuration(el.duration);
        }}
        onTimeUpdate={(e) => {
          setCurrentTime(e.currentTarget.currentTime);
        }}
      />

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          aria-label="Toggle music controls"
          title="Ishq Wala Love · Music controls"
          className={`flex h-11 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full px-3.5 text-[11px] font-medium tracking-[0.1em] uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f1d18a]/80 ${
            isSpeakerOn ? 'hud-btn-active' : 'hud-btn-glass'
          }`}
        >
          {sourceMode === 'ishq' && isSpeakerOn ? (
            <Heart
              className="relative z-10 h-3.5 w-3.5 shrink-0 fill-[#ff8ec4] text-[#ffb8da] animate-pulse"
              strokeWidth={1.8}
              aria-hidden="true"
            />
          ) : (
            <Music
              className={`relative z-10 h-3.5 w-3.5 shrink-0 ${
                isSpeakerOn ? 'text-[#ffe394]' : 'text-[#e9d8ac]'
              }`}
              strokeWidth={1.8}
              aria-hidden="true"
            />
          )}
          <span className="relative z-10 hidden sm:inline">
            {sourceMode === 'ishq' ? 'Ishq Wala Love' : isSpeakerOn ? 'Playing' : 'Music'}
          </span>
          {isOpen ? (
            <ChevronUp className="relative z-10 hidden h-3.5 w-3.5 opacity-80 sm:inline" aria-hidden="true" />
          ) : (
            <ChevronDown className="relative z-10 hidden h-3.5 w-3.5 opacity-80 sm:inline" aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          data-audio-mute-toggle="true"
          onClick={handleToggleMute}
          aria-label={isSpeakerOn ? 'Turn off background music' : 'Turn on background music'}
          aria-pressed={isSpeakerOn}
          title={isSpeakerOn ? 'Speaker ON · Click to turn off' : 'Speaker OFF · Click to turn on'}
          className={`group flex h-11 w-11 cursor-pointer items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f1d18a]/80 focus-visible:ring-offset-2 focus-visible:ring-offset-[#050615] ${
            isSpeakerOn ? 'hud-btn-active' : 'hud-btn-glass'
          }`}
        >
          {isSpeakerOn ? (
            <Volume2
              className="relative z-10 h-[18px] w-[18px] text-[#ffe394] transition-transform duration-200 group-hover:scale-110"
              strokeWidth={1.7}
            />
          ) : (
            <VolumeX
              className="relative z-10 h-[18px] w-[18px] transition-transform duration-200 group-hover:scale-110"
              strokeWidth={1.7}
            />
          )}
        </button>
      </div>

      {/* Sleek frosted-glass music drawer */}
      {isOpen && (
        <div
          role="region"
          aria-label="Background music player"
          className="hud-glass-strong w-[280px] max-w-[90vw] origin-top-right overflow-hidden rounded-2xl p-4 shadow-[0_18px_48px_rgba(4,4,18,0.65)] transition-all duration-200"
        >
          <div className="mb-3 flex items-center justify-between gap-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#ff9ece]/30 bg-gradient-to-br from-[#ff7ab8]/25 via-[#9b59d0]/20 to-[#f5d583]/20">
                <Heart
                  className={`h-4 w-4 text-[#ffb8da] ${
                    isAudible ? 'fill-[#ff8ec4] animate-pulse' : ''
                  }`}
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
              </div>
              <div className="min-w-0">
                <p className="truncate text-[13px] font-medium tracking-[0.03em] text-[#fff4d6]">
                  {activeTitle}
                </p>
                <p className="truncate text-[10px] tracking-[0.11em] text-[#d4bcd4] uppercase">
                  {activeSubtitle}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleTogglePlay}
              aria-label={isAudible ? 'Pause music' : 'Play music'}
              className="hud-btn-gold flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f1d18a]/80"
            >
              {isAudible ? (
                <Pause className="relative z-10 h-4 w-4 text-[#ffe7a2]" strokeWidth={1.9} />
              ) : (
                <Play className="relative z-10 ml-0.5 h-4 w-4 text-[#ffe7a2]" strokeWidth={1.9} />
              )}
            </button>
          </div>

          {/* Native seek bar when playing MP3 */}
          {sourceMode !== 'synth' && (
            <div className="mb-3">
              <div className="relative flex h-4 items-center">
                <div className="pointer-events-none h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#ff8cc4] via-[#f5d583] to-[#ffe7a2] transition-[width] duration-150"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <input
                  type="range"
                  min={0}
                  max={duration || 1}
                  step={0.1}
                  value={Math.min(currentTime, duration || 1)}
                  onChange={(e) => handleSeek(parseFloat(e.target.value))}
                  aria-label="Seek song position"
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                />
              </div>
              <div className="flex items-center justify-between text-[10px] tabular-nums text-[#d8c7a3]/85">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>
          )}

          {/* Source selector */}
          <div className="mb-3 flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleSwitchToIshq}
              className={`cursor-pointer whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-medium tracking-[0.06em] uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe59e] ${
                sourceMode === 'ishq' ? 'hud-btn-active' : 'hud-btn-glass'
              }`}
            >
              <span className="relative z-10">Ishq MP3</span>
            </button>

            <button
              type="button"
              onClick={handleSwitchToSynth}
              className={`cursor-pointer whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-medium tracking-[0.06em] uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe59e] ${
                sourceMode === 'synth' ? 'hud-btn-active' : 'hud-btn-glass'
              }`}
            >
              <span className="relative z-10">Synth</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className={`inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-medium tracking-[0.06em] uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe59e] ${
                sourceMode === 'local' ? 'hud-btn-active' : 'hud-btn-glass'
              }`}
            >
              <Upload className="relative z-10 h-2.5 w-2.5 text-[#ffe394]" aria-hidden="true" />
              <span className="relative z-10">Load MP3</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleToggleMute}
              aria-label={isMuted ? 'Unmute volume' : 'Mute volume'}
              className="cursor-pointer text-[#d7c7a8] transition-colors duration-200 hover:text-[#ffe7a2]"
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="h-4 w-4" strokeWidth={1.75} />
              ) : (
                <Volume2 className="h-4 w-4" strokeWidth={1.75} />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={isMuted ? 0 : volume}
              onChange={(e) => handleVolumeChange(parseInt(e.target.value, 10))}
              aria-label="Music volume"
              className="h-1.5 flex-1 cursor-pointer appearance-none rounded-full bg-white/15 accent-[#f5d583]"
            />
            <span className="w-8 text-right text-[11px] tabular-nums text-[#d8c7a3]">
              {isMuted ? 0 : volume}%
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
