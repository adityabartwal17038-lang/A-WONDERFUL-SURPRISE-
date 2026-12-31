import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface LoveMeSkyPortraitProps {
  /** True while the "Love Me" sky heart-face show is active */
  active: boolean;
  /** Increments on each press so the flying-hearts animation replays cleanly from scratch */
  triggerId: number;
  /** Lower heart count smoothly on mobile GPUs */
  isMobile?: boolean;
}

const PORTRAIT_IMAGE_URL = '/assets/aistudio/Screenshot_2026-04-11_204137_2af2f423.png';

/** Deterministic pseudo-random helper so every heart has a stable magical trajectory */
function seededRandom(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

/** Smooth plump white heart silhouette texture (tinted per-instance via instanceColor) */
function createHeartSpriteTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  ctx.save();
  ctx.translate(size / 2, size * 0.54);
  ctx.scale(size * 0.43, size * 0.43);
  ctx.beginPath();
  ctx.moveTo(0, 0.86);
  ctx.bezierCurveTo(-0.22, 0.62, -1.06, 0.14, -1.06, -0.38);
  ctx.bezierCurveTo(-1.06, -0.85, -0.58, -1.02, -0.22, -0.78);
  ctx.bezierCurveTo(-0.08, -0.68, -0.02, -0.54, 0, -0.42);
  ctx.bezierCurveTo(0.02, -0.54, 0.08, -0.68, 0.22, -0.78);
  ctx.bezierCurveTo(0.58, -1.02, 1.06, -0.85, 1.06, -0.38);
  ctx.bezierCurveTo(1.06, 0.14, 0.22, 0.62, 0, 0.86);
  ctx.closePath();
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/** Soft rose-gold moonlit aura behind the portrait so dark hair & eyes stay vivid against the night sky */
function createAuraTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const outer = ctx.createRadialGradient(size / 2, size * 0.48, size * 0.05, size / 2, size * 0.48, size * 0.49);
  outer.addColorStop(0, 'rgba(255, 224, 236, 0.56)');
  outer.addColorStop(0.42, 'rgba(255, 160, 206, 0.34)');
  outer.addColorStop(0.72, 'rgba(196, 128, 222, 0.14)');
  outer.addColorStop(1, 'rgba(120, 64, 160, 0)');
  ctx.fillStyle = outer;
  ctx.fillRect(0, 0, size, size);

  ctx.save();
  ctx.translate(size / 2, size * 0.51);
  ctx.scale(size * 0.39, size * 0.39);
  ctx.beginPath();
  ctx.moveTo(0, 0.85);
  ctx.bezierCurveTo(-0.22, 0.62, -1.05, 0.14, -1.05, -0.38);
  ctx.bezierCurveTo(-1.05, -0.84, -0.58, -1.02, -0.22, -0.78);
  ctx.bezierCurveTo(-0.08, -0.68, -0.02, -0.54, 0, -0.42);
  ctx.bezierCurveTo(0.02, -0.54, 0.08, -0.68, 0.22, -0.78);
  ctx.bezierCurveTo(0.58, -1.02, 1.05, -0.84, 1.05, -0.38);
  ctx.bezierCurveTo(1.05, 0.14, 0.22, 0.62, 0, 0.85);
  ctx.closePath();

  const inner = ctx.createRadialGradient(0, -0.08, 0.08, 0, 0.02, 1.08);
  inner.addColorStop(0, 'rgba(255, 238, 244, 0.68)');
  inner.addColorStop(0.68, 'rgba(255, 198, 222, 0.42)');
  inner.addColorStop(1, 'rgba(255, 130, 188, 0.18)');
  ctx.fillStyle = inner;
  ctx.shadowColor = 'rgba(255, 148, 204, 0.9)';
  ctx.shadowBlur = 42;
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

interface HeartTileData {
  count: number;
  targetX: Float32Array;
  targetY: Float32Array;
  targetZ: Float32Array;
  startX: Float32Array;
  startY: Float32Array;
  startZ: Float32Array;
  baseScale: Float32Array;
  delay: Float32Array;
  spin: Float32Array;
  phase: Float32Array;
  colors: Float32Array;
}

function samplePortraitHearts(img: HTMLImageElement, cols: number, rows: number): HeartTileData {
  const sampleW = cols;
  const sampleH = rows;
  const canvas = document.createElement('canvas');
  canvas.width = sampleW;
  canvas.height = sampleH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;

  // Tightly crop the adorable baby girl's face, curls & red hair clip from the photo
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  const sx = iw * 0.378;
  const sy = ih * 0.082;
  const sw = iw * 0.252;
  const sh = ih * 0.312;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sampleW, sampleH);

  const imgData = ctx.getImageData(0, 0, sampleW, sampleH).data;

  const worldWidth = 17.6;
  const worldHeight = 16.4;

  const list: Array<{
    tx: number;
    ty: number;
    tz: number;
    r: number;
    g: number;
    b: number;
    distNorm: number;
  }> = [];

  for (let row = 0; row < sampleH; row++) {
    for (let col = 0; col < sampleW; col++) {
      const nx = (col + 0.5) / sampleW;
      const ny = (row + 0.5) / sampleH;
      const hx = (nx - 0.5) * 2.34;
      const hy = (0.485 - ny) * 2.32;

      const eq = Math.pow(hx * hx + hy * hy - 1, 3) - hx * hx * hy * hy * hy;
      if (eq > 0.045) continue;

      const idx = (row * sampleW + col) * 4;
      let r = imgData[idx] / 255;
      let g = imgData[idx + 1] / 255;
      let b = imgData[idx + 2] / 255;

      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const lift = 1.06;
      r = Math.min(1, Math.max(0.06, (r - 0.5) * 1.16 + 0.5) * lift + 0.03);
      g = Math.min(1, Math.max(0.04, (g - 0.5) * 1.12 + 0.5) * (lift - 0.01));
      b = Math.min(1, Math.max(0.05, (b - 0.5) * 1.1 + 0.5) * lift + (lum > 0.55 ? 0.02 : 0.01));

      const rimFactor = THREE.MathUtils.clamp((eq + 0.35) / 0.395, 0, 1);
      if (rimFactor > 0.55) {
        const blend = (rimFactor - 0.55) * 0.6;
        r = THREE.MathUtils.lerp(r, 1.0, blend);
        g = THREE.MathUtils.lerp(g, 0.56, blend);
        b = THREE.MathUtils.lerp(b, 0.78, blend);
      }

      // Convert sRGB -> linear so Three.js outputs vivid, true-to-photo skin & hair tones
      const linR = Math.pow(THREE.MathUtils.clamp(r, 0.02, 1), 2.2);
      const linG = Math.pow(THREE.MathUtils.clamp(g, 0.02, 1), 2.2);
      const linB = Math.pow(THREE.MathUtils.clamp(b, 0.02, 1), 2.2);

      const tx = (nx - 0.5) * worldWidth;
      const ty = (0.5 - ny) * worldHeight;
      const distNorm = Math.min(1, Math.hypot(nx - 0.5, ny - 0.45) * 2.0);
      const tz = (1 - distNorm * distNorm) * 0.9;

      list.push({ tx, ty, tz, r: linR, g: linG, b: linB, distNorm });
    }
  }

  const count = list.length;
  const targetX = new Float32Array(count);
  const targetY = new Float32Array(count);
  const targetZ = new Float32Array(count);
  const startX = new Float32Array(count);
  const startY = new Float32Array(count);
  const startZ = new Float32Array(count);
  const baseScale = new Float32Array(count);
  const delay = new Float32Array(count);
  const spin = new Float32Array(count);
  const phase = new Float32Array(count);
  const colors = new Float32Array(count * 3);

  const spacing = worldWidth / sampleW;
  const heartUnit = spacing * 1.3;

  for (let i = 0; i < count; i++) {
    const p = list[i];
    targetX[i] = p.tx;
    targetY[i] = p.ty;
    targetZ[i] = p.tz;

    // Graceful celestial arc behind & around the portrait so hearts NEVER clip across the camera lens
    const r1 = seededRandom(i + 1);
    const r2 = seededRandom(i + 137);
    const r3 = seededRandom(i + 541);
    const angle = r1 * Math.PI * 2;
    const radius = 12 + r2 * 16;
    startX[i] = Math.cos(angle) * radius;
    startY[i] = Math.sin(angle) * radius * 0.72 + (r3 - 0.5) * 6;
    startZ[i] = -16 + seededRandom(i + 911) * 19; // strictly within [-16, +3] relative to z=-28

    baseScale[i] = heartUnit * (0.94 + seededRandom(i + 223) * 0.12);
    // Center face blooms first, outer heart rim completes seamlessly right as the camera arrives
    delay[i] = p.distNorm * 0.56 + seededRandom(i + 373) * 0.28;
    spin[i] = (seededRandom(i + 619) - 0.5) * Math.PI * 1.5;
    phase[i] = seededRandom(i + 797) * Math.PI * 2;

    colors[i * 3] = p.r;
    colors[i * 3 + 1] = p.g;
    colors[i * 3 + 2] = p.b;
  }

  return {
    count,
    targetX,
    targetY,
    targetZ,
    startX,
    startY,
    startZ,
    baseScale,
    delay,
    spin,
    phase,
    colors,
  };
}

