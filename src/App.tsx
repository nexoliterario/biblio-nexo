import { Camera, Library, SlidersHorizontal } from 'lucide-react';
import { BookshelfScene } from './components/three/BookshelfScene';
import { ScannerModal } from './components/ScannerModal';
import { BookInspectorPanel } from './components/BookInspectorPanel';
import { SettingsDrawer } from './components/SettingsDrawer';
import { NexoCatalogModal } from './components/NexoCatalogModal';
import { BiblioNexoLogo } from './components/BiblioNexoLogo';
import { useLibraryStore } from './store/useLibraryStore';

export function App() {
  const books = useLibraryStore((s) => s.books);
  const selectedBookId = useLibraryStore((s) => s.selectedBookId);
  const setScannerOpen = useLibraryStore((s) => s.setScannerOpen);
  const setSettingsOpen = useLibraryStore((s) => s.setSettingsOpen);
  const setCatalogOpen = useLibraryStore((s) => s.setCatalogOpen);

  const readCount = books.filter((b) => b.readingStatus === 'read').length;

  return (
    <div className="relative w-screen h-[100dvh] overflow-hidden bg-[#F4F1E8] select-none flex flex-col">
      {/* Sticky Neo-Editorial Header matching nexoliterario.com */}
      <header className="relative z-30 h-[58px] md:h-[74px] shrink-0 flex items-center justify-between px-3.5 md:px-6 bg-[#F4F1E8]/96 backdrop-blur-md border-b-2 border-[#0D0D0F]">
        <div className="md:hidden">
          <BiblioNexoLogo showSubline={false} />
        </div>
        <div className="hidden md:block">
          <BiblioNexoLogo showSubline={true} />
        </div>

        {/* Center Editorial Counter Pill (desktop) */}
        <div className="hidden lg:flex items-center gap-2.5 px-3.5 py-1.5 rounded-[4px] bg-[#0D0D0F] text-white font-mono-nexo text-[11px] uppercase tracking-[0.09em]">
          <span className="w-2 h-2 rounded-full bg-[#F5D000] shrink-0" />
          <span>
            {books.length} {books.length === 1 ? 'LIBRO' : 'LIBROS'} · {readCount}{' '}
            {readCount === 1 ? 'LEÍDO' : 'LEÍDOS'}
          </span>
        </div>

        {/* Mobile Right: Compact Counter + Settings */}
        <div className="flex md:hidden items-center gap-2">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] bg-[#0D0D0F] text-white font-mono-nexo text-[10px] uppercase tracking-wider">
            <span className="w-1.5 h-1.5 rounded-full bg-[#F5D000]" />
            <span>{books.length}</span>
          </div>
          <button
            onClick={() => setSettingsOpen(true)}
            className="nexo-icon-btn w-9 h-9 flex items-center justify-center"
            title="Decorar y configurar biblioteca"
            aria-label="Personalizar biblioteca"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
        </div>

        {/* Desktop Right Actions */}
        <div className="hidden md:flex items-center gap-2">
          <button
            onClick={() => setCatalogOpen(true)}
            className="nexo-btn nexo-btn-yellow px-3.5 py-2 text-sm flex items-center gap-1.5"
          >
            <Library className="w-4 h-4" />
            <span>Catálogo Nexo</span>
          </button>
          <button
            onClick={() => setSettingsOpen(true)}
            className="nexo-icon-btn w-10 h-10 flex items-center justify-center"
            title="Decorar y configurar biblioteca"
            aria-label="Personalizar biblioteca"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
          <button
            onClick={() => setScannerOpen(true)}
            className="nexo-btn nexo-btn-primary px-4 py-2 text-sm flex items-center gap-2"
          >
            <Camera className="w-4 h-4" />
            <span>Escanear libro</span>
          </button>
        </div>
      </header>

      {/* Main 3D Bookshelf Stage */}
      <main className="relative flex-1 w-full overflow-hidden">
        <BookshelfScene />

        {/* Desktop Bottom Hint Bar */}
        {!selectedBookId && (
          <div className="hidden md:block fixed bottom-4 left-1/2 -translate-x-1/2 z-10 pointer-events-none max-w-[92vw]">
            <div className="flex items-center gap-2.5 px-4 py-2 rounded-[6px] bg-[#0D0D0F] text-white border-t-2 border-[#F5D000] shadow-[4px_4px_0_#901D78] font-mono-nexo text-[11px] tracking-wide whitespace-nowrap">
              <span className="w-2 h-2 rounded-full bg-[#F5D000] shrink-0" />
              <span>
                TOCÁ UN LIBRO PARA VER SU SINOPSIS Y ACOMODARLO · ARRASTRÁ PARA GIRAR
              </span>
            </div>
          </div>
        )}
      </main>

      {/* Mobile Thumb-Friendly Bottom Action Dock */}
      {!selectedBookId && (
        <nav className="md:hidden relative z-20 shrink-0 bg-[#F4F1E8]/96 backdrop-blur-md border-t-2 border-[#0D0D0F] px-3 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={() => setCatalogOpen(true)}
              className="nexo-btn nexo-btn-yellow py-2.5 px-3 text-xs flex items-center justify-center gap-2 min-h-[44px]"
            >
              <Library className="w-4 h-4 shrink-0" />
              <span>Catálogo Nexo</span>
            </button>
            <button
              onClick={() => setScannerOpen(true)}
              className="nexo-btn nexo-btn-primary py-2.5 px-3 text-xs flex items-center justify-center gap-2 min-h-[44px]"
            >
              <Camera className="w-4 h-4 shrink-0" />
              <span>Escanear libro</span>
            </button>
          </div>
        </nav>
      )}

      {/* Book Inspector (Bottom Sheet on Mobile, Side Card on Desktop) */}
      <BookInspectorPanel />

      {/* Cover Scanner & 3D Generator Modal */}
      <ScannerModal />

      {/* Theme, Decor & AI Settings Drawer */}
      <SettingsDrawer />

      {/* Nexo Editorial Official Catalog Modal */}
      <NexoCatalogModal />
    </div>
  );
}

export default App;
