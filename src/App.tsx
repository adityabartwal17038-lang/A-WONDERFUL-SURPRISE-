/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { Heart, X } from 'lucide-react';
import {
  AtmosphericBackdrop,
  AttractionPromptButton,
  AudioPlayerControl,
  CelebrationOverlay,
  CinematicOverlay,
  CoupleControlsHUD,
  OpeningScreen,
  PhotoGalleryModal,
  SmallLetterModal,
  SoundTheatreModal,
  SurpriseOverlay,
  WorldControlsDock,
} from '@/src/components';
import { useExperienceState } from '@/src/hooks/useExperienceState';
import { useSmallLetter } from '@/src/hooks/useSmallLetter';
import { useUserPhotos } from '@/src/hooks/useUserPhotos';
import { ExperienceCanvas } from '@/src/scene';

export default function App() {
  const {
    phase,
    isIntroReady,
    activePreset,
    activeSceneIndex,
    skipRequestId,
    characterReplayId,
    celebrationPhase,
    countdownValue,
    finaleBurstId,
    showFinaleBanner,
    surprisePhase,
    selectedPhotoIndex,
    isMobile,
    loadingProgress,
    webglAvailable,
    coupleAction,
    nearbyAttraction,
    activeAttraction,
    houseActivity,
    wheelCrackerBurstId,
    galleryInitialIndex,
    pointerRef,
    coupleControlRef,
    progressBarElRef,
    enterExperience,
    skipCinematic,
    replayCharacters,
    setNearbyAttraction,
    setHouseActivity,
    triggerAttraction,
    openGalleryAtIndex,
    closeActiveAttraction,
    toggleCoupleAction,
    clearCouplePose,
    startCountdown,
    dismissFinaleBanner,
    openGift,
    advanceToGallery,
    advanceToSurpriseFinale,
    closeSurprise,
    setSelectedPhotoIndex,
    resetGift,
    handleCinematicProgress,
    handleCinematicComplete,
    handleSceneCreated,
    handleWebGLUnavailable,
  } = useExperienceState();

  const {
    allPhotos,
    storageNotice,
    addPhotoFiles,
    updatePhotoMeta,
    removeUserPhoto,
  } = useUserPhotos();

  const {
    letter,
    hasSavedBody,
    saveNotice,
    saveLetter,
    clearLetter,
    useSampleWish,
  } = useSmallLetter();

  const [isLoveMeActive, setIsLoveMeActive] = useState(false);
  const [loveMeTriggerId, setLoveMeTriggerId] = useState(0);
  const [musicAutoStartId, setMusicAutoStartId] = useState(0);

  const handleEnterWithMusic = useCallback(() => {
    setMusicAutoStartId((n) => n + 1);
    enterExperience();
  }, [enterExperience]);

  const handleToggleLoveMe = useCallback(() => {
    setIsLoveMeActive((prev) => {
      const next = !prev;
      if (next) {
        setLoveMeTriggerId((id) => id + 1);
      }
      return next;
    });
  }, []);

  useEffect(() => {
    if (!isLoveMeActive) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsLoveMeActive(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isLoveMeActive]);

  const isInWorld = phase === 'world';
  const isCinematic = phase === 'entering';
  const isModalOpen =
    activeAttraction === 'theatre' ||
    activeAttraction === 'gallery' ||
    activeAttraction === 'small_letter';

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden overscroll-none bg-[#050615] text-[#f4f1ea]">
      {/* Real-time Three.js / React Three Fiber midnight sky, island, characters, attractions, celebration & surprise */}
      <ExperienceCanvas
        phase={phase}
        activePreset={activePreset}
        isMobile={isMobile}
        skipRequestId={skipRequestId}
        characterReplayId={characterReplayId}
        coupleControlRef={coupleControlRef}
        activeAttraction={activeAttraction}
        houseActivity={houseActivity}
        onNearbyAttractionChange={setNearbyAttraction}
        onRequestExitAttraction={closeActiveAttraction}
        onOpenHouse={() => triggerAttraction('house')}
        hasSavedLetter={hasSavedBody}
        onOpenSmallLetter={() => triggerAttraction('small_letter')}
        crackerBurstId={wheelCrackerBurstId}
        isLoveMeActive={isLoveMeActive}
        loveMeTriggerId={loveMeTriggerId}
        galleryPhotos={allPhotos}
        onOpenGalleryAtIndex={openGalleryAtIndex}
        celebrationPhase={celebrationPhase}
        finaleBurstId={finaleBurstId}
        surprisePhase={surprisePhase}
        onOpenGift={openGift}
        onSelectPhoto={(idx) => setSelectedPhotoIndex(idx)}
        pointerRef={pointerRef}
        onCinematicProgress={handleCinematicProgress}
        onCinematicComplete={handleCinematicComplete}
        onCreated={handleSceneCreated}
        onWebGLUnavailable={handleWebGLUnavailable}
      />

      {/* CSS atmospheric gradients, fallback stars, motes, and legibility vignette */}
      <AtmosphericBackdrop
        isFallback={!webglAvailable}
        isInWorld={isInWorld || isCinematic}
      />

      {/* Accessible top-right music control playing Ishq Wala Love from the start */}
      <AudioPlayerControl
        autoStartId={musicAutoStartId}
        isTheatreOpen={isInWorld && activeAttraction === 'theatre'}
      />

      {/* Stage 1 opening intro screen (fades smoothly out as the drone descends) */}
      {phase !== 'world' && (
        <OpeningScreen
          phase={phase}
          isIntroReady={isIntroReady}
          loadingProgress={loadingProgress}
          onEnter={handleEnterWithMusic}
        />
      )}

      {/* Helpful non-blocking recovery banner if WebGL is unavailable on older devices */}
      {!webglAvailable && (
        <div
          role="alert"
          className="fixed left-1/2 top-5 z-40 w-[90vw] max-w-md -translate-x-1/2 rounded-2xl border border-[#f0d083]/35 bg-[#120e2e]/92 px-4 py-3 text-center text-[12px] leading-relaxed text-[#ece6f6] shadow-[0_12px_36px_rgba(0,0,0,0.65)]"
        >
          Your browser could not initialize 3D graphics. You can still enjoy the midnight sky,
          celebration music, countdown, personal letter, and photo memories.
        </div>
      )}

      {/* Minimal chapter indicator + Skip Intro button during cinematic flight */}
      {isCinematic && (
        <CinematicOverlay
          activeSceneIndex={activeSceneIndex}
          progressBarElRef={progressBarElRef}
          onSkip={skipCinematic}
        />
      )}

      {/* Top-left Countdown, Our House, Small Letter, Love Me sky hearts & couple reset */}
      {isInWorld && (
        <WorldControlsDock
          celebrationPhase={celebrationPhase}
          isHouseOpen={activeAttraction === 'house'}
          isLetterOpen={activeAttraction === 'small_letter'}
          isLoveMeActive={isLoveMeActive}
          onOpenHouse={() => {
            setIsLoveMeActive(false);
            triggerAttraction('house');
          }}
          onOpenSmallLetter={() => {
            setIsLoveMeActive(false);
            triggerAttraction('small_letter');
          }}
          onToggleLoveMe={handleToggleLoveMe}
          onReplayCharacters={() => {
            setIsLoveMeActive(false);
            replayCharacters();
          }}
          onStartCountdown={() => {
            setIsLoveMeActive(false);
            startCountdown();
          }}
        />
      )}

      {/* Subtle romantic bottom pill while the little-hearts sky portrait is open */}
      {isInWorld && isLoveMeActive && !isModalOpen && (
        <div className="pointer-events-none fixed bottom-6 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 sm:bottom-8">
          <div className="hud-glass-strong pointer-events-auto inline-flex items-center gap-3 rounded-full border-[#ff9ece]/40 px-5 py-2.5 shadow-[0_0_30px_rgba(255,118,184,0.38)]">
            <Heart
              className="h-4 w-4 shrink-0 fill-[#ff78bc] text-[#ffd4e8] animate-pulse"
              strokeWidth={1.8}
              aria-hidden="true"
            />
            <span className="font-display text-[15px] italic tracking-[0.04em] text-[#ffeaf3]">
              Every little heart holds you
            </span>
            <button
              type="button"
              onClick={() => setIsLoveMeActive(false)}
              aria-label="Close heart sky portrait"
              className="hud-btn-glass ml-1 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff9ed0]"
            >
              <X className="relative z-10 h-3.5 w-3.5 text-[#ffd9e8]" strokeWidth={2} />
            </button>
          </div>
        </div>
      )}

      {/* Cinematic GET READY 10..1 countdown & HAPPY NEW YEAR 2027 finale typography */}
      {isInWorld && (
        <CelebrationOverlay
          celebrationPhase={celebrationPhase}
          countdownValue={countdownValue}
          showFinaleBanner={showFinaleBanner}
          onDismissBanner={dismissFinaleBanner}
          onReplayCountdown={startCountdown}
        />
      )}

      {/* Interactive gift prompt, gilded letter, gallery strip, photo viewer & finale */}
      {isInWorld &&
        !isModalOpen &&
        !isLoveMeActive &&
        !nearbyAttraction &&
        activeAttraction !== 'wheel' &&
        activeAttraction !== 'house' &&
        activeAttraction !== 'cruise' &&
        activeAttraction !== 'heart_hug' &&
        activeAttraction !== 'dance_floor' && (
          <SurpriseOverlay
            surprisePhase={surprisePhase}
            celebrationPhase={celebrationPhase}
            showFinaleBanner={showFinaleBanner}
            selectedPhotoIndex={selectedPhotoIndex}
            onOpenGift={openGift}
            onAdvanceToGallery={advanceToGallery}
            onAdvanceToFinale={advanceToSurpriseFinale}
            onCloseSurprise={closeSurprise}
            onSelectPhoto={setSelectedPhotoIndex}
            onResetGift={resetGift}
          />
        )}

      {/* Contextual proximity button when near Bonfire, Sound Theatre, Gallery, Giant Wheel, Cruise Pier, or House */}
      {isInWorld && !isModalOpen && !isLoveMeActive && celebrationPhase !== 'countdown' && (
        <AttractionPromptButton
          nearbyAttraction={nearbyAttraction}
          activeAttraction={activeAttraction}
          houseActivity={houseActivity}
          onTrigger={triggerAttraction}
          onSetHouseActivity={setHouseActivity}
        />
      )}

      {/* Hand-in-hand roaming virtual joystick + Hug / Dance / Sit / Run controls */}
      {isInWorld && (
        <CoupleControlsHUD
          coupleControlRef={coupleControlRef}
          activeAction={coupleAction}
          onToggleAction={toggleCoupleAction}
          onAutoCancelPose={clearCouplePose}
          celebrationPhase={celebrationPhase}
          surprisePhase={surprisePhase}
          selectedPhotoIndex={selectedPhotoIndex}
          forceHidden={
            isModalOpen ||
            isLoveMeActive ||
            activeAttraction === 'wheel' ||
            activeAttraction === 'house' ||
            activeAttraction === 'cruise'
          }
        />
      )}

      {/* In-website Sound Theatre modal ("Tum Ho Toh" embed + local audio player) */}
      <SoundTheatreModal
        isOpen={isInWorld && activeAttraction === 'theatre'}
        onClose={closeActiveAttraction}
      />

      {/* Interactive Couple Photo Gallery modal (add/edit/delete personal photos, synced to 3D walls!) */}
      <PhotoGalleryModal
        isOpen={isInWorld && activeAttraction === 'gallery'}
        photos={allPhotos}
        storageNotice={storageNotice}
        onAddFiles={addPhotoFiles}
        onUpdateMeta={updatePhotoMeta}
        onRemovePhoto={removeUserPhoto}
        onClose={closeActiveAttraction}
        initialSelectedIndex={galleryInitialIndex}
      />

      {/* Interactive "A Small Letter" modal beside Our House for typing & saving a New Year wish */}
      <SmallLetterModal
        isOpen={isInWorld && activeAttraction === 'small_letter'}
        letter={letter}
        hasSavedBody={hasSavedBody}
        saveNotice={saveNotice}
        onSave={saveLetter}
        onClear={clearLetter}
        onGetSample={useSampleWish}
        onClose={closeActiveAttraction}
      />
    </div>
  );
}
