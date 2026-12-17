import * as THREE from 'three';
import type { BookcaseModelId } from '../../types/book';

export const GROUND_Y = -1.88;
export const WALL_Z = -0.58;
export const BOOKCASE_SPACING = 4.8;
export const SHELF_DEPTH = 0.82;
export const PLANK_THICKNESS = 0.08;

export interface ShelfSpec {
  y: number;
  minX: number;
  maxX: number;
  z: number;
}

export interface BookcaseGeometrySpec {
  id: BookcaseModelId;
  shelves: ShelfSpec[];
  fairyLightsY: number;
  fairyLightsSpan: number;
}

export const BOOKCASE_SPECS: Record<BookcaseModelId, BookcaseGeometrySpec> = {
  classic: {
    id: 'classic',
    shelves: [
      { y: 1.66, minX: -1.03, maxX: 1.03, z: 0.04 },
      { y: 0.58, minX: -1.03, maxX: 1.03, z: 0.04 },
      { y: -0.5, minX: -1.03, maxX: 1.03, z: 0.04 },
      { y: -1.58, minX: -1.03, maxX: 1.03, z: 0.04 },
    ],
    fairyLightsY: 2.69,
    fairyLightsSpan: 2.12,
  },
  'floating-shelves': {
    id: 'floating-shelves',
    // Wall-mounted! Bottom shelf is at y = -0.82, leaving > 1.0 unit of open wall above the floor (-1.88)
    shelves: [
      { y: 1.96, minX: -0.22, maxX: 1.05, z: -0.14 },
      { y: 1.02, minX: -0.22, maxX: 1.05, z: -0.14 },
      { y: 0.08, minX: -1.08, maxX: 1.05, z: -0.14 },
      { y: -0.84, minX: -1.08, maxX: 1.05, z: -0.14 },
    ],
    fairyLightsY: 2.66,
    fairyLightsSpan: 1.25,
  },
  zigzag: {
    id: 'zigzag',
    // Floor-standing on small feet resting on GROUND_Y (-1.88)
    shelves: [
      { y: 1.56, minX: -1.02, maxX: 1.02, z: 0.02 },
      { y: 0.48, minX: -1.02, maxX: 1.02, z: 0.02 },
      { y: -0.6, minX: -1.02, maxX: 1.02, z: 0.02 },
      { y: -1.66, minX: -1.02, maxX: 1.02, z: 0.02 },
    ],
    fairyLightsY: 2.55,
    fairyLightsSpan: 2.08,
  },
  'led-cabinet': {
    id: 'led-cabinet',
    // Wall-mounted suspended cabinet! Bottom is at y = -1.30, leaving 0.58 clear gap above floor (-1.88)
    shelves: [
      { y: 1.88, minX: -1.0, maxX: 1.0, z: -0.04 },
      { y: 1.02, minX: -1.0, maxX: 1.0, z: -0.04 },
      { y: 0.16, minX: -1.0, maxX: 1.0, z: -0.04 },
      { y: -0.68, minX: -1.0, maxX: 1.0, z: -0.04 },
    ],
    fairyLightsY: 2.66,
    fairyLightsSpan: 2.04,
  },
};

interface BookcaseMeshProps {
  woodTexture: THREE.Texture;
  backPanelColor: string;
  woodRoughness: number;
  isNight: boolean;
}

