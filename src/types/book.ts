export type BookDisplayMode = 'spine' | 'front' | 'stacked';

export type ReadingStatus = 'unread' | 'reading' | 'read';

// Kept as legacy IDs for 100% Supabase backwards compatibility:
// 'nexo-editorial' = Día, 'nexo-plum' = Atardecer, 'dark-academia' = Noche
export type ShelfThemeId = 'nexo-editorial' | 'nexo-plum' | 'dark-academia';

export type BookcaseModelId = 'classic' | 'floating-shelves' | 'zigzag' | 'led-cabinet';

export type WoodFinishId = 'white' | 'light-wood' | 'dark-wood' | 'black';

export type WallpaperId = 'plain' | 'stripes' | 'chevron' | 'plaster' | 'sage-dots';

export interface Book {
  id: string;
  title: string;
  author: string;
  publisher?: string;
  synopsis: string;
  pageCount: number;
  isbn?: string;
  coverDataUrl: string;
  spineDataUrl?: string;     // Foto real rectificada del lomo (opcional)
  backCoverDataUrl?: string; // Foto real rectificada de la contratapa (opcional)
  spineColor: string;
  accentColor: string;
  textColor: string;
  sprayedEdgeColor?: string;
  readingStatus: ReadingStatus;
  rating: number;
  notes: string;
  review?: string; // Reseña pública compartible
  // Encoded as bookcaseIndex * 4 + localShelfIndex (0..3 = bookcase 0, 4..7 = bookcase 1, etc.)
  shelfIndex: number;
  order: number;
  displayMode: BookDisplayMode;
  createdAt: number;
  nexoId?: string;
  isNexoEdition?: boolean;
  storeUrl?: string;
  genre?: string;
}

export interface UserProfile {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  themeId: ShelfThemeId;
  decor: DecorSettings;
  isPublic: boolean;
}

export type MovableDecorId =
  | 'candle'
  | 'plant'
  | 'mug'
  | 'mate'
  | 'crystal'
  | 'hourglass'
  | 'moonLamp'
  | 'fireflyJar'
  | 'starLamp'
  | 'neonBook'
  | 'cat'
  | 'quill';

export interface DecorPlacement {
  shelfIndex: number; // 0..15 (bookcaseIndex * 4 + localShelf)
  posX: number;       // normalized -1 (left) to +1 (right)
}

export interface DecorSettings {
  candle: boolean;
  plant: boolean;
  fairyLights: boolean;
  mug: boolean;
  mate?: boolean;
  crystal?: boolean;
  hourglass?: boolean;
  moonLamp?: boolean;
  fireflyJar?: boolean;
  starLamp?: boolean;
  neonBook?: boolean;
  cat?: boolean;
  quill?: boolean;
  placements?: Partial<Record<MovableDecorId, DecorPlacement>>;
  woodFinish?: WoodFinishId;
  bookcaseWoodFinishes?: Partial<Record<BookcaseModelId, WoodFinishId>>;
  wallpaperId?: WallpaperId;
  primaryBookcaseIndex?: number;
  hiddenBookcases?: BookcaseModelId[];
  readingCounterCount?: number;
  readingCounterName?: string;
}

export interface WoodFinishMeta {
  id: WoodFinishId;
  name: string;
  primary: string;
  secondary: string;
  backPanel: string;
  roughness: number;
  swatch: string;
}

export const WOOD_FINISHES: Record<WoodFinishId, WoodFinishMeta> = {
  white: {
    id: 'white',
    name: 'Blanca',
    primary: '#f1eee7',
    secondary: '#e0dcd2',
    backPanel: '#e7e3da',
    roughness: 0.46,
    swatch: '#F1EEE7',
  },
  'light-wood': {
    id: 'light-wood',
    name: 'Madera clara',
    primary: '#c9a174',
    secondary: '#a87f52',
    backPanel: '#b48b5e',
    roughness: 0.58,
    swatch: '#C9A174',
  },
  'dark-wood': {
    id: 'dark-wood',
    name: 'Madera oscura',
    primary: '#633d25',
    secondary: '#432716',
    backPanel: '#382012',
    roughness: 0.62,
    swatch: '#633D25',
  },
  black: {
    id: 'black',
    name: 'Negra',
    primary: '#222126',
    secondary: '#131217',
    backPanel: '#17161b',
    roughness: 0.5,
    swatch: '#1F1E23',
  },
};

