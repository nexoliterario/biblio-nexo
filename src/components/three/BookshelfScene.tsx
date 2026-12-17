import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { OrbitControls as ThreeOrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { useLibraryStore } from '../../store/useLibraryStore';
import { SHELF_THEMES } from '../../types/book';
import { createWoodTexture } from '../../utils/bookTextures';
import { useIsPortrait } from '../../hooks/useIsPortrait';
import { Book3D, getBookDimensions } from './Book3D';
import {
  AmethystCrystal,
  ArgentineMate,
  CeramicMug,
  CozyCandle,
  FairyLights,
  GoldenHourglass,
  GoldenQuillTrophy,
  MoonLamp,
  PottedPlant,
  ReadingCat,
} from './DecorProps';
import { DECOR_CATALOG } from '../../utils/achievements';
import type { MovableDecorId } from '../../types/book';

const SHELF_DEPTH = 0.85;
const PLANK_THICKNESS = 0.085;

interface BookcaseLayout {
  shelfYs: number[];
  shelfWidth: number;
  sideHeight: number;
  centerY: number;
  crownY: number;
  plinthY: number;
  groundY: number;
  cameraPos: [number, number, number];
  targetY: number;
}

const DESKTOP_LAYOUT: BookcaseLayout = {
  shelfYs: [1.05, -0.05, -1.15],
  shelfWidth: 4.4,
  sideHeight: 3.68,
  centerY: 0.35,
  crownY: 2.18,
  plinthY: -1.31,
  groundY: -1.44,
  cameraPos: [0, 0.38, 5.85],
  targetY: 0.38,
};

// Tall SlowRead-style portrait bookcase (4 vertical shelves, taller than wide!)
const MOBILE_PORTRAIT_LAYOUT: BookcaseLayout = {
  shelfYs: [1.66, 0.58, -0.5, -1.58],
  shelfWidth: 2.34,
  sideHeight: 4.74,
  centerY: 0.44,
  crownY: 2.8,
  plinthY: -1.75,
  groundY: -1.88,
  cameraPos: [0, 0.48, 7.15],
  targetY: 0.48,
};

function CameraOrbitControls({ layout, isPortrait }: { layout: BookcaseLayout; isPortrait: boolean }) {
  const { camera, gl } = useThree();
  const controlsRef = useRef<ThreeOrbitControls | null>(null);

  useEffect(() => {
    camera.position.set(...layout.cameraPos);
    camera.updateProjectionMatrix();

    const controls = new ThreeOrbitControls(camera, gl.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = isPortrait;
    controls.minDistance = isPortrait ? 3.8 : 2.8;
    controls.maxDistance = isPortrait ? 9.2 : 7.4;
    controls.minAzimuthAngle = -Math.PI / 5;
    controls.maxAzimuthAngle = Math.PI / 5;
    controls.minPolarAngle = Math.PI / 3.4;
    controls.maxPolarAngle = Math.PI / 1.8;
    controls.target.set(0, layout.targetY, 0);
    controls.update();
    controlsRef.current = controls;

    return () => {
      controls.dispose();
      controlsRef.current = null;
    };
  }, [camera, gl, layout, isPortrait]);

  useFrame(() => {
    controlsRef.current?.update();
  });

  return null;
}

function BookshelfStructure({ layout, isPortrait }: { layout: BookcaseLayout; isPortrait: boolean }) {
  const viewingProfile = useLibraryStore((s) => s.viewingProfile);
  const myThemeId = useLibraryStore((s) => s.themeId);
  const myDecor = useLibraryStore((s) => s.decor);
  const themeId = viewingProfile ? viewingProfile.themeId : myThemeId;
  const decor = viewingProfile ? viewingProfile.decor : myDecor;
  const theme = SHELF_THEMES[themeId];

  const woodTexture = useMemo(
    () => createWoodTexture(theme.woodPrimary, theme.woodSecondary),
    [theme.woodPrimary, theme.woodSecondary]
  );

  useEffect(() => {
    return () => {
      woodTexture.dispose();
    };
  }, [woodTexture]);

  const usableHalfX = layout.shelfWidth / 2 - (isPortrait ? 0.22 : 0.34);

  const getDecorPos = (id: MovableDecorId, zOffset = 0.1): [number, number, number] => {
    const placement = decor.placements?.[id] || DECOR_CATALOG[id].defaultPlacement;
    const clampedShelf = Math.max(0, Math.min(layout.shelfYs.length - 1, placement.shelfIndex));
    const x = Math.max(-1, Math.min(1, placement.posX)) * usableHalfX;
    return [x, layout.shelfYs[clampedShelf], zOffset];
  };

  return (
    <group>
      {/* Back Panel */}
      <mesh position={[0, layout.centerY, -SHELF_DEPTH / 2 + 0.02]} receiveShadow>
        <boxGeometry args={[layout.shelfWidth + 0.16, layout.sideHeight - 0.03, 0.05]} />
        <meshStandardMaterial color={theme.backPanel} roughness={0.85} />
      </mesh>

      {/* Left & Right Side Walls */}
      <mesh
        position={[-layout.shelfWidth / 2 - 0.07, layout.centerY, 0]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[0.14, layout.sideHeight, SHELF_DEPTH + 0.04]} />
        <meshStandardMaterial map={woodTexture} roughness={0.62} />
      </mesh>
      <mesh
        position={[layout.shelfWidth / 2 + 0.07, layout.centerY, 0]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[0.14, layout.sideHeight, SHELF_DEPTH + 0.04]} />
        <meshStandardMaterial map={woodTexture} roughness={0.62} />
      </mesh>

      {/* Top Crown Plank */}
      <mesh position={[0, layout.crownY, 0.03]} castShadow receiveShadow>
        <boxGeometry args={[layout.shelfWidth + 0.36, 0.14, SHELF_DEPTH + 0.14]} />
        <meshStandardMaterial map={woodTexture} roughness={0.58} />
      </mesh>

      {/* Bottom Base Plinth */}
      <mesh position={[0, layout.plinthY, 0.02]} castShadow receiveShadow>
        <boxGeometry args={[layout.shelfWidth + 0.28, 0.24, SHELF_DEPTH + 0.1]} />
        <meshStandardMaterial map={woodTexture} roughness={0.65} />
      </mesh>

      {/* Main Shelves */}
      {layout.shelfYs.map((y, idx) => (
        <mesh key={idx} position={[0, y - PLANK_THICKNESS / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[layout.shelfWidth, PLANK_THICKNESS, SHELF_DEPTH]} />
          <meshStandardMaterial map={woodTexture} roughness={0.6} />
        </mesh>
      ))}

      {/* Cozy & Unlockable Movable 3D Decor Items */}
      {decor.candle && <CozyCandle position={getDecorPos('candle', 0.12)} />}
      {decor.plant && <PottedPlant position={getDecorPos('plant', 0.08)} />}
      {decor.mug && <CeramicMug position={getDecorPos('mug', 0.14)} />}
      {decor.mate && <ArgentineMate position={getDecorPos('mate', 0.14)} />}
      {decor.crystal && <AmethystCrystal position={getDecorPos('crystal', 0.12)} />}
      {decor.hourglass && <GoldenHourglass position={getDecorPos('hourglass', 0.12)} />}
      {decor.moonLamp && <MoonLamp position={getDecorPos('moonLamp', 0.1)} />}
      {decor.cat && <ReadingCat position={getDecorPos('cat', 0.12)} />}
      {decor.quill && <GoldenQuillTrophy position={getDecorPos('quill', 0.12)} />}
      {decor.fairyLights && (
        <FairyLights y={layout.crownY - 0.11} spanWidth={layout.shelfWidth - 0.22} />
      )}
    </group>
  );
}

const DECOR_HALF_WIDTH: Record<MovableDecorId, number> = {
  candle: 0.14,
  plant: 0.16,
  mug: 0.14,
  mate: 0.14,
  crystal: 0.15,
  hourglass: 0.13,
  moonLamp: 0.16,
  cat: 0.14,
  quill: 0.15,
};

function BooksLayer({ layout, isPortrait }: { layout: BookcaseLayout; isPortrait: boolean }) {
  const viewingProfile = useLibraryStore((s) => s.viewingProfile);
  const viewingBooks = useLibraryStore((s) => s.viewingBooks);
  const myBooks = useLibraryStore((s) => s.books);
  const myDecor = useLibraryStore((s) => s.decor);
  const books = viewingProfile ? viewingBooks : myBooks;
  const decor = viewingProfile ? viewingProfile.decor : myDecor;
  const selectedBookId = useLibraryStore((s) => s.selectedBookId);
  const selectBook = useLibraryStore((s) => s.selectBook);

  const placements = useMemo(() => {
    const result: Array<{
      book: (typeof books)[number];
      position: [number, number, number];
      rotation: [number, number, number];
    }> = [];

    const shelfCount = layout.shelfYs.length;
    const startX = -layout.shelfWidth / 2 + (isPortrait ? 0.14 : 0.22);
    const maxRightX = layout.shelfWidth / 2 - (isPortrait ? 0.14 : 0.2);
    const usableHalfX = layout.shelfWidth / 2 - (isPortrait ? 0.22 : 0.34);

    // Collect occupied X intervals [left, right] of active 3D decorations per shelf
    const decorObstacles: Array<Array<{ left: number; right: number }>> = Array.from(
      { length: shelfCount },
      () => []
    );

    const activeDecorIds: MovableDecorId[] = [
      'candle',
      'plant',
      'mug',
      'mate',
      'crystal',
      'hourglass',
      'moonLamp',
      'cat',
      'quill',
    ];

    for (const id of activeDecorIds) {
      if (!decor[id]) continue;
      const pl = decor.placements?.[id] || DECOR_CATALOG[id].defaultPlacement;
      const sIdx = Math.max(0, Math.min(shelfCount - 1, pl.shelfIndex));
      const cx = Math.max(-1, Math.min(1, pl.posX)) * usableHalfX;
      const half = DECOR_HALF_WIDTH[id] + 0.03;
      decorObstacles[sIdx].push({ left: cx - half, right: cx + half });
    }
    decorObstacles.forEach((list) => list.sort((a, b) => a.left - b.left));

    // Advance cursorX past any decoration obstacle that overlaps [x, x + neededW]
    const findClearX = (shelfIdx: number, fromX: number, neededW: number): number => {
      let x = fromX;
      const obstacles = decorObstacles[shelfIdx];
      let moved = true;
      while (moved) {
        moved = false;
        for (const obs of obstacles) {
          if (x < obs.right && x + neededW > obs.left) {
            x = obs.right + 0.035;
            moved = true;
          }
        }
      }
      return x;
    };

    // Group books by shelfIndex (clamping to available shelves)
    const buckets: Array<Array<(typeof books)[number]>> = Array.from(
      { length: shelfCount },
      () => []
    );

    const sortedAll = [...books].sort((a, b) =>
      a.shelfIndex !== b.shelfIndex ? a.shelfIndex - b.shelfIndex : a.order - b.order
    );

    for (const b of sortedAll) {
      const idx = Math.max(0, Math.min(shelfCount - 1, b.shelfIndex));
      buckets[idx].push(b);
    }

    const cursors = Array.from({ length: shelfCount }, () => startX);

    for (let shelfIdx = 0; shelfIdx < shelfCount; shelfIdx++) {
      let stackActive = false;
      let stackX = 0;
      let stackY = layout.shelfYs[shelfIdx];
      let stackWidth = 0;

      for (const book of buckets[shelfIdx]) {
        const dims = getBookDimensions(book);
        const neededW =
          book.displayMode === 'front'
            ? dims.width + 0.1
            : book.displayMode === 'stacked'
            ? dims.height + 0.06
            : dims.thickness + 0.024;

        let targetShelf = shelfIdx;
        let clearX =
          book.displayMode === 'stacked' && stackActive
            ? stackX - stackWidth / 2
            : findClearX(targetShelf, cursors[targetShelf], neededW);

        // If this shelf is full (accounting for decorations), flow neatly to next shelf with room
        if (clearX + neededW > maxRightX && targetShelf < shelfCount - 1) {
          for (let next = targetShelf + 1; next < shelfCount; next++) {
            const candidateX = findClearX(next, cursors[next], neededW);
            if (candidateX + neededW <= maxRightX) {
              targetShelf = next;
              clearX = candidateX;
              stackActive = false;
              break;
            }
          }
        }

        const surfaceY = layout.shelfYs[targetShelf];

        if (book.displayMode === 'stacked') {
          if (!stackActive || targetShelf !== shelfIdx) {
            stackActive = true;
            stackWidth = dims.height;
            stackX = clearX + stackWidth / 2 + 0.02;
            stackY = surfaceY;
          }
          const y = stackY + dims.thickness / 2;
          const jitterY = ((book.order % 3) - 1) * 0.05;
          result.push({
            book,
            position: [stackX, y, 0.04],
            rotation: [-Math.PI / 2, jitterY, Math.PI / 2],
          });
          stackY += dims.thickness + 0.004;
          stackWidth = Math.max(stackWidth, dims.height);
          cursors[targetShelf] = Math.max(cursors[targetShelf], stackX + stackWidth / 2 + 0.07);
        } else {
          stackActive = false;
          if (book.displayMode === 'front') {
            const x = clearX + dims.width / 2 + 0.03;
            const y = surfaceY + dims.height / 2;
            result.push({
              book,
              position: [x, y, 0.06],
              rotation: [-0.07, -0.06, 0],
            });
            cursors[targetShelf] = x + dims.width / 2 + 0.07;
          } else {
            const x = clearX + dims.thickness / 2;
            const y = surfaceY + dims.height / 2;
            result.push({
              book,
              position: [x, y, 0.04],
              rotation: [0, Math.PI / 2, 0],
            });
            cursors[targetShelf] = x + dims.thickness / 2 + 0.022;
          }
        }
      }
    }

    return result;
  }, [books, decor, layout, isPortrait]);

  return (
    <group>
      {placements.map(({ book, position, rotation }) => (
        <Book3D
          key={book.id}
          book={book}
          targetPosition={position}
          targetRotation={rotation}
          isSelected={selectedBookId === book.id}
          isPortrait={isPortrait}
          onSelect={(id) => selectBook(selectedBookId === id ? null : id)}
        />
      ))}
    </group>
  );
}

export function BookshelfScene() {
  const isPortrait = useIsPortrait();
  const layout = isPortrait ? MOBILE_PORTRAIT_LAYOUT : DESKTOP_LAYOUT;
  const viewingProfile = useLibraryStore((s) => s.viewingProfile);
  const myThemeId = useLibraryStore((s) => s.themeId);
  const themeId = viewingProfile ? viewingProfile.themeId : myThemeId;
  const selectedBookId = useLibraryStore((s) => s.selectedBookId);
  const selectBook = useLibraryStore((s) => s.selectBook);
  const theme = SHELF_THEMES[themeId];

  return (
    <div className="w-full h-full relative">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: layout.cameraPos, fov: isPortrait ? 45 : 40 }}
        gl={{
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
          preserveDrawingBuffer: true,
        }}
        onPointerMissed={() => {
          if (selectedBookId) selectBook(null);
        }}
      >
        <color attach="background" args={[theme.wallColor]} />
        <fog attach="fog" args={[theme.wallColor, 8, 16]} />

        {/* Warm cozy studio lighting */}
        <ambientLight intensity={theme.ambientIntensity} color="#fff2e2" />
        <directionalLight
          position={[3.5, 5.5, 4.5]}
          intensity={1.55}
          color="#fff4e4"
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-bias={-0.0004}
        />
        <pointLight
          position={[-2.4, 2.4, 2.6]}
          intensity={1.2}
          color={theme.warmLightColor}
          distance={10}
        />
        <pointLight position={[0, -1.2, 3.4]} intensity={0.45} color="#ffdcb5" />

        {/* Wall backdrop */}
        <mesh position={[0, 0.4, -0.58]} receiveShadow>
          <planeGeometry args={[18, 14]} />
          <meshStandardMaterial color={theme.wallColor} roughness={0.95} />
        </mesh>

        {/* Ground plane receiving soft shadow */}
        <mesh position={[0, layout.groundY, 0.2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[16, 8]} />
          <shadowMaterial transparent opacity={0.28} />
        </mesh>

        <BookshelfStructure layout={layout} isPortrait={isPortrait} />
        <BooksLayer layout={layout} isPortrait={isPortrait} />
        <CameraOrbitControls layout={layout} isPortrait={isPortrait} />
      </Canvas>
    </div>
  );
}