/** 1. Clásica Nexo — Floor-standing solid wooden bookcase resting directly on the floor */
export function ClassicBookcaseMesh({
  woodTexture,
  backPanelColor,
  woodRoughness,
}: BookcaseMeshProps) {
  const shelfWidth = 2.34;
  const sideHeight = 4.74;
  const centerY = 0.49; // bottom at -1.88 (GROUND_Y), top at +2.86
  const shelfYs = [1.66, 0.58, -0.5, -1.58];

  return (
    <group>
      {/* Back Panel */}
      <mesh position={[0, centerY, -SHELF_DEPTH / 2 + 0.02]} receiveShadow>
        <boxGeometry args={[shelfWidth + 0.16, sideHeight - 0.03, 0.05]} />
        <meshStandardMaterial color={backPanelColor} roughness={0.85} />
      </mesh>

      {/* Left & Right Side Walls resting on floor */}
      <mesh position={[-shelfWidth / 2 - 0.07, centerY, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.14, sideHeight, SHELF_DEPTH + 0.04]} />
        <meshStandardMaterial map={woodTexture} roughness={woodRoughness} />
      </mesh>
      <mesh position={[shelfWidth / 2 + 0.07, centerY, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.14, sideHeight, SHELF_DEPTH + 0.04]} />
        <meshStandardMaterial map={woodTexture} roughness={woodRoughness} />
      </mesh>

      {/* Top Crown Plank */}
      <mesh position={[0, 2.84, 0.03]} castShadow receiveShadow>
        <boxGeometry args={[shelfWidth + 0.34, 0.14, SHELF_DEPTH + 0.14]} />
        <meshStandardMaterial map={woodTexture} roughness={woodRoughness} />
      </mesh>

      {/* Bottom Base Plinth sitting flush on floor (bottom = -1.88) */}
      <mesh position={[0, -1.75, 0.02]} castShadow receiveShadow>
        <boxGeometry args={[shelfWidth + 0.28, 0.26, SHELF_DEPTH + 0.1]} />
        <meshStandardMaterial map={woodTexture} roughness={woodRoughness + 0.04} />
      </mesh>

      {/* 4 Main Shelves */}
      {shelfYs.map((y, idx) => (
        <mesh key={idx} position={[0, y - PLANK_THICKNESS / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[shelfWidth, PLANK_THICKNESS, SHELF_DEPTH]} />
          <meshStandardMaterial map={woodTexture} roughness={woodRoughness} />
        </mesh>
      ))}
    </group>
  );
}

/** 2. Estantes Flotantes — Minimalist staggered wall-mounted L-shelves floating high off the floor */
export function FloatingShelvesMesh({
  woodTexture,
  woodRoughness,
}: BookcaseMeshProps) {
  const depth = 0.54;
  const wallAttachZ = WALL_Z + 0.02;
  const shelfCenterZ = wallAttachZ + depth / 2;
  const lipHeight = 0.24;
  const thickness = 0.042;

  const tiers = [
    { y: 1.96, minX: -0.3, maxX: 1.16 },
    { y: 1.02, minX: -0.3, maxX: 1.16 },
    { y: 0.08, minX: -1.16, maxX: 1.16 },
    { y: -0.84, minX: -1.16, maxX: 1.16 },
  ];

  return (
    <group>
      {tiers.map((tier, idx) => {
        const w = tier.maxX - tier.minX;
        const cx = (tier.minX + tier.maxX) / 2;
        return (
          <group key={idx}>
            {/* Horizontal floating shelf blade */}
            <mesh
              position={[cx, tier.y - thickness / 2, shelfCenterZ]}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[w, thickness, depth]} />
              <meshStandardMaterial map={woodTexture} roughness={woodRoughness} metalness={0.08} />
            </mesh>

            {/* Wall-mount back flange (L-profile anchored to wall) */}
            <mesh
              position={[cx, tier.y + lipHeight / 2 - thickness, wallAttachZ + 0.018]}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[w, lipHeight, 0.036]} />
              <meshStandardMaterial map={woodTexture} roughness={woodRoughness} metalness={0.08} />
            </mesh>

            {/* Right sleek folded end-bookend */}
            <mesh
              position={[tier.maxX - 0.018, tier.y + lipHeight / 2 - thickness, shelfCenterZ]}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[0.036, lipHeight, depth]} />
              <meshStandardMaterial map={woodTexture} roughness={woodRoughness} metalness={0.08} />
            </mesh>

            {/* Left sleek folded end-bookend (on lower wider shelves) */}
            {idx >= 2 && (
              <mesh
                position={[tier.minX + 0.018, tier.y + lipHeight / 2 - thickness, shelfCenterZ]}
                castShadow
                receiveShadow
              >
                <boxGeometry args={[0.036, lipHeight, depth]} />
                <meshStandardMaterial map={woodTexture} roughness={woodRoughness} metalness={0.08} />
              </mesh>
            )}
          </group>
        );
      })}
    </group>
  );
}

