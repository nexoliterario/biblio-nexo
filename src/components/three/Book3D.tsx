import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Book } from '../../types/book';
import {
  createBackCoverTexture,
  createPageEdgesTexture,
  createSpineTexture,
} from '../../utils/bookTextures';
import { resolveNexoCoverUrl } from '../../services/nexoCatalog';
import { generateEditorialCover } from '../../utils/sampleCovers';

export interface BookDimensions {
  width: number;     // cover width (left-to-right when facing cover)
  height: number;    // book height
  thickness: number; // spine thickness derived from pageCount
}

export function getBookDimensions(book: Book): BookDimensions {
  const clampedPages = Math.max(30, Math.min(1200, book.pageCount || 260));
  // Realistic physical proportions: ~40p poetry (~0.035) -> ~260p novel (~0.095) -> ~700p tome (~0.216) -> 1200p (~0.33)
  const thickness = 0.024 + (clampedPages / 1000) * 0.275;
  // Subtle natural height variation so shelf looks organic
  const hash = book.id.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
  const height = 0.72 + ((hash % 15) / 15) * 0.14;
  const width = height * 0.66;
  return { width, height, thickness };
}

interface Book3DProps {
  book: Book;
  targetPosition: [number, number, number];
  targetRotation: [number, number, number];
  focusCenterX?: number;
  isSelected: boolean;
  isPortrait?: boolean;
  onSelect: (id: string) => void;
}

