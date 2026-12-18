import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { OrbitControls as ThreeOrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { useLibraryStore } from '../../store/useLibraryStore';
import {
  BOOKCASE_MODELS,
  getBookcaseIndexFromShelf,
  getLocalShelfIndex,
  SHELF_THEMES,
  SHELVES_PER_BOOKCASE,
  WOOD_FINISHES,
  type MovableDecorId,
  type ShelfTheme,
  type WoodFinishId,
} from '../../types/book';
import {
  createFloorTexture,
  createWallpaperTexture,
  createWoodTexture,
} from '../../utils/bookTextures';
import { useIsPortrait } from '../../hooks/useIsPortrait';
import { Book3D, getBookDimensions } from './Book3D';
import {
  BOOKCASE_SPECS,
  BOOKCASE_SPACING,
  ClassicBookcaseMesh,
  FloatingShelvesMesh,
  GROUND_Y,
  LedCabinetMesh,
  WALL_Z,
  ZigZagBookcaseMesh,
} from './BookcaseModels';
import {
  AmethystCrystal,
  ArgentineMate,
  CeramicMug,
  CozyCandle,
  FairyLights,
  FireflyJar,
  GoldenHourglass,
  GoldenQuillTrophy,
  MoonLamp,
  NeonBookSign,
  PottedPlant,
  ReadingCat,
  StarLamp,
} from './DecorProps';
import { DECOR_CATALOG, getVisibleBookcaseModels } from '../../utils/achievements';
import { ReadingCounterSign } from './ReadingCounterSign';

const COUNTER_OFFSET_X = 2.02;
const COUNTER_Y = 1.62;
const COUNTER_Z = WALL_Z + 0.04;

interface CameraLayout {
  cameraPos: [number, number, number];
  targetY: number;
}

const DESKTOP_LAYOUT: CameraLayout = {
  cameraPos: [0, 0.44, 7.55],
  targetY: 0.42,
};

const MOBILE_PORTRAIT_LAYOUT: CameraLayout = {
  cameraPos: [0, 0.44, 7.35],
  targetY: 0.42,
};

function CameraOrbitControls({
  layout,
  isPortrait,
  activeTargetX,
  counterFocusPos,
}: {
  layout: CameraLayout;
  isPortrait: boolean;
  activeTargetX: number;
  counterFocusPos: [number, number, number] | null;
}) {
  const { camera, gl } = useThree();
  const controlsRef = useRef<ThreeOrbitControls | null>(null);
  const currentCenterXRef = useRef(activeTargetX);
  const wasFocusedRef = useRef(false);
  const lastRectSigRef = useRef('');
  const setCounterScreenRects = useLibraryStore((s) => s.setCounterScreenRects);

  useEffect(() => {
    const startX = activeTargetX;
    currentCenterXRef.current = startX;
    camera.position.set(startX + layout.cameraPos[0], layout.cameraPos[1], layout.cameraPos[2]);
    camera.updateProjectionMatrix();

    const controls = new ThreeOrbitControls(camera, gl.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = isPortrait ? 4.0 : 4.2;
    controls.maxDistance = isPortrait ? 9.6 : 10.0;
    controls.minAzimuthAngle = -Math.PI / 5;
    controls.maxAzimuthAngle = Math.PI / 5;
    controls.minPolarAngle = Math.PI / 3.4;
    controls.maxPolarAngle = Math.PI / 1.85;
    controls.target.set(startX, layout.targetY, 0);
    controls.update();
    controlsRef.current = controls;

    return () => {
      controls.dispose();
      controlsRef.current = null;
    };
  }, [camera, gl, layout, isPortrait]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;
    const speed = Math.min(1, delta * 7.0);

    if (counterFocusPos) {
      wasFocusedRef.current = true;
      controls.enabled = false;
      controls.minDistance = 0.85;
      const [cx, cy, cz] = counterFocusPos;
      // Center the wooden sign squarely in the viewport
      const zoomDist = isPortrait ? 1.98 : 1.48;
      const desiredTarget = new THREE.Vector3(cx + 0.04, cy - 0.02, cz);
      const desiredCam = new THREE.Vector3(cx + 0.04, cy - 0.01, cz + zoomDist);

      controls.target.lerp(desiredTarget, speed);
      camera.position.lerp(desiredCam, speed);
      currentCenterXRef.current = controls.target.x;
      controls.update();

      // Project exact 3D corners of the left/right wooden triangles & 3 digit tiles into pixel hitboxes
      const rect = gl.domElement.getBoundingClientRect();
      const projectBox = (minX: number, maxX: number, minY: number, maxY: number, z: number) => {
        const tl = new THREE.Vector3(cx + minX, cy + maxY, cz + z).project(camera);
        const br = new THREE.Vector3(cx + maxX, cy + minY, cz + z).project(camera);
        const left = rect.left + ((tl.x + 1) / 2) * rect.width;
        const right = rect.left + ((br.x + 1) / 2) * rect.width;
        const top = rect.top + ((-tl.y + 1) / 2) * rect.height;
        const bottom = rect.top + ((-br.y + 1) / 2) * rect.height;
        return {
          left: Math.round(left),
          top: Math.round(top),
          width: Math.max(40, Math.round(right - left)),
          height: Math.max(40, Math.round(bottom - top)),
        };
      };

      const minus = projectBox(-0.37, -0.26, -0.155, -0.025, 0.036);
      const plus = projectBox(0.26, 0.37, -0.155, -0.025, 0.036);
      const digits = projectBox(-0.25, 0.25, -0.195, 0.015, 0.042);
      const sig = `${minus.left},${minus.top},${minus.width}|${plus.left},${plus.top},${plus.width}|${digits.left},${digits.top},${digits.width},${digits.height}`;
      if (sig !== lastRectSigRef.current) {
        lastRectSigRef.current = sig;
        setCounterScreenRects({ minus, plus, digits });
      }
      return;
    }

    controls.enabled = true;

    if (wasFocusedRef.current) {
      // Smoothly zoom back out to the active bookcase view when closing the counter editor
      const desiredTarget = new THREE.Vector3(activeTargetX, layout.targetY, 0);
      const desiredCam = new THREE.Vector3(
        activeTargetX + layout.cameraPos[0],
        layout.cameraPos[1],
        layout.cameraPos[2]
      );
      controls.target.lerp(desiredTarget, speed);
      camera.position.lerp(desiredCam, speed);
      currentCenterXRef.current = controls.target.x;

      if (camera.position.distanceTo(desiredCam) < 0.06) {
        wasFocusedRef.current = false;
        controls.minDistance = isPortrait ? 4.0 : 4.2;
        currentCenterXRef.current = activeTargetX;
      }
      controls.update();
      return;
    }

    controls.minDistance = isPortrait ? 4.0 : 4.2;
    const desiredX = activeTargetX;
    const prevX = currentCenterXRef.current;
    if (Math.abs(desiredX - prevX) > 0.001) {
      const nextX = THREE.MathUtils.lerp(prevX, desiredX, Math.min(1, delta * 6.5));
      const dx = nextX - prevX;
      currentCenterXRef.current = nextX;
      controls.target.x += dx;
      camera.position.x += dx;
    }

    controls.update();
  });

  return null;
}

/** Smoothly tracking studio + warm gallery lights so EVERY bookcase is brightly & evenly lit in Day, Sunset, and Night */
function RoomLightingRig({
  theme,
  activeTargetX,
}: {
  theme: ShelfTheme;
  activeTargetX: number;
}) {
  const rigRef = useRef<THREE.Group>(null);

  useFrame((_, delta) => {
    if (!rigRef.current) return;
    rigRef.current.position.x = THREE.MathUtils.lerp(
      rigRef.current.position.x,
      activeTargetX,
      Math.min(1, delta * 6.5)
    );
  });

  return (
    <>
      <ambientLight intensity={theme.ambientIntensity} color={theme.ambientColor} />
      <group ref={rigRef} position={[activeTargetX, 0, 0]}>
        {/* Main directional light (sunlight in Day/Sunset, soft moonlight in Night) */}
        <directionalLight
          position={theme.dirLightPos}
          intensity={theme.dirLightIntensity}
          color={theme.dirLightColor}
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-camera-left={-6}
          shadow-camera-right={6}
          shadow-camera-top={5}
          shadow-camera-bottom={-4}
          shadow-bias={-0.0004}
        />

        {/* Dedicated front-overhead gallery light keeping books & spines well-lit in ALL modes */}
        <pointLight
          position={[0, 3.3, 3.1]}
          intensity={theme.focusLightIntensity}
          color={theme.focusLightColor}
          distance={13}
          decay={1.4}
        />

        {/* Soft lower front fill light so bottom shelves & covers never fall into shadow */}
        <pointLight
          position={[-1.6, -0.4, 3.4]}
          intensity={theme.fillLightIntensity}
          color={theme.fillLightColor}
          distance={11}
          decay={1.5}
        />
      </group>
    </>
  );
}

/** Room architectural envelope: minimalist wallpapered back wall, baseboard molding, and warm wood floor */
function RoomEnvironment({ theme }: { theme: ShelfTheme }) {
  const viewingProfile = useLibraryStore((s) => s.viewingProfile);
  const myDecor = useLibraryStore((s) => s.decor);
  const decor = viewingProfile ? viewingProfile.decor : myDecor;
  const wallpaperId = decor.wallpaperId || 'plain';

  const wallpaperTexture = useMemo(() => createWallpaperTexture(wallpaperId), [wallpaperId]);
  const floorTexture = useMemo(() => createFloorTexture(), []);

  useEffect(() => {
    return () => {
      wallpaperTexture.dispose();
    };
  }, [wallpaperTexture]);

  useEffect(() => {
    return () => {
      floorTexture.dispose();
    };
  }, [floorTexture]);

  const roomCenterX = ((BOOKCASE_MODELS.length - 1) * BOOKCASE_SPACING) / 2;

  return (
    <group>
      {/* Continuous Back Wall with Minimalist Wallpaper */}
      <mesh position={[roomCenterX, 1.4, WALL_Z]} receiveShadow>
        <planeGeometry args={[36, 12]} />
        <meshStandardMaterial
          key={wallpaperTexture.uuid}
          map={wallpaperTexture}
          color={theme.wallTint}
          roughness={0.94}
        />
      </mesh>

      {/* Architectural Baseboard / Zócalo along wall-floor junction */}
      <mesh position={[roomCenterX, GROUND_Y + 0.085, WALL_Z + 0.025]} receiveShadow>
        <boxGeometry args={[36, 0.17, 0.05]} />
        <meshStandardMaterial color={theme.wallTint} roughness={0.65} />
      </mesh>

      {/* Real 3D Room Floor receiving shadows from floor-standing & wall-mounted bookcases */}
      <mesh
        position={[roomCenterX, GROUND_Y, 2.2]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[36, 10]} />
        <meshStandardMaterial
          map={floorTexture}
          color={theme.floorTint}
          roughness={0.78}
        />
      </mesh>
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
  fireflyJar: 0.14,
  starLamp: 0.15,
  neonBook: 0.16,
  cat: 0.14,
  quill: 0.15,
};

const ALL_DECOR_IDS: MovableDecorId[] = [
  'candle',
  'plant',
  'mug',
  'mate',
  'crystal',
  'hourglass',
  'moonLamp',
  'fireflyJar',
  'starLamp',
  'neonBook',
  'cat',
  'quill',
];

function RoomBookcasesAndBooks({
  isPortrait,
  counterPos,
}: {
  isPortrait: boolean;
  counterPos: [number, number, number];
}) {
  const viewingProfile = useLibraryStore((s) => s.viewingProfile);
  const viewingBooks = useLibraryStore((s) => s.viewingBooks);
  const myBooks = useLibraryStore((s) => s.books);
  const myProfile = useLibraryStore((s) => s.profile);
  const myThemeId = useLibraryStore((s) => s.themeId);
  const myDecor = useLibraryStore((s) => s.decor);
  const selectedBookId = useLibraryStore((s) => s.selectedBookId);
  const selectBook = useLibraryStore((s) => s.selectBook);
  const isReadingCounterFocused = useLibraryStore((s) => s.isReadingCounterFocused);
  const setReadingCounterFocused = useLibraryStore((s) => s.setReadingCounterFocused);

  const books = viewingProfile ? viewingBooks : myBooks;
  const activeProfile = viewingProfile || myProfile;
  const themeId = viewingProfile ? viewingProfile.themeId : myThemeId;
  const decor = viewingProfile ? viewingProfile.decor : myDecor;
  const isNight = themeId === 'dark-academia';

  // Independent personal annual counter (starts at 0, decoupled from books marked as "read")
  const counterCount = decor.readingCounterCount ?? 0;
  const defaultCounterName = activeProfile?.displayName
    ? `Biblioteca de ${activeProfile.displayName.split(' ')[0]}`
    : activeProfile?.username
    ? `Biblioteca de @${activeProfile.username}`
    : 'Mi Biblioteca';
  const counterLabel =
    decor.readingCounterName !== undefined && decor.readingCounterName.trim().length > 0
      ? decor.readingCounterName
      : defaultCounterName;

  const woodTextures = useMemo(() => {
    const map = {} as Record<WoodFinishId, THREE.CanvasTexture>;
    (Object.keys(WOOD_FINISHES) as WoodFinishId[]).forEach((id) => {
      const m = WOOD_FINISHES[id];
      map[id] = createWoodTexture(m.primary, m.secondary);
    });
    return map;
  }, []);

  useEffect(() => {
    return () => {
      (Object.values(woodTextures) as THREE.CanvasTexture[]).forEach((t) => t.dispose());
    };
  }, [woodTextures]);

  // Only show visible bookcases, arranged contiguously with zero empty gaps
  const visibleModels = useMemo(
    () => getVisibleBookcaseModels(decor.hiddenBookcases),
    [decor.hiddenBookcases]
  );

  // Map each visible bookcase's canonical index -> its contiguous world X coordinate
  const visibleXByIndex = useMemo(() => {
    const map = new Map<number, number>();
    visibleModels.forEach((m, slotIdx) => {
      map.set(m.index, slotIdx * BOOKCASE_SPACING);
    });
    return map;
  }, [visibleModels]);

  // Compute exact world positions for all active movable 3D decorations on VISIBLE bookcases
  const decorWorldPositions = useMemo(() => {
    const map = new Map<
      MovableDecorId,
      { position: [number, number, number]; bookcaseIndex: number; localShelf: number; localX: number }
    >();

    for (const id of ALL_DECOR_IDS) {
      if (!decor[id]) continue;
      const pl = decor.placements?.[id] || DECOR_CATALOG[id].defaultPlacement;
      const bcIdx = getBookcaseIndexFromShelf(pl.shelfIndex);
      const bcWorldX = visibleXByIndex.get(bcIdx);
      if (bcWorldX === undefined) continue; // Hidden bookcase -> hide its decor cleanly
      const localShelf = getLocalShelfIndex(pl.shelfIndex);
      const modelId = BOOKCASE_MODELS[bcIdx].id;
      const shelfSpec = BOOKCASE_SPECS[modelId].shelves[localShelf];
      const usableHalf = (shelfSpec.maxX - shelfSpec.minX) / 2 - 0.14;
      const centerX = (shelfSpec.minX + shelfSpec.maxX) / 2;
      const localX = centerX + Math.max(-1, Math.min(1, pl.posX)) * Math.max(0.15, usableHalf);
      const worldX = bcWorldX + localX;
      map.set(id, {
        position: [worldX, shelfSpec.y, shelfSpec.z + 0.08],
        bookcaseIndex: bcIdx,
        localShelf,
        localX,
      });
    }
    return map;
  }, [decor, visibleXByIndex]);

  // Compute exact 3D placement for every book on VISIBLE bookcases
  const bookPlacements = useMemo(() => {
    const result: Array<{
      book: (typeof books)[number];
      position: [number, number, number];
      rotation: [number, number, number];
      focusCenterX: number;
    }> = [];

    for (const model of visibleModels) {
      const bcIdx = model.index;
      const modelId = model.id;
      const spec = BOOKCASE_SPECS[modelId];
      const bcWorldX = visibleXByIndex.get(bcIdx) ?? 0;

      // Collect ornament obstacles belonging to this bookcase
      const decorObstacles: Array<Array<{ left: number; right: number }>> = Array.from(
        { length: SHELVES_PER_BOOKCASE },
        () => []
      );
      for (const id of ALL_DECOR_IDS) {
        const dp = decorWorldPositions.get(id);
        if (!dp || dp.bookcaseIndex !== bcIdx) continue;
        const half = DECOR_HALF_WIDTH[id] + 0.03;
        decorObstacles[dp.localShelf].push({ left: dp.localX - half, right: dp.localX + half });
      }
      decorObstacles.forEach((list) => list.sort((a, b) => a.left - b.left));

      const findClearX = (localShelf: number, fromX: number, neededW: number): number => {
        let x = fromX;
        const obstacles = decorObstacles[localShelf];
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

      const bcBooks = books
        .filter((b) => getBookcaseIndexFromShelf(b.shelfIndex) === bcIdx)
        .sort((a, b) =>
          a.shelfIndex !== b.shelfIndex ? a.shelfIndex - b.shelfIndex : a.order - b.order
        );

      const buckets: Array<Array<(typeof books)[number]>> = Array.from(
        { length: SHELVES_PER_BOOKCASE },
        () => []
      );
      for (const b of bcBooks) {
        buckets[getLocalShelfIndex(b.shelfIndex)].push(b);
      }

      const cursors = spec.shelves.map((s) => s.minX + 0.04);

      for (let localShelf = 0; localShelf < SHELVES_PER_BOOKCASE; localShelf++) {
        let stackActive = false;
        let stackX = 0;
        let stackY = spec.shelves[localShelf].y;
        let stackWidth = 0;

        for (const book of buckets[localShelf]) {
          const dims = getBookDimensions(book);
          const getNeededWidth = (mode: typeof book.displayMode) =>
            mode === 'front'
              ? dims.width + 0.08
              : mode === 'stacked'
              ? dims.height + 0.06
              : dims.thickness + 0.022;

          let effectiveMode = book.displayMode;
          let neededW = getNeededWidth(effectiveMode);
          let targetShelf = localShelf;
          let clearX =
            effectiveMode === 'stacked' && stackActive
              ? stackX - stackWidth / 2
              : findClearX(targetShelf, cursors[targetShelf], neededW);

          // Check all shelves (preferring downward, then upward) if book overflows this shelf's right edge
          const tryFindShelf = (mode: typeof book.displayMode): { shelf: number; x: number } | null => {
            const w = getNeededWidth(mode);
            const searchOrder: number[] = [];
            for (let s = localShelf; s < SHELVES_PER_BOOKCASE; s++) searchOrder.push(s);
            for (let s = localShelf - 1; s >= 0; s--) searchOrder.push(s);
            for (const s of searchOrder) {
              const cx = findClearX(s, cursors[s], w);
              if (cx + w <= spec.shelves[s].maxX) {
                return { shelf: s, x: cx };
              }
            }
            return null;
          };

          if (clearX + neededW > spec.shelves[targetShelf].maxX) {
            const foundSameMode = tryFindShelf(effectiveMode);
            if (foundSameMode) {
              targetShelf = foundSameMode.shelf;
              clearX = foundSameMode.x;
              if (targetShelf !== localShelf) stackActive = false;
            } else if (effectiveMode !== 'spine') {
              // If front-facing or stacked book doesn't fit anywhere, gracefully stand it spine-out so it stays inside!
              const foundSpine = tryFindShelf('spine');
              if (foundSpine) {
                effectiveMode = 'spine';
                neededW = getNeededWidth('spine');
                targetShelf = foundSpine.shelf;
                clearX = foundSpine.x;
                stackActive = false;
              }
            }
          }

          const shelfSpec = spec.shelves[targetShelf];
          const surfaceY = shelfSpec.y;
          const baseZ = shelfSpec.z;

          if (effectiveMode === 'stacked') {
            if (!stackActive || targetShelf !== localShelf) {
              stackActive = true;
              stackWidth = dims.height;
              const rawX = clearX + stackWidth / 2 + 0.02;
              stackX = Math.min(shelfSpec.maxX - stackWidth / 2 - 0.01, Math.max(shelfSpec.minX + stackWidth / 2 + 0.01, rawX));
              stackY = surfaceY;
            }
            const y = stackY + dims.thickness / 2;
            const jitterY = ((book.order % 3) - 1) * 0.04;
            result.push({
              book,
              position: [bcWorldX + stackX, y, baseZ],
              rotation: [-Math.PI / 2, jitterY, Math.PI / 2],
              focusCenterX: bcWorldX,
            });
            stackY += dims.thickness + 0.004;
            stackWidth = Math.max(stackWidth, dims.height);
            cursors[targetShelf] = Math.max(cursors[targetShelf], stackX + stackWidth / 2 + 0.06);
          } else {
            stackActive = false;
            if (effectiveMode === 'front') {
              const halfW = dims.width / 2;
              const x = Math.min(
                shelfSpec.maxX - halfW - 0.01,
                Math.max(shelfSpec.minX + halfW + 0.01, clearX + halfW + 0.02)
              );
              const y = surfaceY + dims.height / 2;
              result.push({
                book,
                position: [bcWorldX + x, y, baseZ + 0.02],
                rotation: [-0.07, -0.06, 0],
                focusCenterX: bcWorldX,
              });
              cursors[targetShelf] = x + halfW + 0.06;
            } else {
              const halfT = dims.thickness / 2;
              const x = Math.min(
                shelfSpec.maxX - halfT - 0.01,
                Math.max(shelfSpec.minX + halfT + 0.01, clearX + halfT)
              );
              const y = surfaceY + dims.height / 2;
              result.push({
                book,
                position: [bcWorldX + x, y, baseZ],
                rotation: [0, Math.PI / 2, 0],
                focusCenterX: bcWorldX,
              });
              cursors[targetShelf] = x + halfT + 0.02;
            }
          }
        }
      }
    }

    return result;
  }, [books, decorWorldPositions, visibleModels, visibleXByIndex]);

  return (
    <group>
      {/* Visible Bookcase Models positioned side-by-side along the room wall, each with its own wood color */}
      {visibleModels.map((model, slotIdx) => {
        const x = slotIdx * BOOKCASE_SPACING;
        const spec = BOOKCASE_SPECS[model.id];
        const finishId: WoodFinishId =
          decor.bookcaseWoodFinishes?.[model.id] || decor.woodFinish || 'dark-wood';
        const woodMeta = WOOD_FINISHES[finishId] || WOOD_FINISHES['dark-wood'];
        const woodTex = woodTextures[finishId] || woodTextures['dark-wood'];

        return (
          <group key={model.id} position={[x, 0, 0]}>
            {model.id === 'classic' && (
              <ClassicBookcaseMesh
                woodTexture={woodTex}
                backPanelColor={woodMeta.backPanel}
                woodRoughness={woodMeta.roughness}
                isNight={isNight}
              />
            )}
            {model.id === 'floating-shelves' && (
              <FloatingShelvesMesh
                woodTexture={woodTex}
                backPanelColor={woodMeta.backPanel}
                woodRoughness={woodMeta.roughness}
                isNight={isNight}
              />
            )}
            {model.id === 'zigzag' && (
              <ZigZagBookcaseMesh
                woodTexture={woodTex}
                backPanelColor={woodMeta.backPanel}
                woodRoughness={woodMeta.roughness}
                isNight={isNight}
              />
            )}
            {model.id === 'led-cabinet' && (
              <LedCabinetMesh
                woodTexture={woodTex}
                backPanelColor={woodMeta.backPanel}
                woodRoughness={woodMeta.roughness}
                isNight={isNight}
              />
            )}
            {decor.fairyLights && model.id === 'classic' && (
              <FairyLights y={spec.fairyLightsY} spanWidth={spec.fairyLightsSpan} />
            )}
          </group>
        );
      })}

      {/* Movable 3D Decorations */}
      {decorWorldPositions.has('candle') && (
        <CozyCandle position={decorWorldPositions.get('candle')!.position} />
      )}
      {decorWorldPositions.has('plant') && (
        <PottedPlant position={decorWorldPositions.get('plant')!.position} />
      )}
      {decorWorldPositions.has('mug') && (
        <CeramicMug position={decorWorldPositions.get('mug')!.position} />
      )}
      {decorWorldPositions.has('mate') && (
        <ArgentineMate position={decorWorldPositions.get('mate')!.position} />
      )}
      {decorWorldPositions.has('crystal') && (
        <AmethystCrystal position={decorWorldPositions.get('crystal')!.position} />
      )}
      {decorWorldPositions.has('hourglass') && (
        <GoldenHourglass position={decorWorldPositions.get('hourglass')!.position} />
      )}
      {decorWorldPositions.has('moonLamp') && (
        <MoonLamp position={decorWorldPositions.get('moonLamp')!.position} />
      )}
      {decorWorldPositions.has('fireflyJar') && (
        <FireflyJar position={decorWorldPositions.get('fireflyJar')!.position} />
      )}
      {decorWorldPositions.has('starLamp') && (
        <StarLamp position={decorWorldPositions.get('starLamp')!.position} />
      )}
      {decorWorldPositions.has('neonBook') && (
        <NeonBookSign position={decorWorldPositions.get('neonBook')!.position} />
      )}
      {decorWorldPositions.has('cat') && (
        <ReadingCat position={decorWorldPositions.get('cat')!.position} />
      )}
      {decorWorldPositions.has('quill') && (
        <GoldenQuillTrophy position={decorWorldPositions.get('quill')!.position} />
      )}

      {/* Hanging BookTok "Libros leídos este año" Wooden Counter next to Primary Bookcase */}
      <ReadingCounterSign
        position={counterPos}
        count={counterCount}
        label={counterLabel}
        isFocused={isReadingCounterFocused}
        canEdit={!viewingProfile}
        onSelect={() => setReadingCounterFocused(true)}
      />

      {/* 3D Books across all Bookcases */}
      {bookPlacements.map(({ book, position, rotation, focusCenterX }) => (
        <Book3D
          key={book.id}
          book={book}
          targetPosition={position}
          targetRotation={rotation}
          focusCenterX={focusCenterX}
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
  const myDecor = useLibraryStore((s) => s.decor);
  const themeId = viewingProfile ? viewingProfile.themeId : myThemeId;
  const decor = viewingProfile ? viewingProfile.decor : myDecor;
  const activeBookcaseIndex = useLibraryStore((s) => s.activeBookcaseIndex);
  const selectedBookId = useLibraryStore((s) => s.selectedBookId);
  const selectBook = useLibraryStore((s) => s.selectBook);
  const isReadingCounterFocused = useLibraryStore((s) => s.isReadingCounterFocused);
  const setReadingCounterFocused = useLibraryStore((s) => s.setReadingCounterFocused);
  const setEditingCounterNumber = useLibraryStore((s) => s.setEditingCounterNumber);
  const updateReadingCounter = useLibraryStore((s) => s.updateReadingCounter);
  const theme = SHELF_THEMES[themeId] || SHELF_THEMES['nexo-editorial'];

  const visibleModels = useMemo(
    () => getVisibleBookcaseModels(decor?.hiddenBookcases),
    [decor?.hiddenBookcases]
  );
  const activeSlotIdx = Math.max(
    0,
    visibleModels.findIndex((m) => m.index === activeBookcaseIndex)
  );
  const activeTargetX = activeSlotIdx * BOOKCASE_SPACING;

  const primaryIdx = decor?.primaryBookcaseIndex ?? 0;
  const primarySlotIdx = Math.max(
    0,
    visibleModels.findIndex((m) => m.index === primaryIdx)
  );
  const counterPos: [number, number, number] = [
    primarySlotIdx * BOOKCASE_SPACING + COUNTER_OFFSET_X,
    COUNTER_Y,
    COUNTER_Z,
  ];

  return (
    <div className="w-full h-full relative">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: layout.cameraPos, fov: isPortrait ? 46 : 41 }}
        gl={{
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.06,
          preserveDrawingBuffer: true,
        }}
        onPointerMissed={() => {
          if (selectedBookId) selectBook(null);
          if (isReadingCounterFocused) setReadingCounterFocused(false);
        }}
      >
        <color attach="background" args={[theme.bgColor]} />
        <fog attach="fog" args={[theme.bgColor, 11, 22]} />

        <RoomLightingRig
          theme={theme}
          activeTargetX={isReadingCounterFocused ? counterPos[0] : activeTargetX}
        />
        <RoomEnvironment theme={theme} />
        <RoomBookcasesAndBooks isPortrait={isPortrait} counterPos={counterPos} />
        <CameraOrbitControls
          layout={layout}
          isPortrait={isPortrait}
          activeTargetX={activeTargetX}
          counterFocusPos={isReadingCounterFocused ? counterPos : null}
        />
      </Canvas>
    </div>
  );
}