/** 3. Moderna Zig-Zag — Asymmetrical floor-standing S-shape bookcase on small feet with open back */
export function ZigZagBookcaseMesh({
  woodTexture,
  woodRoughness,
}: BookcaseMeshProps) {
  const shelfW = 2.34;
  const depth = 0.74;
  const plankT = 0.075;
  const tierH = 1.08;
  // 5 horizontal boards: top cap + 4 book shelves
  const boardYs = [2.64, 1.56, 0.48, -0.6, -1.66];
  const boardOffsets = [-0.06, 0.06, -0.06, 0.06, -0.06];

  return (
    <group>
      {/* 4 Minimalist Floor Feet resting directly on GROUND_Y (-1.88) */}
      {[
        [-1.08, -1.79, 0.24],
        [0.98, -1.79, 0.24],
        [-1.08, -1.79, -0.24],
        [0.98, -1.79, -0.24],
      ].map(([fx, fy, fz], i) => (
        <mesh key={i} position={[fx, fy, fz]} castShadow receiveShadow>
          <boxGeometry args={[0.1, 0.18, 0.1]} />
          <meshStandardMaterial map={woodTexture} roughness={woodRoughness} />
        </mesh>
      ))}

      {/* Central Vertical Spine Panel (signature detail from photo #1, leaving open cubbies on sides!) */}
      <mesh position={[0, 0.49, -depth / 2 + 0.035]} castShadow receiveShadow>
        <boxGeometry args={[0.48, 4.3, 0.05]} />
        <meshStandardMaterial map={woodTexture} roughness={woodRoughness + 0.05} />
      </mesh>

      {/* 5 Staggered Horizontal Planks */}
      {boardYs.map((y, idx) => (
        <mesh
          key={idx}
          position={[boardOffsets[idx], y - plankT / 2, 0]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[shelfW, plankT, depth]} />
          <meshStandardMaterial map={woodTexture} roughness={woodRoughness} />
        </mesh>
      ))}

      {/* Alternating Zig-Zag Outer Side Walls (creating the S-shape silhouette!) */}
      {/* Tier 0 (top): Left outer wall */}
      <mesh position={[-1.19, 1.56 + tierH / 2 - plankT / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.075, tierH, depth]} />
        <meshStandardMaterial map={woodTexture} roughness={woodRoughness} />
      </mesh>
      {/* Tier 1: Right outer wall */}
      <mesh position={[1.19, 0.48 + tierH / 2 - plankT / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.075, tierH, depth]} />
        <meshStandardMaterial map={woodTexture} roughness={woodRoughness} />
      </mesh>
      {/* Tier 2: Left outer wall */}
      <mesh position={[-1.19, -0.6 + tierH / 2 - plankT / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.075, tierH, depth]} />
        <meshStandardMaterial map={woodTexture} roughness={woodRoughness} />
      </mesh>
      {/* Tier 3 (bottom): Right outer wall + left short foot-post */}
      <mesh position={[1.19, -1.66 + tierH / 2 - plankT / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.075, tierH, depth]} />
        <meshStandardMaterial map={woodTexture} roughness={woodRoughness} />
      </mesh>
      <mesh position={[-1.19, -1.66 + tierH / 2 - plankT / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.075, tierH, depth]} />
        <meshStandardMaterial map={woodTexture} roughness={woodRoughness} />
      </mesh>
    </group>
  );
}

