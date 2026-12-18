import { useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { useLibraryStore } from '../store/useLibraryStore';

/**
 * Reliable, invisible touch/click hitboxes projected pixel-accurately over the 3D wooden counter:
 * - Left rounded wooden triangle (◀): decrements independent counter by 1
 * - Right rounded wooden triangle (▶): increments independent counter by 1
 * - 3 wooden digit tiles: tapping opens a direct numeric input right over the digits (e.g. type 200!)
 * - Bottom nameplate is fixed (non-editable) directly engraved on the 3D wood plaque.
 */
export function ReadingCounterPanel() {
  const isFocused = useLibraryStore((s) => s.isReadingCounterFocused);
  const setFocused = useLibraryStore((s) => s.setReadingCounterFocused);
  const isEditingNumber = useLibraryStore((s) => s.isEditingCounterNumber);
  const setEditingNumber = useLibraryStore((s) => s.setEditingCounterNumber);
  const rects = useLibraryStore((s) => s.counterScreenRects);
  const viewingProfile = useLibraryStore((s) => s.viewingProfile);
  const myDecor = useLibraryStore((s) => s.decor);
  const updateReadingCounter = useLibraryStore((s) => s.updateReadingCounter);

  const numInputRef = useRef<HTMLInputElement>(null);
  const [draftNum, setDraftNum] = useState('');

  const isVisitor = Boolean(viewingProfile);
  const activeDecor = isVisitor ? viewingProfile!.decor : myDecor;
  // 100% independent annual counter (defaults to 0, separate from library's "read" count)
  const count = activeDecor.readingCounterCount ?? 0;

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

      {!isVisitor && rects && (
        <>
          {/* Invisible reliable touch/click hitbox directly over the 3D left rounded wooden triangle (◀ -1) */}
          <button
            type="button"
            disabled={count <= 0}
            onClick={() => {
              setEditingNumber(false);
              updateReadingCounter({ count: Math.max(0, count - 1) });
            }}
            aria-label="Restar un libro"
            title="Restar 1"
            className="pointer-events-auto fixed rounded-full bg-transparent hover:bg-[#F5D000]/15 active:bg-[#F5D000]/30 cursor-pointer disabled:cursor-not-allowed transition"
            style={{
              left: rects.minus.left,
              top: rects.minus.top,
              width: rects.minus.width,
              height: rects.minus.height,
            }}
          />

          {/* Invisible reliable touch/click hitbox directly over the 3D right rounded wooden triangle (▶ +1) */}
          <button
            type="button"
            disabled={count >= 999}
            onClick={() => {
              setEditingNumber(false);
              updateReadingCounter({ count: Math.min(999, count + 1) });
            }}
            aria-label="Sumar un libro"
            title="Sumar 1"
            className="pointer-events-auto fixed rounded-full bg-transparent hover:bg-[#F5D000]/15 active:bg-[#F5D000]/30 cursor-pointer disabled:cursor-not-allowed transition"
            style={{
              left: rects.plus.left,
              top: rects.plus.top,
              width: rects.plus.width,
              height: rects.plus.height,
            }}
          />

          {/* Direct numeric input area over the 3 wooden digit tiles */}
          {!isEditingNumber ? (
            <button
              type="button"
              onClick={() => setEditingNumber(true)}
              aria-label="Tocar para escribir el número de libros"
              title="Tocá para escribir un número directo"
              className="pointer-events-auto fixed rounded-[8px] bg-transparent hover:ring-2 hover:ring-[#F5D000]/65 cursor-text transition"
              style={{
                left: rects.digits.left,
                top: rects.digits.top,
                width: rects.digits.width,
                height: rects.digits.height,
              }}
            />
          ) : (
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
        </>
      )}
    </div>
  );
}
