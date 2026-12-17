import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export function CozyCandle({ position }: { position: [number, number, number] }) {
  const flameRef = useRef<THREE.Mesh>(null);
  const lightRef = useRef<THREE.PointLight>(null);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    const flicker = Math.sin(t * 9.3) * 0.08 + Math.sin(t * 17.1) * 0.04;
    if (flameRef.current) {
      flameRef.current.scale.set(1 + flicker * 0.4, 1 + flicker * 1.1, 1 + flicker * 0.4);
    }
    if (lightRef.current) {
      lightRef.current.intensity = 1.65 + flicker * 1.8;
    }
  });

  return (
    <group position={position}>
      <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.11, 0.1, 0.28, 24]} />
        <meshStandardMaterial
          color="#5c3621"
          roughness={0.25}
          metalness={0.1}
          transparent
          opacity={0.92}
        />
      </mesh>
      <mesh position={[0, 0.25, 0]}>
        <cylinderGeometry args={[0.095, 0.095, 0.05, 20]} />
        <meshStandardMaterial color="#f5e6cc" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.29, 0]}>
        <cylinderGeometry args={[0.005, 0.005, 0.04, 8]} />
        <meshStandardMaterial color="#1a1412" />
      </mesh>
      <mesh ref={flameRef} position={[0, 0.34, 0]}>
        <coneGeometry args={[0.022, 0.075, 12]} />
        <meshBasicMaterial color="#ffd27d" />
      </mesh>
      <pointLight
        ref={lightRef}
        position={[0, 0.44, 0.08]}
        color="#ffaa4c"
        intensity={1.65}
        distance={3.2}
        decay={2}
      />
    </group>
  );
}

export function PottedPlant({ position }: { position: [number, number, number] }) {
  const leaves: Array<{ pos: [number, number, number]; rot: [number, number, number]; scale: number }> = [
    { pos: [0, 0.34, 0], rot: [0.3, 0.2, 0.2], scale: 1.0 },
    { pos: [-0.07, 0.32, 0.04], rot: [0.6, 1.1, -0.4], scale: 0.9 },
    { pos: [0.08, 0.31, 0.03], rot: [0.5, -0.9, 0.5], scale: 0.85 },
    { pos: [0.02, 0.35, -0.06], rot: [-0.5, 0.4, 0.1], scale: 0.88 },
    { pos: [-0.06, 0.27, 0.09], rot: [1.1, 0.6, -0.2], scale: 0.78 },
    { pos: [0.09, 0.26, 0.08], rot: [1.05, -0.7, 0.3], scale: 0.74 },
    { pos: [-0.11, 0.21, 0.11], rot: [1.45, 0.3, -0.35], scale: 0.68 },
  ];

  return (
    <group position={position}>
      <mesh position={[0, 0.13, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.13, 0.095, 0.26, 20]} />
        <meshStandardMaterial color="#a85c43" roughness={0.82} />
      </mesh>
      <mesh position={[0, 0.25, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.135, 0.035, 20]} />
        <meshStandardMaterial color="#b9684d" roughness={0.78} />
      </mesh>
      <mesh position={[0, 0.255, 0]}>
        <cylinderGeometry args={[0.12, 0.12, 0.02, 16]} />
        <meshStandardMaterial color="#2b1e16" roughness={0.95} />
      </mesh>
      {leaves.map((leaf, idx) => (
        <mesh
          key={idx}
          position={leaf.pos}
          rotation={leaf.rot}
          scale={[0.075 * leaf.scale, 0.13 * leaf.scale, 0.02]}
          castShadow
        >
          <sphereGeometry args={[1, 10, 10]} />
          <meshStandardMaterial
            color={idx % 2 === 0 ? '#3a6b4c' : '#4a805d'}
            roughness={0.65}
          />
        </mesh>
      ))}
    </group>
  );
}

