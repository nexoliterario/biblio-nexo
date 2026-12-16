import { useEffect, useMemo } from 'react';
import {
  ArrowLeft,
  Camera,
  Instagram,
  Library,
  Loader2,
  SlidersHorizontal,
  User,
  Users,
} from 'lucide-react';
import { BookshelfScene } from './components/three/BookshelfScene';
import { ScannerModal } from './components/ScannerModal';
import { BookInspectorPanel } from './components/BookInspectorPanel';
import { SettingsDrawer } from './components/SettingsDrawer';
import { NexoCatalogModal } from './components/NexoCatalogModal';
import { AccountModal } from './components/AccountModal';
import { CommunityModal } from './components/CommunityModal';
import { StoryShareModal } from './components/StoryShareModal';
import { BiblioNexoLogo } from './components/BiblioNexoLogo';
import { useLibraryStore } from './store/useLibraryStore';
import { countSharedBooks } from './services/socialService';

export function App() {
  const books = useLibraryStore((s) => s.books);
  const viewingProfile = useLibraryStore((s) => s.viewingProfile);
  const viewingBooks = useLibraryStore((s) => s.viewingBooks);
  const viewingError = useLibraryStore((s) => s.viewingError);
  const isLoadingPublicView = useLibraryStore((s) => s.isLoadingPublicView);
  const profile = useLibraryStore((s) => s.profile);
  const selectedBookId = useLibraryStore((s) => s.selectedBookId);

  const initCloudAuth = useLibraryStore((s) => s.initCloudAuth);
  const openPublicLibrary = useLibraryStore((s) => s.openPublicLibrary);
  const exitPublicLibrary = useLibraryStore((s) => s.exitPublicLibrary);
  const setScannerOpen = useLibraryStore((s) => s.setScannerOpen);
  const setSettingsOpen = useLibraryStore((s) => s.setSettingsOpen);
  const setCatalogOpen = useLibraryStore((s) => s.setCatalogOpen);
  const setAccountOpen = useLibraryStore((s) => s.setAccountOpen);
  const setCommunityOpen = useLibraryStore((s) => s.setCommunityOpen);
  const setStoryShareTarget = useLibraryStore((s) => s.setStoryShareTarget);

  useEffect(() => {
    const cleanup = initCloudAuth();
    return cleanup;
  }, [initCloudAuth]);

  useEffect(() => {
    const parseHash = () => {
      const hash = window.location.hash;
      const match = hash.match(/^#\/@([a-zA-Z0-9_]+)(?:\/libro\/([^/?#]+))?/);
      if (match) {
        const username = match[1].toLowerCase();
        const bookId = match[2] ? decodeURIComponent(match[2]) : undefined;
        openPublicLibrary(username, bookId);
      }
    };
    parseHash();
    window.addEventListener('hashchange', parseHash);
    return () => window.removeEventListener('hashchange', parseHash);
  }, [openPublicLibrary]);

  const isVisitor = Boolean(viewingProfile);
  const displayedBooks = isVisitor ? viewingBooks : books;
  const readCount = displayedBooks.filter((b) => b.readingStatus === 'read').length;

  const sharedCount = useMemo(() => {
    if (!isVisitor || viewingProfile?.id === profile?.id) return 0;
    return countSharedBooks(books, viewingBooks);
  }, [isVisitor, viewingProfile?.id, profile?.id, books, viewingBooks]);

  return (
    <div className="relative w-screen h-[100dvh] overflow-hidden bg-[#F4F1E8] select-none flex flex-col">
      {/* Sticky Neo-Editorial Header matching nexoliterario.com */}
      <header className="relative z-30 h-[58px] md:h-[74px] shrink-0 flex items-center justify-between px-3 md:px-6 bg-[#F4F1E8]/96 backdrop-blur-md border-b-2 border-[#0D0D0F]">
        <div className="md:hidden">
          <BiblioNexoLogo showSubline={false} />
        </div>
        <div className="hidden md:block">
          <BiblioNexoLogo showSubline={true} />
        </div>

        {/* Center Editorial Counter Pill (desktop xl) */}
        <div className="hidden xl:flex items-center gap-2.5 px-3.5 py-1.5 rounded-[4px] bg-[#0D0D0F] text-white font-mono-nexo text-[11px] uppercase tracking-[0.09em]">
          <span className="w-2 h-2 rounded-full bg-[#F5D000] shrink-0" />
          <span>
            {displayedBooks.length} {displayedBooks.length === 1 ? 'LIBRO' : 'LIBROS'} · {readCount}{' '}
            {readCount === 1 ? 'LEÍDO' : 'LEÍDOS'}
          </span>
        </div>

        {/* Mobile Right: Community + Story + Account + Settings */}
        <div className="flex md:hidden items-center gap-1.5">
          <button
            onClick={() => setCommunityOpen(true)}
            className="nexo-icon-btn w-9 h-9 flex items-center justify-center"
            title="Comunidad y reseñas"
            aria-label="Comunidad"
          >
            <Users className="w-4 h-4 text-[#901D78]" />
          </button>
          <button
            onClick={() => setStoryShareTarget({ mode: 'shelfie' })}
            className="nexo-icon-btn w-9 h-9 flex items-center justify-center"
            title="Compartir estantería en Instagram Stories"
            aria-label="Story Instagram"
          >
            <Instagram className="w-4 h-4 text-[#901D78]" />
          </button>
          <button
            onClick={() => setAccountOpen(true)}
            className="nexo-icon-btn h-9 px-2 flex items-center gap-1 text-xs font-display font-bold"
            aria-label="Cuenta y compartir"
          >
            {profile?.avatarUrl ? (
              <img
                src={profile.avatarUrl}
                alt={profile.username}
                className="w-5 h-5 rounded-full border border-[#0D0D0F]"
              />
            ) : (
              <User className="w-4 h-4 text-[#901D78]" />
            )}
            <span className="max-w-[60px] truncate">
              {profile ? `@${profile.username}` : 'Entrar'}
            </span>
          </button>
          {!isVisitor && (
            <button
              onClick={() => setSettingsOpen(true)}
              className="nexo-icon-btn w-9 h-9 flex items-center justify-center"
              title="Decorar y configurar biblioteca"
              aria-label="Personalizar biblioteca"
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Desktop Right Actions */}
        <div className="hidden md:flex items-center gap-2">
          <button
            onClick={() => setCommunityOpen(true)}
            className="nexo-icon-btn h-10 px-3 flex items-center gap-1.5 text-xs font-display font-bold"
            title="Explorar reseñas y bibliotecas 3D"
          >
            <Users className="w-4 h-4 text-[#901D78]" />
            <span>Comunidad</span>
          </button>

          <button
            onClick={() => setStoryShareTarget({ mode: 'shelfie' })}
            className="nexo-icon-btn w-10 h-10 flex items-center justify-center"
            title="Crear Story 9:16 de tu estantería 3D"
            aria-label="Story Instagram"
          >
            <Instagram className="w-4 h-4 text-[#901D78]" />
          </button>

          {!isVisitor && (
            <>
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
                <span>Escanear</span>
              </button>
            </>
          )}

          <button
            onClick={() => setAccountOpen(true)}
            className="nexo-icon-btn h-10 px-3 flex items-center gap-2 text-xs font-display font-bold"
            title="Tu cuenta y link compartible"
          >
            {profile?.avatarUrl ? (
              <img
                src={profile.avatarUrl}
                alt={profile.username}
                className="w-6 h-6 rounded-full border border-[#0D0D0F]"
              />
            ) : (
              <User className="w-4 h-4 text-[#901D78]" />
            )}
            <span>{profile ? `@${profile.username}` : 'Entrar'}</span>
          </button>
        </div>
      </header>

      {/* Public Shared Library Visitor Banner */}
      {isVisitor && viewingProfile && (
        <div className="relative z-20 shrink-0 bg-[#0D0D0F] text-white border-b-2 border-[#F5D000] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-2 h-2 rounded-full bg-[#F5D000] shrink-0" />
            <p className="font-mono-nexo text-[11px] uppercase tracking-wider truncate">
              BIBLIOTECA DE <strong className="text-[#F5D000]">@{viewingProfile.username}</strong>
              {sharedCount > 0 && (
                <span className="ml-2 px-1.5 py-0.5 rounded bg-[#901D78] text-white text-[10px]">
                  {sharedCount} {sharedCount === 1 ? 'LIBRO' : 'LIBROS'} EN COMÚN
                </span>
              )}
            </p>
          </div>
          <button
            onClick={exitPublicLibrary}
            className="nexo-btn nexo-btn-yellow px-3 py-1 text-xs flex items-center gap-1 shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Mi biblioteca
          </button>
        </div>
      )}

      {/* Main 3D Bookshelf Stage */}
      <main className="relative flex-1 w-full overflow-hidden">
        <BookshelfScene />

        {isLoadingPublicView && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#F4F1E8]/80 backdrop-blur-sm">
            <div className="nexo-card px-5 py-3 flex items-center gap-2.5 text-sm font-display font-bold">
              <Loader2 className="w-4 h-4 animate-spin text-[#901D78]" />
              Cargando biblioteca 3D...
            </div>
          </div>
        )}

        {viewingError && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 max-w-[92vw]">
            <div className="nexo-card px-4 py-3 flex items-center gap-3 text-xs">
              <span className="font-medium text-red-700">{viewingError}</span>
              <button
                onClick={exitPublicLibrary}
                className="nexo-btn nexo-btn-dark px-2.5 py-1 text-[11px]"
              >
                Volver
              </button>
            </div>
          </div>
        )}

        {/* Desktop Bottom Hint Bar */}
        {!selectedBookId && (
          <div className="hidden md:block fixed bottom-4 left-1/2 -translate-x-1/2 z-10 pointer-events-none max-w-[92vw]">
            <div className="flex items-center gap-2.5 px-4 py-2 rounded-[6px] bg-[#0D0D0F] text-white border-t-2 border-[#F5D000] shadow-[4px_4px_0_#901D78] font-mono-nexo text-[11px] tracking-wide whitespace-nowrap">
              <span className="w-2 h-2 rounded-full bg-[#F5D000] shrink-0" />
              <span>
                {isVisitor
                  ? `TOCÁ CUALQUIER LIBRO PARA LEER RESEÑAS O SUMARLO A TU ESTANTE`
                  : 'TOCÁ UN LIBRO PARA VER SU SINOPSIS, RESEÑAS DE LECTORES Y COMPARTIR EN STORIES'}
              </span>
            </div>
          </div>
        )}
      </main>

      {/* Mobile Thumb-Friendly Bottom Action Dock (owner mode only) */}
      {!selectedBookId && !isVisitor && (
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

      {/* Cover/Spine/Back Scanner Modal */}
      <ScannerModal />

      {/* Theme, Decor & AI Settings Drawer */}
      <SettingsDrawer />

      {/* Nexo Editorial Official Catalog Modal */}
      <NexoCatalogModal />

      {/* Google Login, @usuario Profile & Share Modal */}
      <AccountModal />

      {/* Community Reviews & Public Libraries Explorer */}
      <CommunityModal />

      {/* 9:16 Instagram Story Card Generator */}
      <StoryShareModal />
    </div>
  );
}

export default App;
