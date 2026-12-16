import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ExternalLink,
  Layers,
  LayoutGrid,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useLibraryStore } from '../store/useLibraryStore';
import type { BookDisplayMode, ReadingStatus } from '../types/book';

const STATUS_OPTIONS: Array<{ id: ReadingStatus; label: string }> = [
  { id: 'unread', label: 'Pendiente' },
  { id: 'reading', label: 'Leyendo' },
  { id: 'read', label: 'Leído' },
];

const DISPLAY_OPTIONS: Array<{ id: BookDisplayMode; label: string }> = [
  { id: 'spine', label: 'Lomo' },
  { id: 'front', label: 'Portada' },
  { id: 'stacked', label: 'Apilado' },
];

export function BookInspectorPanel() {
  const books = useLibraryStore((s) => s.books);
  const selectedBookId = useLibraryStore((s) => s.selectedBookId);
  const selectBook = useLibraryStore((s) => s.selectBook);
  const updateBook = useLibraryStore((s) => s.updateBook);
  const deleteBook = useLibraryStore((s) => s.deleteBook);
  const moveBookOrder = useLibraryStore((s) => s.moveBookOrder);
  const moveBookToShelf = useLibraryStore((s) => s.moveBookToShelf);
  const setDisplayMode = useLibraryStore((s) => s.setDisplayMode);
  const setReadingStatus = useLibraryStore((s) => s.setReadingStatus);

  const book = books.find((b) => b.id === selectedBookId);
  if (!book) return null;

  return (
    <aside className="fixed inset-x-0 bottom-0 max-h-[56dvh] rounded-t-[18px] border-t-2 border-x-2 border-[#0D0D0F] bg-[#F4F1E8] shadow-[0_-6px_0_#0D0D0F] md:inset-x-auto md:right-5 md:top-[88px] md:bottom-4 md:max-h-none md:w-[385px] md:rounded-[12px] md:border-2 md:shadow-[5px_5px_0_#0D0D0F] z-30 flex flex-col overflow-hidden text-[#1C1C22]">
      {/* Nexo Purple Editorial Header */}
      <div className="bg-[#901D78] nexo-chevron-bg text-white px-4 md:px-5 py-3 md:py-4 border-b-2 border-[#0D0D0F] flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] bg-[#0D0D0F] font-mono-nexo text-[10px] uppercase tracking-[0.09em] text-white mb-1.5 max-w-full">
            <span className="w-1.5 h-1.5 rounded-full bg-[#F5D000] shrink-0" />
            <span className="truncate">{book.author}</span>
          </div>
          <h2 className="font-display text-2xl font-bold leading-tight text-white">
            {book.title}
          </h2>
          <p className="text-xs text-white/80 mt-1">
            {book.pageCount} páginas{book.publisher ? ` · ${book.publisher}` : ''}
          </p>
          {book.isNexoEdition && (
            <span className="inline-block mt-2 px-2 py-0.5 rounded-[4px] bg-[#F5D000] text-[#0D0D0F] font-mono-nexo text-[10px] font-bold uppercase tracking-wider">
              ✦ EDICIÓN NEXO EDITORIAL
            </span>
          )}
        </div>
        <button
          onClick={() => selectBook(null)}
          className="nexo-icon-btn w-8 h-8 flex items-center justify-center shrink-0"
          title="Devolver al estante"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable body */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
        {/* Reading Status & Rating */}
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-1.5">
            {STATUS_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                onClick={() => setReadingStatus(book.id, opt.id)}
                className={`py-1.5 rounded-[6px] text-xs font-display font-bold border-2 border-[#0D0D0F] transition cursor-pointer ${
                  book.readingStatus === opt.id
                    ? 'bg-[#F5D000] text-[#0D0D0F] shadow-[2px_2px_0_#0D0D0F]'
                    : 'bg-white text-[#1C1C22] hover:bg-[#F7EAF4]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between bg-white px-3.5 py-2 rounded-[8px] border-2 border-[#0D0D0F]">
            <span className="font-mono-nexo text-[11px] uppercase tracking-wider text-[#5A5A66]">
              Calificación
            </span>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  onClick={() =>
                    updateBook(book.id, { rating: book.rating === star ? 0 : star })
                  }
                  className="p-0.5 hover:scale-110 transition cursor-pointer"
                >
                  <Star
                    className={`w-4 h-4 ${
                      star <= book.rating
                        ? 'fill-[#F5D000] text-[#0D0D0F]'
                        : 'text-[#5A5A66]/40'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Synopsis */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 font-mono-nexo text-[11px] font-bold text-[#901D78] uppercase tracking-[0.09em]">
              <BookOpen className="w-3.5 h-3.5" />
              Sinopsis
            </div>
            {book.storeUrl && (
              <a
                href={book.storeUrl}
                target="_blank"
                rel="noreferrer"
                className="font-mono-nexo text-[10px] font-bold text-[#901D78] hover:underline flex items-center gap-1"
              >
                TIENDA NEXO <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
          <p className="text-sm text-[#1C1C22] leading-relaxed whitespace-pre-line bg-white rounded-[10px] p-3.5 border-2 border-[#0D0D0F] shadow-[3px_3px_0_#0D0D0F]">
            {book.synopsis || 'Sin sinopsis cargada.'}
          </p>
        </div>

        {/* 3D Placement Controls */}
        <div className="space-y-3 pt-2 border-t-2 border-[#0D0D0F]/15">
          <div className="flex items-center gap-1.5 font-mono-nexo text-[11px] font-bold text-[#901D78] uppercase tracking-[0.09em]">
            <LayoutGrid className="w-3.5 h-3.5" />
            Acomodar en el estante 3D
          </div>

          {/* Orientation */}
          <div className="grid grid-cols-3 gap-1.5">
            {DISPLAY_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                onClick={() => setDisplayMode(book.id, opt.id)}
                className={`py-2 rounded-[6px] text-xs font-display font-bold border-2 border-[#0D0D0F] transition cursor-pointer ${
                  book.displayMode === opt.id
                    ? 'bg-[#901D78] text-white shadow-[2px_2px_0_#0D0D0F]'
                    : 'bg-white text-[#1C1C22] hover:bg-[#F7EAF4]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Shelf selector */}
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#5A5A66] flex items-center gap-1">
              <Layers className="w-3.5 h-3.5" /> Estante
            </span>
            <div className="flex gap-1.5">
              {[0, 1, 2, 3].map((idx) => (
                <button
                  key={idx}
                  onClick={() => moveBookToShelf(book.id, idx)}
                  className={`px-2.5 py-1.5 rounded-[6px] text-xs font-display font-bold border-2 border-[#0D0D0F] transition cursor-pointer ${
                    book.shelfIndex === idx
                      ? 'bg-[#0D0D0F] text-[#F5D000]'
                      : 'bg-white text-[#1C1C22] hover:bg-[#EAE5D7]'
                  }`}
                >
                  {idx + 1}
                </button>
              ))}
            </div>
          </div>

          {/* Order left/right */}
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#5A5A66]">Orden en fila</span>
            <div className="flex gap-1.5">
              <button
                onClick={() => moveBookOrder(book.id, 'left')}
                className="px-3 py-1.5 rounded-[6px] bg-white border-2 border-[#0D0D0F] hover:bg-[#F5D000] text-xs font-display font-bold flex items-center gap-1 cursor-pointer transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Izq
              </button>
              <button
                onClick={() => moveBookOrder(book.id, 'right')}
                className="px-3 py-1.5 rounded-[6px] bg-white border-2 border-[#0D0D0F] hover:bg-[#F5D000] text-xs font-display font-bold flex items-center gap-1 cursor-pointer transition"
              >
                Der <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Spine & Sprayed Edges customization */}
          <div className="flex items-center justify-between gap-3 bg-white rounded-[8px] px-3.5 py-2 border-2 border-[#0D0D0F]">
            <label className="flex items-center gap-2 text-xs font-medium text-[#1C1C22] cursor-pointer">
              <span>Lomo</span>
              <input
                type="color"
                value={book.spineColor}
                onChange={(e) => updateBook(book.id, { spineColor: e.target.value })}
                className="w-6 h-6 rounded border border-[#0D0D0F] bg-transparent cursor-pointer"
              />
            </label>
            <label className="flex items-center gap-2 text-xs font-medium text-[#1C1C22] cursor-pointer">
              <span>Cantos</span>
              <input
                type="color"
                value={book.sprayedEdgeColor || '#efe6d5'}
                onChange={(e) => updateBook(book.id, { sprayedEdgeColor: e.target.value })}
                className="w-6 h-6 rounded border border-[#0D0D0F] bg-transparent cursor-pointer"
              />
            </label>
            {book.sprayedEdgeColor && (
              <button
                onClick={() => updateBook(book.id, { sprayedEdgeColor: undefined })}
                className="text-[11px] font-mono-nexo text-[#901D78] hover:underline cursor-pointer"
              >
                Natural
              </button>
            )}
          </div>
        </div>

        {/* Personal Notes */}
        <div className="space-y-1.5">
          <label className="font-mono-nexo text-[11px] uppercase tracking-wider text-[#5A5A66] block">
            Notas personales
          </label>
          <textarea
            rows={2}
            value={book.notes}
            onChange={(e) => updateBook(book.id, { notes: e.target.value })}
            placeholder="Frases favoritas, dedicatorias o impresiones..."
            className="w-full rounded-[8px] bg-white border-2 border-[#0D0D0F] px-3 py-2 text-xs text-[#1C1C22] placeholder:text-[#5A5A66]/70 focus:outline-none focus:border-[#901D78] resize-none"
          />
        </div>
      </div>

      {/* Footer */}
      <div className="px-5 py-3 border-t-2 border-[#0D0D0F] flex items-center justify-between bg-[#EAE5D7]">
        <button
          onClick={() => deleteBook(book.id)}
          className="text-xs font-display font-bold text-red-700 hover:bg-red-100 flex items-center gap-1.5 px-2.5 py-1.5 rounded-[6px] transition cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Quitar
        </button>
        <button
          onClick={() => selectBook(null)}
          className="nexo-btn nexo-btn-dark px-4 py-1.5 text-xs"
        >
          Devolver al estante
        </button>
      </div>
    </aside>
  );
}