export function CeramicMug({ position }: { position: [number, number, number] }) {
  return (
    <group position={position} rotation={[0, -0.5, 0]}>
      <mesh position={[0, 0.11, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.09, 0.085, 0.22, 20]} />
        <meshStandardMaterial color="#e5dac8" roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.205, 0]}>
        <cylinderGeometry args={[0.078, 0.078, 0.015, 16]} />
        <meshStandardMaterial color="#3d2214" roughness={0.2} />
      </mesh>
      <mesh position={[0.1, 0.11, 0]} rotation={[0, 0, Math.PI / 2]}>
        <torusGeometry args={[0.055, 0.014, 10, 18, Math.PI]} />
        <meshStandardMaterial color="#e5dac8" roughness={0.35} />
      </mesh>
    </group>
  );
}

/** Unlockable 1: Mate mendocino con bombilla */
export function ArgentineMate({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Leather/wood base foot */}
      <mesh position={[0, 0.02, 0]} castShadow>
        <cylinderGeometry args={[0.075, 0.085, 0.04, 18]} />
        <meshStandardMaterial color="#2c1a10" roughness={0.7} />
      </mesh>
      {/* Rounded calabash body */}
      <mesh position={[0, 0.135, 0]} scale={[1, 1.05, 1]} castShadow receiveShadow>
        <sphereGeometry args={[0.115, 20, 16]} />
        <meshStandardMaterial color="#59321b" roughness={0.65} />
      </mesh>
      {/* Alpaca silver rim */}
      <mesh position={[0, 0.23, 0]} castShadow>
        <torusGeometry args={[0.082, 0.014, 10, 22]} />
        <meshStandardMaterial color="#d4d4d8" metalness={0.85} roughness={0.22} />
      </mesh>
      {/* Yerba mate mound */}
      <mesh position={[0, 0.225, 0]}>
        <cylinderGeometry args={[0.076, 0.076, 0.022, 16]} />
        <meshStandardMaterial color="#5a7a3a" roughness={0.95} />
      </mesh>
      {/* Angled silver bombilla */}
      <mesh position={[0.04, 0.31, 0]} rotation={[0, 0, -0.45]} castShadow>
        <cylinderGeometry args={[0.008, 0.009, 0.24, 10]} />
        <meshStandardMaterial color="#e4e4e7" metalness={0.9} roughness={0.18} />
      </mesh>
    </group>
  );
}

/** Unlockable 2: Glowing Nexo Purple Amethyst Crystal Cluster */
export function AmethystCrystal({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Dark stone base */}
      <mesh position={[0, 0.035, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.11, 0.125, 0.07, 8]} />
        <meshStandardMaterial color="#1f1a24" roughness={0.85} />
      </mesh>
      {/* Main tall crystal spire */}
      <mesh position={[0, 0.21, 0]} rotation={[0.06, 0.2, 0.04]} castShadow>
        <cylinderGeometry args={[0.015, 0.055, 0.32, 6]} />
        <meshStandardMaterial
          color="#a63090"
          emissive="#901D78"
          emissiveIntensity={0.85}
          roughness={0.18}
          metalness={0.2}
        />
      </mesh>
      {/* Side spire left */}
      <mesh position={[-0.065, 0.145, 0.02]} rotation={[0.1, 0, 0.36]} castShadow>
        <cylinderGeometry args={[0.012, 0.04, 0.21, 6]} />
        <meshStandardMaterial
          color="#c85cb4"
          emissive="#901D78"
          emissiveIntensity={0.65}
          roughness={0.2}
        />
      </mesh>
      {/* Side spire right */}
      <mesh position={[0.06, 0.13, -0.02]} rotation={[-0.12, 0.4, -0.32]} castShadow>
        <cylinderGeometry args={[0.01, 0.036, 0.18, 6]} />
        <meshStandardMaterial
          color="#8a1d73"
          emissive="#70135d"
          emissiveIntensity={0.7}
          roughness={0.2}
        />
      </mesh>
      <pointLight position={[0, 0.26, 0.08]} color="#d966c4" intensity={0.95} distance={2.2} decay={2} />
    </group>
  );
}

