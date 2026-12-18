import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

function createOakPlaqueTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 420;
  const ctx = canvas.getContext('2d')!;

  // Warm natural light oak wood (matching the laser-cut reference plaque)
  const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
  bg.addColorStop(0, '#e2c7a4');
  bg.addColorStop(0.5, '#d6b68d');
  bg.addColorStop(1, '#caa57a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle horizontal oak wood grain
  for (let i = 0; i < 85; i++) {
    const y = (i / 85) * canvas.height;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(110, 72, 38, 0.14)' : 'rgba(255, 240, 215, 0.11)';
    ctx.lineWidth = 1 + (i % 3);
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= canvas.width; x += 48) {
      ctx.lineTo(x, y + Math.sin(x * 0.018 + i * 0.5) * 2.2);
    }
    ctx.stroke();
  }

  // Thin dark laser-engraved inner outline
  ctx.strokeStyle = 'rgba(72, 42, 22, 0.32)';
  ctx.lineWidth = 3.5;
  ctx.strokeRect(16, 16, canvas.width - 32, canvas.height - 32);

  // Engraved crescent moon & tiny sparkles (matching the reference photo)
  ctx.save();
  ctx.fillStyle = '#472815';
  ctx.beginPath();
  ctx.arc(82, 118, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d7b890';
  ctx.beginPath();
  ctx.arc(89, 113, 13.5, 0, Math.PI * 2);
  ctx.fill();

  const drawSparkle = (sx: number, sy: number, r: number) => {
    ctx.fillStyle = '#472815';
    ctx.beginPath();
    ctx.moveTo(sx, sy - r);
    ctx.quadraticCurveTo(sx, sy, sx + r, sy);
    ctx.quadraticCurveTo(sx, sy, sx, sy + r);
    ctx.quadraticCurveTo(sx, sy, sx - r, sy);
    ctx.quadraticCurveTo(sx, sy, sx, sy - r);
    ctx.fill();
  };
  drawSparkle(114, 122, 7);
  drawSparkle(420, 62, 8);
  drawSparkle(448, 86, 5.5);
  ctx.restore();

  // Engraved Spanish heading: "Libros leídos / este año"
  ctx.fillStyle = '#3b2010';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'italic 700 46px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('Libros leídos', canvas.width / 2 - 4, 68);
  ctx.font = 'italic 700 44px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('este año', canvas.width / 2 + 18, 118);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createDigitTileTexture(digit: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 240;
  const ctx = canvas.getContext('2d')!;

  // Rich walnut dark wood tile
  const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
  bg.addColorStop(0, '#623a22');
  bg.addColorStop(0.5, '#522f1a');
  bg.addColorStop(1, '#432514');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let i = 0; i < 36; i++) {
    const x = (i / 36) * canvas.width;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(20, 10, 4, 0.14)' : 'rgba(255, 220, 180, 0.05)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + Math.sin(i) * 3, canvas.height);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(28, 14, 7, 0.55)';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);

  // Small metal-ring hole at top center
  ctx.fillStyle = '#22130a';
  ctx.beginPath();
  ctx.arc(canvas.width / 2, 24, 9, 0, Math.PI * 2);
  ctx.fill();

  // Crisp cream serif numeral
  ctx.fillStyle = '#f6eedc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 132px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(digit, canvas.width / 2, 134);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createNameBannerTexture(label: string, hideText: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 112;
  const ctx = canvas.getContext('2d')!;

  // Dark walnut lower plaque
  const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
  bg.addColorStop(0, '#5a341e');
  bg.addColorStop(1, '#3f2313');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = 'rgba(244, 228, 198, 0.28)';
  ctx.lineWidth = 3;
  ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);

  if (!hideText) {
    const safeText = (label || 'Mi Biblioteca').trim();
    ctx.fillStyle = '#f5ebd6';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    let fontSize = 42;
    ctx.font = `italic 600 ${fontSize}px "Cormorant Garamond", Georgia, serif`;
    while (ctx.measureText(safeText).width > 450 && fontSize > 22) {
      fontSize -= 2;
      ctx.font = `italic 600 ${fontSize}px "Cormorant Garamond", Georgia, serif`;
    }
    ctx.fillText(safeText, canvas.width / 2, canvas.height / 2 + 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function DigitHangingTile({ digit, x }: { digit: string; x: number }) {
  const tileRef = useRef<THREE.Group>(null);
  const prevDigitRef = useRef(digit);
  const swingVelocityRef = useRef(0);
  const swingAngleRef = useRef(0);

  const texture = useMemo(() => createDigitTileTexture(digit), [digit]);

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  useEffect(() => {
    if (prevDigitRef.current !== digit) {
      prevDigitRef.current = digit;
      swingVelocityRef.current = 4.2;
    }
  }, [digit]);

  useFrame((_, delta) => {
    if (!tileRef.current) return;
    if (Math.abs(swingVelocityRef.current) > 0.005 || Math.abs(swingAngleRef.current) > 0.002) {
      const dt = Math.min(0.05, delta);
      const spring = -28 * swingAngleRef.current;
      const damping = -6.5 * swingVelocityRef.current;
      swingVelocityRef.current += (spring + damping) * dt;
      swingAngleRef.current += swingVelocityRef.current * dt;
      tileRef.current.rotation.x = swingAngleRef.current;
    } else {
      tileRef.current.rotation.x = 0;
    }
  });

  return (
    <group position={[x, 0.015, 0.028]}>
      {/* Small metal hook peg */}
      <mesh position={[0, 0.012, 0.004]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.0055, 0.0055, 0.028, 8]} />
        <meshStandardMaterial color="#2a221d" metalness={0.7} roughness={0.35} />
      </mesh>
      {/* Hanging wooden digit tile */}
      <group ref={tileRef}>
        <mesh position={[0, -0.105, 0.006]} castShadow receiveShadow>
          <boxGeometry args={[0.145, 0.215, 0.016]} />
          <meshStandardMaterial attach="material-0" color="#472816" roughness={0.7} />
          <meshStandardMaterial attach="material-1" color="#472816" roughness={0.7} />
          <meshStandardMaterial attach="material-2" color="#472816" roughness={0.7} />
          <meshStandardMaterial attach="material-3" color="#472816" roughness={0.7} />
          <meshStandardMaterial
            key={texture.uuid}
            attach="material-4"
            map={texture}
            roughness={0.62}
          />
          <meshStandardMaterial attach="material-5" color="#472816" roughness={0.75} />
        </mesh>
      </group>
    </group>
  );
}

/** Flat laser-cut dark-wood decorative side filigree silhouette (faithful to the reference photo — not a literal 3D lamp) */
function LaserCutWoodSideMotif({ x }: { x: number }) {
  const darkWood = '#4a2b18';
  const warmBacking = '#d8bc97';
  const depth = 0.014;

  return (
    <group position={[x, 0.02, 0.004]}>
      {/* Flat wooden silhouette frame (stylized laser-cut ornament profile from reference) */}
      {/* Top pointed cap */}
      <mesh position={[0.055, 0.145, 0]} castShadow>
        <boxGeometry args={[0.045, 0.022, depth]} />
        <meshStandardMaterial color={darkWood} roughness={0.7} />
      </mesh>
      <mesh position={[0.055, 0.118, 0]} castShadow>
        <boxGeometry args={[0.09, 0.024, depth]} />
        <meshStandardMaterial color={darkWood} roughness={0.7} />
      </mesh>
      {/* Flat light-wood inner cutout backing */}
      <mesh position={[0.055, 0.04, -0.003]}>
        <boxGeometry args={[0.082, 0.135, 0.008]} />
        <meshStandardMaterial color={warmBacking} roughness={0.72} />
      </mesh>
      {/* Left, center, right vertical laser-cut slats */}
      <mesh position={[0.012, 0.04, 0]} castShadow>
        <boxGeometry args={[0.016, 0.145, depth]} />
        <meshStandardMaterial color={darkWood} roughness={0.7} />
      </mesh>
      <mesh position={[0.055, 0.04, 0]} castShadow>
        <boxGeometry args={[0.014, 0.145, depth]} />
        <meshStandardMaterial color={darkWood} roughness={0.7} />
      </mesh>
      <mesh position={[0.098, 0.04, 0]} castShadow>
        <boxGeometry args={[0.016, 0.145, depth]} />
        <meshStandardMaterial color={darkWood} roughness={0.7} />
      </mesh>
      {/* Lower base bar & scroll bracket */}
      <mesh position={[0.055, -0.04, 0]} castShadow>
        <boxGeometry args={[0.095, 0.022, depth]} />
        <meshStandardMaterial color={darkWood} roughness={0.7} />
      </mesh>
      <mesh position={[0.035, -0.082, 0]} rotation={[0, 0, 0.35]} castShadow>
        <boxGeometry args={[0.068, 0.018, depth]} />
        <meshStandardMaterial color={darkWood} roughness={0.7} />
      </mesh>
    </group>
  );
}

interface ReadingCounterSignProps {
  position: [number, number, number];
  count: number;
  label: string;
  isFocused: boolean;
  hideBannerText?: boolean;
  onSelect: () => void;
}

export function ReadingCounterSign({
  position,
  count,
  label,
  isFocused,
  hideBannerText = false,
  onSelect,
}: ReadingCounterSignProps) {
  const [hovered, setHovered] = useState(false);

  const clamped = Math.max(0, Math.min(999, Math.floor(count || 0)));
  const digits = String(clamped).padStart(3, '0').split('');

  const plaqueTexture = useMemo(() => createOakPlaqueTexture(), []);
  const bannerTexture = useMemo(
    () => createNameBannerTexture(label, hideBannerText),
    [label, hideBannerText]
  );

  useEffect(() => {
    return () => {
      plaqueTexture.dispose();
    };
  }, [plaqueTexture]);

  useEffect(() => {
    return () => {
      bannerTexture.dispose();
    };
  }, [bannerTexture]);

  const frameColor = '#4a2b18';
  const metalColor = '#5e5b59';
  const plaqueW = 0.66;
  const plaqueH = 0.54;

  return (
    <group
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Subtle hover lift */}
      <group scale={hovered && !isFocused ? 1.03 : 1}>
        {/* Two top laser-cut wooden hanging tabs + vertical silver-metal hanging rings (exact reference style!) */}
        {[-0.2, 0.2].map((hx, idx) => (
          <group key={idx} position={[hx, plaqueH / 2 + 0.04, 0]}>
            {/* Rounded wooden ear tab */}
            <mesh position={[0, -0.005, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.036, 0.036, 0.018, 16]} />
              <meshStandardMaterial color="#d4b389" roughness={0.68} />
            </mesh>
            {/* Thin metal jump ring */}
            <mesh position={[0, 0.042, 0]}>
              <torusGeometry args={[0.022, 0.0045, 8, 16]} />
              <meshStandardMaterial color={metalColor} metalness={0.75} roughness={0.3} />
            </mesh>
            {/* Vertical hook wire up to wall pin */}
            <mesh position={[0, 0.095, 0]}>
              <cylinderGeometry args={[0.004, 0.004, 0.075, 8]} />
              <meshStandardMaterial color={metalColor} metalness={0.75} roughness={0.3} />
            </mesh>
            {/* Small wall pin */}
            <mesh position={[0, 0.135, -0.014]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.011, 0.011, 0.028, 10]} />
              <meshStandardMaterial color="#2a2625" metalness={0.6} roughness={0.4} />
            </mesh>
          </group>
        ))}

        {/* Dark Walnut Layered Outer Frame Backing */}
        <mesh position={[0, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[plaqueW + 0.052, plaqueH + 0.052, 0.022]} />
          <meshStandardMaterial color={frameColor} roughness={0.68} />
        </mesh>

        {/* Light Oak Engraved Main Plaque */}
        <mesh position={[0, 0, 0.014]} castShadow receiveShadow>
          <boxGeometry args={[plaqueW, plaqueH, 0.014]} />
          <meshStandardMaterial attach="material-0" color="#c8a378" roughness={0.68} />
          <meshStandardMaterial attach="material-1" color="#c8a378" roughness={0.68} />
          <meshStandardMaterial attach="material-2" color="#c8a378" roughness={0.68} />
          <meshStandardMaterial attach="material-3" color="#c8a378" roughness={0.68} />
          <meshStandardMaterial
            key={plaqueTexture.uuid}
            attach="material-4"
            map={plaqueTexture}
            roughness={0.66}
          />
          <meshStandardMaterial attach="material-5" color={frameColor} roughness={0.75} />
        </mesh>

        {/* 3 Hanging Walnut Digit Tiles (0 2 4) */}
        <DigitHangingTile digit={digits[0]} x={-0.175} />
        <DigitHangingTile digit={digits[1]} x={0} />
        <DigitHangingTile digit={digits[2]} x={0.175} />

        {/* Lower Attached Dark Walnut Name Plaque (matching reference silhouette!) */}
        <mesh position={[0, -plaqueH / 2 - 0.068, 0.008]} castShadow receiveShadow>
          <boxGeometry args={[0.56, 0.112, 0.022]} />
          <meshStandardMaterial attach="material-0" color={frameColor} roughness={0.68} />
          <meshStandardMaterial attach="material-1" color={frameColor} roughness={0.68} />
          <meshStandardMaterial attach="material-2" color={frameColor} roughness={0.68} />
          <meshStandardMaterial attach="material-3" color={frameColor} roughness={0.68} />
          <meshStandardMaterial
            key={bannerTexture.uuid}
            attach="material-4"
            map={bannerTexture}
            roughness={0.6}
          />
          <meshStandardMaterial attach="material-5" color={frameColor} roughness={0.75} />
        </mesh>

        {/* Flat laser-cut dark-wood ornamental silhouette on the right edge (no literal lamp) */}
        <LaserCutWoodSideMotif x={plaqueW / 2 + 0.022} />
      </group>
    </group>
  );
}
