import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Minimize2, Maximize2, Music2, Pause, Play, Upload, Volume2, VolumeX, X } from 'lucide-react';
import { TUM_HO_TOH_SONGS } from '@/src/config/attractions';

interface SoundTheatreModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type PlayerMode = 'embed' | 'local';

/**
 * Upgraded Sound Theatre Player:
 * Pressing "Sit & Listen" at the Sound Theatre immediately autoplays
 * Saiyaara's "Tum Ho Toh" right inside the website as a sleek player dock
 * (with minimize/expand toggle so you can still watch the couple sit & listen!).
 * Also supports switching to Rock On!! or uploading any local MP3/audio file.
 */
export function SoundTheatreModal({ isOpen, onClose }: SoundTheatreModalProps) {
  const [mode, setMode] = useState<PlayerMode>('embed');
  const [selectedSongIdx, setSelectedSongIdx] = useState(0); // 0 = Saiyaara "Tum Ho Toh"
  const [isCompact, setIsCompact] = useState(false);
  const [localUrl, setLocalUrl] = useState<string | null>(null);
  const [localName, setLocalName] = useState<string>('Tum Ho Toh');
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (localUrl) {
        URL.revokeObjectURL(localUrl);
      }
    };
  }, [localUrl]);

  // Always jump straight to Saiyaara "Tum Ho Toh" autoplay when sitting down at theatre
  useEffect(() => {
    if (isOpen) {
      setSelectedSongIdx(0);
      setMode('embed');
      setIsCompact(false);
    } else if (audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const song = TUM_HO_TOH_SONGS[selectedSongIdx];

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (localUrl) URL.revokeObjectURL(localUrl);
    const nextUrl = URL.createObjectURL(file);
    setLocalUrl(nextUrl);
    setLocalName(file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '));
    setMode('local');
    setProgress(0);
    setDuration(0);
    setTimeout(() => {
      audioRef.current?.play().catch(() => {});
      setIsPlaying(true);
    }, 80);
  };

  const togglePlay = () => {
    const el = audioRef.current;
    if (!el) return;
    if (el.paused) {
      el.play().catch(() => {});
      setIsPlaying(true);
    } else {
      el.pause();
      setIsPlaying(false);
    }
  };

  const fmtTime = (s: number) => {
    if (!Number.isFinite(s) || s <= 0) return '0:00';
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  // Dock neatly in bottom-right / bottom-center without covering the seated couple
  return (
    <div
      className={`pointer-events-auto fixed z-40 transition-all duration-300 ${
        isCompact
          ? 'bottom-5 right-5 w-[310px] max-w-[92vw]'
          : 'bottom-6 left-1/2 w-[440px] max-w-[94vw] -translate-x-1/2 sm:bottom-8'
      }`}
      role="region"
      aria-label="Sound Theatre — Tum Ho Toh (Saiyaara)"
    >
      <div className="hud-glass-strong overflow-hidden rounded-3xl">
        {/* Compact Header */}
        <div className="flex items-center justify-between gap-2 px-4 py-3 sm:px-5">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[10px] font-medium tracking-[0.24em] text-[#f2c985] uppercase">
              <Music2 className="h-3 w-3 shrink-0 text-[#e8b4ff]" aria-hidden="true" />
              <span className="truncate">Now Playing · Saiyaara</span>
            </div>
            <h3 className="truncate font-serif text-[20px] font-normal leading-tight text-[#fff5d9]">
              Tum Ho Toh
            </h3>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsCompact((c) => !c)}
              aria-label={isCompact ? 'Expand player' : 'Minimize player'}
              className="hud-btn-glass flex h-8 w-8 cursor-pointer items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe59e]"
            >
              {isCompact ? (
                <Maximize2 className="relative z-10 h-3.5 w-3.5" />
              ) : (
                <Minimize2 className="relative z-10 h-3.5 w-3.5" />
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Sound Theatre"
              className="hud-btn-glass flex h-8 w-8 cursor-pointer items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe59e]"
            >
              <X className="relative z-10 h-4 w-4" strokeWidth={1.85} />
            </button>
          </div>
        </div>

        {/* Always keep embedded iframe mounted so audio plays nonstop even when minimized! */}
        <div className={isCompact ? 'h-0 overflow-hidden opacity-0' : 'px-4 pb-4 sm:px-5'}>
          {/* Switcher */}
          <div className="mb-3 flex flex-wrap items-center gap-1.5">
            {TUM_HO_TOH_SONGS.map((opt, idx) => {
              const active = mode === 'embed' && selectedSongIdx === idx;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    if (audioRef.current) audioRef.current.pause();
                    setIsPlaying(false);
                    setSelectedSongIdx(idx);
                    setMode('embed');
                  }}
                  className={`cursor-pointer whitespace-nowrap rounded-full px-3 py-1.5 text-[11px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe59e] ${
                    active ? 'hud-btn-active' : 'hud-btn-glass'
                  }`}
                >
                  <span className="relative z-10">{opt.id === 'saiyaara' ? 'Saiyaara' : 'Rock On!!'}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className={`inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-full px-3 py-1.5 text-[11px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe59e] ${
                mode === 'local' ? 'hud-btn-active' : 'hud-btn-glass'
              }`}
            >
              <Upload className="relative z-10 h-3 w-3 text-[#ffe394]" aria-hidden="true" />
              <span className="relative z-10">{localUrl ? 'Change MP3' : 'Load MP3'}</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          {mode === 'embed' ? (
            <div className="overflow-hidden rounded-2xl border border-white/12 bg-black">
              <div className="relative aspect-video w-full">
                <iframe
                  key={song.youtubeId}
                  src={`https://www.youtube-nocookie.com/embed/${song.youtubeId}?autoplay=1&playsinline=1&rel=0&enablejsapi=1`}
                  title={`${song.title} — ${song.subtitle}`}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="h-full w-full border-0"
                />
              </div>
              <div className="bg-[#140e30] px-3.5 py-2 text-[11px] text-[#dcd3ee]">
                {song.subtitle}
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-[#f5d583]/30 bg-[#120d2a] p-4">
              <audio
                ref={audioRef}
                src={localUrl ?? undefined}
                muted={isMuted}
                onTimeUpdate={(e) => setProgress(e.currentTarget.currentTime)}
                onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
                onEnded={() => setIsPlaying(false)}
              />
              <div className="mb-3 flex items-center justify-between gap-2">
                <p className="truncate font-serif text-[18px] text-[#fff4d6]">{localName}</p>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setIsMuted((m) => !m)}
                    className="hud-btn-glass flex h-8 w-8 cursor-pointer items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe59e]"
                  >
                    {isMuted ? (
                      <VolumeX className="relative z-10 h-3.5 w-3.5" />
                    ) : (
                      <Volume2 className="relative z-10 h-3.5 w-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={togglePlay}
                    className="hud-btn-gold flex h-10 w-10 cursor-pointer items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffe59e]"
                  >
                    {isPlaying ? (
                      <Pause className="relative z-10 h-4 w-4 text-[#ffe394]" />
                    ) : (
                      <Play className="relative z-10 ml-0.5 h-4 w-4 text-[#ffe394]" />
                    )}
                  </button>
                </div>
              </div>
              <div className="flex items-center gap-2 text-[11px] tabular-nums text-[#c4bada]">
                <span>{fmtTime(progress)}</span>
                <input
                  type="range"
                  min={0}
                  max={duration || 100}
                  step={0.1}
                  value={progress}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    setProgress(val);
                    if (audioRef.current) audioRef.current.currentTime = val;
                  }}
                  className="h-1.5 flex-1 cursor-pointer appearance-none rounded-full bg-white/15 accent-[#e0a2ff]"
                />
                <span>{fmtTime(duration)}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
