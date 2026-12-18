import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  BOOKCASE_MODELS,
  encodeShelfIndex,
  getBookcaseIndexFromShelf,
  getLocalShelfIndex,
  type Book,
  type BookcaseModelId,
  type BookDisplayMode,
  type DecorPlacement,
  type DecorSettings,
  type MovableDecorId,
  type ReadingStatus,
  type ShelfThemeId,
  type UserProfile,
  type WallpaperId,
  type WoodFinishId,
} from '../types/book';
import {
  computeAchievements,
  computeBookcaseUnlocks,
  DECOR_CATALOG,
  getVisibleBookcaseModels,
  type AchievementStatus,
} from '../utils/achievements';
import { findDuplicateBook } from '../services/socialService';
import { generateEditorialCover } from '../utils/sampleCovers';
import {
  fetchLiveNexoCatalog,
  NEXO_CATALOG_FALLBACK,
  resolveNexoCoverUrl,
  type NexoCatalogItem,
} from '../services/nexoCatalog';
import { supabase } from '../lib/supabase';
import {
  deleteBookCloud,
  fetchPublicLibraryByUsername,
  fetchUserBooksCloud,
  getOrCreateProfile,
  signOutCloud,
  updateUserProfile,
  upsertBookCloud,
} from '../services/cloudSync';

// Simple per-book debounce timers so typing a review doesn't spam DB writes
const syncTimers = new Map<string, ReturnType<typeof setTimeout>>();
let inFlightSessionRefresh: Promise<void> | null = null;

function scheduleBookSync(userId: string, book: Book, delayMs = 350) {
  const prev = syncTimers.get(book.id);
  if (prev) clearTimeout(prev);
  const timer = setTimeout(() => {
    syncTimers.delete(book.id);
    upsertBookCloud(userId, book).catch(() => {});
  }, delayMs);
  syncTimers.set(book.id, timer);
}

interface LibraryState {
  books: Book[];
  selectedBookId: string | null;
  activeBookcaseIndex: number;
  themeId: ShelfThemeId;
  decor: DecorSettings;
  geminiApiKey: string;
  isScannerOpen: boolean;
  spineEditBookId: string | null;
  isSettingsOpen: boolean;
  settingsTab: 'decor' | 'achievements' | 'settings';
  isCatalogOpen: boolean;
  isAccountOpen: boolean;
  isCommunityOpen: boolean;
  isReadingCounterFocused: boolean;
  isEditingCounterNumber: boolean;
  counterScreenRects: {
    minus: { left: number; top: number; width: number; height: number };
    plus: { left: number; top: number; width: number; height: number };
    digits: { left: number; top: number; width: number; height: number };
  } | null;
  storyShareTarget: { mode: 'shelfie' } | { mode: 'review'; book: Book } | null;
  unlockedAchievementIds: MovableDecorId[];
  achievementToast: AchievementStatus | null;
  achievementQueue: AchievementStatus[];
  nexoCatalog: NexoCatalogItem[];
  catalogSource: 'fallback' | 'live';
  isSyncingCatalog: boolean;

  // Cloud auth & profile
  profile: UserProfile | null;
  userEmail: string | null;
  isAuthReady: boolean;

  // Public shared library visitor view (#/@usuario)
  viewingProfile: UserProfile | null;
  viewingBooks: Book[];
  viewingError: string | null;
  isLoadingPublicView: boolean;

  initCloudAuth: () => () => void;
  refreshSession: () => Promise<void>;
  updateMyProfile: (
    patch: Partial<{ username: string; displayName: string; isPublic: boolean }>
  ) => Promise<void>;
  signOut: () => Promise<void>;
  openPublicLibrary: (username: string, focusBookId?: string) => Promise<void>;
  exitPublicLibrary: () => void;