/** Unlockable 3: Golden Brass Hourglass */
export function GoldenHourglass({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Bottom & Top brass plates */}
      <mesh position={[0, 0.018, 0]} castShadow>
        <cylinderGeometry args={[0.1, 0.105, 0.036, 20]} />
        <meshStandardMaterial color="#d4a030" metalness={0.82} roughness={0.28} />
      </mesh>
      <mesh position={[0, 0.362, 0]} castShadow>
        <cylinderGeometry args={[0.105, 0.1, 0.036, 20]} />
        <meshStandardMaterial color="#d4a030" metalness={0.82} roughness={0.28} />
      </mesh>
      {/* 3 brass pillars */}
      {[0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.082, 0.19, Math.sin(a) * 0.082]}>
            <cylinderGeometry args={[0.007, 0.007, 0.34, 8]} />
            <meshStandardMaterial color="#d4a030" metalness={0.85} roughness={0.25} />
          </mesh>
        );
      })}
      {/* Upper & lower glass cones */}
      <mesh position={[0, 0.27, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.068, 0.16, 16]} />
        <meshStandardMaterial color="#e8f4f8" transparent opacity={0.42} roughness={0.1} />
      </mesh>
      <mesh position={[0, 0.11, 0]}>
        <coneGeometry args={[0.068, 0.16, 16]} />
        <meshStandardMaterial color="#e8f4f8" transparent opacity={0.42} roughness={0.1} />
      </mesh>
      {/* Golden sand inside */}
      <mesh position={[0, 0.075, 0]}>
        <coneGeometry args={[0.056, 0.09, 14]} />
        <meshStandardMaterial color="#F5D000" roughness={0.75} />
      </mesh>
    </group>
  );
}

/** Unlockable 4: Cozy Glowing Moon Lamp on minimalist stand */
export function MoonLamp({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Wooden stand legs */}
      {[0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2;
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * 0.07, 0.07, Math.sin(a) * 0.07]}
            rotation={[Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25]}
            castShadow
          >
            <cylinderGeometry args={[0.011, 0.013, 0.16, 8]} />
            <meshStandardMaterial color="#3b2316" roughness={0.7} />
          </mesh>
        );
      })}
      {/* Glowing lunar sphere */}
      <mesh position={[0, 0.22, 0]} castShadow>
        <sphereGeometry args={[0.14, 24, 24]} />
        <meshStandardMaterial
          color="#fff4d6"
          emissive="#ffcf75"
          emissiveIntensity={1.15}
          roughness={0.85}
        />
      </mesh>
      <pointLight position={[0, 0.24, 0.1]} color="#ffd58a" intensity={1.15} distance={2.8} decay={2} />
    </group>
  );
}

/** Unlockable Luminous 1: Glass Firefly Mason Jar with gently bobbing glowing fireflies */
export function FireflyJar({ position }: { position: [number, number, number] }) {
  const swarmRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (swarmRef.current) {
      swarmRef.current.rotation.y = t * 0.45;
      swarmRef.current.position.y = Math.sin(t * 2.1) * 0.014;
    }
  });

  const fireflies: Array<[number, number, number]> = [
    [-0.032, 0.09, 0.02],
    [0.034, 0.14, -0.02],
    [-0.012, 0.19, 0.03],
    [0.022, 0.22, 0.01],
    [-0.028, 0.15, -0.025],
  ];

  return (
    <group position={position}>
      {/* Wooden coaster base */}
      <mesh position={[0, 0.012, 0]} castShadow>
        <cylinderGeometry args={[0.095, 0.1, 0.024, 18]} />
        <meshStandardMaterial color="#4b2e1b" roughness={0.7} />
      </mesh>
      {/* Frosted glass jar body */}
      <mesh position={[0, 0.145, 0]} castShadow>
        <cylinderGeometry args={[0.082, 0.085, 0.24, 20]} />
        <meshStandardMaterial
          color="#fff9e8"
          transparent
          opacity={0.34}
          roughness={0.12}
          metalness={0.05}
        />
      </mesh>
      {/* Cork stopper lid */}
      <mesh position={[0, 0.28, 0]} castShadow>
        <cylinderGeometry args={[0.062, 0.058, 0.045, 16]} />
        <meshStandardMaterial color="#b48352" roughness={0.9} />
      </mesh>
      {/* Animated glowing fireflies inside */}
      <group ref={swarmRef}>
        {fireflies.map((pos, idx) => (
          <mesh key={idx} position={pos}>
            <sphereGeometry args={[0.013, 10, 10]} />
            <meshStandardMaterial
              color="#fff9c4"
              emissive="#ffe066"
              emissiveIntensity={2.8}
            />
          </mesh>
        ))}
      </group>
      <pointLight position={[0, 0.16, 0.08]} color="#ffe07d" intensity={1.1} distance={2.6} decay={2} />
    </group>
  );
}

