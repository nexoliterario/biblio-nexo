import { useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { useLibraryStore } from '../store/useLibraryStore';

/**
 * Pixel-exact in-place overlays projected directly onto the 3D wooden counter sign:
 * - Name input sits strictly inside the lower dark-wood nameplate (no floating box!)
 * - Tapping any of the 3 wooden number tiles activates a direct numeric input right over the digits
 * - `-` and `+` buttons are carved directly as 3D wooden pieces inside ReadingCounterSign.tsx
 */
export function ReadingCounterPanel() {
  const isFocused = useLibraryStore((s) => s.isReadingCounterFocused);
  const setFocused = useLibraryStore((s) => s.setReadingCounterFocused);
  const isEditingNumber = useLibraryStore((s) => s.isEditingCounterNumber);
  const setEditingNumber = useLibraryStore((s) => s.setEditingCounterNumber);
  const rects = useLibraryStore((s) => s.counterScreenRects);
  const viewingProfile = useLibraryStore((s) => s.viewingProfile);
  const viewingBooks = useLibraryStore((s) => s.viewingBooks);
  const myProfile = useLibraryStore((s) => s.profile);
  const myBooks = useLibraryStore((s) => s.books);
  const myDecor = useLibraryStore((s) => s.decor);
  const updateReadingCounter = useLibraryStore((s) => s.updateReadingCounter);

  const numInputRef = useRef<HTMLInputElement>(null);
  const [draftNum, setDraftNum] = useState('');

  const isVisitor = Boolean(viewingProfile);
  const activeProfile = viewingProfile || myProfile;
  const activeBooks = isVisitor ? viewingBooks : myBooks;
  const activeDecor = isVisitor ? viewingProfile!.decor : myDecor;

  const count =
    activeDecor.readingCounterCount !== undefined
      ? activeDecor.readingCounterCount
      : activeBooks.filter((b) => b.readingStatus === 'read').length;

  useEffect(() => {
    if (isEditingNumber) {
      setDraftNum(String(count));
      setTimeout(() => {
        numInputRef.current?.focus();
        numInputRef.current?.select();
      }, 20);
    }
  }, [isEditingNumber, count]);

  if (!isFocused) return null;

  const defaultName = activeProfile?.displayName
    ? `Biblioteca de ${activeProfile.displayName.split(' ')[0]}`
    : activeProfile?.username
    ? `Biblioteca de @${activeProfile.username}`
    : 'Mi Biblioteca';

  const nameValue =
    activeDecor.readingCounterName !== undefined ? activeDecor.readingCounterName : defaultName;

  const commitDraftNumber = () => {
    const parsed = parseInt(draftNum.replace(/[^0-9]/g, ''), 10);
    if (!Number.isNaN(parsed)) {
      updateReadingCounter({ count: Math.max(0, Math.min(999, parsed)) });
    }
    setEditingNumber(false);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-30">
      {/* Discreet Done pill at top-right to zoom back out */}
      <button
        type="button"
        onClick={() => setFocused(false)}
        aria-label="Volver a la biblioteca"
        className="pointer-events-auto fixed top-[74px] md:top-[88px] right-4 md:right-6 nexo-btn nexo-btn-yellow px-3.5 py-1.5 text-xs flex items-center gap-1.5 shadow-[3px_3px_0_#0D0D0F]"
      >
        <Check className="w-3.5 h-3.5" />
        Listo
      </button>

      {/* In-place transparent name input projected EXACTLY inside the lower dark-wood nameplate */}
      {!isVisitor && rects && (
        <div
          className="pointer-events-auto fixed flex items-center justify-center"
          style={{
            left: rects.banner.left,
            top: rects.banner.top,
            width: rects.banner.width,
            height: rects.banner.height,
          }}
        >
          <input
            type="text"
            maxLength={36}
            value={nameValue}
            onChange={(e) => updateReadingCounter({ name: e.target.value })}
            placeholder="Tu nombre..."
            aria-label="Nombre en el cartel"
            className="w-[92%] bg-transparent text-center font-serif italic font-semibold text-[#f5ebd6] placeholder:text-[#f5ebd6]/50 px-1 py-0.5 border-b border-dashed border-[#f5ebd6]/40 focus:border-[#F5D000] focus:outline-none leading-none"
            style={{
              fontSize: `${Math.max(13, Math.min(26, Math.round(rects.banner.height * 0.44)))}px`,
            }}
          />
        </div>
      )}

      {/* Direct numeric input overlay when the user clicks on the wooden digit tiles */}
      {!isVisitor && isEditingNumber && rects && (
        <div
          className="pointer-events-auto fixed flex items-center justify-center"
          style={{
            left: rects.digits.left,
            top: rects.digits.top,
            width: rects.digits.width,
            height: rects.digits.height,
          }}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              commitDraftNumber();
            }}
            className="w-full h-full flex items-center justify-center rounded-[8px] bg-[#3f2313]/95 border-2 border-[#F5D000] shadow-lg px-2"
          >
            <input
              ref={numInputRef}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={3}
              value={draftNum}
              onChange={(e) => {
                const digitsOnly = e.target.value.replace(/[^0-9]/g, '').slice(0, 3);
                setDraftNum(digitsOnly);
                const parsed = parseInt(digitsOnly, 10);
                if (!Number.isNaN(parsed)) {
                  updateReadingCounter({ count: Math.max(0, Math.min(999, parsed)) });
                }
              }}
              onBlur={commitDraftNumber}
              aria-label="Ingresar cantidad de libros leídos"
              className="w-full bg-transparent text-center font-serif font-bold text-[#f6eedc] tracking-[0.22em] focus:outline-none"
              style={{
                fontSize: `${Math.max(24, Math.min(54, Math.round(rects.digits.height * 0.56)))}px`,
              }}
            />
          </form>
        </div>
      )}
    </div>
  );
}
