import { Check, Minus, Plus } from 'lucide-react';
import { useLibraryStore } from '../store/useLibraryStore';

/**
 * Seamlessly integrated controls overlaid directly onto the zoomed-in 3D wooden counter sign
 * (no separate modal/card window!): `-` and `+` buttons flank the hanging number tiles,
 * and the reader's name is edited directly in-place on the lower dark-wood nameplate.
 */
export function ReadingCounterPanel() {
  const isFocused = useLibraryStore((s) => s.isReadingCounterFocused);
  const setFocused = useLibraryStore((s) => s.setReadingCounterFocused);
  const viewingProfile = useLibraryStore((s) => s.viewingProfile);
  const viewingBooks = useLibraryStore((s) => s.viewingBooks);
  const myProfile = useLibraryStore((s) => s.profile);
  const myBooks = useLibraryStore((s) => s.books);
  const myDecor = useLibraryStore((s) => s.decor);
  const updateReadingCounter = useLibraryStore((s) => s.updateReadingCounter);

  if (!isFocused) return null;

  const isVisitor = Boolean(viewingProfile);
  const activeProfile = viewingProfile || myProfile;
  const activeBooks = isVisitor ? viewingBooks : myBooks;
  const activeDecor = isVisitor ? viewingProfile!.decor : myDecor;

  const count =
    activeDecor.readingCounterCount !== undefined
      ? activeDecor.readingCounterCount
      : activeBooks.filter((b) => b.readingStatus === 'read').length;

  const defaultName = activeProfile?.displayName
    ? `Biblioteca de ${activeProfile.displayName.split(' ')[0]}`
    : activeProfile?.username
    ? `Biblioteca de @${activeProfile.username}`
    : 'Mi Biblioteca';

  const nameValue =
    activeDecor.readingCounterName !== undefined ? activeDecor.readingCounterName : defaultName;

  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center">
      {/* Subtle close / done pill at top-right of the focused sign area */}
      <button
        type="button"
        onClick={() => setFocused(false)}
        aria-label="Volver a la biblioteca"
        className="pointer-events-auto fixed top-[74px] md:top-[88px] right-4 md:right-6 nexo-btn nexo-btn-yellow px-3.5 py-1.5 text-xs flex items-center gap-1.5 shadow-[3px_3px_0_#0D0D0F]"
      >
        <Check className="w-3.5 h-3.5" />
        Listo
      </button>

      {/* Inline controls anchored directly over the centered 3D wooden counter */}
      {!isVisitor && (
        <div className="relative w-[min(86vw,430px)] aspect-[1.08/1] flex flex-col items-center justify-center">
          {/* Tactile - and + buttons flanking the 3 hanging wooden digit tiles */}
          <div className="w-full flex items-center justify-between px-1 sm:px-2 translate-y-[18%]">
            <button
              type="button"
              onClick={() => updateReadingCounter({ count: Math.max(0, count - 1) })}
              disabled={count <= 0}
              aria-label="Restar un libro"
              title="Restar 1"
              className="pointer-events-auto w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-[#F5D000] hover:bg-[#ffe14d] active:scale-95 text-[#0D0D0F] border-2 border-[#0D0D0F] shadow-[3px_3px_0_#0D0D0F] flex items-center justify-center cursor-pointer transition disabled:opacity-35"
            >
              <Minus className="w-5 h-5 stroke-[2.8]" />
            </button>

            <button
              type="button"
              onClick={() => updateReadingCounter({ count: Math.min(999, count + 1) })}
              disabled={count >= 999}
              aria-label="Sumar un libro"
              title="Sumar 1"
              className="pointer-events-auto w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-[#F5D000] hover:bg-[#ffe14d] active:scale-95 text-[#0D0D0F] border-2 border-[#0D0D0F] shadow-[3px_3px_0_#0D0D0F] flex items-center justify-center cursor-pointer transition disabled:opacity-35"
            >
              <Plus className="w-5 h-5 stroke-[2.8]" />
            </button>
          </div>

          {/* In-place transparent text input sitting directly on the lower dark-wood nameplate */}
          <div className="pointer-events-auto absolute bottom-[6%] sm:bottom-[5%] left-1/2 -translate-x-1/2 w-[66%] sm:w-[62%]">
            <input
              type="text"
              maxLength={36}
              value={nameValue}
              onChange={(e) => updateReadingCounter({ name: e.target.value })}
              placeholder="Tu nombre..."
              aria-label="Nombre en el cartel"
              className="w-full bg-transparent text-center font-serif italic font-semibold text-[#f5ebd6] placeholder:text-[#f5ebd6]/55 text-base sm:text-xl px-2 py-1 border-b border-dashed border-[#f5ebd6]/45 focus:border-[#F5D000] focus:outline-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]"
            />
          </div>
        </div>
      )}
    </div>
  );
}
