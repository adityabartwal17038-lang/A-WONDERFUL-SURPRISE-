import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ISLAND_ATTRACTIONS } from '@/src/config/attractions';
import { terrainHeightAt } from '@/src/scene/island/terrainMath';

interface SmallLetterSpotProps {
  /** True when the modal is open for A Small Letter */
  isActive: boolean;
  /** True when the user has already saved a personal New Year letter */
  hasSavedLetter?: boolean;
  /** Click handler so visitors can click the glowing letter desk or sign directly */
  onOpenLetter?: () => void;
}

function createLetterSignTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 176;
  const ctx = canvas.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 0, 768, 176);
  bg.addColorStop(0, '#3a1d48');
  bg.addColorStop(0.5, '#2b163b');
  bg.addColorStop(1, '#1d1236');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(14, 14, 740, 148, 44);
  ctx.fill();

  ctx.strokeStyle = '#ffd793';
  ctx.lineWidth = 7;
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255, 176, 212, 0.45)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(26, 26, 716, 124, 34);
  ctx.stroke();

  ctx.font = 'bold 58px Georgia, serif';
  ctx.fillStyle = '#fff6e3';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = '#ffaa6d';
  ctx.shadowBlur = 18;
  ctx.fillText('A SMALL LETTER', 384, 88);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createParchmentTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 256, 320);
  grad.addColorStop(0, '#fff9eb');
  grad.addColorStop(1, '#f0dec0');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 320);

  ctx.strokeStyle = 'rgba(176, 130, 82, 0.35)';
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, 228, 292);

  // Subtle handwritten lines
  ctx.strokeStyle = 'rgba(92, 56, 72, 0.42)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  const rows = [62, 92, 120, 148, 176, 204, 232];
  rows.forEach((y, i) => {
    const endX = i === rows.length - 1 ? 148 : i === 0 ? 156 : 210 - (i % 2) * 18;
    ctx.beginPath();
    ctx.moveTo(42, y);
    ctx.lineTo(endX, y);
    ctx.stroke();
  });

  // Little wax heart flourish
  ctx.fillStyle = '#d9486b';
  ctx.beginPath();
  ctx.arc(198, 260, 12, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createEnvelopeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 200;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 320, 200);
  grad.addColorStop(0, '#fffaf0');
  grad.addColorStop(1, '#f3e1c3');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 320, 200);

  ctx.strokeStyle = '#d8b482';
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 308, 188);

  // Triangular top flap lines
  ctx.strokeStyle = 'rgba(182, 138, 86, 0.55)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(8, 8);
  ctx.lineTo(160, 114);
  ctx.lineTo(312, 8);
  ctx.stroke();

  // Crimson wax seal heart badge
  ctx.fillStyle = '#d93d66';
  ctx.shadowColor = 'rgba(255, 110, 150, 0.6)';
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.arc(160, 112, 22, 0, Math.PI * 2);
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffdce6';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('♥', 160, 114);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const ARCH_BULB_ANGLES = [0.22, 0.52, 0.85, 1.18, 1.57, 1.96, 2.29, 2.62, 2.92] as const;

/**
 * Cozy "A Small Letter" writing nook right beside Our House:
 * - Stone terrace ringed by softly glowing amber & rose pebbles
 * - Curved fairy-light arch holding a luminous "A SMALL LETTER" wooden sign
 * - Vintage writing desk with parchment, inkwell, quill, candle jar & floating wax-sealed envelope
 * - Classic midnight-blue & gold postbox with a crimson flag that pops up when a letter is saved
 */