export function Book3D({
  book,
  targetPosition,
  targetRotation,
  focusCenterX = 0,
  isSelected,
  isPortrait = false,
  onSelect,
}: Book3DProps) {
  const groupRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);

  const dims = useMemo(() => getBookDimensions(book), [book.id, book.pageCount]);

  // Front, optional real Spine, and optional real Back Cover textures
  const [frontTexture, setFrontTexture] = useState<THREE.Texture | null>(null);
  const [realSpineTexture, setRealSpineTexture] = useState<THREE.Texture | null>(null);
  const [realBackTexture, setRealBackTexture] = useState<THREE.Texture | null>(null);

  useEffect(() => {
    let active = true;
    const resolvedUrl = resolveNexoCoverUrl(book.coverDataUrl);
    if (!resolvedUrl) {
      setFrontTexture(null);
      return;
    }
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');
    loader.load(
      resolvedUrl,
      (tex) => {
        if (!active) {
          tex.dispose();
          return;
        }
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        setFrontTexture(tex);
      },
      undefined,
      () => {
        if (!active) return;
        // Graceful procedural fallback if external cover fails CORS
        const fallbackDataUrl = generateEditorialCover({
          title: book.title,
          author: book.author,
          subtitle: book.isNexoEdition ? 'NEXO EDITORIAL' : book.publisher || 'BIBLIONEXO',
          bgTop: book.spineColor || '#901D78',
          bgBottom: '#0D0D0F',
          accent: book.accentColor || '#F5D000',
          textColor: book.textColor || '#FFFFFF',
          motif: 'moon',
        });
        loader.load(fallbackDataUrl, (tex) => {
          if (!active) {
            tex.dispose();
            return;
          }
          tex.colorSpace = THREE.SRGBColorSpace;
          setFrontTexture(tex);
        });
      }
    );
    return () => {
      active = false;
    };
  }, [book.coverDataUrl, book.title, book.author, book.spineColor, book.accentColor, book.textColor, book.isNexoEdition, book.publisher]);

  const spineTexture = useMemo(() => createSpineTexture(book), [
    book.title,
    book.author,
    book.spineColor,
    book.accentColor,
    book.textColor,
  ]);

  const backTexture = useMemo(() => createBackCoverTexture(book), [
    book.synopsis,
    book.isbn,
    book.spineColor,
    book.accentColor,
    book.textColor,
  ]);

  const pagesTexture = useMemo(
    () => createPageEdgesTexture(book.sprayedEdgeColor),
    [book.sprayedEdgeColor]
  );

  useEffect(() => {
    return () => {
      spineTexture.dispose();
      backTexture.dispose();
      pagesTexture.dispose();
    };
  }, [spineTexture, backTexture, pagesTexture]);

  // Load optional real scanned spine texture
  useEffect(() => {
    let active = true;
    if (!book.spineDataUrl) {
      setRealSpineTexture(null);
      return;
    }
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');
    loader.load(
      book.spineDataUrl,
      (tex) => {
        if (!active) {
          tex.dispose();
          return;
        }
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        setRealSpineTexture(tex);
      },
      undefined,
      () => {
        if (active) setRealSpineTexture(null);
      }
    );
    return () => {
      active = false;
    };
  }, [book.spineDataUrl]);

  // Load optional real scanned back cover texture
  useEffect(() => {
    let active = true;
    if (!book.backCoverDataUrl) {
      setRealBackTexture(null);
      return;
    }
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');
    loader.load(
      book.backCoverDataUrl,
      (tex) => {
        if (!active) {
          tex.dispose();
          return;
        }
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        setRealBackTexture(tex);
      },
      undefined,
      () => {
        if (active) setRealBackTexture(null);
      }
    );
    return () => {
      active = false;
    };
  }, [book.backCoverDataUrl]);

  useEffect(() => {
    return () => {
      frontTexture?.dispose();
    };
  }, [frontTexture]);

  useEffect(() => {
    return () => {
      realSpineTexture?.dispose();
    };
  }, [realSpineTexture]);

  useEffect(() => {
    return () => {
      realBackTexture?.dispose();
    };
  }, [realBackTexture]);

  // Smooth spring-like interpolation for hover lift & shelf repositioning
  useFrame((state, delta) => {
    if (!groupRef.current) return;
    const speed = Math.min(1, delta * 8.5);
    const hoverZ = hovered && !isSelected ? 0.14 : 0;
    const hoverY = hovered && !isSelected ? 0.025 : 0;

    // When selected, pull forward and showcase cleanly in front of the active bookcase:
    // - On mobile portrait: centered in upper half above the bottom sheet
    // - On desktop landscape: centered-left beside the right-side inspector panel
    const desiredX = isSelected ? focusCenterX + (isPortrait ? 0 : -0.65) : targetPosition[0];
    const desiredY = isSelected
      ? (isPortrait ? 1.52 : 0.48) + Math.sin(state.clock.getElapsedTime() * 1.8) * 0.018
      : targetPosition[1] + hoverY;
    const desiredZ = isSelected ? (isPortrait ? 2.15 : 2.35) : targetPosition[2] + hoverZ;

    const desiredRotX = isSelected ? 0.05 : targetRotation[0];
    const desiredRotY = isSelected
      ? Math.sin(state.clock.getElapsedTime() * 0.6) * 0.35
      : targetRotation[1];
    const desiredRotZ = isSelected ? 0 : targetRotation[2];

    const desiredScale = isSelected ? (isPortrait ? 1.38 : 1.42) : 1;

    groupRef.current.position.x = THREE.MathUtils.lerp(groupRef.current.position.x, desiredX, speed);
    groupRef.current.position.y = THREE.MathUtils.lerp(groupRef.current.position.y, desiredY, speed);
    groupRef.current.position.z = THREE.MathUtils.lerp(groupRef.current.position.z, desiredZ, speed);

    groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, desiredRotX, speed);
    groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, desiredRotY, speed);
    groupRef.current.rotation.z = THREE.MathUtils.lerp(groupRef.current.rotation.z, desiredRotZ, speed);

    groupRef.current.scale.setScalar(
      THREE.MathUtils.lerp(groupRef.current.scale.x, desiredScale, speed)
    );
  });

  const coverThickness = Math.min(0.011, dims.thickness * 0.22);
  const pageBlockWidth = dims.width - 0.022;
  const pageBlockHeight = dims.height - 0.024;
  const pageBlockDepth = Math.max(0.012, dims.thickness - coverThickness * 2);

  return (
    <group
      ref={groupRef}
      position={targetPosition}
      rotation={targetRotation}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(book.id);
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
      {/* Front Cover Board (+Z) */}
      <mesh
        position={[0, 0, dims.thickness / 2 - coverThickness / 2]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[dims.width, dims.height, coverThickness]} />
        <meshStandardMaterial attach="material-0" color={book.spineColor} roughness={0.65} />
        <meshStandardMaterial attach="material-1" color={book.spineColor} roughness={0.65} />
        <meshStandardMaterial attach="material-2" color={book.spineColor} roughness={0.65} />
        <meshStandardMaterial attach="material-3" color={book.spineColor} roughness={0.65} />
        <meshStandardMaterial
          key={frontTexture ? frontTexture.uuid : 'front-placeholder'}
          attach="material-4"
          map={frontTexture || undefined}
          color={frontTexture ? '#ffffff' : book.spineColor}
          roughness={0.42}
          metalness={0.04}
        />
        <meshStandardMaterial attach="material-5" color="#f2eadc" roughness={0.9} />
      </mesh>

      {/* Back Cover Board (-Z) */}
      <mesh
        position={[0, 0, -dims.thickness / 2 + coverThickness / 2]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[dims.width, dims.height, coverThickness]} />
        <meshStandardMaterial attach="material-0" color={book.spineColor} roughness={0.65} />
        <meshStandardMaterial attach="material-1" color={book.spineColor} roughness={0.65} />
        <meshStandardMaterial attach="material-2" color={book.spineColor} roughness={0.65} />
        <meshStandardMaterial attach="material-3" color={book.spineColor} roughness={0.65} />
        <meshStandardMaterial attach="material-4" color="#f2eadc" roughness={0.9} />
        <meshStandardMaterial
          key={realBackTexture ? realBackTexture.uuid : 'procedural-back'}
          attach="material-5"
          map={realBackTexture || backTexture}
          roughness={0.55}
        />
      </mesh>

      {/* Spine Bridge (-X) */}
      <mesh
        position={[-dims.width / 2 + coverThickness / 2, 0, 0]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[coverThickness, dims.height, dims.thickness]} />
        <meshStandardMaterial attach="material-0" color={book.spineColor} roughness={0.65} />
        <meshStandardMaterial
          key={realSpineTexture ? realSpineTexture.uuid : 'procedural-spine'}
          attach="material-1"
          map={realSpineTexture || spineTexture}
          roughness={0.48}
          metalness={0.05}
        />
        <meshStandardMaterial attach="material-2" color={book.spineColor} roughness={0.65} />
        <meshStandardMaterial attach="material-3" color={book.spineColor} roughness={0.65} />
        <meshStandardMaterial attach="material-4" color={book.spineColor} roughness={0.65} />
        <meshStandardMaterial attach="material-5" color={book.spineColor} roughness={0.65} />
      </mesh>

      {/* Recessed Inner Page Block */}
      <mesh position={[0.006, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[pageBlockWidth, pageBlockHeight, pageBlockDepth]} />
        <meshStandardMaterial
          attach="material-0"
          map={pagesTexture}
          roughness={0.92}
        />
        <meshStandardMaterial attach="material-1" color="#e8decb" roughness={0.95} />
        <meshStandardMaterial
          attach="material-2"
          map={pagesTexture}
          roughness={0.92}
        />
        <meshStandardMaterial
          attach="material-3"
          map={pagesTexture}
          roughness={0.92}
        />
        <meshStandardMaterial attach="material-4" color="#f3ebd9" roughness={0.95} />
        <meshStandardMaterial attach="material-5" color="#f3ebd9" roughness={0.95} />
      </mesh>
    </group>
  );
}