/** Unlockable Luminous 2: Origami Star Night-Lamp on Brass Stand */
export function StarLamp({ position }: { position: [number, number, number] }) {
  const starRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (starRef.current) {
      starRef.current.rotation.y = Math.sin(t * 0.5) * 0.15;
    }
  });

  return (
    <group position={position}>
      {/* Brass base disc */}
      <mesh position={[0, 0.015, 0]} castShadow>
        <cylinderGeometry args={[0.085, 0.095, 0.03, 18]} />
        <meshStandardMaterial color="#c99b3b" metalness={0.78} roughness={0.28} />
      </mesh>
      {/* Slender brass stem */}
      <mesh position={[0, 0.085, 0]} castShadow>
        <cylinderGeometry args={[0.012, 0.014, 0.12, 10]} />
        <meshStandardMaterial color="#c99b3b" metalness={0.78} roughness={0.28} />
      </mesh>
      {/* Sculpted glowing geometric star (two intersecting octahedrons) */}
      <group ref={starRef} position={[0, 0.23, 0]}>
        <mesh castShadow>
          <octahedronGeometry args={[0.115, 0]} />
          <meshStandardMaterial
            color="#fff6dd"
            emissive="#ffbd59"
            emissiveIntensity={1.4}
            roughness={0.4}
          />
        </mesh>
        <mesh rotation={[Math.PI / 4, Math.PI / 4, 0]} castShadow>
          <octahedronGeometry args={[0.105, 0]} />
          <meshStandardMaterial
            color="#fff6dd"
            emissive="#ffd275"
            emissiveIntensity={1.25}
            roughness={0.4}
          />
        </mesh>
      </group>
      <pointLight position={[0, 0.24, 0.1]} color="#ffc970" intensity={1.15} distance={2.7} decay={2} />
    </group>
  );
}

/** Unlockable Luminous 3: Miniature Neon Open-Book Desk Lamp (Nexo signature magenta-gold glow!) */
export function NeonBookSign({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Sleek matte black acrylic stand */}
      <mesh position={[0, 0.02, 0]} castShadow>
        <boxGeometry args={[0.24, 0.04, 0.09]} />
        <meshStandardMaterial color="#18171c" roughness={0.4} metalness={0.25} />
      </mesh>
      {/* Glowing neon left page arc */}
      <mesh position={[-0.055, 0.13, 0]} rotation={[0, 0, 0.18]}>
        <boxGeometry args={[0.11, 0.13, 0.018]} />
        <meshStandardMaterial
          color="#ffd4f5"
          emissive="#d938b4"
          emissiveIntensity={1.9}
          roughness={0.2}
        />
      </mesh>
      {/* Glowing neon right page arc */}
      <mesh position={[0.055, 0.13, 0]} rotation={[0, 0, -0.18]}>
        <boxGeometry args={[0.11, 0.13, 0.018]} />
        <meshStandardMaterial
          color="#fff4c4"
          emissive="#F5D000"
          emissiveIntensity={1.75}
          roughness={0.2}
        />
      </mesh>
      {/* Bright glowing center spine */}
      <mesh position={[0, 0.12, 0.008]}>
        <cylinderGeometry args={[0.01, 0.01, 0.14, 10]} />
        <meshStandardMaterial
          color="#ffffff"
          emissive="#ff9ee8"
          emissiveIntensity={2.2}
        />
      </mesh>
      <pointLight position={[0, 0.17, 0.12]} color="#e566c9" intensity={1.05} distance={2.6} decay={2} />
    </group>
  );
}

