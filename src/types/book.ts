export type BookDisplayMode = 'spine' | 'front' | 'stacked';

export type ReadingStatus = 'unread' | 'reading' | 'read';

export type ShelfThemeId = 'nexo-editorial' | 'nexo-plum' | 'dark-academia';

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
  shelfIndex: number; // 0 = top, 1 = middle, 2 = bottom, 3 = fourth (mobile)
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
  | 'cat'
  | 'quill';

export interface DecorPlacement {
  shelfIndex: number; // 0..3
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
  cat?: boolean;
  quill?: boolean;
  placements?: Partial<Record<MovableDecorId, DecorPlacement>>;
}

export interface ShelfTheme {
  id: ShelfThemeId;
  name: string;
  woodPrimary: string;
  woodSecondary: string;
  backPanel: string;
  wallColor: string;
  ambientIntensity: number;
  warmLightColor: string;
}

export const SHELF_THEMES: Record<ShelfThemeId, ShelfTheme> = {
  'nexo-editorial': {
    id: 'nexo-editorial',
    name: 'Nexo Editorial (Papel)',
    woodPrimary: '#6d4429',
    woodSecondary: '#4d2e1a',
    backPanel: '#351f12',
    wallColor: '#EAE5D7',
    ambientIntensity: 0.78,
    warmLightColor: '#ffcf87',
  },
  'nexo-plum': {
    id: 'nexo-plum',
    name: 'Nexo Púrpura',
    woodPrimary: '#4b2d1f',
    woodSecondary: '#311c12',
    backPanel: '#22121b',
    wallColor: '#36112d',
    ambientIntensity: 0.56,
    warmLightColor: '#f5d000',
  },
  'dark-academia': {
    id: 'dark-academia',
    name: 'Nexo Noche',
    woodPrimary: '#2a1d17',
    woodSecondary: '#1b120e',
    backPanel: '#120c09',
    wallColor: '#0D0D0F',
    ambientIntensity: 0.48,
    warmLightColor: '#ffbe55',
  },
};
