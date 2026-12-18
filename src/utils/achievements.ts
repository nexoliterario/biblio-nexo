import {
  BOOKCASE_MODELS,
  type Book,
  type BookcaseModelId,
  type DecorPlacement,
  type MovableDecorId,
} from '../types/book';

export interface DecorItemMeta {
  id: MovableDecorId;
  name: string;
  emoji: string;
  defaultPlacement: DecorPlacement;
  achievementTitle?: string;
  achievementDesc?: string;
}

export interface AchievementStatus {
  decorId: MovableDecorId;
  name: string;
  emoji: string;
  title: string;
  description: string;
  progress: number;
  target: number;
  unlocked: boolean;
}

export const DECOR_CATALOG: Record<MovableDecorId, DecorItemMeta> = {
  candle: {
    id: 'candle',
    name: 'Vela cálida',
    emoji: '🕯️',
    defaultPlacement: { shelfIndex: 0, posX: 0.85 },
  },
  plant: {
    id: 'plant',
    name: 'Planta en maceta',
    emoji: '🪴',
    defaultPlacement: { shelfIndex: 1, posX: 0.85 },
  },
  mug: {
    id: 'mug',
    name: 'Taza de café',
    emoji: '☕',
    defaultPlacement: { shelfIndex: 2, posX: 0.85 },
  },
  mate: {
    id: 'mate',
    name: 'Mate mendocino',
    emoji: '🧉',
    defaultPlacement: { shelfIndex: 2, posX: 0.45 },
    achievementTitle: 'Lector Nexo',
    achievementDesc: 'Sumá tu primer libro del Catálogo Nexo Editorial',
  },
  crystal: {
    id: 'crystal',
    name: 'Cristal amatista',
    emoji: '🔮',
    defaultPlacement: { shelfIndex: 0, posX: 0.45 },
    achievementTitle: 'Voz de la comunidad',
    achievementDesc: 'Publicá tu primera reseña de un libro',
  },
  hourglass: {
    id: 'hourglass',
    name: 'Reloj de arena dorado',
    emoji: '⏳',
    defaultPlacement: { shelfIndex: 1, posX: 0.45 },
    achievementTitle: 'Lector constante',
    achievementDesc: 'Marcá 3 libros como Leídos',
  },
  moonLamp: {
    id: 'moonLamp',
    name: 'Lámpara de luna',
    emoji: '🌙',
    defaultPlacement: { shelfIndex: 3, posX: 0.8 },
    achievementTitle: 'Coleccionista',
    achievementDesc: 'Reuní 8 o más libros en tu biblioteca 3D',
  },
  fireflyJar: {
    id: 'fireflyJar',
    name: 'Frasco de luciérnagas',
    emoji: '✨',
    defaultPlacement: { shelfIndex: 1, posX: -0.75 },
    achievementTitle: 'Cazador de historias',
    achievementDesc: 'Reuní 5 o más libros en tu biblioteca',
  },
  starLamp: {
    id: 'starLamp',
    name: 'Velador de estrella',
    emoji: '🌟',
    defaultPlacement: { shelfIndex: 0, posX: -0.75 },
    achievementTitle: 'Noches de lectura',
    achievementDesc: 'Marcá 2 libros como Leídos',
  },
  neonBook: {
    id: 'neonBook',
    name: 'Neón Libro Luminoso',
    emoji: '💡',
    defaultPlacement: { shelfIndex: 2, posX: -0.7 },
    achievementTitle: 'Embajador Nexo',
    achievementDesc: 'Sumá 2 o más libros de Nexo Editorial',
  },
  quill: {
    id: 'quill',
    name: 'Pluma Dorada Nexo',
    emoji: '✒️',
    defaultPlacement: { shelfIndex: 0, posX: 0.1 },
    achievementTitle: 'Fan de Nexo Editorial',
    achievementDesc: 'Sumá 3 o más títulos de Nexo Editorial',
  },
  cat: {
    id: 'cat',
    name: 'Gatito lector',
    emoji: '🐱',
    defaultPlacement: { shelfIndex: 2, posX: 0.1 },
    achievementTitle: 'Crítico literario',
    achievementDesc: 'Escribí 3 o más reseñas públicas',
  },
};