interface BorderHeart {
  x: number;
  y: number;
  z: number;
  scale: number;
  color: THREE.Color;
  phase: number;
}

function buildBorderHearts(count: number): BorderHeart[] {
  const out: BorderHeart[] = [];
  const palette = ['#ff74ba', '#ffd87c', '#fff0f7', '#ff9ccc', '#ffe7a8'];
  for (let i = 0; i < count; i++) {
    const t = (i / count) * Math.PI * 2;
    const rawX = 16 * Math.pow(Math.sin(t), 3);
    const rawY = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    out.push({
      x: rawX * 0.565,
      y: rawY * 0.565 + 0.55,
      z: 0.45 + Math.sin(i * 1.7) * 0.24,
      scale: 0.42 + (i % 3 === 0 ? 0.22 : 0.08),
      color: new THREE.Color(palette[i % palette.length]),
      phase: (i / count) * Math.PI * 2,
    });
  }
  return out;
}

interface DriftHeart {
  baseX: number;
  baseZ: number;
  speed: number;
  swayAmp: number;
  swayFreq: number;
  scale: number;
  color: THREE.Color;
  phase: number;
  offset: number;
}

function buildDriftHearts(count: number): DriftHeart[] {
  const palette = ['#ff7ebb', '#ffaad6', '#ffd984', '#fff0f5', '#e7a8ff'];
  const out: DriftHeart[] = [];
  for (let i = 0; i < count; i++) {
    out.push({
      baseX: (seededRandom(i * 3 + 11) - 0.5) * 32,
      baseZ: -6 + seededRandom(i * 3 + 29) * 9,
      speed: 0.85 + seededRandom(i * 3 + 41) * 1.15,
      swayAmp: 0.55 + seededRandom(i * 3 + 53) * 0.9,
      swayFreq: 0.65 + seededRandom(i * 3 + 67) * 0.75,
      scale: 0.24 + seededRandom(i * 3 + 79) * 0.34,
      color: new THREE.Color(palette[i % palette.length]),
      phase: seededRandom(i * 3 + 97) * Math.PI * 2,
      offset: seededRandom(i * 3 + 131) * 24,
    });
  }
  return out;
}

