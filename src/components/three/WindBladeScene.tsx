import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Grid, Html, OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { BladeRegionId } from '../../types/blade';
import { CameraPreset } from '../../context/BladeContext';

interface WindBladeSceneProps {
  selectedRegion: BladeRegionId;
  onSelectRegion: (region: BladeRegionId) => void;
  cutawayMode: boolean;
  carbonSparCapPresent: boolean;
  bladeLengthM: number;
  cameraPreset: CameraPreset;
  cameraResetNonce: number;
}

const TOTAL_LENGTH = 14.4; // scene units (-7.2 to +7.2)
const RING_SEGMENTS = 44;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Evaluates a cross-section point around an airfoil / circular root station.
 * u in [0, 1]: 0 = root flange, 1 = aerodynamic tip
 * theta in [0, 2*PI]: 0 = trailing edge, PI = leading edge
 */
function sampleBladeStation(u: number, theta: number): THREE.Vector3 {
  const x = (u - 0.5) * TOTAL_LENGTH;

  // Blend factor from circular root (0) to aerodynamic airfoil (1)
  const aeroBlend = smoothstep(0.08, 0.25, u);

  // Chord distribution: circular root radius ~0.58 -> max chord at u~0.24 -> tapered tip
  let chord: number;
  if (u < 0.24) {
    chord = 1.15 + 0.95 * smoothstep(0.05, 0.24, u);
  } else {
    const tipT = (u - 0.24) / 0.76;
    chord = 2.1 * (1 - 0.84 * Math.pow(tipT, 1.18));
  }

  // Thickness-to-chord ratio: 1.0 at circular root, ~0.26 mid, ~0.14 at tip
  const thicknessRatio = 1.0 * (1 - aeroBlend) + (0.28 - 0.14 * u) * aeroBlend;

  // Aerodynamic twist (radians): ~18 deg near transition -> ~1 deg at tip
  const twistDeg = 18 * (1 - smoothstep(0.15, 0.95, u)) * aeroBlend;
  const twist = (twistDeg * Math.PI) / 180;

  // Swept tip + subtle downwind pre-bend
  const preBendZ = 0.42 * Math.pow(u, 2.2);
  const sweepY = 0.28 * Math.pow(Math.max(0, u - 0.65) / 0.35, 2);

  // Unit circle coordinates
  const cosT = Math.cos(theta);
  const sinT = Math.sin(theta);

  // NACA-inspired cambered airfoil normalized in [-0.5, 0.5] along chord
  // Parameterize xc from 0 (LE) to 1 (TE) using (1 + cosT)/2
  const xc = 0.5 * (1 + cosT); // 1 at theta=0 (TE), 0 at theta=PI (LE)
  const yt =
    5 *
    0.22 *
    (0.2969 * Math.sqrt(Math.max(0.0001, xc)) -
      0.126 * xc -
      0.3516 * xc * xc +
      0.2843 * xc * xc * xc -
      0.1015 * xc * xc * xc * xc);
  const camber = 0.055 * (4 * xc * (1 - xc));

  const aeroLocalY = (xc - 0.36) * chord;
  const aeroLocalZ = (camber + (sinT >= 0 ? yt : -yt * 0.72)) * chord * (thicknessRatio / 0.22);

  // Circular root cross-section
  const rootRadius = 0.56 * (1 - 0.05 * u);
  const circLocalY = rootRadius * cosT;
  const circLocalZ = rootRadius * sinT;

  const localY = circLocalY * (1 - aeroBlend) + aeroLocalY * aeroBlend;
  const localZ = circLocalZ * (1 - aeroBlend) + aeroLocalZ * aeroBlend;

  // Apply aerodynamic twist in YZ plane
  const twistedY = localY * Math.cos(twist) - localZ * Math.sin(twist) + sweepY;
  const twistedZ = localY * Math.sin(twist) + localZ * Math.cos(twist) + preBendZ;

  return new THREE.Vector3(x, twistedZ, twistedY);
}