export interface WallpaperMeta {
  id: WallpaperId;
  name: string;
  baseColor: string;
  accentColor: string;
  previewBg: string;
}

export const WALLPAPERS: Record<WallpaperId, WallpaperMeta> = {
  plain: {
    id: 'plain',
    name: 'Liso Papel',
    baseColor: '#EDE8DC',
    accentColor: '#DFD8C8',
    previewBg: '#EDE8DC',
  },
  stripes: {
    id: 'stripes',
    name: 'Rayas Sutiles',
    baseColor: '#EFECE3',
    accentColor: '#E1DDD0',
    previewBg: 'repeating-linear-gradient(90deg, #EFECE3 0 6px, #E1DDD0 6px 8px)',
  },
  chevron: {
    id: 'chevron',
    name: 'Espiga Minimal',
    baseColor: '#ECE8DF',
    accentColor: '#DDD7C9',
    previewBg: 'linear-gradient(135deg, #ECE8DF 25%, #E0DACD 25% 50%, #ECE8DF 50% 75%, #E0DACD 75%)',
  },
  plaster: {
    id: 'plaster',
    name: 'Estuco Suave',
    baseColor: '#E7E5E0',
    accentColor: '#D5D2CA',
    previewBg: 'radial-gradient(circle at 30% 30%, #F1EFEA, #D8D5CD)',
  },
  'sage-dots': {
    id: 'sage-dots',
    name: 'Salvia Minimal',
    baseColor: '#DCE2D6',
    accentColor: '#C8D0C0',
    previewBg: 'radial-gradient(#BFC8B6 1.5px, #DCE2D6 1.5px)',
  },
};

export interface ShelfTheme {
  id: ShelfThemeId;
  name: string;
  shortLabel: string;
  emoji: string;
  description: string;
  // Lighting palette
  bgColor: string;
  wallTint: string;
  floorTint: string;
  ambientColor: string;
  ambientIntensity: number;
  dirLightColor: string;
  dirLightIntensity: number;
  dirLightPos: [number, number, number];
  fillLightColor: string;
  fillLightIntensity: number;
  focusLightColor: string;
  focusLightIntensity: number;
  // Legacy fields kept for compatibility
  woodPrimary: string;
  woodSecondary: string;
  backPanel: string;
  wallColor: string;
  warmLightColor: string;
}

export const SHELF_THEMES: Record<ShelfThemeId, ShelfTheme> = {
  'nexo-editorial': {
    id: 'nexo-editorial',
    name: 'Día (Luz natural)',
    shortLabel: 'Día',
    emoji: '☀️',
    description: 'Luz natural clara y pareja en toda la habitación',
    bgColor: '#E9E4D8',
    wallTint: '#ffffff',
    floorTint: '#ffffff',
    ambientColor: '#fffbf4',
    ambientIntensity: 0.98,
    dirLightColor: '#fff8ec',
    dirLightIntensity: 1.5,
    dirLightPos: [3.8, 5.8, 4.8],
    fillLightColor: '#eef4ff',
    fillLightIntensity: 0.55,
    focusLightColor: '#fff5e4',
    focusLightIntensity: 0.75,
    woodPrimary: '#6d4429',
    woodSecondary: '#4d2e1a',
    backPanel: '#351f12',
    wallColor: '#EAE5D7',
    warmLightColor: '#ffcf87',
  },
  'nexo-plum': {
    id: 'nexo-plum',
    name: 'Atardecer (Dorado)',
    shortLabel: 'Atardecer',
    emoji: '🌅',
    description: 'Sol cálido de tarde con reflejos dorados',
    bgColor: '#D6B7A0',
    wallTint: '#f2d4ba',
    floorTint: '#e8c4a6',
    ambientColor: '#ffe0c2',
    ambientIntensity: 0.85,
    dirLightColor: '#ffb56b',
    dirLightIntensity: 1.55,
    dirLightPos: [-5.2, 3.4, 4.2],
    fillLightColor: '#e5b2d4',
    fillLightIntensity: 0.55,
    focusLightColor: '#ffd49b',
    focusLightIntensity: 1.15,
    woodPrimary: '#4b2d1f',
    woodSecondary: '#311c12',
    backPanel: '#22121b',
    wallColor: '#D6B7A0',
    warmLightColor: '#ffb56b',
  },
  'dark-academia': {
    id: 'dark-academia',
    name: 'Noche (Lámparas cálidas)',
    shortLabel: 'Noche',
    emoji: '🌙',
    description: 'Habitación nocturna con focos cálidos sobre tus libros',
    bgColor: '#191C26',
    wallTint: '#6e768f',
    floorTint: '#5e6478',
    ambientColor: '#cfd8f0',
    ambientIntensity: 0.68,
    dirLightColor: '#b9c9f2',
    dirLightIntensity: 0.65,
    dirLightPos: [3.0, 5.2, 3.8],
    fillLightColor: '#ffd394',
    fillLightIntensity: 0.9,
    focusLightColor: '#ffd699',
    focusLightIntensity: 2.25,
    woodPrimary: '#2a1d17',
    woodSecondary: '#1b120e',
    backPanel: '#120c09',
    wallColor: '#191C26',
    warmLightColor: '#ffbe55',
  },
};