  addBook: (book: Omit<Book, 'id' | 'createdAt' | 'order'>) => string;
  addNexoBook: (item: NexoCatalogItem, shelfIndex?: number) => string;
  copyBookToMyShelf: (book: Book) => string;
  syncNexoCatalog: () => Promise<void>;
  updateBook: (id: string, patch: Partial<Book>) => void;
  deleteBook: (id: string) => void;
  selectBook: (id: string | null) => void;
  setActiveBookcaseIndex: (index: number) => void;
  setPrimaryBookcaseIndex: (index: number) => void;
  toggleBookcaseVisibility: (bookcaseId: BookcaseModelId) => void;
  stepBookcase: (delta: -1 | 1) => void;
  moveBookOrder: (id: string, direction: 'left' | 'right') => void;
  moveBookToShelf: (id: string, shelfIndex: number) => void;
  setDisplayMode: (id: string, mode: BookDisplayMode) => void;
  setReadingStatus: (id: string, status: ReadingStatus) => void;
  setThemeId: (themeId: ShelfThemeId) => void;
  setWoodFinish: (woodFinish: WoodFinishId, bookcaseId?: BookcaseModelId) => void;
  setWallpaperId: (wallpaperId: WallpaperId) => void;
  moveAllBooksToPrimaryBookcase: () => void;
  moveAllDecorToPrimaryBookcase: () => void;
  toggleDecor: (key: MovableDecorId | 'fairyLights') => void;
  setDecorPlacement: (id: MovableDecorId, patch: Partial<DecorPlacement>) => void;
  setGeminiApiKey: (key: string) => void;
  setScannerOpen: (open: boolean) => void;
  openSpineScannerForBook: (bookId: string) => void;
  setSettingsOpen: (open: boolean, tab?: 'decor' | 'achievements' | 'settings') => void;
  setSettingsTab: (tab: 'decor' | 'achievements' | 'settings') => void;
  setCatalogOpen: (open: boolean) => void;
  setAccountOpen: (open: boolean) => void;
  setCommunityOpen: (open: boolean) => void;
  setReadingCounterFocused: (focused: boolean) => void;
  setEditingCounterNumber: (editing: boolean) => void;
  setCounterScreenRects: (
    rects: {
      minus: { left: number; top: number; width: number; height: number };
      plus: { left: number; top: number; width: number; height: number };
      digits: { left: number; top: number; width: number; height: number };
    } | null
  ) => void;
  updateReadingCounter: (patch: { count?: number; name?: string }) => void;
  setStoryShareTarget: (target: { mode: 'shelfie' } | { mode: 'review'; book: Book } | null) => void;
  dismissAchievementToast: () => void;
  checkNewAchievements: () => void;
  resetDemoLibrary: () => void;
}