function buildSectionGeometry(
  uStart: number,
  uEnd: number,
  uSteps: number,
  capStart: boolean,
  capEnd: boolean,
  cutawayUpperHalf = false
): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];

  const thetaSteps = RING_SEGMENTS;
  const thetaMax = cutawayUpperHalf ? Math.PI : Math.PI * 2;

  for (let i = 0; i <= uSteps; i++) {
    const u = uStart + (uEnd - uStart) * (i / uSteps);
    for (let j = 0; j <= thetaSteps; j++) {
      const theta = cutawayUpperHalf
        ? Math.PI + (j / thetaSteps) * thetaMax // keep lower pressure shell visible when upper is cut away
        : (j / thetaSteps) * thetaMax;
      const p = sampleBladeStation(u, theta);
      positions.push(p.x, p.y, p.z);
    }
  }

  const stride = thetaSteps + 1;
  for (let i = 0; i < uSteps; i++) {
    for (let j = 0; j < thetaSteps; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const addCap = (u: number, flip: boolean) => {
    const center = new THREE.Vector3();
    const ringPts: THREE.Vector3[] = [];
    for (let j = 0; j < thetaSteps; j++) {
      const theta = (j / thetaSteps) * Math.PI * 2;
      const p = sampleBladeStation(u, theta);
      ringPts.push(p);
      center.add(p);
    }
    center.divideScalar(thetaSteps);

    const centerIndex = positions.length / 3;
    positions.push(center.x, center.y, center.z);
    const startRingIdx = positions.length / 3;
    for (const pt of ringPts) {
      positions.push(pt.x, pt.y, pt.z);
    }
    for (let j = 0; j < thetaSteps; j++) {
      const next = (j + 1) % thetaSteps;
      if (flip) {
        indices.push(centerIndex, startRingIdx + next, startRingIdx + j);
      } else {
        indices.push(centerIndex, startRingIdx + j, startRingIdx + next);
      }
    }
  };

  if (capStart) addCap(uStart, true);
  if (capEnd) addCap(uEnd, false);

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Builds an internal longitudinal structural spar or shear web strip along u in [uStart, uEnd].
 */
function buildInternalSparGeometry(
  uStart: number,
  uEnd: number,
  chordOffsetNorm: number,
  width: number,
  heightFactor: number,
  yOffsetFactor: number
): THREE.BufferGeometry {
  const steps = 22;
  const geom = new THREE.BoxGeometry(1, 1, 1, steps, 1, 1);
  const pos = geom.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const bx = pos.getX(i); // [-0.5, 0.5]
    const by = pos.getY(i); // [-0.5, 0.5]
    const bz = pos.getZ(i); // [-0.5, 0.5]

    const u = uStart + (bx + 0.5) * (uEnd - uStart);
    const upper = sampleBladeStation(u, Math.PI * (1 - chordOffsetNorm));
    const lower = sampleBladeStation(u, Math.PI * (1 + chordOffsetNorm));
    const mid = new THREE.Vector3().addVectors(upper, lower).multiplyScalar(0.5);
    const thickness = upper.distanceTo(lower);

    const target = mid.clone();
    target.y += (by * heightFactor + yOffsetFactor) * thickness;
    target.z += bz * width * (1 - 0.35 * u);
    pos.setXYZ(i, target.x, target.y, target.z);
  }

  geom.computeVertexNormals();
  return geom;
}

const REGION_STYLE: Record<
  BladeRegionId,
  { baseColor: string; selectedColor: string; emissive: string; label: string; anchorU: number }
> = {
  root: {
    baseColor: '#cbd5e1',
    selectedColor: '#38bdf8',
    emissive: '#0284c7',
    label: 'ROOT',
    anchorU: 0.1,
  },
  middle: {
    baseColor: '#dbe4ee',
    selectedColor: '#2dd4bf',
    emissive: '#0d9488',
    label: 'MIDDLE',
    anchorU: 0.48,
  },
  tip: {
    baseColor: '#e2e8f0',
    selectedColor: '#c084fc',
    emissive: '#7e22ce',
    label: 'TIP',
    anchorU: 0.87,
  },
};

const CAMERA_PRESETS: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
  isometric: { pos: [8.8, 4.6, 10.2], target: [0, 0.15, 0] },
  top: { pos: [0, 14.2, 0.01], target: [0, 0, 0] },
  side: { pos: [0, 1.4, 13.4], target: [0, 0.15, 0] },
  root: { pos: [-9.2, 2.2, 4.6], target: [-5.6, 0.05, 0] },
  tip: { pos: [9.4, 2.5, 4.6], target: [5.2, 0.35, 0] },
};