/** Unlockable 5: Cute Miniature Reading Cat (BookTok favorite!) */
export function ReadingCat({ position }: { position: [number, number, number] }) {
  return (
    <group position={position} rotation={[0, -0.25, 0]}>
      {/* Sitting body */}
      <mesh position={[0, 0.11, 0]} scale={[0.95, 1.15, 0.9]} castShadow receiveShadow>
        <sphereGeometry args={[0.1, 16, 16]} />
        <meshStandardMaterial color="#1e1b20" roughness={0.75} />
      </mesh>
      {/* Head */}
      <mesh position={[0, 0.25, 0.02]} castShadow>
        <sphereGeometry args={[0.075, 16, 16]} />
        <meshStandardMaterial color="#1e1b20" roughness={0.72} />
      </mesh>
      {/* Pointy ears */}
      <mesh position={[-0.045, 0.325, 0.015]} rotation={[0, 0, 0.22]} castShadow>
        <coneGeometry args={[0.026, 0.06, 8]} />
        <meshStandardMaterial color="#1e1b20" roughness={0.72} />
      </mesh>
      <mesh position={[0.045, 0.325, 0.015]} rotation={[0, 0, -0.22]} castShadow>
        <coneGeometry args={[0.026, 0.06, 8]} />
        <meshStandardMaterial color="#1e1b20" roughness={0.72} />
      </mesh>
      {/* Golden eyes */}
      <mesh position={[-0.026, 0.258, 0.085]}>
        <sphereGeometry args={[0.011, 8, 8]} />
        <meshBasicMaterial color="#F5D000" />
      </mesh>
      <mesh position={[0.026, 0.258, 0.085]}>
        <sphereGeometry args={[0.011, 8, 8]} />
        <meshBasicMaterial color="#F5D000" />
      </mesh>
      {/* Curled tail */}
      <mesh position={[0.08, 0.04, 0.04]} rotation={[Math.PI / 2, 0, 0.6]}>
        <torusGeometry args={[0.06, 0.016, 8, 16, Math.PI * 1.15]} />
        <meshStandardMaterial color="#1e1b20" roughness={0.75} />
      </mesh>
    </group>
  );
}

/** Unlockable 6: Nexo Golden Quill Trophy */
export function GoldenQuillTrophy({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Black & gold editorial inkwell plinth */}
      <mesh position={[0, 0.035, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.18, 0.07, 0.14]} />
        <meshStandardMaterial color="#0D0D0F" roughness={0.4} metalness={0.2} />
      </mesh>
      <mesh position={[0, 0.075, 0]}>
        <boxGeometry args={[0.16, 0.012, 0.12]} />
        <meshStandardMaterial color="#F5D000" metalness={0.85} roughness={0.2} />
      </mesh>
      {/* Ink bottle */}
      <mesh position={[-0.02, 0.12, 0]} castShadow>
        <cylinderGeometry args={[0.036, 0.045, 0.09, 14]} />
        <meshStandardMaterial color="#901D78" roughness={0.25} metalness={0.3} />
      </mesh>
      {/* Angled Golden Quill shaft & vane */}
      <group position={[0.02, 0.22, 0]} rotation={[0, 0, -0.42]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.005, 0.008, 0.34, 8]} />
          <meshStandardMaterial color="#F5D000" metalness={0.9} roughness={0.18} />
        </mesh>
        <mesh position={[0, 0.08, 0]} scale={[0.042, 0.13, 0.01]} castShadow>
          <sphereGeometry args={[1, 10, 10]} />
          <meshStandardMaterial
            color="#F5D000"
            emissive="#b89200"
            emissiveIntensity={0.25}
            metalness={0.8}
            roughness={0.22}
          />
        </mesh>
      </group>
    </group>
  );
}

export function FairyLights({ y, spanWidth = 4.2 }: { y: number; spanWidth?: number }) {
  const count = spanWidth < 3 ? 9 : 13;
  const half = spanWidth / 2;
  const bulbs = Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1);
    const x = -half + t * spanWidth;
    const sag = Math.sin(t * Math.PI) * 0.1 + Math.sin(t * Math.PI * 3) * 0.03;
    return [x, y - sag, 0.4] as [number, number, number];
  });

  return (
    <group>
      {bulbs.map((pos, i) => (
        <mesh key={i} position={pos}>
          <sphereGeometry args={[0.022, 10, 10]} />
          <meshStandardMaterial
            color="#ffe3a3"
            emissive="#ffb84d"
            emissiveIntensity={2.2}
          />
        </mesh>
      ))}
    </group>
  );
}
