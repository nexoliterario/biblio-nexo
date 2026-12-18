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
    // Wall-mounted suspended cabinet! Bottom at y = -1.42 (0.46 floating gap above floor -1.88)
    // 1.02 spacing between shelves -> ~0.92 clear headroom under every LED strip (tallest books are 0.85)
    shelves: [
      { y: 2.14, minX: -1.0, maxX: 1.0, z: -0.04 },
      { y: 1.12, minX: -1.0, maxX: 1.0, z: -0.04 },
      { y: 0.1, minX: -1.0, maxX: 1.0, z: -0.04 },
      { y: -0.92, minX: -1.0, maxX: 1.0, z: -0.04 },
    ],
    fairyLightsY: 3.1,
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
  isNight,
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
      {/* Minimalist Architectural Wall Sconce / Gallery Lamp above Floating Shelves (turns on ONLY at night!) */}
      <group position={[0.42, 2.94, wallAttachZ]}>
        {/* Wall backplate */}
        <mesh position={[0, 0, 0.015]} castShadow>
          <boxGeometry args={[0.34, 0.09, 0.03]} />
          <meshStandardMaterial color="#1f1d22" metalness={0.55} roughness={0.35} />
        </mesh>
        {/* Horizontal brass-dark arm extending over shelves */}
        <mesh position={[0, 0.01, 0.22]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.014, 0.014, 0.42, 10]} />
          <meshStandardMaterial color="#b89352" metalness={0.78} roughness={0.28} />
        </mesh>
        {/* Sleek linear picture-light hood */}
        <mesh position={[0, -0.01, 0.42]} castShadow>
          <boxGeometry args={[0.92, 0.055, 0.12]} />
          <meshStandardMaterial color="#1f1d22" metalness={0.5} roughness={0.35} />
        </mesh>
        {/* Warm light diffuser strip (off during Day/Sunset, glowing warm golden at Night!) */}
        <mesh position={[0, -0.04, 0.42]}>
          <boxGeometry args={[0.84, 0.018, 0.075]} />
          <meshStandardMaterial
            color={isNight ? '#fff5d6' : '#d8d4c8'}
            emissive={isNight ? '#ffca68' : '#000000'}
            emissiveIntensity={isNight ? 3.2 : 0}
            roughness={0.25}
          />
        </mesh>
        {isNight && (
          <>
            <pointLight
              position={[0, -0.18, 0.46]}
              intensity={2.4}
              color="#ffd280"
              distance={6.0}
              decay={1.5}
            />
            <pointLight
              position={[-0.35, -1.0, 0.55]}
              intensity={0.95}
              color="#ffd694"
              distance={5.2}
              decay={1.7}
            />
          </>
        )}
      </group>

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
  // Cabinet spans y = -1.42 (floating 0.46 above floor!) to y = +3.24 with generous 1.02 shelf spacing
  const cabinetBottom = -1.42;
  const cabinetTop = 3.24;
  const cabinetH = cabinetTop - cabinetBottom;
  const cabinetCenterY = (cabinetBottom + cabinetTop) / 2;

  const shelfYs = [2.14, 1.12, 0.1, -0.92];
  // Roof plank bottom face is at 3.13 -> LED strips sit flush under roof & each upper shelf
  const ledStripYs = [3.115, 2.045, 1.025, 0.005];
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
      <mesh position={[0, cabinetBottom + 0.04, centerZ]} castShadow receiveShadow>
        <boxGeometry args={[innerW + sideT * 2, 0.08, depth]} />
        <meshStandardMaterial map={woodTexture} roughness={woodRoughness} />
      </mesh>

      {/* Lower Closed Double-Door Drawer Cabinet (y = -1.38..-0.96) */}
      <mesh position={[-innerW / 4 - 0.008, -1.17, centerZ + 0.02]} castShadow receiveShadow>
        <boxGeometry args={[innerW / 2 - 0.022, 0.42, depth - 0.04]} />
        <meshStandardMaterial map={woodTexture} roughness={woodRoughness + 0.05} />
      </mesh>
      <mesh position={[innerW / 4 + 0.008, -1.17, centerZ + 0.02]} castShadow receiveShadow>
        <boxGeometry args={[innerW / 2 - 0.022, 0.42, depth - 0.04]} />
        <meshStandardMaterial map={woodTexture} roughness={woodRoughness + 0.05} />
      </mesh>
      {/* Subtle dark shadow reveal seam between the two doors */}
      <mesh position={[0, -1.17, centerZ + depth / 2 + 0.002]}>
        <boxGeometry args={[0.016, 0.42, 0.01]} />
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

      {/* Warm interior LED wash lights covering all 4 shelves including the 1st top shelf */}
      <pointLight
        position={[0, 2.75, centerZ + 0.18]}
        intensity={isNight ? 1.35 : 0.7}
        color="#ffd794"
        distance={4.2}
        decay={1.8}
      />
      <pointLight
        position={[0, 1.5, centerZ + 0.22]}
        intensity={isNight ? 1.45 : 0.72}
        color="#ffd794"
        distance={5.0}
        decay={1.8}
      />
      <pointLight
        position={[0, -0.35, centerZ + 0.22]}
        intensity={isNight ? 1.2 : 0.55}
        color="#ffd794"
        distance={4.8}
        decay={1.8}
      />
    </group>
  );
}