/** 4. Mueble LED Suspendido — Sleek wall-mounted floating cabinet with lower double drawers & warm LED strips */
export function LedCabinetMesh({
  woodTexture,
  backPanelColor,
  woodRoughness,
  isNight,
}: BookcaseMeshProps) {
  const innerW = 2.24;
  const sideT = 0.11;
  const depth = 0.72;
  const centerZ = WALL_Z + depth / 2 + 0.02;
  // Cabinet spans y = -1.30 (floating 0.58 above floor!) to y = +2.82
  const cabinetBottom = -1.3;
  const cabinetTop = 2.82;
  const cabinetH = cabinetTop - cabinetBottom;
  const cabinetCenterY = (cabinetBottom + cabinetTop) / 2;

  const shelfYs = [1.88, 1.02, 0.16, -0.68];
  const ledStripYs = [2.73, 1.80, 0.94, 0.08]; // under roof & under each upper shelf
  const ledIntensity = isNight ? 2.6 : 1.7;

  return (
    <group>
      {/* Recessed Back Panel */}
      <mesh position={[0, cabinetCenterY, WALL_Z + 0.04]} receiveShadow>
        <boxGeometry args={[innerW + sideT * 2 - 0.02, cabinetH - 0.02, 0.04]} />
        <meshStandardMaterial color={backPanelColor} roughness={0.78} />
      </mesh>

      {/* Left & Right Sleek Outer Walls (floating cleanly off the floor!) */}
      <mesh position={[-innerW / 2 - sideT / 2, cabinetCenterY, centerZ]} castShadow receiveShadow>
        <boxGeometry args={[sideT, cabinetH, depth]} />
        <meshStandardMaterial map={woodTexture} roughness={woodRoughness} />
      </mesh>
      <mesh position={[innerW / 2 + sideT / 2, cabinetCenterY, centerZ]} castShadow receiveShadow>
        <boxGeometry args={[sideT, cabinetH, depth]} />
        <meshStandardMaterial map={woodTexture} roughness={woodRoughness} />
      </mesh>

      {/* Top Roof Plank */}
      <mesh position={[0, cabinetTop - 0.055, centerZ]} castShadow receiveShadow>
        <boxGeometry args={[innerW + sideT * 2, 0.11, depth]} />
        <meshStandardMaterial map={woodTexture} roughness={woodRoughness} />
      </mesh>

      {/* Bottom Floating Plinth Plank */}
      <mesh position={[0, cabinetBottom + 0.045, centerZ]} castShadow receiveShadow>
        <boxGeometry args={[innerW + sideT * 2, 0.09, depth]} />
        <meshStandardMaterial map={woodTexture} roughness={woodRoughness} />
      </mesh>

      {/* Lower Closed Double-Door Drawer Cabinet (y = -1.26..-0.72) */}
      <mesh position={[-innerW / 4 - 0.008, -0.99, centerZ + 0.02]} castShadow receiveShadow>
        <boxGeometry args={[innerW / 2 - 0.022, 0.52, depth - 0.04]} />
        <meshStandardMaterial map={woodTexture} roughness={woodRoughness + 0.05} />
      </mesh>
      <mesh position={[innerW / 4 + 0.008, -0.99, centerZ + 0.02]} castShadow receiveShadow>
        <boxGeometry args={[innerW / 2 - 0.022, 0.52, depth - 0.04]} />
        <meshStandardMaterial map={woodTexture} roughness={woodRoughness + 0.05} />
      </mesh>
      {/* Subtle dark shadow reveal seam between the two doors */}
      <mesh position={[0, -0.99, centerZ + depth / 2 + 0.002]}>
        <boxGeometry args={[0.016, 0.52, 0.01]} />
        <meshStandardMaterial color="#14110f" roughness={0.95} />
      </mesh>

      {/* 4 Interior Display Shelves */}
      {shelfYs.map((y, idx) => (
        <mesh key={idx} position={[0, y - 0.04, centerZ]} castShadow receiveShadow>
          <boxGeometry args={[innerW, 0.08, depth - 0.02]} />
          <meshStandardMaterial map={woodTexture} roughness={woodRoughness} />
        </mesh>
      ))}

      {/* Warm Recessed LED Light Strips under each tier ceiling (signature look from photo #3!) */}
      {ledStripYs.map((ly, idx) => (
        <mesh key={idx} position={[0, ly, WALL_Z + 0.14]}>
          <boxGeometry args={[innerW - 0.08, 0.022, 0.032]} />
          <meshStandardMaterial
            color="#fff6dd"
            emissive="#ffcf78"
            emissiveIntensity={ledIntensity}
            roughness={0.2}
          />
        </mesh>
      ))}

      {/* Warm interior LED wash light */}
      <pointLight
        position={[0, 1.35, centerZ + 0.22]}
        intensity={isNight ? 1.5 : 0.75}
        color="#ffd794"
        distance={5.2}
        decay={1.8}
      />
      <pointLight
        position={[0, -0.15, centerZ + 0.22]}
        intensity={isNight ? 1.2 : 0.55}
        color="#ffd794"
        distance={4.8}
        decay={1.8}
      />
    </group>
  );
}