export function SmallLetterSpot({
  isActive,
  hasSavedLetter = false,
  onOpenLetter,
}: SmallLetterSpotProps) {
  const def = ISLAND_ATTRACTIONS.small_letter;
  const groundY = useMemo(() => terrainHeightAt(def.x, def.z), [def.x, def.z]);
  const signTex = useMemo(() => createLetterSignTexture(), []);
  const parchmentTex = useMemo(() => createParchmentTexture(), []);
  const envelopeTex = useMemo(() => createEnvelopeTexture(), []);

  const envelopeRef = useRef<THREE.Group | null>(null);
  const ringRef = useRef<THREE.Mesh | null>(null);
  const flameRef = useRef<THREE.Mesh | null>(null);
  const flagRef = useRef<THREE.Group | null>(null);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    document.body.style.cursor = hovered && !isActive ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hovered, isActive]);

  useEffect(() => {
    return () => {
      signTex.dispose();
      parchmentTex.dispose();
      envelopeTex.dispose();
    };
  }, [signTex, parchmentTex, envelopeTex]);

  useFrame((state, rawDelta) => {
    const t = state.clock.elapsedTime;
    const delta = Math.min(rawDelta, 0.05);

    if (envelopeRef.current) {
      envelopeRef.current.position.y = 1.62 + Math.sin(t * 2.1) * 0.09;
      envelopeRef.current.rotation.y = Math.sin(t * 0.9) * 0.24;
      envelopeRef.current.rotation.z = Math.sin(t * 1.4) * 0.05;
      const targetScale = hovered || isActive ? 1.14 : 1.0;
      const s = THREE.MathUtils.lerp(envelopeRef.current.scale.x, targetScale, delta * 6);
      envelopeRef.current.scale.setScalar(s);
    }

    if (ringRef.current) {
      const mat = ringRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.24 + Math.sin(t * 2.4) * 0.1 + (hovered ? 0.22 : 0);
      ringRef.current.scale.setScalar(1 + Math.sin(t * 1.9) * 0.04);
    }

    if (flameRef.current) {
      const flicker = 0.9 + Math.sin(t * 14) * 0.08 + Math.cos(t * 9.3) * 0.05;
      flameRef.current.scale.set(1, flicker, 1);
    }

    if (flagRef.current) {
      const targetRot = hasSavedLetter ? 0 : -Math.PI * 0.45;
      flagRef.current.rotation.x = THREE.MathUtils.lerp(flagRef.current.rotation.x, targetRot, delta * 5);
    }
  });

  return (
    <group
      name="attraction-small-letter"
      position={[def.x, groundY, def.z]}
      rotation={[0, def.rotationY, 0]}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
      onClick={(e) => {
        e.stopPropagation();
        onOpenLetter?.();
      }}
    >
      {/* Stone patio foundation */}
      <mesh receiveShadow position={[0, 0.05, 0]}>
        <cylinderGeometry args={[2.35, 2.65, 0.12, 28]} />
        <meshStandardMaterial color="#423255" roughness={0.86} metalness={0.08} />
      </mesh>
      <mesh receiveShadow position={[0, 0.115, 0]}>
        <cylinderGeometry args={[1.95, 2.02, 0.04, 24]} />
        <meshStandardMaterial color="#5c426e" roughness={0.82} />
      </mesh>

      {/* Soft pulsing rose-gold welcome ring */}
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.145, 0]}>
        <ringGeometry args={[1.82, 2.02, 40]} />
        <meshBasicMaterial
          color="#ffd08a"
          transparent
          opacity={0.3}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Decorative perimeter glow pebbles */}
      {Array.from({ length: 10 }).map((_, i) => {
        const ang = (i / 10) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(ang) * 2.18, 0.15, Math.sin(ang) * 2.18]}>
            <sphereGeometry args={[0.075, 10, 10]} />
            <meshBasicMaterial color={i % 2 === 0 ? '#ffd58a' : '#ff9bc7'} toneMapped={false} />
          </mesh>
        );
      })}

      {/* Curved rose-gold fairy-light arch framing the writing nook */}
      <group position={[0, 0.12, -0.82]}>
        {/* Left & right arch pillars */}
        <mesh castShadow position={[-1.58, 1.1, 0]}>
          <cylinderGeometry args={[0.085, 0.115, 2.2, 12]} />
          <meshStandardMaterial color="#5c354c" roughness={0.5} metalness={0.35} />
        </mesh>
        <mesh castShadow position={[1.58, 1.1, 0]}>
          <cylinderGeometry args={[0.085, 0.115, 2.2, 12]} />
          <meshStandardMaterial color="#5c354c" roughness={0.5} metalness={0.35} />
        </mesh>

        {/* Curved top arch */}
        <mesh castShadow position={[0, 2.15, 0]}>
          <torusGeometry args={[1.58, 0.085, 12, 32, Math.PI]} />
          <meshStandardMaterial color="#c99374" roughness={0.38} metalness={0.55} />
        </mesh>

        {/* Warm twinkling fairy bulbs + blossom dots around arch */}
        {ARCH_BULB_ANGLES.map((ang, i) => {
          const bx = Math.cos(ang) * 1.58;
          const by = 2.15 + Math.sin(ang) * 1.58;
          return (
            <group key={i} position={[bx, by, 0.08]}>
              <mesh>
                <sphereGeometry args={[0.068, 10, 10]} />
                <meshBasicMaterial
                  color={i % 2 === 0 ? '#ffe5a3' : '#ffa7cf'}
                  toneMapped={false}
                />
              </mesh>
              <mesh position={[0, -0.05, -0.08]}>
                <sphereGeometry args={[0.095, 8, 8]} />
                <meshStandardMaterial color={i % 2 === 0 ? '#f08db5' : '#cf709e'} roughness={0.75} />
              </mesh>
            </group>
          );
        })}

        {/* Crisp glowing "A SMALL LETTER" signboard */}
        <group position={[0, 3.02, 0.16]}>
          <mesh castShadow>
            <boxGeometry args={[2.56, 0.62, 0.12]} />
            <meshStandardMaterial color="#2a1638" roughness={0.5} metalness={0.22} />
          </mesh>
          <mesh position={[0, 0, 0.065]}>
            <planeGeometry args={[2.48, 0.56]} />
            <meshBasicMaterial map={signTex} toneMapped={false} />
          </mesh>
          <mesh position={[0, 0, -0.065]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[2.48, 0.56]} />
            <meshBasicMaterial map={signTex} toneMapped={false} />
          </mesh>
        </group>
      </group>

      {/* Vintage Wooden Writing Desk slightly back on the terrace */}
      <group position={[-0.22, 0.13, -0.46]}>
        {/* Four carved legs */}
        {[
          [-0.64, -0.3],
          [0.64, -0.3],
          [-0.64, 0.3],
          [0.64, 0.3],
        ].map(([lx, lz], i) => (
          <mesh key={i} castShadow position={[lx, 0.44, lz]}>
            <cylinderGeometry args={[0.052, 0.04, 0.88, 10]} />
            <meshStandardMaterial color="#4a2b28" roughness={0.62} />
          </mesh>
        ))}

        {/* Desk apron & brass drawer knob */}
        <mesh castShadow position={[0, 0.8, 0]}>
          <boxGeometry args={[1.42, 0.16, 0.72]} />
          <meshStandardMaterial color="#5c362e" roughness={0.58} />
        </mesh>
        <mesh position={[0, 0.8, 0.38]}>
          <sphereGeometry args={[0.04, 10, 10]} />
          <meshStandardMaterial color="#ffd07b" metalness={0.85} roughness={0.24} />
        </mesh>

        {/* Polished walnut tabletop */}
        <mesh castShadow receiveShadow position={[0, 0.91, 0]}>
          <boxGeometry args={[1.64, 0.08, 0.88]} />
          <meshStandardMaterial color="#704136" roughness={0.44} metalness={0.08} />
        </mesh>

        {/* Open cream parchment letter resting on the desk */}
        <mesh position={[-0.08, 0.956, 0.04]} rotation={[-Math.PI / 2, 0, -0.1]}>
          <planeGeometry args={[0.52, 0.64]} />
          <meshStandardMaterial map={parchmentTex} roughness={0.8} />
        </mesh>

        {/* Inkwell + feather quill */}
        <mesh position={[0.42, 1.0, -0.12]}>
          <cylinderGeometry args={[0.06, 0.075, 0.11, 12]} />
          <meshStandardMaterial color="#271c3e" metalness={0.6} roughness={0.28} />
        </mesh>
        <mesh position={[0.48, 1.24, -0.14]} rotation={[0.12, 0, -0.34]}>
          <coneGeometry args={[0.032, 0.42, 6]} />
          <meshStandardMaterial color="#fff1dc" roughness={0.6} />
        </mesh>

        {/* Warm flickering glass candle jar */}
        <mesh position={[-0.56, 1.04, -0.16]}>
          <cylinderGeometry args={[0.085, 0.085, 0.18, 14]} />
          <meshStandardMaterial
            color="#ffdfb0"
            emissive="#ffa84d"
            emissiveIntensity={0.65}
            transparent
            opacity={0.82}
            roughness={0.25}
          />
        </mesh>
        <mesh ref={flameRef} position={[-0.56, 1.15, -0.16]}>
          <coneGeometry args={[0.035, 0.11, 8]} />
          <meshBasicMaterial color="#fff2b3" toneMapped={false} />
        </mesh>
      </group>

      {/* Floating wax-sealed glowing envelope hovering right above the writing desk */}
      <group ref={envelopeRef} position={[-0.22, 1.62, -0.42]}>
        <mesh castShadow>
          <boxGeometry args={[0.74, 0.46, 0.03]} />
          <meshStandardMaterial
            color="#fff2d8"
            emissive="#ffbd8c"
            emissiveIntensity={hovered || isActive ? 0.55 : 0.3}
            roughness={0.45}
          />
        </mesh>
        <mesh position={[0, 0, 0.017]}>
          <planeGeometry args={[0.72, 0.44]} />
          <meshBasicMaterial map={envelopeTex} />
        </mesh>
        <mesh position={[0, 0, -0.017]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[0.72, 0.44]} />
          <meshBasicMaterial map={envelopeTex} />
        </mesh>
      </group>

      {/* Cute Midnight-Blue & Gold Love Postbox beside the desk */}
      <group position={[1.08, 0.13, -0.25]} rotation={[0, -0.28, 0]}>
        <mesh castShadow position={[0, 0.52, 0]}>
          <cylinderGeometry args={[0.065, 0.08, 1.04, 12]} />
          <meshStandardMaterial color="#3c263d" roughness={0.5} metalness={0.35} />
        </mesh>
        <mesh castShadow position={[0, 1.12, 0]}>
          <boxGeometry args={[0.42, 0.34, 0.56]} />
          <meshStandardMaterial color="#253568" roughness={0.38} metalness={0.4} />
        </mesh>
        <mesh castShadow position={[0, 1.29, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.21, 0.21, 0.56, 16, 1, false, 0, Math.PI]} />
          <meshStandardMaterial color="#2d417d" roughness={0.36} metalness={0.4} />
        </mesh>
        {/* Gold mail slot */}
        <mesh position={[0, 1.18, 0.285]}>
          <boxGeometry args={[0.28, 0.05, 0.02]} />
          <meshStandardMaterial color="#ffcf75" metalness={0.85} roughness={0.22} />
        </mesh>
        {/* Little raised crimson flag when letter is saved */}
        <group ref={flagRef} position={[0.23, 1.15, 0.08]}>
          <mesh position={[0, 0.16, 0]}>
            <boxGeometry args={[0.025, 0.32, 0.025]} />
            <meshStandardMaterial color="#ffd07b" metalness={0.8} roughness={0.28} />
          </mesh>
          <mesh position={[0, 0.28, -0.08]}>
            <boxGeometry args={[0.03, 0.13, 0.18]} />
            <meshStandardMaterial
              color="#ff5882"
              emissive="#ff4275"
              emissiveIntensity={hasSavedLetter ? 0.6 : 0.15}
            />
          </mesh>
        </group>
      </group>

      {/* Cozy warm lantern light making the writing desk glow softly under the midnight sky */}
      <pointLight position={[0, 2.35, 0.35]} color="#ffcf9e" intensity={12} distance={10} decay={2} />
    </group>
  );
}