const CameraRig: React.FC<{
  cameraPreset: CameraPreset;
  cameraResetNonce: number;
}> = ({ cameraPreset, cameraResetNonce }) => {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const animatingRef = useRef(false);
  const desiredPos = useRef(new THREE.Vector3(...CAMERA_PRESETS.isometric.pos));
  const desiredTarget = useRef(new THREE.Vector3(...CAMERA_PRESETS.isometric.target));

  useEffect(() => {
    const preset = CAMERA_PRESETS[cameraPreset];
    desiredPos.current.set(...preset.pos);
    desiredTarget.current.set(...preset.target);
    animatingRef.current = true;
  }, [cameraPreset, cameraResetNonce]);

  useFrame((_, delta) => {
    if (!animatingRef.current || !controlsRef.current) return;
    const step = 1 - Math.exp(-6 * delta);
    camera.position.lerp(desiredPos.current, step);
    controlsRef.current.target.lerp(desiredTarget.current, step);
    controlsRef.current.update();

    if (
      camera.position.distanceTo(desiredPos.current) < 0.04 &&
      controlsRef.current.target.distanceTo(desiredTarget.current) < 0.04
    ) {
      animatingRef.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.07}
      minDistance={3.2}
      maxDistance={26}
      onStart={() => {
        animatingRef.current = false;
      }}
    />
  );
};

const BladeAssembly: React.FC<{
  selectedRegion: BladeRegionId;
  onSelectRegion: (r: BladeRegionId) => void;
  cutawayMode: boolean;
  carbonSparCapPresent: boolean;
  bladeLengthM: number;
}> = ({ selectedRegion, onSelectRegion, cutawayMode, carbonSparCapPresent, bladeLengthM }) => {
  const [hovered, setHovered] = useState<BladeRegionId | null>(null);

  useEffect(() => {
    document.body.style.cursor = hovered ? 'pointer' : 'auto';
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, [hovered]);

  const geometries = useMemo(() => {
    const rootGeom = buildSectionGeometry(0.0, 0.23, 16, true, false, false);
    const middleSolidGeom = buildSectionGeometry(0.23, 0.71, 28, false, false, false);
    const middleCutLowerGeom = buildSectionGeometry(0.23, 0.71, 28, false, false, true);
    const tipGeom = buildSectionGeometry(0.71, 1.0, 20, false, true, false);

    // Internal Cutaway Components
    const sparCapUpper = buildInternalSparGeometry(0.23, 0.71, 0.34, 0.42, 0.14, 0.34);
    const sparCapLower = buildInternalSparGeometry(0.23, 0.71, 0.34, 0.42, 0.14, -0.32);
    const shearWebFront = buildInternalSparGeometry(0.23, 0.7, 0.29, 0.055, 0.62, 0.0);
    const shearWebRear = buildInternalSparGeometry(0.23, 0.7, 0.42, 0.055, 0.56, 0.0);
    const coreSlab = buildInternalSparGeometry(0.24, 0.69, 0.68, 0.32, 0.22, 0.0);
    const resinBondStrip = buildInternalSparGeometry(0.23, 0.71, 0.15, 0.11, 0.18, 0.02);

    return {
      rootGeom,
      middleSolidGeom,
      middleCutLowerGeom,
      tipGeom,
      sparCapUpper,
      sparCapLower,
      shearWebFront,
      shearWebRear,
      coreSlab,
      resinBondStrip,
    };
  }, []);

  // Root steel bolt positions
  const rootBolts = useMemo(() => {
    const bolts: [number, number, number][] = [];
    const count = 16;
    const radius = 0.46;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2;
      bolts.push([-TOTAL_LENGTH * 0.5 - 0.05, Math.sin(ang) * radius, Math.cos(ang) * radius]);
    }
    return bolts;
  }, []);

  const handleClick = (region: BladeRegionId) => (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onSelectRegion(region);
  };

  const handlePointerOver = (region: BladeRegionId) => (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHovered(region);
  };

  const handlePointerOut = () => {
    setHovered(null);
  };

  const getMatProps = (region: BladeRegionId) => {
    const isSel = selectedRegion === region;
    const isHov = hovered === region;
    const cfg = REGION_STYLE[region];
    return {
      color: isSel ? cfg.selectedColor : isHov ? '#e0f2fe' : cfg.baseColor,
      emissive: isSel ? cfg.emissive : isHov ? '#0369a1' : '#000000',
      emissiveIntensity: isSel ? 0.38 : isHov ? 0.18 : 0,
      roughness: isSel ? 0.3 : 0.38,
      metalness: 0.12,
    };
  };

  const rootMarker = useMemo(() => sampleBladeStation(0.1, Math.PI * 0.5).add(new THREE.Vector3(0, 0.45, 0)), []);
  const midMarker = useMemo(() => sampleBladeStation(0.47, Math.PI * 0.5).add(new THREE.Vector3(0, 0.55, 0)), []);
  const tipMarker = useMemo(() => sampleBladeStation(0.86, Math.PI * 0.5).add(new THREE.Vector3(0, 0.45, 0)), []);

  return (
    <group>
      {/* ROOT SECTION */}
      <mesh
        geometry={geometries.rootGeom}
        onClick={handleClick('root')}
        onPointerOver={handlePointerOver('root')}
        onPointerOut={handlePointerOut}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial {...getMatProps('root')} />
      </mesh>

      {/* Root Flange Ring & Metallic T-Bolt Inserts */}
      <mesh position={[-TOTAL_LENGTH * 0.5, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <torusGeometry args={[0.55, 0.032, 12, 36]} />
        <meshStandardMaterial color="#64748b" metalness={0.75} roughness={0.3} />
      </mesh>
      {rootBolts.map((pos, idx) => (
        <mesh key={idx} position={pos} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.022, 0.022, 0.16, 10]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.22} />
        </mesh>
      ))}

      {/* MIDDLE SECTION (Solid or Cutaway Open Shell) */}
      {!cutawayMode ? (
        <mesh
          geometry={geometries.middleSolidGeom}
          onClick={handleClick('middle')}
          onPointerOver={handlePointerOver('middle')}
          onPointerOut={handlePointerOut}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial {...getMatProps('middle')} />
        </mesh>
      ) : (
        <group>
          {/* Lower solid GFRP shell */}
          <mesh
            geometry={geometries.middleCutLowerGeom}
            onClick={handleClick('middle')}
            onPointerOver={handlePointerOver('middle')}
            onPointerOut={handlePointerOut}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial
              color={selectedRegion === 'middle' ? '#38bdf8' : '#7dd3fc'}
              emissive="#0284c7"
              emissiveIntensity={selectedRegion === 'middle' ? 0.25 : 0.08}
              roughness={0.35}
              metalness={0.15}
              side={THREE.DoubleSide}
            />
          </mesh>

          {/* Ghosted Wireframe Outer Shell Envelope */}
          <mesh geometry={geometries.middleSolidGeom} onClick={handleClick('middle')}>
            <meshStandardMaterial
              color="#38bdf8"
              transparent
              opacity={0.14}
              wireframe
            />
          </mesh>

          {/* Carbon-Fibre Spar Caps (Purple when present, faint outline if absent) */}
          <mesh geometry={geometries.sparCapUpper}>
            <meshStandardMaterial
              color={carbonSparCapPresent ? '#a855f7' : '#475569'}
              emissive={carbonSparCapPresent ? '#6b21a8' : '#000000'}
              emissiveIntensity={carbonSparCapPresent ? 0.35 : 0}
              roughness={0.28}
              metalness={0.35}
              transparent={!carbonSparCapPresent}
              opacity={carbonSparCapPresent ? 1 : 0.35}
            />
          </mesh>
          <mesh geometry={geometries.sparCapLower}>
            <meshStandardMaterial
              color={carbonSparCapPresent ? '#a855f7' : '#475569'}
              roughness={0.3}
              metalness={0.3}
              transparent={!carbonSparCapPresent}
              opacity={carbonSparCapPresent ? 0.9 : 0.3}
            />
          </mesh>

          {/* Structural Shear Webs & Sandwich Core (Amber) */}
          <mesh geometry={geometries.shearWebFront}>
            <meshStandardMaterial color="#f59e0b" roughness={0.45} metalness={0.1} />
          </mesh>
          <mesh geometry={geometries.shearWebRear}>
            <meshStandardMaterial color="#d97706" roughness={0.45} metalness={0.1} />
          </mesh>
          <mesh geometry={geometries.coreSlab}>
            <meshStandardMaterial color="#fbbf24" roughness={0.6} transparent opacity={0.85} />
          </mesh>

          {/* Resin Matrix / Bondline Interface (Teal) */}
          <mesh geometry={geometries.resinBondStrip}>
            <meshStandardMaterial
              color="#2dd4bf"
              emissive="#0f766e"
              emissiveIntensity={0.28}
              roughness={0.22}
              metalness={0.2}
            />
          </mesh>
        </group>
      )}

      {/* TIP SECTION */}
      <mesh
        geometry={geometries.tipGeom}
        onClick={handleClick('tip')}
        onPointerOver={handlePointerOver('tip')}
        onPointerOut={handlePointerOut}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial {...getMatProps('tip')} />
      </mesh>

      {/* Lightning Receptor Metallic Tip Cap */}
      <mesh position={[TOTAL_LENGTH * 0.5 + 0.02, 0.32, 0.42]}>
        <sphereGeometry args={[0.045, 12, 12]} />
        <meshStandardMaterial color="#fbbf24" metalness={0.9} roughness={0.2} />
      </mesh>

      {/* Section Boundary Rings for Engineering Readability */}
      <mesh position={[-TOTAL_LENGTH * 0.27, 0.06, 0.02]} rotation={[0, Math.PI / 2, 0]}>
        <ringGeometry args={[0.66, 0.69, 32]} />
        <meshBasicMaterial color="#38bdf8" transparent opacity={0.35} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[TOTAL_LENGTH * 0.21, 0.18, 0.14]} rotation={[0, Math.PI / 2, 0]}>
        <ringGeometry args={[0.42, 0.445, 32]} />
        <meshBasicMaterial color="#c084fc" transparent opacity={0.35} side={THREE.DoubleSide} />
      </mesh>

      {/* Interactive HTML Callout Markers */}
      {(
        [
          { id: 'root' as const, pos: rootMarker, text: 'ROOT', sub: 'Flange & Hub' },
          { id: 'middle' as const, pos: midMarker, text: 'MIDDLE', sub: cutawayMode ? 'Cutaway Active' : 'Spar Box' },
          { id: 'tip' as const, pos: tipMarker, text: 'TIP', sub: `${bladeLengthM} m Span` },
        ] as const
      ).map((m) => {
        const active = selectedRegion === m.id;
        return (
          <Html key={m.id} position={[m.pos.x, m.pos.y, m.pos.z]} center distanceFactor={13}>
            <button
              type="button"
              onClick={() => onSelectRegion(m.id)}
              className={`rounded-lg border px-2 py-1 text-left shadow-lg backdrop-blur-md transition cursor-pointer ${
                active
                  ? 'border-cyan-400 bg-slate-950/90 text-cyan-200 ring-2 ring-cyan-400/30'
                  : 'border-slate-700/80 bg-slate-900/75 text-slate-300 hover:border-cyan-400/60 hover:text-white'
              }`}
            >
              <div className="font-mono-tech text-[10px] font-bold tracking-wider">{m.text}</div>
              <div className="text-[9px] text-slate-400 whitespace-nowrap">{m.sub}</div>
            </button>
          </Html>
        );
      })}
    </group>
  );
};

