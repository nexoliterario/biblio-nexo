import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

function createOakPlaqueTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 440;
  const ctx = canvas.getContext('2d')!;

  // Warm natural light oak wood
  const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
  bg.addColorStop(0, '#e3c8a5');
  bg.addColorStop(0.5, '#d7b78e');
  bg.addColorStop(1, '#cba67b');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Fine horizontal oak wood grain
  for (let i = 0; i < 90; i++) {
    const y = (i / 90) * canvas.height;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(110, 72, 38, 0.14)' : 'rgba(255, 240, 215, 0.11)';
    ctx.lineWidth = 1 + (i % 3);
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= canvas.width; x += 48) {
      ctx.lineTo(x, y + Math.sin(x * 0.016 + i * 0.5) * 2.2);
    }
    ctx.stroke();
  }

  // Thin dark laser-engraved inner outline
  ctx.strokeStyle = 'rgba(72, 42, 22, 0.34)';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, canvas.width - 36, canvas.height - 36);

  // Crescent moon & sparkles engraved cleanly (matching reference photo)
  ctx.save();
  ctx.fillStyle = '#472815';
  ctx.beginPath();
  ctx.arc(118, 122, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d7b890';
  ctx.beginPath();
  ctx.arc(125, 117, 13.5, 0, Math.PI * 2);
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
  drawSparkle(150, 126, 7);
  drawSparkle(510, 62, 8);
  drawSparkle(538, 86, 5.5);
  ctx.restore();

  // Engraved Spanish heading: "Libros leídos / este año"
  ctx.fillStyle = '#3b2010';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'italic 700 50px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('Libros leídos', canvas.width / 2, 70);
  ctx.font = 'italic 700 46px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('este año', canvas.width / 2 + 16, 122);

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

function createWoodenStepperButtonTexture(symbol: '+' | '−', hovered: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  // Natural carved dark-walnut wood button blending organically with the plaque
  const bg = ctx.createLinearGradient(0, 0, 0, 128);
  bg.addColorStop(0, hovered ? '#6d4126' : '#58341e');
  bg.addColorStop(1, hovered ? '#532f1a' : '#442614');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 128, 128);

  // Subtle wood grain lines
  for (let i = 0; i < 18; i++) {
    const x = (i / 18) * 128;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(20, 10, 4, 0.14)' : 'rgba(255, 225, 190, 0.06)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + Math.sin(i) * 2, 128);
    ctx.stroke();
  }

  // Soft recessed engraved bevel
  ctx.strokeStyle = hovered ? 'rgba(245, 208, 0, 0.85)' : 'rgba(246, 238, 220, 0.28)';
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 112, 112);

  // Warm cream serif-like engraved +/- glyph
  ctx.fillStyle = hovered ? '#fff9e6' : '#f2e6cf';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '600 76px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(symbol, 64, 66);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createNameBannerTexture(label: string, hideText: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 560;
  canvas.height = 112;
  const ctx = canvas.getContext('2d')!;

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

    let fontSize = 44;
    ctx.font = `italic 600 ${fontSize}px "Cormorant Garamond", Georgia, serif`;
    while (ctx.measureText(safeText).width > 500 && fontSize > 22) {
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

function DigitHangingTile({
  digit,
  x,
  onClick,
}: {
  digit: string;
  x: number;
  onClick?: () => void;
}) {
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
      <group ref={tileRef}>
        <mesh
          position={[0, -0.105, 0.006]}
          castShadow
          receiveShadow
          onClick={(e) => {
            if (!onClick) return;
            e.stopPropagation();
            onClick();
          }}
        >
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

/** Physical 3D wooden - / + button carved directly into the plaque (only interactive when focused) */
function CarvedWoodenStepperButton({
  symbol,
  position,
  disabled,
  onPress,
}: {
  symbol: '+' | '−';
  position: [number, number, number];
  disabled: boolean;
  onPress: () => void;
}) {
  const [hovered, setHovered] = useState(false);
  const [pressed, setPressed] = useState(false);
  const texture = useMemo(
    () => createWoodenStepperButtonTexture(symbol, hovered && !disabled),
    [symbol, hovered, disabled]
  );

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  return (
    <mesh
      position={[position[0], position[1], position[2] - (pressed ? 0.006 : 0)]}
      castShadow
      receiveShadow
      onClick={(e) => {
        e.stopPropagation();
        if (disabled) return;
        setPressed(true);
        onPress();
        setTimeout(() => setPressed(false), 120);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        if (!disabled) {
          setHovered(true);
          document.body.style.cursor = 'pointer';
        }
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      <boxGeometry args={[0.072, 0.072, 0.018]} />
      <meshStandardMaterial attach="material-0" color="#3e2212" roughness={0.7} />
      <meshStandardMaterial attach="material-1" color="#3e2212" roughness={0.7} />
      <meshStandardMaterial attach="material-2" color="#3e2212" roughness={0.7} />
      <meshStandardMaterial attach="material-3" color="#3e2212" roughness={0.7} />
      <meshStandardMaterial
        key={texture.uuid}
        attach="material-4"
        map={texture}
        roughness={0.58}
        transparent={disabled}
        opacity={disabled ? 0.45 : 1}
      />
      <meshStandardMaterial attach="material-5" color="#3e2212" roughness={0.75} />
    </mesh>
  );
}

/**
 * Crisp laser-cut dark-wood Victorian lantern silhouette extruded from a real 2D vector shape
 * with true cutout window panes (faithful to the BookTok wooden plaque reference photo!).
 */
function LaserCutLanternSilhouette({ x }: { x: number }) {
  const geometry = useMemo(() => {
    const outer = new THREE.Shape();
    // Draw clean symmetrical classic street-lantern silhouette in local coords
    outer.moveTo(0.0, -0.14); // bracket attach lower
    outer.lineTo(0.015, -0.14);
    outer.quadraticCurveTo(0.055, -0.115, 0.085, -0.075);
    // Base pedestal
    outer.lineTo(0.115, -0.075);
    outer.lineTo(0.105, -0.052);
    // Flared lantern body (right side going up)
    outer.lineTo(0.135, 0.075);
    // Eave lip
    outer.lineTo(0.155, 0.082);
    outer.lineTo(0.155, 0.095);
    // Domed pyramidal roof
    outer.quadraticCurveTo(0.115, 0.125, 0.092, 0.165);
    // Finial tip
    outer.quadraticCurveTo(0.08, 0.195, 0.068, 0.165);
    // Left roof
    outer.quadraticCurveTo(0.045, 0.125, 0.005, 0.095);
    outer.lineTo(0.005, 0.082);
    outer.lineTo(0.025, 0.075);
    // Left body going down
    outer.lineTo(0.055, -0.052);
    outer.lineTo(0.045, -0.075);
    outer.lineTo(0.055, -0.075);
    outer.quadraticCurveTo(0.032, -0.098, 0.0, -0.112);
    outer.closePath();

    // Two crisp laser-cut window holes inside the lantern body
    const leftPane = new THREE.Path();
    leftPane.moveTo(0.062, -0.038);
    leftPane.lineTo(0.074, -0.038);
    leftPane.lineTo(0.074, 0.066);
    leftPane.lineTo(0.042, 0.066);
    leftPane.closePath();
    outer.holes.push(leftPane);

    const rightPane = new THREE.Path();
    rightPane.moveTo(0.086, -0.038);
    rightPane.lineTo(0.098, -0.038);
    rightPane.lineTo(0.118, 0.066);
    rightPane.lineTo(0.086, 0.066);
    rightPane.closePath();
    outer.holes.push(rightPane);

    return new THREE.ExtrudeGeometry(outer, {
      depth: 0.016,
      bevelEnabled: true,
      bevelThickness: 0.002,
      bevelSize: 0.002,
      bevelSegments: 2,
    });
  }, []);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  return (
    <mesh position={[x, 0.01, -0.006]} geometry={geometry} castShadow receiveShadow>
      <meshStandardMaterial color="#4a2b18" roughness={0.68} />
    </mesh>
  );
}

interface ReadingCounterSignProps {
  position: [number, number, number];
  count: number;
  label: string;
  isFocused: boolean;
  canEdit: boolean;
  hideBannerText?: boolean;
  onSelect: () => void;
  onIncrement: () => void;
  onDecrement: () => void;
  onClickNumber: () => void;
}

export function ReadingCounterSign({
  position,
  count,
  label,
  isFocused,
  canEdit,
  hideBannerText = false,
  onSelect,
  onIncrement,
  onDecrement,
  onClickNumber,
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
  const plaqueW = 0.78;
  const plaqueH = 0.54;

  return (
    <group
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        if (!isFocused) onSelect();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        if (!isFocused) document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      <group scale={hovered && !isFocused ? 1.03 : 1}>
        {/* Two top laser-cut wooden hanging tabs + vertical metal hanging rings */}
        {[-0.24, 0.24].map((hx, idx) => (
          <group key={idx} position={[hx, plaqueH / 2 + 0.04, 0]}>
            <mesh position={[0, -0.005, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.036, 0.036, 0.018, 16]} />
              <meshStandardMaterial color="#d4b389" roughness={0.68} />
            </mesh>
            <mesh position={[0, 0.042, 0]}>
              <torusGeometry args={[0.022, 0.0045, 8, 16]} />
              <meshStandardMaterial color={metalColor} metalness={0.75} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.095, 0]}>
              <cylinderGeometry args={[0.004, 0.004, 0.075, 8]} />
              <meshStandardMaterial color={metalColor} metalness={0.75} roughness={0.3} />
            </mesh>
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

        {/* Built-in 3D Carved Wooden - and + Buttons directly inside the plaque (visible & clickable when focused!) */}
        {isFocused && canEdit && (
          <>
            <CarvedWoodenStepperButton
              symbol="−"
              position={[-0.315, -0.09, 0.028]}
              disabled={clamped <= 0}
              onPress={onDecrement}
            />
            <CarvedWoodenStepperButton
              symbol="+"
              position={[0.315, -0.09, 0.028]}
              disabled={clamped >= 999}
              onPress={onIncrement}
            />
          </>
        )}

        {/* 3 Hanging Walnut Digit Tiles — tapping them in focus mode opens direct numeric input! */}
        <DigitHangingTile
          digit={digits[0]}
          x={-0.175}
          onClick={isFocused && canEdit ? onClickNumber : undefined}
        />
        <DigitHangingTile
          digit={digits[1]}
          x={0}
          onClick={isFocused && canEdit ? onClickNumber : undefined}
        />
        <DigitHangingTile
          digit={digits[2]}
          x={0.175}
          onClick={isFocused && canEdit ? onClickNumber : undefined}
        />

        {/* Lower Attached Dark Walnut Name Plaque */}
        <mesh position={[0, -plaqueH / 2 - 0.068, 0.008]} castShadow receiveShadow>
          <boxGeometry args={[0.62, 0.112, 0.022]} />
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

        {/* Crisp Extruded Laser-Cut Lantern Silhouette on right edge */}
        <LaserCutLanternSilhouette x={plaqueW / 2 + 0.015} />
      </group>
    </group>
  );
}