// Reusable scratch object so useFrame allocates zero garbage
const _dummy = new THREE.Object3D();

/** Hide all instances at scale 0 before the first animated frame to prevent origin flashes */
function zeroInstancedMatrices(mesh: THREE.InstancedMesh, count: number) {
  _dummy.position.set(0, 0, 0);
  _dummy.rotation.set(0, 0, 0);
  _dummy.scale.set(0, 0, 0);
  _dummy.updateMatrix();
  for (let i = 0; i < count; i++) {
    mesh.setMatrixAt(i, _dummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
}

/**
 * Sky mosaic portrait triggered by the "Love Me" button:
 * Thousands of little glowing hearts swirl gracefully from the starry sky
 * to form the baby face inside a pulsing rose-gold & pink heart frame.
 */
export function LoveMeSkyPortrait({ active, triggerId, isMobile = false }: LoveMeSkyPortraitProps) {
  const groupRef = useRef<THREE.Group | null>(null);
  const auraRef = useRef<THREE.Mesh | null>(null);
  const mosaicRef = useRef<THREE.InstancedMesh | null>(null);
  const borderRef = useRef<THREE.InstancedMesh | null>(null);
  const driftRef = useRef<THREE.InstancedMesh | null>(null);

  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const ageRef = useRef(0);
  const fadeRef = useRef(0);
  const prevActiveRef = useRef(false);
  const prevTriggerRef = useRef(triggerId);

  const heartTex = useMemo(() => createHeartSpriteTexture(), []);
  const auraTex = useMemo(() => createAuraTexture(), []);
  const planeGeo = useMemo(() => new THREE.PlaneGeometry(1, 1), []);

  const borderHearts = useMemo(() => buildBorderHearts(isMobile ? 96 : 138), [isMobile]);
  const driftHearts = useMemo(() => buildDriftHearts(isMobile ? 54 : 88), [isMobile]);

  const mosaicData = useMemo(() => {
    if (!img) return null;
    return samplePortraitHearts(img, isMobile ? 42 : 54, isMobile ? 40 : 52);
  }, [img, isMobile]);

  useEffect(() => {
    let cancelled = false;
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      if (!cancelled) setImg(image);
    };
    image.src = PORTRAIT_IMAGE_URL;
    return () => {
      cancelled = true;
    };
  }, []);

  // Initialize instance colors and zero matrices so nothing flashes at (0,0,0)
  useEffect(() => {
    const mesh = mosaicRef.current;
    if (!mesh || !mosaicData) return;
    mesh.instanceColor = new THREE.InstancedBufferAttribute(mosaicData.colors, 3);
    mesh.instanceColor.needsUpdate = true;
    zeroInstancedMatrices(mesh, mosaicData.count);
  }, [mosaicData]);

  useEffect(() => {
    const mesh = borderRef.current;
    if (!mesh) return;
    borderHearts.forEach((h, i) => mesh.setColorAt(i, h.color));
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    zeroInstancedMatrices(mesh, borderHearts.length);
  }, [borderHearts]);

  useEffect(() => {
    const mesh = driftRef.current;
    if (!mesh) return;
    driftHearts.forEach((h, i) => mesh.setColorAt(i, h.color));
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    zeroInstancedMatrices(mesh, driftHearts.length);
  }, [driftHearts]);

  useEffect(() => {
    return () => {
      heartTex.dispose();
      auraTex.dispose();
      planeGeo.dispose();
    };
  }, [heartTex, auraTex, planeGeo]);

  useFrame((state, rawDelta) => {
    const group = groupRef.current;
    if (!group) return;

    const delta = Math.min(rawDelta, 0.04);
    const t = state.clock.elapsedTime;

    // Reset synchronously inside useFrame on open or re-trigger (eliminates 1-frame stale jumps)
    const justOpened = active && !prevActiveRef.current;
    const reTriggered = triggerId !== prevTriggerRef.current;
    prevActiveRef.current = active;
    prevTriggerRef.current = triggerId;

    if (justOpened || (active && reTriggered)) {
      ageRef.current = 0;
      if (justOpened && fadeRef.current < 0.01) {
        fadeRef.current = 0;
      }
    }

    if (active) {
      ageRef.current += delta;
      fadeRef.current = Math.min(1, fadeRef.current + delta * 1.45);
    } else {
      fadeRef.current = Math.max(0, fadeRef.current - delta * 1.25);
    }

    const fade = fadeRef.current;
    if (fade <= 0.002) {
      group.visible = false;
      return;
    }

    // Smooth ease on fade for velvety entrances & exits
    const smoothFade = fade * fade * (3 - 2 * fade);

    // Gentle floating breath in the midnight sky
    group.position.y = 22.8 + Math.sin(t * 0.65) * 0.36;
    group.rotation.y = Math.sin(t * 0.25) * 0.032;

    const assembleAge = ageRef.current;
    // Soft double-lub-dub breathing pulse fades in smoothly only after hearts settle
    const settleFactor = THREE.MathUtils.smoothstep(assembleAge, 1.65, 2.95);
    const heartbeat =
      1 +
      settleFactor *
        (Math.sin(t * 1.75) * 0.014 + Math.pow(Math.max(0, Math.sin(t * 3.5 - 0.35)), 4) * 0.014);

    // Soft rose-gold moonlit aura blooms behind the mosaic as the face forms
    if (auraRef.current) {
      const auraBloom = THREE.MathUtils.smoothstep(assembleAge, 0.45, 2.25) * smoothFade;
      const mat = auraRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = auraBloom * (0.86 + Math.sin(t * 1.6) * 0.07);
      const auraScale = (0.88 + auraBloom * 0.13) * heartbeat;
      auraRef.current.scale.set(auraScale, auraScale, 1);
    }

    // 1. Flying portrait mosaic of little hearts forming the baby's face
    const mosaic = mosaicRef.current;
    if (mosaic && mosaicData) {
      const n = mosaicData.count;
      const dissolveLift = (1 - smoothFade) * 4.2;

      for (let i = 0; i < n; i++) {
        const localT = THREE.MathUtils.clamp((assembleAge - mosaicData.delay[i]) / 1.85, 0, 1);
        // Smooth quartic ease-out so every heart decelerates silkily into place
        const inv = 1 - localT;
        const inv2 = inv * inv;
        const ease = 1 - inv2 * inv2;

        // Delicate fading swirl arc during mid-flight
        const swirl = Math.sin(localT * Math.PI) * 1.75 * inv;
        const angle = mosaicData.phase[i] + localT * 1.8;

        const px =
          THREE.MathUtils.lerp(mosaicData.startX[i], mosaicData.targetX[i], ease) +
          Math.cos(angle) * swirl;
        const py =
          THREE.MathUtils.lerp(mosaicData.startY[i], mosaicData.targetY[i], ease) +
          Math.sin(angle) * swirl +
          dissolveLift;
        const pz = THREE.MathUtils.lerp(mosaicData.startZ[i], mosaicData.targetZ[i], ease);

        // Smooth scale-in from 0 so hearts materialize gracefully like stardust
        const appear = THREE.MathUtils.smoothstep(localT, 0, 0.22);
        const settled = THREE.MathUtils.smoothstep(localT, 0.72, 1.0);
        const shimmer = 1 + Math.sin(t * 2.1 + mosaicData.phase[i]) * 0.032 * settled;
        const sc = mosaicData.baseScale[i] * appear * (0.72 + 0.28 * ease) * shimmer * smoothFade;

        _dummy.position.set(px * heartbeat, py * heartbeat, pz);
        _dummy.rotation.set(0, 0, mosaicData.spin[i] * inv);
        _dummy.scale.set(sc, sc, 1);
        _dummy.updateMatrix();
        mosaic.setMatrixAt(i, _dummy.matrix);
      }
      mosaic.instanceMatrix.needsUpdate = true;
    }

    // 2. Sparkling golden & rose-pink outer heart frame
    const border = borderRef.current;
    if (border) {
      const borderReveal = THREE.MathUtils.smoothstep(assembleAge, 0.75, 2.35) * smoothFade;
      for (let i = 0; i < borderHearts.length; i++) {
        const h = borderHearts[i];
        const twinkle = 0.84 + Math.sin(t * 2.2 + h.phase * 2.0) * 0.16;
        const sc = h.scale * borderReveal * twinkle;
        _dummy.position.set(
          h.x * heartbeat,
          h.y * heartbeat,
          h.z + Math.sin(t * 1.3 + h.phase) * 0.18,
        );
        _dummy.rotation.set(0, 0, Math.sin(t * 1.05 + h.phase) * 0.12);
        _dummy.scale.set(sc, sc, 1);
        _dummy.updateMatrix();
        border.setMatrixAt(i, _dummy.matrix);
      }
      border.instanceMatrix.needsUpdate = true;
    }

    // 3. Ambient rising tiny floating hearts with smooth fade-in/out edge envelope (zero teleports)
    const drift = driftRef.current;
    if (drift) {
      const driftFade = THREE.MathUtils.smoothstep(assembleAge, 0.15, 1.25) * smoothFade;
      for (let i = 0; i < driftHearts.length; i++) {
        const d = driftHearts[i];
        const cycle = (t * d.speed + d.offset) % 24;
        const normH = cycle / 24;
        const edgeFade = Math.sin(normH * Math.PI); // 0 at bottom & top, 1 in middle
        const py = cycle - 12;
        const px = d.baseX + Math.sin(t * d.swayFreq + d.phase) * d.swayAmp;
        const sc = d.scale * driftFade * edgeFade * (0.82 + 0.18 * Math.sin(t * 2.1 + d.phase));
        _dummy.position.set(px, py, d.baseZ);
        _dummy.rotation.set(0, 0, Math.sin(t * 0.95 + d.phase) * 0.22);
        _dummy.scale.set(sc, sc, 1);
        _dummy.updateMatrix();
        drift.setMatrixAt(i, _dummy.matrix);
      }
      drift.instanceMatrix.needsUpdate = true;
    }

    // Reveal group only AFTER all instance matrices are updated on the frame
    group.visible = true;
  });

  return (
    <group
      ref={groupRef}
      name="love-me-sky-heart-portrait"
      position={[0, 22.8, -28]}
      visible={false}
    >
      {/* Dreamy moonlit rose-gold glow behind the heart mosaic */}
      <mesh ref={auraRef} position={[0, 0.45, -0.75]} renderOrder={10}>
        <planeGeometry args={[24.5, 23.0]} />
        <meshBasicMaterial
          map={auraTex}
          transparent
          opacity={0}
          depthWrite={false}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </mesh>

      {/* Main baby-face portrait sculpted from hundreds of little glowing hearts */}
      {mosaicData && (
        <instancedMesh
          ref={mosaicRef}
          args={[planeGeo, undefined, mosaicData.count]}
          renderOrder={11}
          frustumCulled={false}
        >
          <meshBasicMaterial
            map={heartTex}
            alphaTest={0.18}
            side={THREE.DoubleSide}
            toneMapped={false}
          />
        </instancedMesh>
      )}

      {/* Glowing golden & pink constellation heart border */}
      <instancedMesh
        ref={borderRef}
        args={[planeGeo, undefined, borderHearts.length]}
        renderOrder={12}
        frustumCulled={false}
      >
        <meshBasicMaterial
          map={heartTex}
          alphaTest={0.04}
          transparent
          depthWrite={false}
          opacity={0.94}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </instancedMesh>

      {/* Rising twinkling little floating hearts surrounding the sky portrait */}
      <instancedMesh
        ref={driftRef}
        args={[planeGeo, undefined, driftHearts.length]}
        renderOrder={13}
        frustumCulled={false}
      >
        <meshBasicMaterial
          map={heartTex}
          alphaTest={0.04}
          transparent
          depthWrite={false}
          opacity={0.86}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </instancedMesh>
    </group>
  );
}