export const WindBladeScene: React.FC<WindBladeSceneProps> = ({
  selectedRegion,
  onSelectRegion,
  cutawayMode,
  carbonSparCapPresent,
  bladeLengthM,
  cameraPreset,
  cameraResetNonce,
}) => {
  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: CAMERA_PRESETS.isometric.pos, fov: 40, near: 0.1, far: 100 }}
      className="h-full w-full"
    >
      <color attach="background" args={['#090e16']} />
      <fog attach="fog" args={['#090e16', 18, 42]} />

      {/* Studio Engineering Lighting */}
      <ambientLight intensity={0.6} />
      <directionalLight
        position={[9, 12, 8]}
        intensity={1.6}
        color="#f8fafc"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <directionalLight position={[-10, 4, -8]} intensity={0.75} color="#38bdf8" />
      <pointLight position={[0, -4, 6]} intensity={0.45} color="#2dd4bf" />

      <BladeAssembly
        selectedRegion={selectedRegion}
        onSelectRegion={onSelectRegion}
        cutawayMode={cutawayMode}
        carbonSparCapPresent={carbonSparCapPresent}
        bladeLengthM={bladeLengthM}
      />

      {/* Precision Floor Grid & Soft Shadows */}
      <Grid
        position={[0, -1.65, 0]}
        args={[28, 28]}
        cellSize={0.8}
        cellThickness={0.5}
        cellColor="#1e293b"
        sectionSize={3.2}
        sectionThickness={1}
        sectionColor="#0e7490"
        fadeDistance={24}
        fadeStrength={1.2}
      />
      <ContactShadows
        position={[0, -1.64, 0]}
        opacity={0.45}
        scale={22}
        blur={2.4}
        far={5}
        color="#020617"
      />

      <CameraRig cameraPreset={cameraPreset} cameraResetNonce={cameraResetNonce} />
    </Canvas>
  );
};