export const BASE_DECOR_IDS: MovableDecorId[] = ['candle', 'plant', 'mug'];
export const UNLOCKABLE_DECOR_IDS: MovableDecorId[] = [
  'mate',
  'crystal',
  'starLamp',
  'fireflyJar',
  'hourglass',
  'neonBook',
  'moonLamp',
  'quill',
  'cat',
];

export function computeAchievements(books: Book[]): AchievementStatus[] {
  const totalBooks = books.length;
  const readCount = books.filter((b) => b.readingStatus === 'read').length;
  const nexoCount = books.filter((b) => b.isNexoEdition).length;
  const reviewCount = books.filter((b) => (b.review || '').trim().length > 0).length;

  const make = (id: MovableDecorId, progress: number, target: number): AchievementStatus => {
    const meta = DECOR_CATALOG[id];
    return {
      decorId: id,
      name: meta.name,
      emoji: meta.emoji,
      title: meta.achievementTitle || meta.name,
      description: meta.achievementDesc || '',
      progress: Math.min(progress, target),
      target,
      unlocked: progress >= target,
    };
  };

  return [
    make('mate', nexoCount, 1),
    make('crystal', reviewCount, 1),
    make('starLamp', readCount, 2),
    make('fireflyJar', totalBooks, 5),
    make('hourglass', readCount, 3),
    make('neonBook', nexoCount, 2),
    make('moonLamp', totalBooks, 8),
    make('quill', nexoCount, 3),
    make('cat', reviewCount, 3),
  ];
}

export function getUnlockedDecorSet(books: Book[]): Set<MovableDecorId> {
  const unlocked = new Set<MovableDecorId>(BASE_DECOR_IDS);
  for (const ach of computeAchievements(books)) {
    if (ach.unlocked) unlocked.add(ach.decorId);
  }
  return unlocked;
}

export interface BookcaseUnlockStatus {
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
  progress: number;
  target: number;
  unlocked: boolean;
}

export const VIP_ALL_BOOKCASES_USERNAMES = new Set([
  'fernando_cardozo',
  'julieta_p_carrizo',
]);

export function isVipBookcaseUser(username?: string | null): boolean {
  if (!username) return false;
  return VIP_ALL_BOOKCASES_USERNAMES.has(username.trim().toLowerCase().replace(/^@/, ''));
}

/** Counts books scanned/uploaded by the user (excludes starter sample books and 1-click catalog copies without scanned photos) */
export function countScannedUploadedBooks(books: Book[]): number {
  return books.filter((b) => {
    if (b.id.includes('sample-')) return false;
    const hasCustomScanPhoto =
      Boolean(b.spineDataUrl) ||
      Boolean(b.backCoverDataUrl) ||
      (b.coverDataUrl || '').startsWith('data:image/') ||
      (b.coverDataUrl || '').includes('/book-covers/');
    if (b.isNexoEdition && !hasCustomScanPhoto) return false;
    return true;
  }).length;
}

export function computeBookcaseUnlocks(
  books: Book[],
  username?: string | null
): BookcaseUnlockStatus[] {
  const vip = isVipBookcaseUser(username);
  const scannedCount = countScannedUploadedBooks(books);

  return BOOKCASE_MODELS.map((model) => {
    let target = 1;
    let progress = 1;
    if (model.id === 'floating-shelves') {
      target = 2;
      progress = vip ? target : Math.min(scannedCount, target);
    } else if (model.id === 'zigzag') {
      target = 5;
      progress = vip ? target : Math.min(scannedCount, target);
    } else if (model.id === 'led-cabinet') {
      target = 10;
      progress = vip ? target : Math.min(scannedCount, target);
    }
    return {
      ...model,
      progress,
      target,
      unlocked: vip || progress >= target,
    };
  });
}

export function getUnlockedBookcaseSet(
  books: Book[],
  username?: string | null
): Set<BookcaseModelId> {
  const set = new Set<BookcaseModelId>();
  for (const bc of computeBookcaseUnlocks(books, username)) {
    if (bc.unlocked) set.add(bc.id);
  }
  return set;
}

export function getVisibleBookcaseModels(hidden?: BookcaseModelId[]) {
  const hiddenSet = new Set(hidden || []);
  const visible = BOOKCASE_MODELS.filter((m) => !hiddenSet.has(m.id));
  return visible.length > 0 ? visible : [BOOKCASE_MODELS[0]];
}
