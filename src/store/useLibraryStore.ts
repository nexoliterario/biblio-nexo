import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Book, BookDisplayMode, DecorSettings, ReadingStatus, ShelfThemeId } from '../types/book';
import { generateEditorialCover } from '../utils/sampleCovers';
import {
  fetchLiveNexoCatalog,
  NEXO_CATALOG_FALLBACK,
  resolveNexoCoverUrl,
  type NexoCatalogItem,
} from '../services/nexoCatalog';

interface LibraryState {
  books: Book[];
  selectedBookId: string | null;
  themeId: ShelfThemeId;
  decor: DecorSettings;
  geminiApiKey: string;
  isScannerOpen: boolean;
  isSettingsOpen: boolean;
  isCatalogOpen: boolean;
  nexoCatalog: NexoCatalogItem[];
  catalogSource: 'fallback' | 'live';
  isSyncingCatalog: boolean;

  addBook: (book: Omit<Book, 'id' | 'createdAt' | 'order'>) => string;
  addNexoBook: (item: NexoCatalogItem, shelfIndex?: number) => string;
  syncNexoCatalog: () => Promise<void>;
  updateBook: (id: string, patch: Partial<Book>) => void;
  deleteBook: (id: string) => void;
  selectBook: (id: string | null) => void;
  moveBookOrder: (id: string, direction: 'left' | 'right') => void;
  moveBookToShelf: (id: string, shelfIndex: number) => void;
  setDisplayMode: (id: string, mode: BookDisplayMode) => void;
  setReadingStatus: (id: string, status: ReadingStatus) => void;
  setThemeId: (themeId: ShelfThemeId) => void;
  toggleDecor: (key: keyof DecorSettings) => void;
  setGeminiApiKey: (key: string) => void;
  setScannerOpen: (open: boolean) => void;
  setSettingsOpen: (open: boolean) => void;
  setCatalogOpen: (open: boolean) => void;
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
      themeId: 'nexo-editorial',
      decor: {
        candle: true,
        plant: true,
        fairyLights: true,
        mug: true,
      },
      geminiApiKey: import.meta.env.VITE_GEMINI_API_KEY || '',
      isScannerOpen: false,
      isSettingsOpen: false,
      isCatalogOpen: false,
      nexoCatalog: NEXO_CATALOG_FALLBACK,
      catalogSource: 'fallback',
      isSyncingCatalog: false,

      addBook: (bookData) => {
        const id = `book-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        const shelfBooks = get().books.filter((b) => b.shelfIndex === bookData.shelfIndex);
        const maxOrder = shelfBooks.reduce((acc, b) => Math.max(acc, b.order), -1);
        const newBook: Book = {
          ...bookData,
          id,
          order: maxOrder + 1,
          createdAt: Date.now(),
        };
        set((state) => ({
          books: [...state.books, newBook],
          selectedBookId: id,
        }));
        return id;
      },

      addNexoBook: (item, preferredShelf) => {
        const existing = get().books.find((b) => b.nexoId === item.id);
        if (existing) {
          set({ selectedBookId: existing.id });
          return existing.id;
        }
        // Auto-pick the shelf with fewest books if not specified
        const counts = [0, 1, 2].map(
          (idx) => get().books.filter((b) => b.shelfIndex === idx).length
        );
        const autoShelf = counts.indexOf(Math.min(...counts));
        const shelfIndex = preferredShelf !== undefined ? preferredShelf : autoShelf;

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
          shelfIndex,
          displayMode: 'spine',
          nexoId: item.id,
          isNexoEdition: true,
          storeUrl: item.storeUrl,
          genre: item.genre,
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
      },

      deleteBook: (id) => {
        set((state) => ({
          books: state.books.filter((b) => b.id !== id),
          selectedBookId: state.selectedBookId === id ? null : state.selectedBookId,
        }));
      },

      selectBook: (id) => set({ selectedBookId: id }),

      moveBookOrder: (id, direction) => {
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
          return {
            books: state.books.map((b) =>
              orderMap.has(b.id) ? { ...b, order: orderMap.get(b.id)! } : b
            ),
          };
        });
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
      },

      setDisplayMode: (id, displayMode) => {
        set((state) => ({
          books: state.books.map((b) => (b.id === id ? { ...b, displayMode } : b)),
        }));
      },

      setReadingStatus: (id, readingStatus) => {
        set((state) => ({
          books: state.books.map((b) => (b.id === id ? { ...b, readingStatus } : b)),
        }));
      },

      setThemeId: (themeId) => set({ themeId }),

      toggleDecor: (key) =>
        set((state) => ({
          decor: { ...state.decor, [key]: !state.decor[key] },
        })),

      setGeminiApiKey: (geminiApiKey) => set({ geminiApiKey }),
      setScannerOpen: (isScannerOpen) => set({ isScannerOpen }),
      setSettingsOpen: (isSettingsOpen) => set({ isSettingsOpen }),
      setCatalogOpen: (isCatalogOpen) => set({ isCatalogOpen }),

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
      }),
    }
  )
);