function createInitialBooks(): Book[] {
  const now = Date.now();
  return [
    {
      id: 'sample-bodoc',
      title: 'Los días del venado',
      author: 'Liliana Bodoc',
      publisher: 'Norma / Saga de los Confines',
      synopsis:
        'En las Tierras Fértiles, los husihuilkes, los señores del sol y los zitzahay viven en armonía hasta que antiguas profecías anuncian la llegada de naves desde el otro lado del mar. El joven Dulkancellin deberá abandonar a su familia y cruzar las montañas para enfrentar a Misáianes, el Hijo de la Muerte.',
      pageCount: 344,
      isbn: '9789875450011',
      coverDataUrl: generateEditorialCover({
        title: 'Los días del venado',
        author: 'Liliana Bodoc',
        subtitle: 'LA SAGA DE LOS CONFINES',
        bgTop: '#193228',
        bgBottom: '#0b1813',
        accent: '#d9a86c',
        textColor: '#f5efe6',
        motif: 'deer',
      }),
      spineColor: '#173026',
      accentColor: '#d9a86c',
      textColor: '#f5efe6',
      sprayedEdgeColor: '#c9975b',
      readingStatus: 'read',
      rating: 5,
      notes: 'Obra maestra de la fantasía épica mendocina.',
      review: 'Una epopeya poética inolvidable con voz propia desde Mendoza para el mundo.',
      shelfIndex: 0,
      order: 0,
      displayMode: 'spine',
      createdAt: now - 60000,
    },
    {
      id: 'sample-borges',
      title: 'Ficciones',
      author: 'Jorge Luis Borges',
      publisher: 'Sur / Debolsillo',
      synopsis:
        'Reúne dos libros fundamentales: El jardín de senderos que se bifurcan y Artificios. Entre bibliotecas infinitas, laberintos temporales, espejos y enciclopedias apócrifas, Borges reinventa los límites entre la realidad, el sueño y la literatura fantástica.',
      pageCount: 218,
      isbn: '9789875666474',
      coverDataUrl: generateEditorialCover({
        title: 'Ficciones',
        author: 'Jorge Luis Borges',
        subtitle: 'CLÁSICOS ARGENTINOS',
        bgTop: '#4a1d1f',
        bgBottom: '#210c0d',
        accent: '#e3b873',
        textColor: '#faf3e7',
        motif: 'labyrinth',
      }),
      spineColor: '#481b1d',
      accentColor: '#e3b873',
      textColor: '#faf3e7',
      readingStatus: 'read',
      rating: 5,
      notes: 'La biblioteca de Babel es literalmente la inspiración de esta app.',
      review: '',
      shelfIndex: 0,
      order: 1,
      displayMode: 'spine',
      createdAt: now - 50000,
    },
    {
      id: 'sample-enriquez',
      title: 'Nuestra parte de noche',
      author: 'Mariana Enríquez',
      publisher: 'Anagrama',
      synopsis:
        'Un padre y su hijo atraviesan la Argentina de la dictadura rumbo a las cataratas del Iguazú. Juan es un médium capaz de invocar a la Oscuridad, y hará todo lo posible por proteger a Gaspar de la Orden secreta que reclama su herencia sobrenatural.',
      pageCount: 668,
      isbn: '9788433998859',
      coverDataUrl: generateEditorialCover({
        title: 'Nuestra parte de noche',
        author: 'Mariana Enríquez',
        subtitle: 'NARRATIVAS HISPÁNICAS',
        bgTop: '#161726',
        bgBottom: '#08080e',
        accent: '#c48b9f',
        textColor: '#f3eef5',
        motif: 'moon',
      }),
      spineColor: '#151624',
      accentColor: '#c48b9f',
      textColor: '#f3eef5',
      sprayedEdgeColor: '#2a1a28',
      readingStatus: 'reading',
      rating: 5,
      notes: 'Atmósfera hipnótica y terror gótico sudamericano.',
      review: '',
      shelfIndex: 0,
      order: 2,
      displayMode: 'front',
      createdAt: now - 40000,
    },
    {
      id: 'sample-cortazar',
      title: 'Rayuela',
      author: 'Julio Cortázar',
      publisher: 'Alfaguara',
      synopsis:
        'El amor turbio de Horacio Oliveira y la Maga, las noches de jazz y filosofía del Club de la Serpiente en París, y el regreso a Buenos Aires en una novela-juego que puede leerse de forma lineal o saltando capítulos siguiendo el tablero de dirección.',
      pageCount: 632,
      isbn: '9789870415596',
      coverDataUrl: generateEditorialCover({
        title: 'Rayuela',
        author: 'Julio Cortázar',
        subtitle: 'EDICIÓN CONMEMORATIVA',
        bgTop: '#1d364d',
        bgBottom: '#0f1d2b',
        accent: '#f2c14e',
        textColor: '#f5f7fa',
        motif: 'hopscotch',
      }),
      spineColor: '#1b344a',
      accentColor: '#f2c14e',
      textColor: '#f5f7fa',
      readingStatus: 'read',
      rating: 4,
      notes: '',
      review: '',
      shelfIndex: 1,
      order: 0,
      displayMode: 'spine',
      createdAt: now - 30000,
    },
    {
      id: 'sample-eternauta',
      title: 'El Eternauta',
      author: 'H. G. Oesterheld',
      publisher: 'Doedytores',
      synopsis:
        'Una noche cualquiera en Vicente López, una nevada silenciosa y fosforescente comienza a caer sobre Buenos Aires, matando instantáneamente a todo aquel que toca. Juan Salvo y sus amigos improvisan trajes aislantes para descubrir que la nieve es solo el comienzo de una invasión.',
      pageCount: 368,
      isbn: '9789879085202',
      coverDataUrl: generateEditorialCover({
        title: 'El Eternauta',
        author: 'H. G. Oesterheld',
        subtitle: 'CIENCIA FICCIÓN',
        bgTop: '#243038',
        bgBottom: '#11171c',
        accent: '#7dd3fc',
        textColor: '#f0f9ff',
        motif: 'snow',
      }),
      spineColor: '#212c33',
      accentColor: '#7dd3fc',
      textColor: '#f0f9ff',
      readingStatus: 'read',
      rating: 5,
      notes: 'Nadie se salva solo.',
      review: '',
      shelfIndex: 1,
      order: 1,
      displayMode: 'spine',
      createdAt: now - 20000,
    },
    {
      id: 'sample-rulfo',
      title: 'Pedro Páramo',
      author: 'Juan Rulfo',
      publisher: 'RM / Fundación Juan Rulfo',
      synopsis:
        'Juan Preciado viaja al pueblo de Comala tras la muerte de su madre para buscar a su padre, un tal Pedro Páramo. Al llegar, descubre un pueblo fantasmal habitado por murmullos, ecos y recuerdos de quienes vivieron bajo el dominio del cacique.',
      pageCount: 132,
      isbn: '9788492480258',
      coverDataUrl: generateEditorialCover({
        title: 'Pedro Páramo',
        author: 'Juan Rulfo',
        subtitle: 'NARRATIVA LATINOAMERICANA',
        bgTop: '#7c3f24',
        bgBottom: '#3c1b0e',
        accent: '#f4d3a1',
        textColor: '#fff6eb',
        motif: 'desert',
      }),
      spineColor: '#753a20',
      accentColor: '#f4d3a1',
      textColor: '#fff6eb',
      readingStatus: 'unread',
      rating: 0,
      notes: '',
      review: '',
      shelfIndex: 1,
      order: 2,
      displayMode: 'stacked',
      createdAt: now - 10000,
    },
  ];
}

