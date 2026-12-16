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
      {/* Glass amber jar */}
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
      {/* Cream wax */}
      <mesh position={[0, 0.25, 0]}>
        <cylinderGeometry args={[0.095, 0.095, 0.05, 20]} />
        <meshStandardMaterial color="#f5e6cc" roughness={0.85} />
      </mesh>
      {/* Wick */}
      <mesh position={[0, 0.29, 0]}>
        <cylinderGeometry args={[0.005, 0.005, 0.04, 8]} />
        <meshStandardMaterial color="#1a1412" />
      </mesh>
      {/* Flame */}
      <mesh ref={flameRef} position={[0, 0.34, 0]}>
        <coneGeometry args={[0.022, 0.075, 12]} />
        <meshBasicMaterial color="#ffd27d" />
      </mesh>
      {/* Warm flickering glow */}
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
      {/* Terracotta pot */}
      <mesh position={[0, 0.13, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.13, 0.095, 0.26, 20]} />
        <meshStandardMaterial color="#a85c43" roughness={0.82} />
      </mesh>
      {/* Pot rim */}
      <mesh position={[0, 0.25, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.135, 0.035, 20]} />
        <meshStandardMaterial color="#b9684d" roughness={0.78} />
      </mesh>
      {/* Soil */}
      <mesh position={[0, 0.255, 0]}>
        <cylinderGeometry args={[0.12, 0.12, 0.02, 16]} />
        <meshStandardMaterial color="#2b1e16" roughness={0.95} />
      </mesh>
      {/* Foliage leaves */}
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
      {/* Coffee interior */}
      <mesh position={[0, 0.205, 0]}>
        <cylinderGeometry args={[0.078, 0.078, 0.015, 16]} />
        <meshStandardMaterial color="#3d2214" roughness={0.2} />
      </mesh>
      {/* Handle */}
      <mesh position={[0.1, 0.11, 0]} rotation={[0, 0, Math.PI / 2]}>
        <torusGeometry args={[0.055, 0.014, 10, 18, Math.PI]} />
        <meshStandardMaterial color="#e5dac8" roughness={0.35} />
      </mesh>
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