export interface BookcaseModelMeta {
  id: BookcaseModelId;
  index: number;
  name: string;
  shortName: string;
  emoji: string;
  mounted: 'floor' | 'wall';
  mountedLabel: string;
  description: string;
  unlockTitle: string;
  unlockDesc: string;
}

export const BOOKCASE_MODELS: BookcaseModelMeta[] = [
  {
    id: 'classic',
    index: 0,
    name: 'Clásica Nexo',
    shortName: 'Clásica',
    emoji: '🪵',
    mounted: 'floor',
    mountedLabel: 'Apoyada en el piso',
    description: 'Biblioteca vertical de madera maciza apoyada sobre zócalo.',
    unlockTitle: 'Biblioteca inicial',
    unlockDesc: 'Disponible desde el primer día',
  },
  {
    id: 'floating-shelves',
    index: 1,
    name: 'Estantes Flotantes',
    shortName: 'Flotantes',
    emoji: '📐',
    mounted: 'wall',
    mountedLabel: 'Amurada a la pared',
    description: 'Repisas minimalistas flotantes con diseño escalonado.',
    unlockTitle: 'Primeros escaneos',
    unlockDesc: 'Escaneá y subí 2 libros físicos',
  },
  {
    id: 'zigzag',
    index: 2,
    name: 'Moderna Zig-Zag',
    shortName: 'Zig-Zag',
    emoji: '🏛️',
    mounted: 'floor',
    mountedLabel: 'Apoyada en el piso',
    description: 'Estantería geométrica asimétrica con cubos abiertos y patas bajas.',
    unlockTitle: 'Colección en marcha',
    unlockDesc: 'Escaneá y subí 5 libros físicos',
  },
  {
    id: 'led-cabinet',
    index: 3,
    name: 'Mueble LED Suspendido',
    shortName: 'LED Suspendido',
    emoji: '✨',
    mounted: 'wall',
    mountedLabel: 'Amurada a la pared',
    description: 'Mueble suspendido con cajonera inferior e iluminación LED cálida.',
    unlockTitle: 'Gran biblioteca',
    unlockDesc: 'Escaneá y subí 10 libros físicos',
  },
];

export const SHELVES_PER_BOOKCASE = 4;

export function getBookcaseIndexFromShelf(shelfIndex: number): number {
  const safe = Math.max(0, Math.floor(shelfIndex || 0));
  return Math.min(BOOKCASE_MODELS.length - 1, Math.floor(safe / SHELVES_PER_BOOKCASE));
}

export function getLocalShelfIndex(shelfIndex: number): number {
  const safe = Math.max(0, Math.floor(shelfIndex || 0));
  return safe % SHELVES_PER_BOOKCASE;
}

export function encodeShelfIndex(bookcaseIndex: number, localShelfIndex: number): number {
  const bc = Math.max(0, Math.min(BOOKCASE_MODELS.length - 1, bookcaseIndex));
  const local = Math.max(0, Math.min(SHELVES_PER_BOOKCASE - 1, localShelfIndex));
  return bc * SHELVES_PER_BOOKCASE + local;
}
