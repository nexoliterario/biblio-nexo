import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  ChevronLeft,
  ChevronRight,
  Instagram,
  Library,
  Loader2,
  Lock,
  Menu,
  SlidersHorizontal,
  Sparkles,
  Star,
  Trophy,
  User,
  Users,
  X,
} from 'lucide-react';
import { BookshelfScene } from './components/three/BookshelfScene';
import { ScannerModal } from './components/ScannerModal';
import { BookInspectorPanel } from './components/BookInspectorPanel';
import { SettingsDrawer } from './components/SettingsDrawer';
import { NexoCatalogModal } from './components/NexoCatalogModal';
import { AccountModal } from './components/AccountModal';
import { CommunityModal } from './components/CommunityModal';
import { StoryShareModal } from './components/StoryShareModal';
import { AchievementToast } from './components/AchievementToast';
import { BiblioNexoLogo } from './components/BiblioNexoLogo';
import { useLibraryStore } from './store/useLibraryStore';
import { countSharedBooks } from './services/socialService';
import { computeAchievements, computeBookcaseUnlocks } from './utils/achievements';
import { BOOKCASE_MODELS } from './types/book';

export function App() {
  const books = useLibraryStore((s) => s.books);
  const viewingProfile = useLibraryStore((s) => s.viewingProfile);
  const viewingBooks = useLibraryStore((s) => s.viewingBooks);
  const viewingError = useLibraryStore((s) => s.viewingError);
  const isLoadingPublicView = useLibraryStore((s) => s.isLoadingPublicView);
  const profile = useLibraryStore((s) => s.profile);
  const selectedBookId = useLibraryStore((s) => s.selectedBookId);
  const isSettingsOpen = useLibraryStore((s) => s.isSettingsOpen);
  const activeBookcaseIndex = useLibraryStore((s) => s.activeBookcaseIndex);
  const stepBookcase = useLibraryStore((s) => s.stepBookcase);
  const decor = useLibraryStore((s) => s.decor);
  const setPrimaryBookcaseIndex = useLibraryStore((s) => s.setPrimaryBookcaseIndex);

  const initCloudAuth = useLibraryStore((s) => s.initCloudAuth);
  const openPublicLibrary = useLibraryStore((s) => s.openPublicLibrary);
  const exitPublicLibrary = useLibraryStore((s) => s.exitPublicLibrary);
  const setScannerOpen = useLibraryStore((s) => s.setScannerOpen);
  const setSettingsOpen = useLibraryStore((s) => s.setSettingsOpen);
  const setCatalogOpen = useLibraryStore((s) => s.setCatalogOpen);
  const setAccountOpen = useLibraryStore((s) => s.setAccountOpen);
  const setCommunityOpen = useLibraryStore((s) => s.setCommunityOpen);
  const setStoryShareTarget = useLibraryStore((s) => s.setStoryShareTarget);

  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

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

  // Close dropdown menu when clicking outside
  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [menuOpen]);

  const isVisitor = Boolean(viewingProfile);
  const displayedBooks = isVisitor ? viewingBooks : books;
  const readCount = displayedBooks.filter((b) => b.readingStatus === 'read').length;

  const achievements = useMemo(() => computeAchievements(books), [books]);
  const unlockedCount = achievements.filter((a) => a.unlocked).length;
  const bookcaseUnlocks = useMemo(() => computeBookcaseUnlocks(displayedBooks), [displayedBooks]);
  const activeBookcase = BOOKCASE_MODELS[activeBookcaseIndex] || BOOKCASE_MODELS[0];
  const activeBookcaseStatus = bookcaseUnlocks[activeBookcaseIndex];
  const primaryBookcaseIndex = (isVisitor ? viewingProfile?.decor?.primaryBookcaseIndex : decor.primaryBookcaseIndex) ?? 0;
  const isPrimaryBookcase = activeBookcaseIndex === primaryBookcaseIndex;

  const sharedCount = useMemo(() => {
    if (!isVisitor || viewingProfile?.id === profile?.id) return 0;
    return countSharedBooks(books, viewingBooks);
  }, [isVisitor, viewingProfile?.id, profile?.id, books, viewingBooks]);

  const runMenuAction = (fn: () => void) => {
    setMenuOpen(false);
    fn();
  };

  return (
    <div className="relative w-screen h-[100dvh] overflow-hidden bg-[#F4F1E8] select-none flex flex-col">
      {/* Ultra-Clean Neo-Editorial Header (Logo + Counter + Account + Unified Menu) */}
      <header className="relative z-40 h-[58px] md:h-[70px] shrink-0 flex items-center justify-between px-3.5 md:px-6 bg-[#F4F1E8]/96 backdrop-blur-md border-b-2 border-[#0D0D0F]">
        <div className="md:hidden">
          <BiblioNexoLogo showSubline={false} />
        </div>
        <div className="hidden md:block">
          <BiblioNexoLogo showSubline={true} />
        </div>

        {/* Center Counter Pill (desktop) */}
        <div className="hidden md:flex items-center gap-2.5 px-3.5 py-1.5 rounded-[4px] bg-[#0D0D0F] text-white font-mono-nexo text-[11px] uppercase tracking-[0.09em]">
          <span className="w-2 h-2 rounded-full bg-[#F5D000] shrink-0" />
          <span>
            {displayedBooks.length} {displayedBooks.length === 1 ? 'LIBRO' : 'LIBROS'} · {readCount}{' '}
            {readCount === 1 ? 'LEÍDO' : 'LEÍDOS'}
          </span>
        </div>

        {/* Right: Account + Unified Dropdown Menu */}
        <div className="flex items-center gap-2" ref={menuRef}>
          <button
            onClick={() => {
              setMenuOpen(false);
              setAccountOpen(true);
            }}
            className="nexo-icon-btn h-9 md:h-10 px-2.5 md:px-3 flex items-center gap-1.5 text-xs font-display font-bold"
            title="Tu cuenta y link compartible"
          >
            {profile?.avatarUrl ? (
              <img
                src={profile.avatarUrl}
                alt={profile.username}
                className="w-5 h-5 md:w-6 md:h-6 rounded-full border border-[#0D0D0F] object-cover"
              />
            ) : (
              <User className="w-4 h-4 text-[#901D78]" />
            )}
            <span className="max-w-[80px] md:max-w-[120px] truncate">
              {profile ? `@${profile.username}` : 'Entrar'}
            </span>
          </button>

          {/* Unified Dropdown Menu Trigger */}
          <div className="relative">
            <button
              onClick={() => setMenuOpen((v) => !v)}
              className={`nexo-btn h-9 md:h-10 px-3 flex items-center gap-1.5 text-xs ${
                menuOpen ? 'nexo-btn-yellow' : 'bg-[#0D0D0F] text-white shadow-[3px_3px_0_#901D78]'
              }`}
              aria-label="Abrir menú principal"
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4 text-[#F5D000]" />}
              <span className="font-display font-bold">Menú</span>
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2.5 w-64 rounded-[12px] bg-[#F4F1E8] border-2 border-[#0D0D0F] shadow-[6px_6px_0_#0D0D0F] overflow-hidden z-50">
                <div className="px-3.5 py-2 bg-[#901D78] nexo-chevron-bg border-b-2 border-[#0D0D0F] flex items-center justify-between">
                  <span className="font-mono-nexo text-[10px] font-bold uppercase tracking-widest text-[#F5D000]">
                    NAVEGACIÓN BIBLIONEXO
                  </span>
                  <span className="font-mono-nexo text-[10px] text-white/90">
                    {displayedBooks.length} libros
                  </span>
                </div>

                <div className="p-2 space-y-1">
                  {!isVisitor && (
                    <button
                      onClick={() => runMenuAction(() => setCatalogOpen(true))}
                      className="w-full flex items-center justify-between px-3 py-2.5 rounded-[8px] hover:bg-[#F5D000] text-left text-xs font-display font-bold text-[#0D0D0F] transition cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5">
                        <Library className="w-4 h-4 text-[#901D78]" />
                        Catálogo Nexo Editorial
                      </span>
                      <span className="font-mono-nexo text-[9px] px-1.5 py-0.5 rounded bg-[#0D0D0F] text-[#F5D000]">
                        22
                      </span>
                    </button>
                  )}

                  <button
                    onClick={() => runMenuAction(() => setCommunityOpen(true))}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-[8px] hover:bg-[#F7EAF4] text-left text-xs font-display font-bold text-[#0D0D0F] transition cursor-pointer"
                  >
                    <Users className="w-4 h-4 text-[#901D78]" />
                    Comunidad y Reseñas
                  </button>

                  {!isVisitor && (
                    <>
                      <button
                        onClick={() => runMenuAction(() => setSettingsOpen(true, 'decor'))}
                        className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-[8px] hover:bg-[#F7EAF4] text-left text-xs font-display font-bold text-[#0D0D0F] transition cursor-pointer"
                      >
                        <Sparkles className="w-4 h-4 text-[#901D78]" />
                        Adornos 3D móviles
                      </button>

                      <button
                        onClick={() => runMenuAction(() => setSettingsOpen(true, 'achievements'))}
                        className="w-full flex items-center justify-between px-3 py-2.5 rounded-[8px] hover:bg-[#F7EAF4] text-left text-xs font-display font-bold text-[#0D0D0F] transition cursor-pointer"
                      >
                        <span className="flex items-center gap-2.5">
                          <Trophy className="w-4 h-4 text-[#901D78]" />
                          Logros y Trofeos
                        </span>
                        <span className="font-mono-nexo text-[10px] px-1.5 py-0.5 rounded bg-[#F5D000] border border-[#0D0D0F] text-[#0D0D0F]">
                          {unlockedCount}/{achievements.length}
                        </span>
                      </button>
                    </>
                  )}

                  <button
                    onClick={() => runMenuAction(() => setStoryShareTarget({ mode: 'shelfie' }))}
                    className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-[8px] hover:bg-[#F7EAF4] text-left text-xs font-display font-bold text-[#0D0D0F] transition cursor-pointer"
                  >
                    <Instagram className="w-4 h-4 text-[#901D78]" />
                    Compartir Story 9:16 (IG)
                  </button>

                  {!isVisitor && (
                    <div className="pt-1 mt-1 border-t border-[#0D0D0F]/15">
                      <button
                        onClick={() => runMenuAction(() => setSettingsOpen(true, 'settings'))}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-[8px] hover:bg-[#EAE5D7] text-left text-xs font-display font-bold text-[#5A5A66] transition cursor-pointer"
                      >
                        <SlidersHorizontal className="w-4 h-4" />
                        Ambiente 3D y Ajustes
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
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

        {/* Subtle Semi-Transparent Left / Right Bookcase Panning Arrows */}
        {!selectedBookId && (
          <>
            <button
              type="button"
              onClick={() => stepBookcase(-1)}
              aria-label="Biblioteca anterior"
              title="Ver biblioteca anterior"
              className="absolute left-2.5 md:left-4 top-1/2 -translate-y-1/2 z-20 w-9 h-9 md:w-11 md:h-11 rounded-full bg-[#0D0D0F]/28 hover:bg-[#0D0D0F]/65 text-white/85 hover:text-[#F5D000] backdrop-blur-sm border border-white/25 flex items-center justify-center transition-all duration-200 cursor-pointer active:scale-95"
            >
              <ChevronLeft className="w-5 h-5 md:w-6 md:h-6" />
            </button>

            <button
              type="button"
              onClick={() => stepBookcase(1)}
              aria-label="Siguiente biblioteca"
              title="Ver siguiente biblioteca"
              className="absolute right-2.5 md:right-4 top-1/2 -translate-y-1/2 z-20 w-9 h-9 md:w-11 md:h-11 rounded-full bg-[#0D0D0F]/28 hover:bg-[#0D0D0F]/65 text-white/85 hover:text-[#F5D000] backdrop-blur-sm border border-white/25 flex items-center justify-center transition-all duration-200 cursor-pointer active:scale-95"
            >
              <ChevronRight className="w-5 h-5 md:w-6 md:h-6" />
            </button>

            {/* Subtle Top-Center Active Bookcase Pill + Primary Selector or Lock Hint */}
            <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-1.5">
              <div className="px-3 py-1 rounded-full bg-[#0D0D0F]/45 backdrop-blur-md border border-white/20 text-white flex items-center gap-2">
                <span className="text-xs">{activeBookcase.emoji}</span>
                <span className="font-display font-bold text-[11px] tracking-wide">
                  {activeBookcase.name}
                </span>
                {isPrimaryBookcase && (
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#F5D000] text-[#0D0D0F] font-mono-nexo text-[9px] font-bold">
                    <Star className="w-2.5 h-2.5 fill-current" /> PRINCIPAL
                  </span>
                )}
                <span className="font-mono-nexo text-[9px] text-white/75 uppercase hidden sm:inline">
                  · {activeBookcase.mountedLabel}
                </span>
                <span className="flex items-center gap-1 ml-1">
                  {BOOKCASE_MODELS.map((bc) => (
                    <span
                      key={bc.id}
                      className={`w-1.5 h-1.5 rounded-full transition-all ${
                        bc.index === activeBookcaseIndex
                          ? 'bg-[#F5D000] scale-125'
                          : 'bg-white/40'
                      }`}
                    />
                  ))}
                </span>
              </div>

              {!isVisitor && activeBookcaseStatus && activeBookcaseStatus.unlocked && !isPrimaryBookcase && (
                <button
                  type="button"
                  onClick={() => setPrimaryBookcaseIndex(activeBookcaseIndex)}
                  className="pointer-events-auto px-2.5 py-0.5 rounded-full bg-[#0D0D0F]/65 hover:bg-[#F5D000] text-white/90 hover:text-[#0D0D0F] border border-white/25 hover:border-[#0D0D0F] font-mono-nexo text-[10px] font-bold flex items-center gap-1 transition cursor-pointer backdrop-blur-sm"
                >
                  <Star className="w-3 h-3" />
                  Elegir como biblioteca principal
                </button>
              )}

              {!isVisitor && activeBookcaseStatus && !activeBookcaseStatus.unlocked && (
                <div className="px-3 py-1 rounded-full bg-[#0D0D0F]/80 border border-[#F5D000]/60 text-[#F5D000] font-mono-nexo text-[10px] flex items-center gap-1.5 shadow-md">
                  <Lock className="w-3 h-3 shrink-0" />
                  <span>
                    Vista previa · {activeBookcaseStatus.unlockDesc} ({activeBookcaseStatus.progress}/
                    {activeBookcaseStatus.target})
                  </span>
                </div>
              )}
            </div>
          </>
        )}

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

        {/* Unified Floating Action Dock (PC & Mobile!) — 3 Primary Creative Actions */}
        {!selectedBookId && !isSettingsOpen && !isVisitor && (
          <nav className="fixed bottom-3.5 md:bottom-5 left-1/2 -translate-x-1/2 z-20 w-[calc(100vw-1.5rem)] max-w-[430px] pb-[env(safe-area-inset-bottom)]">
            <div className="grid grid-cols-3 gap-2 p-2 rounded-[14px] bg-[#F4F1E8]/95 backdrop-blur-md border-2 border-[#0D0D0F] shadow-[5px_5px_0_#0D0D0F]">
              <button
                onClick={() => setCatalogOpen(true)}
                className="nexo-btn nexo-btn-yellow py-2.5 px-2 text-xs flex items-center justify-center gap-1.5 min-h-[42px]"
              >
                <Library className="w-4 h-4 shrink-0" />
                <span>Catálogo</span>
              </button>

              <button
                onClick={() => setScannerOpen(true)}
                className="nexo-btn nexo-btn-primary py-2.5 px-2 text-xs flex items-center justify-center gap-1.5 min-h-[42px]"
              >
                <Camera className="w-4 h-4 shrink-0" />
                <span>Escanear</span>
              </button>

              <button
                onClick={() => setSettingsOpen(true, 'decor')}
                className="nexo-btn bg-white text-[#0D0D0F] hover:bg-[#F7EAF4] py-2.5 px-2 text-xs flex items-center justify-center gap-1.5 min-h-[42px] relative"
              >
                <Sparkles className="w-4 h-4 text-[#901D78] shrink-0" />
                <span>Adornos</span>
                <span className="font-mono-nexo text-[9px] px-1 py-0.2 rounded bg-[#0D0D0F] text-[#F5D000]">
                  {unlockedCount}/{achievements.length}
                </span>
              </button>
            </div>
          </nav>
        )}
      </main>

      {/* Achievement Unlocked Celebratory Toast */}
      <AchievementToast />

      {/* Book Inspector (Bottom Sheet on Mobile, Side Card on Desktop) */}
      <BookInspectorPanel />

      {/* Cover/Spine/Back Scanner Modal */}
      <ScannerModal />

      {/* Live Non-Blocking Decor, Achievements & Settings Panel */}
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
