import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { DOCK_ANGLE, islandRadiusAt } from '@/src/scene/island/terrainMath';

export interface CruiseDeckPose {
  x: number;
  y: number;
  z: number;
  rotY: number;
  /** Live ship center position (used by camera rig to track the ship smoothly) */
  shipX: number;
  shipY: number;
  shipZ: number;
  isSailing: boolean;
}

interface LuxuryCruiseShipProps {
  /** True when the couple has boarded the cruise to sail a full round around the island */
  isSailing: boolean;
  /** Live mutable ref giving PlazaCharacters & CameraRig the exact moving bow deck pose */
  deckPoseRef: RefObject<CruiseDeckPose>;
}

const SAIL_SPEED_RAD_PER_SEC = (Math.PI * 2) / 48; // Graceful, silky 48-second 360° island cruise
const BASE_SAIL_RADIUS = 54.0;
const DECK_LOCAL_X = 4.18;
const DECK_LOCAL_Y = 3.16;
const SMOKE_PUFF_COUNT = 8;

function normalizeAngleDiff(target: number, current: number): number {
  let d = target - current;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/** Builds a sleek, sharp-bowed curved boat silhouette extruded vertically and centered in Y. */
function createHullGeometry(
  lengthHalfFront: number,
  lengthHalfBack: number,
  halfBeam: number,
  depth: number,
  bevel = 0.08,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(lengthHalfFront, 0);
  shape.bezierCurveTo(
    lengthHalfFront * 0.62,
    halfBeam * 0.82,
    lengthHalfFront * 0.25,
    halfBeam,
    -lengthHalfBack * 0.55,
    halfBeam * 0.96,
  );
  shape.quadraticCurveTo(-lengthHalfBack, halfBeam * 0.78, -lengthHalfBack, 0);
  shape.quadraticCurveTo(-lengthHalfBack, -halfBeam * 0.78, -lengthHalfBack * 0.55, -halfBeam * 0.96);
  shape.bezierCurveTo(
    lengthHalfFront * 0.25,
    -halfBeam,
    lengthHalfFront * 0.62,
    -halfBeam * 0.82,
    lengthHalfFront,
    0,
  );

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel * 0.7,
    bevelSegments: 2,
    curveSegments: 20,
  });
  // Extrude runs along +Z; rotate so shape lies flat in XZ and extrusion rises along +Y
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/** Soft feathery ocean wake foam texture */
function createWakeFoamTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  const grad = ctx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0, 'rgba(180, 232, 255, 0)');
  grad.addColorStop(0.55, 'rgba(205, 240, 255, 0.34)');
  grad.addColorStop(0.88, 'rgba(240, 250, 255, 0.78)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;

  // Tapered frothy wake ribbon
  ctx.beginPath();
  ctx.moveTo(w, h * 0.44);
  ctx.quadraticCurveTo(w * 0.55, h * 0.16, 0, h * 0.04);
  ctx.lineTo(0, h * 0.96);
  ctx.quadraticCurveTo(w * 0.55, h * 0.84, w, h * 0.56);
  ctx.closePath();
  ctx.fill();

  // Inner churning propeller streak
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(w * 0.94, h * 0.5);
  ctx.lineTo(w * 0.15, h * 0.5);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Multi-deck illuminated midnight Luxury Cruise Liner:
 * - Sculpted curved hull, crimson boot-top waterline stripe, gold sheer band, lifeboats,
 *   stern pool deck, wrap-around bridge windows, spinning radar, fluttering pennant flag,
 *   fairy-light garlands, nav beacons, rising funnel steam puffs, bow wave V-spray & dynamic foam wake
 * - Responds instantaneously on boarding with velocity-aligned forward sailing around the island!
 */
export function LuxuryCruiseShip({ isSailing, deckPoseRef }: LuxuryCruiseShipProps) {
  const shipRef = useRef<THREE.Group | null>(null);
  const wakeMainRef = useRef<THREE.Mesh | null>(null);
  const wakePortRef = useRef<THREE.Mesh | null>(null);
  const wakeStbdRef = useRef<THREE.Mesh | null>(null);
  const bowSprayPortRef = useRef<THREE.Mesh | null>(null);
  const bowSprayStbdRef = useRef<THREE.Mesh | null>(null);
  const radarRef = useRef<THREE.Group | null>(null);
  const flagRef = useRef<THREE.Mesh | null>(null);
  const strobeRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const smokeRefs = useRef<(THREE.Mesh | null)[]>([]);

  const dockPose = useMemo(() => {
    const shoreR = islandRadiusAt(DOCK_ANGLE) - 1.6;
    const dockTipR = shoreR + 9.2;
    const perpX = -Math.sin(DOCK_ANGLE) * 3.8;
    const perpZ = Math.cos(DOCK_ANGLE) * 3.8;
    const x = Math.cos(DOCK_ANGLE) * dockTipR + perpX;
    const z = Math.sin(DOCK_ANGLE) * dockTipR + perpZ;
    return {
      x,
      z,
      angle: Math.atan2(z, x),
      radius: Math.hypot(x, z),
      rotY: -DOCK_ANGLE,
    };
  }, []);

  const assets = useMemo(() => {
    const hullMainGeo = createHullGeometry(8.5, 7.2, 2.05, 1.32, 0.08);
    const bootStripeGeo = createHullGeometry(8.35, 7.05, 2.09, 0.24, 0.02);
    const sheerGoldGeo = createHullGeometry(8.55, 7.25, 2.1, 0.11, 0.02);
    const deck1Geo = createHullGeometry(6.8, 6.4, 1.72, 0.96, 0.06);
    const deck2Geo = createHullGeometry(5.6, 5.4, 1.48, 0.92, 0.06);
    const bridgeGeo = createHullGeometry(2.6, 2.0, 1.24, 0.72, 0.05);
    const wakeTex = createWakeFoamTexture();

    // Sweeping illuminated fairy-light garlands draped from mast top toward bow & stern
    const bowCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.45, 5.6, 0),
      new THREE.Vector3(3.1, 4.35, 0),
      new THREE.Vector3(6.6, 2.75, 0),
    ]);
    const sternCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.45, 5.6, 0),
      new THREE.Vector3(-2.8, 4.45, 0),
      new THREE.Vector3(-6.4, 2.95, 0),
    ]);
    const bowGarlandGeo = new THREE.TubeGeometry(bowCurve, 20, 0.028, 6, false);
    const sternGarlandGeo = new THREE.TubeGeometry(sternCurve, 20, 0.028, 6, false);
    const bowBulbs = bowCurve.getPoints(9).slice(1, -1);
    const sternBulbs = sternCurve.getPoints(9).slice(1, -1);

    return {
      hullMainGeo,
      bootStripeGeo,
      sheerGoldGeo,
      deck1Geo,
      deck2Geo,
      bridgeGeo,
      wakeTex,
      bowGarlandGeo,
      sternGarlandGeo,
      bowBulbs,
      sternBulbs,
    };
  }, []);

  useEffect(() => {
    return () => {
      assets.hullMainGeo.dispose();
      assets.bootStripeGeo.dispose();
      assets.sheerGoldGeo.dispose();
      assets.deck1Geo.dispose();
      assets.deck2Geo.dispose();
      assets.bridgeGeo.dispose();
      assets.wakeTex.dispose();
      assets.bowGarlandGeo.dispose();
      assets.sternGarlandGeo.dispose();
    };
  }, [assets]);

  const sailAngleRef = useRef(dockPose.angle);
  const sailRadiusRef = useRef(dockPose.radius);
  const throttleRef = useRef(0);
  const prevIsSailingRef = useRef(isSailing);
  const currentPosRef = useRef({ x: dockPose.x, y: 0.05, z: dockPose.z, rotY: dockPose.rotY });
  const prevSpeedRef = useRef(0);
  const heelRef = useRef(0);
  const smokePhaseRef = useRef(0);

  useFrame((state, rawDelta) => {
    if (!shipRef.current) return;
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;

    const wasSailing = prevIsSailingRef.current;
    prevIsSailingRef.current = isSailing;

    // Immediate clean berth snap when disembarking far from the pier so the ship never slides through the island
    if (wasSailing && !isSailing) {
      const distToDock = Math.hypot(
        currentPosRef.current.x - dockPose.x,
        currentPosRef.current.z - dockPose.z,
      );
      if (distToDock > 22) {
        currentPosRef.current.x = dockPose.x;
        currentPosRef.current.z = dockPose.z;
        currentPosRef.current.rotY = dockPose.rotY;
      }
      sailAngleRef.current = dockPose.angle;
      sailRadiusRef.current = dockPose.radius;
    }

    // Smooth responsive throttle curve so the ship glides immediately into a graceful sail
    const targetThrottle = isSailing ? 1 : 0;
    throttleRef.current = THREE.MathUtils.lerp(
      throttleRef.current,
      targetThrottle,
      Math.min(1, delta * (isSailing ? 2.8 : 2.6)),
    );

    const prevX = currentPosRef.current.x;
    const prevZ = currentPosRef.current.z;

    if (isSailing) {
      // Smoothly expand outward into the clear ocean ring while accelerating forward
      sailRadiusRef.current = THREE.MathUtils.lerp(
        sailRadiusRef.current,
        BASE_SAIL_RADIUS,
        Math.min(1, delta * 1.15),
      );
      const speedFactor = 0.35 + throttleRef.current * 0.65;
      sailAngleRef.current += SAIL_SPEED_RAD_PER_SEC * speedFactor * delta;

      const targetX = Math.cos(sailAngleRef.current) * sailRadiusRef.current;
      const targetZ = Math.sin(sailAngleRef.current) * sailRadiusRef.current;

      currentPosRef.current.x = THREE.MathUtils.lerp(
        currentPosRef.current.x,
        targetX,
        Math.min(1, delta * 5.0),
      );
      currentPosRef.current.z = THREE.MathUtils.lerp(
        currentPosRef.current.z,
        targetZ,
        Math.min(1, delta * 5.0),
      );
    } else {
      currentPosRef.current.x = THREE.MathUtils.lerp(
        currentPosRef.current.x,
        dockPose.x,
        Math.min(1, delta * 3.8),
      );
      currentPosRef.current.z = THREE.MathUtils.lerp(
        currentPosRef.current.z,
        dockPose.z,
        Math.min(1, delta * 3.8),
      );
    }

    // True velocity-aligned heading (bow always slices forward through the water — never crab-sliding!)
    const vx = (currentPosRef.current.x - prevX) / Math.max(delta, 0.001);
    const vz = (currentPosRef.current.z - prevZ) / Math.max(delta, 0.001);
    const speed = Math.hypot(vx, vz);
    prevSpeedRef.current = THREE.MathUtils.lerp(prevSpeedRef.current, speed, Math.min(1, delta * 5.0));
    const speedNorm = Math.min(1, prevSpeedRef.current / 9.5);

    let desiredRotY = dockPose.rotY;
    if (isSailing) {
      desiredRotY = speed > 0.25 ? Math.atan2(-vz, vx) : Math.atan2(-Math.cos(sailAngleRef.current), -Math.sin(sailAngleRef.current));
    }
    const rotDiff = normalizeAngleDiff(desiredRotY, currentPosRef.current.rotY);
    currentPosRef.current.rotY += rotDiff * Math.min(1, delta * (isSailing ? 2.2 : 2.4));

    // Silky ocean heave, pitch, roll & subtle banking heel into turns
    const targetHeel = THREE.MathUtils.clamp(-rotDiff * 0.1 * speedNorm, -0.04, 0.04);
    heelRef.current = THREE.MathUtils.lerp(heelRef.current, targetHeel, Math.min(1, delta * 2.5));

    const bobAmp = 0.065 + speedNorm * 0.055;
    const shipY = 0.04 + Math.sin(t * 0.78) * bobAmp + Math.cos(t * 1.45) * (0.014 + speedNorm * 0.014);
    currentPosRef.current.y = shipY;

    const { x: sx, z: sz, rotY } = currentPosRef.current;
    shipRef.current.position.set(sx, shipY, sz);
    shipRef.current.rotation.y = rotY;
    // Gentle forward bow pitch on swells + wave roll + turn heel
    shipRef.current.rotation.z =
      Math.sin(t * 0.62) * (0.009 + speedNorm * 0.012) - speedNorm * 0.01;
    shipRef.current.rotation.x = Math.cos(t * 0.48) * (0.008 + speedNorm * 0.012) + heelRef.current;

    // Live spinning bridge radar scanner
    if (radarRef.current) {
      radarRef.current.rotation.y = t * (isSailing ? 3.4 : 1.1);
    }

    // Fluttering stern pennant flag in the midnight breeze
    if (flagRef.current) {
      flagRef.current.rotation.y = Math.sin(t * (4.5 + speedNorm * 5.0)) * (0.14 + speedNorm * 0.18);
    }

    // Soft masthead strobe beacon pulse
    if (strobeRef.current) {
      const pulse = Math.pow(0.5 + 0.5 * Math.sin(t * 4.2), 6);
      strobeRef.current.opacity = 0.35 + pulse * 0.65;
    }

    // Animated layered stern foam wakes + V-shaped bow wave spray parting outward
    const wakeStrength = Math.max(0.0, speedNorm);
    if (wakeMainRef.current) {
      const m = wakeMainRef.current.material as THREE.MeshBasicMaterial;
      m.opacity = wakeStrength * (0.58 + Math.sin(t * 6.5) * 0.09);
      wakeMainRef.current.scale.set(0.75 + wakeStrength * 0.8 + Math.sin(t * 4.2) * 0.08, 0.8 + wakeStrength * 0.55, 1);
    }
    const sideWavePulse = 0.85 + Math.sin(t * 5.4) * 0.12;
    if (wakePortRef.current) {
      const m = wakePortRef.current.material as THREE.MeshBasicMaterial;
      m.opacity = wakeStrength * 0.42;
      wakePortRef.current.scale.set(0.7 + wakeStrength * 0.65, sideWavePulse, 1);
    }
    if (wakeStbdRef.current) {
      const m = wakeStbdRef.current.material as THREE.MeshBasicMaterial;
      m.opacity = wakeStrength * 0.42;
      wakeStbdRef.current.scale.set(0.7 + wakeStrength * 0.65, sideWavePulse, 1);
    }
    if (bowSprayPortRef.current) {
      const m = bowSprayPortRef.current.material as THREE.MeshBasicMaterial;
      m.opacity = wakeStrength * (0.52 + Math.sin(t * 7.5) * 0.12);
      bowSprayPortRef.current.scale.setScalar(0.65 + wakeStrength * 0.6);
    }
    if (bowSprayStbdRef.current) {
      const m = bowSprayStbdRef.current.material as THREE.MeshBasicMaterial;
      m.opacity = wakeStrength * (0.52 + Math.cos(t * 7.5) * 0.12);
      bowSprayStbdRef.current.scale.setScalar(0.65 + wakeStrength * 0.6);
    }

    // Animated rising warm-lit funnel steam puffs drifting behind the ship
    smokePhaseRef.current += delta * (0.55 + speedNorm * 0.9);
    for (let i = 0; i < SMOKE_PUFF_COUNT; i++) {
      const puff = smokeRefs.current[i];
      if (!puff) continue;
      const fromRear = i % 2 === 0;
      const baseX = fromRear ? -2.35 : -0.6;
      const cycle = (smokePhaseRef.current + i / SMOKE_PUFF_COUNT) % 1;
      const driftBack = cycle * (1.8 + speedNorm * 4.8);
      const liftY = cycle * (2.6 - speedNorm * 0.5);
      puff.position.set(baseX - driftBack, 4.95 + liftY, Math.sin(cycle * 5 + i) * 0.25);
      const sc = 0.28 + cycle * 0.85;
      puff.scale.setScalar(sc);
      (puff.material as THREE.MeshBasicMaterial).opacity =
        Math.sin(cycle * Math.PI) * (0.14 + speedNorm * 0.16);
    }

    // Export exact world-space bow observation deck pose for Leo & Maya
    const cosR = Math.cos(rotY);
    const sinR = Math.sin(rotY);
    deckPoseRef.current.x = sx + DECK_LOCAL_X * cosR;
    deckPoseRef.current.y = shipY + DECK_LOCAL_Y;
    deckPoseRef.current.z = sz - DECK_LOCAL_X * sinR;
    deckPoseRef.current.rotY = rotY;
    deckPoseRef.current.shipX = sx;
    deckPoseRef.current.shipY = shipY;
    deckPoseRef.current.shipZ = sz;
    deckPoseRef.current.isSailing = isSailing;
  });

  return (
    <group
      ref={shipRef}
      name="luxury-cruise-ship"
      position={[dockPose.x, 0.05, dockPose.z]}
      rotation={[0, dockPose.rotY, 0]}
    >
      {/* ─── 1. Sculpted Deep-Navy Curved Hull + Boot-Top & Gold Sheer Stripe ─── */}
      <mesh geometry={assets.hullMainGeo} position={[0, -0.15, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#121b3d" roughness={0.34} metalness={0.44} />
      </mesh>
      <mesh geometry={assets.bootStripeGeo} position={[0, 0.12, 0]}>
        <meshStandardMaterial color="#8f2442" roughness={0.46} metalness={0.28} />
      </mesh>
      <mesh geometry={assets.sheerGoldGeo} position={[0, 1.05, 0]}>
        <meshStandardMaterial
          color="#f2c968"
          roughness={0.26}
          metalness={0.86}
          emissive="#c4902e"
          emissiveIntensity={0.28}
        />
      </mesh>

      {/* Subtle bow anchor hawsepipes + glowing waterline accent */}
      {[-0.82, 0.82].map((zOff) => (
        <mesh key={`anchor-${zOff}`} position={[6.75, 0.72, zOff]}>
          <sphereGeometry args={[0.1, 8, 8]} />
          <meshStandardMaterial color="#d8dde8" metalness={0.8} roughness={0.3} />
        </mesh>
      ))}

      {/* ─── 2. Multi-Tiered Sculpted White Passenger Decks ─── */}
      <mesh geometry={assets.deck1Geo} position={[-0.2, 1.24, 0]} castShadow>
        <meshStandardMaterial color="#eceaf6" roughness={0.42} metalness={0.2} />
      </mesh>
      <mesh geometry={assets.deck2Geo} position={[-0.05, 2.22, 0]} castShadow>
        <meshStandardMaterial color="#f5f3fb" roughness={0.38} metalness={0.22} />
      </mesh>

      {/* Warm illuminated deck-edge balcony neon strips */}
      {[-1.56, 1.56].map((zOff) => (
        <group key={`neon-${zOff}`}>
          <mesh position={[-0.1, 2.24, zOff * 1.13]}>
            <boxGeometry args={[10.8, 0.06, 0.06]} />
            <meshBasicMaterial color="#ffd98a" toneMapped={false} />
          </mesh>
          <mesh position={[0.05, 3.16, zOff * 0.96]}>
            <boxGeometry args={[9.2, 0.075, 0.075]} />
            <meshBasicMaterial color="#7ae2ff" toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* Stern illuminated aqua pool deck */}
      <group position={[-4.85, 2.28, 0]}>
        <mesh>
          <boxGeometry args={[2.1, 0.14, 1.65]} />
          <meshStandardMaterial color="#d8dce8" roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.08, 0]}>
          <boxGeometry args={[1.72, 0.04, 1.25]} />
          <meshBasicMaterial color="#4de8ff" toneMapped={false} />
        </mesh>
      </group>

      {/* ─── 3. Open Golden Bow Observation Deck (exact DECK_LOCAL_X=4.18, Y=3.16 for proposal!) ─── */}
      <mesh position={[4.2, 3.12, 0]}>
        <boxGeometry args={[1.72, 0.12, 2.68]} />
        <meshStandardMaterial color="#46285c" roughness={0.5} metalness={0.3} />
      </mesh>
      {/* Ornate golden bow balcony railings */}
      <mesh position={[5.02, 3.44, 0]}>
        <boxGeometry args={[0.08, 0.08, 2.66]} />
        <meshStandardMaterial color="#f5ce6d" metalness={0.88} roughness={0.22} />
      </mesh>
      <mesh position={[4.18, 3.44, 1.32]}>
        <boxGeometry args={[1.7, 0.08, 0.08]} />
        <meshStandardMaterial color="#f5ce6d" metalness={0.88} roughness={0.22} />
      </mesh>
      <mesh position={[4.18, 3.44, -1.32]}>
        <boxGeometry args={[1.7, 0.08, 0.08]} />
        <meshStandardMaterial color="#f5ce6d" metalness={0.88} roughness={0.22} />
      </mesh>
      {[-1.28, -0.42, 0.42, 1.28].map((lz) => (
        <mesh key={`post-${lz}`} position={[5.02, 3.28, lz]}>
          <boxGeometry args={[0.05, 0.34, 0.05]} />
          <meshStandardMaterial color="#f5ce6d" metalness={0.88} roughness={0.22} />
        </mesh>
      ))}
      {/* Glowing warm bow balcony beacon globes framing Leo & Maya */}
      {[-1.26, 1.26].map((lz) => (
        <mesh key={`globe-${lz}`} position={[4.98, 3.56, lz]}>
          <sphereGeometry args={[0.11, 10, 10]} />
          <meshBasicMaterial color="#ffeab2" toneMapped={false} />
        </mesh>
      ))}

      {/* ─── 4. Panoramic Navigation Bridge, Radar Mast & Port/Starboard Lights ─── */}
      <mesh geometry={assets.bridgeGeo} position={[1.15, 3.2, 0]} castShadow>
        <meshStandardMaterial color="#faf8ff" roughness={0.35} metalness={0.24} />
      </mesh>
      {/* Wrap-around dark tinted bridge windows with warm amber cockpit glow */}
      <mesh position={[2.25, 3.6, 0]}>
        <boxGeometry args={[1.95, 0.32, 2.24]} />
        <meshBasicMaterial color="#2b3f73" />
      </mesh>
      <mesh position={[2.32, 3.6, 0]}>
        <boxGeometry args={[1.72, 0.2, 2.3]} />
        <meshBasicMaterial color="#ffe29a" toneMapped={false} />
      </mesh>

      {/* Radar mast + spinning twin-bar scanner + flashing masthead strobe */}
      <group position={[0.45, 3.92, 0]}>
        <mesh position={[0, 0.85, 0]}>
          <cylinderGeometry args={[0.07, 0.14, 1.8, 10]} />
          <meshStandardMaterial color="#eceaf6" roughness={0.32} metalness={0.55} />
        </mesh>
        {/* Crossyard with Red Port & Green Starboard navigation lights */}
        <mesh position={[0, 1.25, 0]}>
          <boxGeometry args={[0.08, 0.08, 2.2]} />
          <meshStandardMaterial color="#d8dce8" metalness={0.6} roughness={0.3} />
        </mesh>
        <mesh position={[0, 1.28, -1.08]}>
          <sphereGeometry args={[0.1, 8, 8]} />
          <meshBasicMaterial color="#ff4a6e" toneMapped={false} />
        </mesh>
        <mesh position={[0, 1.28, 1.08]}>
          <sphereGeometry args={[0.1, 8, 8]} />
          <meshBasicMaterial color="#3fffa2" toneMapped={false} />
        </mesh>
        {/* Spinning radar bar */}
        <group ref={radarRef} position={[0, 1.62, 0]}>
          <mesh>
            <boxGeometry args={[0.16, 0.09, 1.15]} />
            <meshStandardMaterial color="#ffffff" emissive="#a8d8ff" emissiveIntensity={0.45} />
          </mesh>
        </group>
        {/* Masthead beacon strobe */}
        <mesh position={[0, 1.84, 0]}>
          <sphereGeometry args={[0.11, 8, 8]} />
          <meshBasicMaterial
            ref={strobeRef}
            color="#fff6d0"
            transparent
            opacity={0.85}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* Festive sweeping fairy-light garlands along mast -> bow and mast -> stern */}
      <mesh geometry={assets.bowGarlandGeo}>
        <meshBasicMaterial color="#8c7a6b" />
      </mesh>
      <mesh geometry={assets.sternGarlandGeo}>
        <meshBasicMaterial color="#8c7a6b" />
      </mesh>
      {[...assets.bowBulbs, ...assets.sternBulbs].map((pt, i) => (
        <mesh key={`garland-bulb-${i}`} position={[pt.x, pt.y, pt.z]}>
          <sphereGeometry args={[0.075, 8, 8]} />
          <meshBasicMaterial
            color={i % 2 === 0 ? '#ffe79e' : '#ff9ad6'}
            toneMapped={false}
          />
        </mesh>
      ))}

      {/* ─── 5. Twin Sleek Angled Midnight-Navy & Gold Funnels + Rising Smoke Puffs ─── */}
      {[-2.35, -0.6].map((fx) => (
        <group key={`funnel-${fx}`} position={[fx, 3.65, 0]} rotation={[0, 0, 0.14]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.42, 0.62, 1.55, 16]} />
            <meshStandardMaterial color="#1f2354" roughness={0.34} metalness={0.5} />
          </mesh>
          <mesh position={[0, 0.5, 0]}>
            <cylinderGeometry args={[0.47, 0.49, 0.28, 16]} />
            <meshStandardMaterial
              color="#f5ce6d"
              emissive="#d69c36"
              emissiveIntensity={0.75}
              metalness={0.75}
              roughness={0.28}
            />
          </mesh>
          <mesh position={[0, 0.78, 0]}>
            <cylinderGeometry args={[0.38, 0.42, 0.14, 16]} />
            <meshStandardMaterial color="#101222" roughness={0.9} />
          </mesh>
        </group>
      ))}

      {/* Animated drifting steam/smoke puffs */}
      {Array.from({ length: SMOKE_PUFF_COUNT }).map((_, i) => (
        <mesh
          key={`smoke-${i}`}
          ref={(el) => {
            smokeRefs.current[i] = el;
          }}
          position={[-2, 5.2, 0]}
        >
          <sphereGeometry args={[0.45, 10, 8]} />
          <meshBasicMaterial color="#e8ecff" transparent opacity={0.18} depthWrite={false} />
        </mesh>
      ))}

      {/* ─── 6. Suspended Lifeboats on Both Flanks ─── */}
      {[-1.85, 1.85].map((zOff) =>
        [-2.8, -0.6, 1.6].map((bx) => (
          <mesh
            key={`boat-${zOff}-${bx}`}
            position={[bx, 2.02, zOff]}
            rotation={[0, 0, Math.PI / 2]}
          >
            <capsuleGeometry args={[0.17, 0.68, 6, 10]} />
            <meshStandardMaterial color="#ff9d52" roughness={0.45} metalness={0.12} />
          </mesh>
        )),
      )}

      {/* ─── 7. Rows of Glowing Warm Cabin Windows & Portholes ─── */}
      {[-1.0, 1.0].map((side) => (
        <group key={`win-side-${side}`}>
          {Array.from({ length: 10 }).map((_, i) => {
            const x = -4.9 + i * 1.08;
            return (
              <mesh key={`d1-${i}`} position={[x, 1.72, side * 1.78]}>
                <boxGeometry args={[0.56, 0.36, 0.08]} />
                <meshBasicMaterial
                  color={i % 3 === 0 ? '#fff0bd' : '#ffdb8a'}
                  toneMapped={false}
                />
              </mesh>
            );
          })}
          {Array.from({ length: 8 }).map((_, i) => {
            const x = -4.1 + i * 1.08;
            return (
              <mesh key={`d2-${i}`} position={[x, 2.68, side * 1.54]}>
                <boxGeometry args={[0.52, 0.32, 0.08]} />
                <meshBasicMaterial color="#ffe4a3" toneMapped={false} />
              </mesh>
            );
          })}
          {/* Lower hull circular brass portholes */}
          {Array.from({ length: 7 }).map((_, i) => {
            const x = -3.8 + i * 1.32;
            return (
              <mesh
                key={`port-${i}`}
                position={[x, 0.68, side * 2.06]}
                rotation={[Math.PI / 2, 0, 0]}
              >
                <cylinderGeometry args={[0.11, 0.11, 0.06, 10]} />
                <meshBasicMaterial color="#ffe4a8" toneMapped={false} />
              </mesh>
            );
          })}
        </group>
      ))}

      {/* ─── 8. Fluttering Stern Pennant Flag ─── */}
      <group position={[-6.85, 2.0, 0]}>
        <mesh position={[0, 0.65, 0]}>
          <cylinderGeometry args={[0.04, 0.05, 1.4, 8]} />
          <meshStandardMaterial color="#f5ce6d" metalness={0.85} roughness={0.25} />
        </mesh>
        <mesh ref={flagRef} position={[-0.45, 1.05, 0]}>
          <boxGeometry args={[0.88, 0.42, 0.03]} />
          <meshBasicMaterial color="#ff6fb2" />
        </mesh>
      </group>

      {/* ─── 9. Dynamic Bow Wave V-Spray & Layered Trailing Stern Wake Ribbons ─── */}
      <mesh
        ref={wakeMainRef}
        position={[-13.5, 0.06, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <planeGeometry args={[14.5, 4.4]} />
        <meshBasicMaterial
          map={assets.wakeTex}
          color="#a8eaff"
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      <mesh
        ref={wakePortRef}
        position={[-9.2, 0.06, -3.2]}
        rotation={[-Math.PI / 2, 0, -0.32]}
      >
        <planeGeometry args={[10.5, 2.1]} />
        <meshBasicMaterial
          map={assets.wakeTex}
          color="#d4f4ff"
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      <mesh
        ref={wakeStbdRef}
        position={[-9.2, 0.06, 3.2]}
        rotation={[-Math.PI / 2, 0, 0.32]}
      >
        <planeGeometry args={[10.5, 2.1]} />
        <meshBasicMaterial
          map={assets.wakeTex}
          color="#d4f4ff"
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Twin bow wave spray chevrons slicing outward from the sharp bow */}
      <mesh
        ref={bowSprayPortRef}
        position={[6.9, 0.14, -1.65]}
        rotation={[-Math.PI / 2, 0, -0.56]}
      >
        <planeGeometry args={[4.4, 1.35]} />
        <meshBasicMaterial
          map={assets.wakeTex}
          color="#f0fbff"
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      <mesh
        ref={bowSprayStbdRef}
        position={[6.9, 0.14, 1.65]}
        rotation={[-Math.PI / 2, 0, 0.56]}
      >
        <planeGeometry args={[4.4, 1.35]} />
        <meshBasicMaterial
          map={assets.wakeTex}
          color="#f0fbff"
          transparent
          opacity={0}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Warm cruise reflections on the ocean + golden proposal deck spotlight */}
      <pointLight position={[0, 2.6, 3.4]} color="#ffe2a2" intensity={15} distance={20} decay={2} />
      <pointLight position={[0, 2.6, -3.4]} color="#7ed8ff" intensity={12} distance={18} decay={2} />
      <pointLight position={[4.5, 5.2, 0]} color="#fff2ce" intensity={16} distance={11} decay={2} />
    </group>
  );
}