export const useLibraryStore = create<LibraryState>()(
  persist(
    (set, get) => ({
      books: createInitialBooks(),
      selectedBookId: null,
      activeBookcaseIndex: 0,
      themeId: 'nexo-editorial',
      decor: {
        candle: true,
        plant: true,
        fairyLights: true,
        mug: true,
        woodFinish: 'dark-wood',
        wallpaperId: 'plain',
      },
      geminiApiKey: import.meta.env.VITE_GEMINI_API_KEY || '',
      isScannerOpen: false,
      spineEditBookId: null,
      isSettingsOpen: false,
      settingsTab: 'decor',
      isCatalogOpen: false,
      isAccountOpen: false,
      isCommunityOpen: false,
      isReadingCounterFocused: false,
      isEditingCounterNumber: false,
      counterScreenRects: null,
      storyShareTarget: null,
      unlockedAchievementIds: ['crystal', 'hourglass', 'starLamp', 'fireflyJar'],
      achievementToast: null,
      achievementQueue: [],
      nexoCatalog: NEXO_CATALOG_FALLBACK,
      catalogSource: 'fallback',
      isSyncingCatalog: false,

      profile: null,
      userEmail: null,
      isAuthReady: false,

      viewingProfile: null,
      viewingBooks: [],
      viewingError: null,
      isLoadingPublicView: false,

      initCloudAuth: () => {
        const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
          // Defer Supabase DB queries outside onAuthStateChange callback to avoid
          // the @supabase/supabase-js v2 auth lock deadlock.
          setTimeout(() => {
            if (!session?.user) {
              set({ profile: null, userEmail: null, isAuthReady: true });
            } else {
              get().refreshSession();
            }
          }, 0);
        });

        get().refreshSession();

        return () => {
          sub.subscription.unsubscribe();
        };
      },

      refreshSession: async () => {
        if (inFlightSessionRefresh) {
          return inFlightSessionRefresh;
        }
        inFlightSessionRefresh = (async () => {
          const { data } = await supabase.auth.getSession();
          const user = data.session?.user ?? null;
          if (!user) {
            set({ profile: null, userEmail: null, isAuthReady: true });
            return;
          }

          const profile = await getOrCreateProfile(user, get().themeId, get().decor);
          const cloudBooks = await fetchUserBooksCloud(user.id);

          if (cloudBooks.length > 0) {
            const primaryIdx = Math.max(
              0,
              Math.min(BOOKCASE_MODELS.length - 1, profile.decor?.primaryBookcaseIndex ?? 0)
            );
            const alreadyUnlockedOnLoad = computeAchievements(cloudBooks)
              .filter((a) => a.unlocked)
              .map((a) => a.decorId);
            set({
              profile,
              userEmail: user.email || null,
              books: cloudBooks,
              themeId: profile.themeId,
              decor: profile.decor,
              unlockedAchievementIds: Array.from(
                new Set([...get().unlockedAchievementIds, ...alreadyUnlockedOnLoad])
              ),
              activeBookcaseIndex: get().viewingProfile ? get().activeBookcaseIndex : primaryIdx,
              isAuthReady: true,
            });
          } else {
            // First login: migrate current local library to the user's cloud account
            const localBooks = get().books;
            set({
              profile,
              userEmail: user.email || null,
              isAuthReady: true,
            });
            const uploaded: Book[] = [];
            for (const b of localBooks) {
              const uniqueBook: Book = {
                ...b,
                id: b.id.startsWith('sample-') ? `${user.id.slice(0, 8)}-${b.id}` : b.id,
              };
              try {
                const synced = await upsertBookCloud(user.id, uniqueBook);
                uploaded.push(synced);
              } catch {
                uploaded.push(uniqueBook);
              }
            }
            if (uploaded.length > 0) {
              set({ books: uploaded });
            }
          }
        })().finally(() => {
          inFlightSessionRefresh = null;
        });

        return inFlightSessionRefresh;
      },

      updateMyProfile: async (patch) => {
        const current = get().profile;
        if (!current) return;
        const updated = await updateUserProfile(current.id, patch);
        set({ profile: updated });
      },

      signOut: async () => {
        await signOutCloud();
        set({ profile: null, userEmail: null, isAccountOpen: false });
      },

      openPublicLibrary: async (username, focusBookId) => {
        set({ isLoadingPublicView: true, viewingError: null, selectedBookId: null });
        try {
          const result = await fetchPublicLibraryByUsername(username);
          if (!result) {
            set({
              viewingProfile: null,
              viewingBooks: [],
              viewingError: `No encontramos una biblioteca pública para @${username}.`,
              isLoadingPublicView: false,
            });
            return;
          }
          const focusedBook = focusBookId
            ? result.books.find((b) => b.id === focusBookId)
            : undefined;
          const visitorStartBookcase = focusedBook
            ? getBookcaseIndexFromShelf(focusedBook.shelfIndex)
            : Math.max(
                0,
                Math.min(
                  BOOKCASE_MODELS.length - 1,
                  result.profile.decor?.primaryBookcaseIndex ?? 0
                )
              );
          set({
            viewingProfile: result.profile,
            viewingBooks: result.books,
            viewingError: null,
            isLoadingPublicView: false,
            selectedBookId: focusBookId || null,
            activeBookcaseIndex: visitorStartBookcase,
          });
        } catch {
          set({
            viewingProfile: null,
            viewingBooks: [],
            viewingError: 'No pudimos cargar esa biblioteca en este momento.',
            isLoadingPublicView: false,
          });
        }
      },

      exitPublicLibrary: () => {
        const myPrimary = Math.max(
          0,
          Math.min(BOOKCASE_MODELS.length - 1, get().decor.primaryBookcaseIndex ?? 0)
        );
        set({
          viewingProfile: null,
          viewingBooks: [],
          viewingError: null,
          selectedBookId: null,
          activeBookcaseIndex: myPrimary,
        });
        if (window.location.hash.startsWith('#/@')) {
          window.history.replaceState(null, '', window.location.pathname + window.location.search);
        }
      },

      addBook: (bookData) => {
        const existing = findDuplicateBook(get().books, bookData);
        if (existing) {
          set({ selectedBookId: existing.id });
          return existing.id;
        }
        const profile = get().profile;
        const prefix = profile ? profile.id.slice(0, 8) : 'book';
        const id = `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const shelfBooks = get().books.filter((b) => b.shelfIndex === bookData.shelfIndex);
        const maxOrder = shelfBooks.reduce((acc, b) => Math.max(acc, b.order), -1);
        const newBook: Book = {
          ...bookData,
          review: bookData.review || '',
          id,
          order: maxOrder + 1,
          createdAt: Date.now(),
        };
        set((state) => ({
          books: [...state.books, newBook],
          selectedBookId: id,
        }));
        if (profile) {
          upsertBookCloud(profile.id, newBook)
            .then((synced) => {
              if (synced.coverDataUrl !== newBook.coverDataUrl) {
                set((state) => ({
                  books: state.books.map((b) => (b.id === id ? synced : b)),
                }));
              }
            })
            .catch(() => {});
        }
        get().checkNewAchievements();
        return id;
      },

      addNexoBook: (item, preferredShelf) => {
        const existing = findDuplicateBook(get().books, {
          nexoId: item.id,
          title: item.title,
          author: item.author,
        });
        if (existing) {
          set({ selectedBookId: existing.id });
          return existing.id;
        }
        const activeIdx = get().activeBookcaseIndex;
        const unlocks = computeBookcaseUnlocks(get().books, get().profile?.username);
        const targetBookcase = unlocks[activeIdx]?.unlocked ? activeIdx : 0;
        const counts = [0, 1, 2, 3].map(
          (localIdx) =>
            get().books.filter(
              (b) => b.shelfIndex === encodeShelfIndex(targetBookcase, localIdx)
            ).length
        );
        const autoLocalShelf = counts.indexOf(Math.min(...counts));
        const shelfIndex =
          preferredShelf !== undefined
            ? preferredShelf
            : encodeShelfIndex(targetBookcase, autoLocalShelf);

        return get().addBook({
          title: item.title,
          author: item.author,
          publisher: 'Nexo Editorial',
          synopsis: item.synopsis,
          pageCount: item.pageCount,
          coverDataUrl: resolveNexoCoverUrl(item.coverUrl),
          spineColor: item.spineColor,
          accentColor: item.accentColor,
          textColor: item.textColor,
          readingStatus: 'unread',
          rating: 0,
          notes: '',
          review: '',
          shelfIndex,
          displayMode: 'spine',
          nexoId: item.id,
          isNexoEdition: true,
          storeUrl: item.storeUrl,
          genre: item.genre,
        });
      },

      copyBookToMyShelf: (source) => {
        const existing = findDuplicateBook(get().books, source);
        if (existing) {
          return existing.id;
        }
        const counts = [0, 1, 2].map(
          (idx) => get().books.filter((b) => b.shelfIndex === idx).length
        );
        const autoShelf = counts.indexOf(Math.min(...counts));
        return get().addBook({
          title: source.title,
          author: source.author,
          publisher: source.publisher,
          synopsis: source.synopsis,
          pageCount: source.pageCount,
          isbn: source.isbn,
          coverDataUrl: source.coverDataUrl,
          spineDataUrl: source.spineDataUrl,
          backCoverDataUrl: source.backCoverDataUrl,
          spineColor: source.spineColor,
          accentColor: source.accentColor,
          textColor: source.textColor,
          sprayedEdgeColor: source.sprayedEdgeColor,
          readingStatus: 'unread',
          rating: 0,
          notes: '',
          review: '',
          shelfIndex: autoShelf,
          displayMode: 'spine',
          nexoId: source.nexoId,
          isNexoEdition: source.isNexoEdition,
          storeUrl: source.storeUrl,
          genre: source.genre,
        });
      },

      syncNexoCatalog: async () => {
        if (get().isSyncingCatalog) return;
        set({ isSyncingCatalog: true });
        try {
          const { items, source } = await fetchLiveNexoCatalog();
          set({ nexoCatalog: items, catalogSource: source });
        } finally {
          set({ isSyncingCatalog: false });
        }
      },

      updateBook: (id, patch) => {
        set((state) => ({
          books: state.books.map((b) => (b.id === id ? { ...b, ...patch } : b)),
        }));
        const profile = get().profile;
        const updated = get().books.find((b) => b.id === id);
        if (profile && updated) {
          scheduleBookSync(profile.id, updated);
        }
        get().checkNewAchievements();
      },

      deleteBook: (id) => {
        set((state) => ({
          books: state.books.filter((b) => b.id !== id),
          selectedBookId: state.selectedBookId === id ? null : state.selectedBookId,
        }));
        if (get().profile) {
          deleteBookCloud(id).catch(() => {});
        }
      },

      selectBook: (id) => {
        if (!id) {
          set({ selectedBookId: null });
          return;
        }
        const state = get();
        const activeList = state.viewingProfile ? state.viewingBooks : state.books;
        const found = activeList.find((b) => b.id === id);
        if (found) {
          set({
            selectedBookId: id,
            activeBookcaseIndex: getBookcaseIndexFromShelf(found.shelfIndex),
          });
        } else {
          set({ selectedBookId: id });
        }
      },

      setActiveBookcaseIndex: (index) => {
        const clamped = Math.max(0, Math.min(BOOKCASE_MODELS.length - 1, index));
        set({ activeBookcaseIndex: clamped, selectedBookId: null });
      },

      setPrimaryBookcaseIndex: (index) => {
        const clamped = Math.max(0, Math.min(BOOKCASE_MODELS.length - 1, index));
        const current = get().decor;
        const targetModel = BOOKCASE_MODELS[clamped];
        // Ensure the chosen primary bookcase is visible
        const nextHidden = (current.hiddenBookcases || []).filter((id) => id !== targetModel?.id);
        const nextDecor: DecorSettings = {
          ...current,
          primaryBookcaseIndex: clamped,
          hiddenBookcases: nextHidden,
        };
        set({ decor: nextDecor, activeBookcaseIndex: clamped });
        const profile = get().profile;
        if (profile) {
          updateUserProfile(profile.id, { decor: nextDecor })
            .then((p) => set({ profile: p }))
            .catch(() => {});
        }
      },

      toggleBookcaseVisibility: (bookcaseId) => {
        const current = get().decor;
        const hiddenSet = new Set<BookcaseModelId>(current.hiddenBookcases || []);
        const isCurrentlyHidden = hiddenSet.has(bookcaseId);

        if (isCurrentlyHidden) {
          hiddenSet.delete(bookcaseId);
        } else {
          // Always keep at least 1 bookcase visible in the room
          const visibleCount = BOOKCASE_MODELS.filter((m) => !hiddenSet.has(m.id)).length;
          if (visibleCount <= 1) return;
          hiddenSet.add(bookcaseId);
        }

        const nextHidden = Array.from(hiddenSet);
        const visibleModels = getVisibleBookcaseModels(nextHidden);
        let nextActive = get().activeBookcaseIndex;
        let nextPrimary = current.primaryBookcaseIndex ?? 0;

        if (!visibleModels.some((m) => m.index === nextActive)) {
          nextActive = visibleModels[0].index;
        }
        if (!visibleModels.some((m) => m.index === nextPrimary)) {
          nextPrimary = visibleModels[0].index;
        }

        const nextDecor: DecorSettings = {
          ...current,
          hiddenBookcases: nextHidden,
          primaryBookcaseIndex: nextPrimary,
        };
        set({ decor: nextDecor, activeBookcaseIndex: nextActive });
        const profile = get().profile;
        if (profile) {
          updateUserProfile(profile.id, { decor: nextDecor })
            .then((p) => set({ profile: p }))
            .catch(() => {});
        }
      },

      stepBookcase: (delta) => {
        const state = get();
        const activeDecor = state.viewingProfile ? state.viewingProfile.decor : state.decor;
        const visibleModels = getVisibleBookcaseModels(activeDecor?.hiddenBookcases);
        if (visibleModels.length <= 1) return;
        const pos = visibleModels.findIndex((m) => m.index === state.activeBookcaseIndex);
        const safePos = pos === -1 ? 0 : pos;
        const nextPos = (safePos + delta + visibleModels.length) % visibleModels.length;
        set({ activeBookcaseIndex: visibleModels[nextPos].index, selectedBookId: null });
      },

      moveBookOrder: (id, direction) => {
        const affected: Book[] = [];
        set((state) => {
          const target = state.books.find((b) => b.id === id);
          if (!target) return state;
          const shelfBooks = state.books
            .filter((b) => b.shelfIndex === target.shelfIndex)
            .sort((a, b) => a.order - b.order);
          const idx = shelfBooks.findIndex((b) => b.id === id);
          const swapIdx = direction === 'left' ? idx - 1 : idx + 1;
          if (swapIdx < 0 || swapIdx >= shelfBooks.length) return state;

          const reordered = [...shelfBooks];
          const [moved] = reordered.splice(idx, 1);
          reordered.splice(swapIdx, 0, moved);

          const orderMap = new Map(reordered.map((b, i) => [b.id, i]));
          const nextBooks = state.books.map((b) => {
            if (orderMap.has(b.id)) {
              const nb = { ...b, order: orderMap.get(b.id)! };
              affected.push(nb);
              return nb;
            }
            return b;
          });
          return { books: nextBooks };
        });

        const profile = get().profile;
        if (profile) {
          affected.forEach((b) => scheduleBookSync(profile.id, b, 250));
        }
      },

      moveBookToShelf: (id, shelfIndex) => {
        set((state) => {
          const target = state.books.find((b) => b.id === id);
          if (!target || target.shelfIndex === shelfIndex) return state;
          const destBooks = state.books.filter((b) => b.shelfIndex === shelfIndex);
          const maxOrder = destBooks.reduce((acc, b) => Math.max(acc, b.order), -1);
          return {
            books: state.books.map((b) =>
              b.id === id ? { ...b, shelfIndex, order: maxOrder + 1 } : b
            ),
          };
        });
        const profile = get().profile;
        const updated = get().books.find((b) => b.id === id);
        if (profile && updated) {
          scheduleBookSync(profile.id, updated, 200);
        }
      },

      setDisplayMode: (id, displayMode) => {
        get().updateBook(id, { displayMode });
      },

      setReadingStatus: (id, readingStatus) => {
        get().updateBook(id, { readingStatus });
      },

      setThemeId: (themeId) => {
        set({ themeId });
        const profile = get().profile;
        if (profile) {
          updateUserProfile(profile.id, { themeId })
            .then((p) => set({ profile: p }))
            .catch(() => {});
        }
      },

      setWoodFinish: (woodFinish, bookcaseId) => {
        const current = get().decor;
        const targetId =
          bookcaseId || BOOKCASE_MODELS[get().activeBookcaseIndex]?.id || 'classic';
        const nextDecor: DecorSettings = {
          ...current,
          bookcaseWoodFinishes: {
            ...(current.bookcaseWoodFinishes || {}),
            [targetId]: woodFinish,
          },
        };
        set({ decor: nextDecor });
        const profile = get().profile;
        if (profile) {
          updateUserProfile(profile.id, { decor: nextDecor })
            .then((p) => set({ profile: p }))
            .catch(() => {});
        }
      },

      moveAllBooksToPrimaryBookcase: () => {
        const primaryIdx = Math.max(
          0,
          Math.min(BOOKCASE_MODELS.length - 1, get().decor.primaryBookcaseIndex ?? 0)
        );
        const changed: Book[] = [];
        const nextBooks = get().books.map((b) => {
          const currentBc = getBookcaseIndexFromShelf(b.shelfIndex);
          if (currentBc === primaryIdx) return b;
          const localShelf = getLocalShelfIndex(b.shelfIndex);
          const updated = { ...b, shelfIndex: encodeShelfIndex(primaryIdx, localShelf) };
          changed.push(updated);
          return updated;
        });
        set({ books: nextBooks, activeBookcaseIndex: primaryIdx, selectedBookId: null });
        const profile = get().profile;
        if (profile && changed.length > 0) {
          changed.forEach((b) => scheduleBookSync(profile.id, b, 250));
        }
      },

      moveAllDecorToPrimaryBookcase: () => {
        const current = get().decor;
        const primaryIdx = Math.max(
          0,
          Math.min(BOOKCASE_MODELS.length - 1, current.primaryBookcaseIndex ?? 0)
        );
        const allIds = Object.keys(DECOR_CATALOG) as MovableDecorId[];
        const nextPlacements: Partial<Record<MovableDecorId, DecorPlacement>> = {
          ...(current.placements || {}),
        };
        for (const id of allIds) {
          if (!current[id]) continue;
          const prev = current.placements?.[id] || DECOR_CATALOG[id].defaultPlacement;
          const localShelf = getLocalShelfIndex(prev.shelfIndex);
          nextPlacements[id] = {
            shelfIndex: encodeShelfIndex(primaryIdx, localShelf),
            posX: prev.posX,
          };
        }
        const nextDecor: DecorSettings = { ...current, placements: nextPlacements };
        set({ decor: nextDecor, activeBookcaseIndex: primaryIdx });
        const profile = get().profile;
        if (profile) {
          updateUserProfile(profile.id, { decor: nextDecor })
            .then((p) => set({ profile: p }))
            .catch(() => {});
        }
      },

      setWallpaperId: (wallpaperId) => {
        const current = get().decor;
        const nextDecor: DecorSettings = { ...current, wallpaperId };
        set({ decor: nextDecor });
        const profile = get().profile;
        if (profile) {
          updateUserProfile(profile.id, { decor: nextDecor })
            .then((p) => set({ profile: p }))
            .catch(() => {});
        }
      },

      toggleDecor: (key) => {
        const current = get().decor;
        const nextDecor: DecorSettings = { ...current, [key]: !current[key] };
        set({ decor: nextDecor });
        const profile = get().profile;
        if (profile) {
          updateUserProfile(profile.id, { decor: nextDecor })
            .then((p) => set({ profile: p }))
            .catch(() => {});
        }
      },

      setDecorPlacement: (id, patch) => {
        const current = get().decor;
        const prevPlacement = current.placements?.[id] || DECOR_CATALOG[id].defaultPlacement;
        const nextPlacement: DecorPlacement = {
          shelfIndex: patch.shelfIndex ?? prevPlacement.shelfIndex,
          posX: patch.posX !== undefined ? Math.max(-1, Math.min(1, patch.posX)) : prevPlacement.posX,
        };
        const nextDecor: DecorSettings = {
          ...current,
          [id]: true,
          placements: {
            ...(current.placements || {}),
            [id]: nextPlacement,
          },
        };
        set({ decor: nextDecor });
        const profile = get().profile;
        if (profile) {
          updateUserProfile(profile.id, { decor: nextDecor })
            .then((p) => set({ profile: p }))
            .catch(() => {});
        }
      },

      setGeminiApiKey: (geminiApiKey) => set({ geminiApiKey }),
      setScannerOpen: (isScannerOpen) =>
        set({ isScannerOpen, spineEditBookId: isScannerOpen ? null : null }),
      openSpineScannerForBook: (bookId) =>
        set({ isScannerOpen: true, spineEditBookId: bookId }),
      setSettingsOpen: (isSettingsOpen, tab) =>
        set((state) => ({
          isSettingsOpen,
          settingsTab: tab ?? state.settingsTab,
          selectedBookId: isSettingsOpen ? null : state.selectedBookId,
        })),
      setSettingsTab: (settingsTab) => set({ settingsTab }),
      setCatalogOpen: (isCatalogOpen) => set({ isCatalogOpen }),
      setAccountOpen: (isAccountOpen) => set({ isAccountOpen }),
      setCommunityOpen: (isCommunityOpen) => set({ isCommunityOpen }),
      setReadingCounterFocused: (isReadingCounterFocused) =>
        set((state) => ({
          isReadingCounterFocused,
          isEditingCounterNumber: false,
          counterScreenRects: isReadingCounterFocused ? state.counterScreenRects : null,
          selectedBookId: isReadingCounterFocused ? null : state.selectedBookId,
          isSettingsOpen: isReadingCounterFocused ? false : state.isSettingsOpen,
        })),
      setEditingCounterNumber: (isEditingCounterNumber) => set({ isEditingCounterNumber }),
      setCounterScreenRects: (counterScreenRects) => set({ counterScreenRects }),
      updateReadingCounter: (patch) => {
        const current = get().decor;
        const nextDecor: DecorSettings = {
          ...current,
          ...(patch.count !== undefined
            ? { readingCounterCount: Math.max(0, Math.min(999, Math.floor(patch.count))) }
            : {}),
          ...(patch.name !== undefined ? { readingCounterName: patch.name.slice(0, 36) } : {}),
        };
        set({ decor: nextDecor });
        const profile = get().profile;
        if (profile) {
          updateUserProfile(profile.id, { decor: nextDecor })
            .then((p) => set({ profile: p }))
            .catch(() => {});
        }
      },
      setStoryShareTarget: (storyShareTarget) => set({ storyShareTarget }),
      dismissAchievementToast: () =>
        set((state) => {
          const [next, ...rest] = state.achievementQueue;
          return {
            achievementToast: next || null,
            achievementQueue: rest,
          };
        }),

      checkNewAchievements: () => {
        const currentAchievements = computeAchievements(get().books);
        const alreadyKnown = new Set(get().unlockedAchievementIds);
        const newlyUnlocked = currentAchievements.filter(
          (a) => a.unlocked && !alreadyKnown.has(a.decorId)
        );
        if (newlyUnlocked.length > 0) {
          const currentToast = get().achievementToast;
          const nextToast = currentToast || newlyUnlocked[0];
          const extraToQueue = currentToast ? newlyUnlocked : newlyUnlocked.slice(1);
          set({
            unlockedAchievementIds: [
              ...get().unlockedAchievementIds,
              ...newlyUnlocked.map((a) => a.decorId),
            ],
            achievementToast: nextToast,
            achievementQueue: [...get().achievementQueue, ...extraToQueue],
          });
        }
      },

      resetDemoLibrary: () =>
        set({
          books: createInitialBooks(),
          selectedBookId: null,
        }),
    }),
    {
      name: 'nexo-library-3d-v1',
      partialize: (state) => ({
        books: state.books,
        themeId: state.themeId,
        decor: state.decor,
        geminiApiKey: state.geminiApiKey,
        unlockedAchievementIds: state.unlockedAchievementIds,
      }),
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        // Silently register achievements already earned before this session so future toasts
        // always announce the exact achievement the reader just unlocked!
        const alreadyEarned = computeAchievements(state.books || [])
          .filter((a) => a.unlocked)
          .map((a) => a.decorId);
        state.unlockedAchievementIds = Array.from(
          new Set([...(state.unlockedAchievementIds || []), ...alreadyEarned])
        );
        if (!state.viewingProfile) {
          const primaryIdx = Math.max(
            0,
            Math.min(BOOKCASE_MODELS.length - 1, state.decor?.primaryBookcaseIndex ?? 0)
          );
          state.activeBookcaseIndex = primaryIdx;
        }
      },
    }
  )
);
