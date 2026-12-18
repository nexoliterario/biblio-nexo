import { useEffect, useMemo, useState } from 'react';
import { Check, ExternalLink, Plus, RefreshCw, Search, Sparkles, X } from 'lucide-react';
import { useLibraryStore } from '../store/useLibraryStore';
import { findDuplicateBook } from '../services/socialService';
import { isNexoReaderUrl, resolveNexoCoverUrl } from '../services/nexoCatalog';
import { encodeShelfIndex } from '../types/book';
import { computeBookcaseUnlocks } from '../utils/achievements';

const CATEGORIES = [
  { id: 'all', label: 'Todos' },
  { id: 'nexoreader', label: '📖 NexoReader' },
  { id: 'fantasia-scifi', label: 'Fantasía & Sci-Fi' },
  { id: 'terror', label: 'Terror' },
  { id: 'ficcion', label: 'Ficción' },
  { id: 'poesia', label: 'Poesía' },
  { id: 'romance', label: 'Romance & Juvenil' },
];

export function NexoCatalogModal() {
  const isOpen = useLibraryStore((s) => s.isCatalogOpen);
  const setOpen = useLibraryStore((s) => s.setCatalogOpen);
  const books = useLibraryStore((s) => s.books);
  const profile = useLibraryStore((s) => s.profile);
  const nexoCatalog = useLibraryStore((s) => s.nexoCatalog);
  const catalogSource = useLibraryStore((s) => s.catalogSource);
  const isSyncingCatalog = useLibraryStore((s) => s.isSyncingCatalog);
  const syncNexoCatalog = useLibraryStore((s) => s.syncNexoCatalog);
  const addNexoBook = useLibraryStore((s) => s.addNexoBook);
  const selectBook = useLibraryStore((s) => s.selectBook);
  const activeBookcaseIndex = useLibraryStore((s) => s.activeBookcaseIndex);

  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');

  // Auto-sync live catalog CSV when opening modal
  useEffect(() => {
    if (isOpen && catalogSource === 'fallback') {
      syncNexoCatalog();
    }
  }, [isOpen, catalogSource, syncNexoCatalog]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return nexoCatalog.filter((item) => {
      if (activeCategory === 'nexoreader') {
        if (!isNexoReaderUrl(item.storeUrl)) return false;
      } else if (activeCategory !== 'all' && item.categoryKey !== activeCategory) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.author.toLowerCase().includes(q) ||
        item.genre.toLowerCase().includes(q)
      );
    });
  }, [nexoCatalog, query, activeCategory]);

  const handleAddFeatured = () => {
    const unlocks = computeBookcaseUnlocks(books, profile?.username);
    const targetBc = unlocks[activeBookcaseIndex]?.unlocked ? activeBookcaseIndex : 0;
    const featured = nexoCatalog
      .filter((b) => !findDuplicateBook(books, { nexoId: b.id, title: b.title, author: b.author }))
      .slice(0, 5);
    featured.forEach((item, idx) => {
      addNexoBook(item, encodeShelfIndex(targetBc, idx % 4));
    });
    selectBook(null);
    setOpen(false);
  };

  if (!isOpen) return null;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D0D0F]/75 backdrop-blur-sm p-3 sm:p-5"
    >
      <div className="w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden nexo-card-cream text-[#1C1C22]">
        {/* Header */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 px-5 py-4 bg-[#901D78] nexo-chevron-bg text-white border-b-2 border-[#0D0D0F]">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-[4px] bg-[#0D0D0F] font-mono-nexo text-[10px] uppercase tracking-[0.09em] mb-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#F5D000]" />
              <span>
                CATÁLOGO OFICIAL NEXO EDITORIAL · {nexoCatalog.length} TÍTULOS ·{' '}
                {catalogSource === 'live' ? 'SINCRONIZADO EN VIVO' : 'CATÁLOGO INTEGRADO'}
              </span>
            </div>
            <h2 className="font-display text-2xl font-bold uppercase tracking-tight leading-none">
              Sumar libros de Nexo a tu estante 3D
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => syncNexoCatalog()}
              disabled={isSyncingCatalog}
              className="nexo-btn bg-white text-[#0D0D0F] px-3 py-1.5 text-xs flex items-center gap-1.5"
              title="Sincronizar con la planilla en vivo de nexoliterario.com"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncingCatalog ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Sincronizar</span>
            </button>
            <button
              onClick={handleAddFeatured}
              className="nexo-btn nexo-btn-yellow px-3.5 py-1.5 text-xs flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Sumar 5 destacados
            </button>
            <button
              onClick={() => setOpen(false)}
              className="nexo-icon-btn w-9 h-9 flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="shrink-0 px-5 py-3.5 bg-[#EAE5D7] border-b-2 border-[#0D0D0F] flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`px-3 py-1.5 rounded-[6px] text-xs font-display font-bold border-2 border-[#0D0D0F] transition cursor-pointer ${
                  activeCategory === cat.id
                    ? 'bg-[#0D0D0F] text-[#F5D000]'
                    : 'bg-white text-[#1C1C22] hover:bg-[#F7EAF4]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-64">
            <Search className="w-4 h-4 text-[#5A5A66] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar título o autor..."
              className="w-full rounded-[8px] bg-white border-2 border-[#0D0D0F] pl-9 pr-3 py-1.5 text-xs text-[#1C1C22] placeholder:text-[#5A5A66]/70 focus:outline-none focus:border-[#901D78]"
            />
          </div>
        </div>

        {/* Catalog Grid */}
        <div className="flex-1 overflow-y-auto p-5">
          {filtered.length === 0 ? (
            <div className="text-center py-12 text-sm text-[#5A5A66]">
              No encontramos libros con ese filtro.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtered.map((item) => {
                const existingBook = findDuplicateBook(books, {
                  nexoId: item.id,
                  title: item.title,
                  author: item.author,
                });
                const isAdded = Boolean(existingBook);
                return (
                  <div
                    key={item.id}
                    className="nexo-card p-3.5 flex flex-col justify-between gap-3 hover:-translate-y-0.5 transition"
                  >
                    <div className="flex gap-3.5">
                      <div className="w-20 h-28 shrink-0 rounded-[6px] overflow-hidden border-2 border-[#0D0D0F] bg-[#EAE5D7]">
                        <img
                          src={resolveNexoCoverUrl(item.coverUrl)}
                          alt={item.title}
                          loading="lazy"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className="inline-block font-mono-nexo text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded-[3px] bg-[#F7EAF4] text-[#901D78] border border-[#901D78]/30 mb-1">
                          {item.badge}
                        </span>
                        <h3 className="font-display font-bold text-base text-[#0D0D0F] leading-snug line-clamp-2">
                          {item.title}
                        </h3>
                        <p className="text-xs font-medium text-[#5A5A66] truncate mt-0.5">
                          {item.author}
                        </p>
                        <p className="text-[11px] text-[#5A5A66]/85 mt-1">{item.genre}</p>
                      </div>
                    </div>

                    <p className="text-xs text-[#1C1C22]/85 leading-relaxed line-clamp-3">
                      {item.synopsis}
                    </p>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#0D0D0F]/10">
                      <a
                        href={item.storeUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[11px] font-mono-nexo text-[#5A5A66] hover:text-[#901D78] flex items-center gap-1"
                      >
                        {isNexoReaderUrl(item.storeUrl) ? 'Leer en NexoReader' : 'Tienda'}{' '}
                        <ExternalLink className="w-3 h-3" />
                      </a>

                      {isAdded ? (
                        <button
                          onClick={() => {
                            if (existingBook) selectBook(existingBook.id);
                            setOpen(false);
                          }}
                          className="px-3 py-1.5 rounded-[6px] bg-[#EAE5D7] border-2 border-[#0D0D0F] text-xs font-display font-bold text-[#0D0D0F] flex items-center gap-1 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5 text-[#901D78]" />
                          En tu estante
                        </button>
                      ) : (
                        <button
                          onClick={() => addNexoBook(item)}
                          className="nexo-btn nexo-btn-primary px-3 py-1.5 text-xs flex items-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Sumar 3D
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
