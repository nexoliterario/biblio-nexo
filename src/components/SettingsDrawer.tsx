import { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  Eye,
  EyeOff,
  Lock,
  Palette,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Star,
  Sun,
  Trophy,
  Wallpaper,
  X,
} from 'lucide-react';
import { useLibraryStore } from '../store/useLibraryStore';
import {
  BOOKCASE_MODELS,
  encodeShelfIndex,
  getBookcaseIndexFromShelf,
  getLocalShelfIndex,
  SHELF_THEMES,
  WALLPAPERS,
  WOOD_FINISHES,
  type MovableDecorId,
  type ShelfThemeId,
  type WallpaperId,
  type WoodFinishId,
} from '../types/book';
import {
  BASE_DECOR_IDS,
  computeAchievements,
  computeBookcaseUnlocks,
  DECOR_CATALOG,
  getUnlockedDecorSet,
  UNLOCKABLE_DECOR_IDS,
} from '../utils/achievements';

export function SettingsDrawer() {
  const isOpen = useLibraryStore((s) => s.isSettingsOpen);
  const tab = useLibraryStore((s) => s.settingsTab);
  const setOpen = useLibraryStore((s) => s.setSettingsOpen);
  const setTab = useLibraryStore((s) => s.setSettingsTab);
  const books = useLibraryStore((s) => s.books);
  const profile = useLibraryStore((s) => s.profile);
  const themeId = useLibraryStore((s) => s.themeId);
  const setThemeId = useLibraryStore((s) => s.setThemeId);
  const decor = useLibraryStore((s) => s.decor);
  const setWoodFinish = useLibraryStore((s) => s.setWoodFinish);
  const setWallpaperId = useLibraryStore((s) => s.setWallpaperId);
  const activeBookcaseIndex = useLibraryStore((s) => s.activeBookcaseIndex);
  const setActiveBookcaseIndex = useLibraryStore((s) => s.setActiveBookcaseIndex);
  const setPrimaryBookcaseIndex = useLibraryStore((s) => s.setPrimaryBookcaseIndex);
  const toggleBookcaseVisibility = useLibraryStore((s) => s.toggleBookcaseVisibility);
  const moveAllBooksToPrimaryBookcase = useLibraryStore((s) => s.moveAllBooksToPrimaryBookcase);
  const moveAllDecorToPrimaryBookcase = useLibraryStore((s) => s.moveAllDecorToPrimaryBookcase);
  const toggleDecor = useLibraryStore((s) => s.toggleDecor);
  const setDecorPlacement = useLibraryStore((s) => s.setDecorPlacement);
  const resetDemoLibrary = useLibraryStore((s) => s.resetDemoLibrary);

  const [bulkFeedback, setBulkFeedback] = useState<'books' | 'decor' | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const achievements = useMemo(() => computeAchievements(books), [books]);
  const bookcaseUnlocks = useMemo(
    () => computeBookcaseUnlocks(books, profile?.username),
    [books, profile?.username]
  );
  const unlockedSet = useMemo(() => getUnlockedDecorSet(books), [books]);
  const hiddenSet = useMemo(
    () => new Set(decor.hiddenBookcases || []),
    [decor.hiddenBookcases]
  );
  const visibleCount = BOOKCASE_MODELS.filter((m) => !hiddenSet.has(m.id)).length;

  const unlockableBookcases = bookcaseUnlocks.filter((b) => b.index > 0);
  const totalUnlocked =
    achievements.filter((a) => a.unlocked).length +
    unlockableBookcases.filter((b) => b.unlocked).length;
  const totalRewards = achievements.length + unlockableBookcases.length;

  const activeBookcaseModel = BOOKCASE_MODELS[activeBookcaseIndex] || BOOKCASE_MODELS[0];
  const currentWoodFinish: WoodFinishId =
    decor.bookcaseWoodFinishes?.[activeBookcaseModel.id] || decor.woodFinish || 'dark-wood';
  const currentWallpaper: WallpaperId = decor.wallpaperId || 'plain';
  const primaryBookcaseIndex = decor.primaryBookcaseIndex ?? 0;
  const primaryBookcaseModel = BOOKCASE_MODELS[primaryBookcaseIndex] || BOOKCASE_MODELS[0];

  const availableDecorIds: MovableDecorId[] = [
    ...BASE_DECOR_IDS,
    ...UNLOCKABLE_DECOR_IDS.filter((id) => unlockedSet.has(id)),
  ];

  if (!isOpen) return null;

  return (
    <aside className="fixed inset-x-0 bottom-0 max-h-[54dvh] rounded-t-[20px] border-t-2 border-x-2 border-[#0D0D0F] bg-[#F4F1E8] shadow-[0_-6px_0_#0D0D0F] md:inset-x-auto md:right-5 md:top-[86px] md:bottom-4 md:max-h-none md:w-[380px] md:rounded-[14px] md:border-2 md:shadow-[5px_5px_0_#0D0D0F] z-30 flex flex-col overflow-hidden text-[#1C1C22]">
      {/* Mobile tactile handle */}
      <div className="md:hidden shrink-0 flex justify-center pt-2 pb-1 bg-[#0D0D0F]">
        <span className="w-10 h-1 rounded-full bg-white/30" />
      </div>

      {/* Header */}
      <div className="shrink-0 flex items-center justify-between px-4 py-2.5 md:py-3 bg-[#0D0D0F] text-white border-b-2 border-[#F5D000]">
        <div>
          <span className="font-mono-nexo text-[9px] uppercase tracking-widest text-[#F5D000]">
            VISTA EN VIVO · TU RINCÓN LECTOR 3D
          </span>
          <h2 className="font-display text-lg font-bold leading-tight">
            {tab === 'decor' && 'Adornos y Objetos 3D'}
            {tab === 'achievements' && `Logros y Desbloqueables (${totalUnlocked}/${totalRewards})`}
            {tab === 'settings' && 'Mi Habitación 3D'}
          </h2>
        </div>
        <button
          onClick={() => {
            setConfirmReset(false);
            setOpen(false);
          }}
          className="nexo-icon-btn w-8 h-8 flex items-center justify-center"
          aria-label="Cerrar panel"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* 3 Clean Cozy Tabs */}
      <div className="shrink-0 grid grid-cols-3 gap-1.5 px-3.5 py-2.5 bg-[#EAE5D7] border-b-2 border-[#0D0D0F]">
        <button
          onClick={() => setTab('decor')}
          className={`py-1.5 rounded-[7px] text-[11px] font-display font-bold border-2 border-[#0D0D0F] flex items-center justify-center gap-1 cursor-pointer transition ${
            tab === 'decor'
              ? 'bg-[#901D78] text-white shadow-[2px_2px_0_#0D0D0F]'
              : 'bg-white text-[#1C1C22] hover:bg-[#F7EAF4]'
          }`}
        >
          <Sparkles className="w-3 h-3" />
          Adornos
        </button>
        <button
          onClick={() => setTab('achievements')}
          className={`py-1.5 rounded-[7px] text-[11px] font-display font-bold border-2 border-[#0D0D0F] flex items-center justify-center gap-1 cursor-pointer transition ${
            tab === 'achievements'
              ? 'bg-[#F5D000] text-[#0D0D0F] shadow-[2px_2px_0_#0D0D0F]'
              : 'bg-white text-[#1C1C22] hover:bg-[#F7EAF4]'
          }`}
        >
          <Trophy className="w-3 h-3" />
          Logros {totalUnlocked}/{totalRewards}
        </button>
        <button
          onClick={() => setTab('settings')}
          className={`py-1.5 rounded-[7px] text-[11px] font-display font-bold border-2 border-[#0D0D0F] flex items-center justify-center gap-1 cursor-pointer transition ${
            tab === 'settings'
              ? 'bg-[#0D0D0F] text-[#F5D000] shadow-[2px_2px_0_#901D78]'
              : 'bg-white text-[#1C1C22] hover:bg-[#F7EAF4]'
          }`}
        >
          <SlidersHorizontal className="w-3 h-3" />
          Habitación
        </button>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto p-3.5 sm:p-4 space-y-3.5">
        {tab === 'decor' && (
          <>
            {/* Quick Bulk Actions for Primary Bookcase */}
            <div className="rounded-[10px] border-2 border-[#0D0D0F] bg-[#EAE5D7]/80 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-nexo text-[10px] font-bold uppercase tracking-wider text-[#901D78] flex items-center gap-1">
                  <Star className="w-3 h-3 fill-current" />
                  Principal: {primaryBookcaseModel.shortName}
                </span>
                <span className="text-[10px] text-[#5A5A66]">Acomodo rápido</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    moveAllBooksToPrimaryBookcase();
                    setBulkFeedback('books');
                    setTimeout(() => setBulkFeedback(null), 2200);
                  }}
                  className="nexo-btn nexo-btn-yellow py-2 px-2 text-[11px] flex items-center justify-center gap-1.5"
                >
                  <BookOpen className="w-3.5 h-3.5 shrink-0" />
                  <span>{bulkFeedback === 'books' ? '¡Guardados!' : 'Guardar todos los libros'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    moveAllDecorToPrimaryBookcase();
                    setBulkFeedback('decor');
                    setTimeout(() => setBulkFeedback(null), 2200);
                  }}
                  className="nexo-btn bg-white text-[#0D0D0F] hover:bg-[#F7EAF4] py-2 px-2 text-[11px] flex items-center justify-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#901D78] shrink-0" />
                  <span>
                    {bulkFeedback === 'decor' ? '¡Guardados!' : 'Guardar todos los adornos'}
                  </span>
                </button>
              </div>
            </div>

            {/* Top Fairy Lights */}
            <button
              onClick={() => toggleDecor('fairyLights')}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-[10px] border-2 border-[#0D0D0F] text-xs font-display font-bold transition cursor-pointer ${
                decor.fairyLights
                  ? 'bg-[#901D78] text-white shadow-[2px_2px_0_#0D0D0F]'
                  : 'bg-white text-[#5A5A66]'
              }`}
            >
              <span className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#F5D000]" />
                Guirnalda cálida (Clásica)
              </span>
              <span className="font-mono-nexo text-[10px]">
                {decor.fairyLights ? 'ACTIVA' : 'OFF'}
              </span>
            </button>

            {/* Movable 3D Objects */}
            <div className="space-y-2.5">
              {availableDecorIds.map((id) => {
                const meta = DECOR_CATALOG[id];
                const isOn = Boolean(decor[id]);
                const placement = decor.placements?.[id] || meta.defaultPlacement;
                const currentBc = getBookcaseIndexFromShelf(placement.shelfIndex);
                const currentLocal = getLocalShelfIndex(placement.shelfIndex);

                return (
                  <div
                    key={id}
                    className={`rounded-[10px] border-2 border-[#0D0D0F] p-3 space-y-2.5 transition ${
                      isOn ? 'bg-white shadow-[3px_3px_0_#0D0D0F]' : 'bg-[#EAE5D7]/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-display font-bold text-[#0D0D0F] flex items-center gap-2">
                        <span className="text-base">{meta.emoji}</span>
                        {meta.name}
                      </span>
                      <button
                        onClick={() => toggleDecor(id)}
                        className={`px-2.5 py-1 rounded-[5px] border-2 border-[#0D0D0F] font-mono-nexo text-[10px] font-bold cursor-pointer transition ${
                          isOn
                            ? 'bg-[#901D78] text-white'
                            : 'bg-white text-[#5A5A66] hover:bg-[#F5D000] hover:text-[#0D0D0F]'
                        }`}
                      >
                        {isOn ? 'EN ESTANTE' : 'COLOCAR'}
                      </button>
                    </div>

                    {isOn && (
                      <div className="space-y-2 pt-2 border-t border-[#0D0D0F]/10">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono-nexo text-[10px] uppercase text-[#5A5A66]">
                            Mueble
                          </span>
                          <div className="flex flex-wrap justify-end gap-1">
                            {BOOKCASE_MODELS.map((bc) => {
                              const unlocked = bookcaseUnlocks[bc.index]?.unlocked;
                              return (
                                <button
                                  key={bc.id}
                                  type="button"
                                  disabled={!unlocked}
                                  title={unlocked ? bc.name : `Bloqueada: ${bc.unlockDesc}`}
                                  onClick={() => {
                                    setDecorPlacement(id, {
                                      shelfIndex: encodeShelfIndex(bc.index, currentLocal),
                                    });
                                    setActiveBookcaseIndex(bc.index);
                                  }}
                                  className={`px-2 py-0.5 rounded-[5px] border border-[#0D0D0F] text-[10px] font-display font-bold ${
                                    currentBc === bc.index
                                      ? 'bg-[#901D78] text-white'
                                      : unlocked
                                      ? 'bg-[#F4F1E8] text-[#1C1C22] hover:bg-[#F5D000] cursor-pointer'
                                      : 'bg-[#EAE5D7] text-[#5A5A66]/45 cursor-not-allowed'
                                  }`}
                                >
                                  {bc.emoji}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono-nexo text-[10px] uppercase text-[#5A5A66]">
                            Estante
                          </span>
                          <div className="flex gap-1">
                            {[0, 1, 2, 3].map((idx) => (
                              <button
                                key={idx}
                                type="button"
                                onClick={() =>
                                  setDecorPlacement(id, {
                                    shelfIndex: encodeShelfIndex(currentBc, idx),
                                  })
                                }
                                className={`w-7 h-6 rounded-[5px] border border-[#0D0D0F] text-[11px] font-display font-bold cursor-pointer ${
                                  currentLocal === idx
                                    ? 'bg-[#0D0D0F] text-[#F5D000]'
                                    : 'bg-[#F4F1E8] text-[#1C1C22]'
                                }`}
                              >
                                {idx + 1}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-0.5">
                          <div className="flex items-center justify-between font-mono-nexo text-[9px] text-[#5A5A66]">
                            <span>IZQ</span>
                            <span>DESLIZÁ PARA MOVER</span>
                            <span>DER</span>
                          </div>
                          <input
                            type="range"
                            min={-1}
                            max={1}
                            step={0.05}
                            value={placement.posX}
                            onChange={(e) =>
                              setDecorPlacement(id, { posX: Number(e.target.value) })
                            }
                            className="w-full accent-[#901D78] cursor-pointer"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}

        {tab === 'achievements' && (
          <div className="space-y-4">
            {/* Unlockable Bookcase Models */}
            <div className="space-y-2">
              <h3 className="font-mono-nexo text-[11px] font-bold uppercase tracking-[0.09em] text-[#901D78]">
                Modelos de biblioteca desbloqueables
              </h3>
              {unlockableBookcases.map((bc) => {
                const pct = Math.round((bc.progress / bc.target) * 100);
                return (
                  <div
                    key={bc.id}
                    className={`rounded-[10px] border-2 border-[#0D0D0F] p-3 space-y-2 ${
                      bc.unlocked
                        ? 'bg-white shadow-[3px_3px_0_#0D0D0F]'
                        : 'bg-[#EAE5D7]/70 opacity-90'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-9 h-9 rounded-[8px] border-2 border-[#0D0D0F] flex items-center justify-center text-lg shrink-0 ${
                            bc.unlocked ? 'bg-[#F5D000]' : 'bg-[#F4F1E8] grayscale'
                          }`}
                        >
                          {bc.emoji}
                        </div>
                        <div>
                          <span className="font-mono-nexo text-[9px] uppercase tracking-wider text-[#901D78] font-bold">
                            {bc.mountedLabel}
                          </span>
                          <h4 className="font-display font-bold text-xs text-[#0D0D0F] leading-tight">
                            {bc.name}
                          </h4>
                        </div>
                      </div>
                      {bc.unlocked ? (
                        <span className="px-1.5 py-0.5 rounded-[4px] bg-emerald-100 border border-emerald-700 text-emerald-900 font-mono-nexo text-[9px] font-bold flex items-center gap-0.5">
                          <Check className="w-3 h-3" /> ACTIVA
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.5 rounded-[4px] bg-white border border-[#0D0D0F]/30 text-[#5A5A66] font-mono-nexo text-[9px] flex items-center gap-0.5">
                          <Lock className="w-3 h-3" /> {bc.progress}/{bc.target}
                        </span>
                      )}
                    </div>

                    <p className="text-[11px] text-[#5A5A66]">{bc.unlockDesc}</p>

                    {!bc.unlocked && (
                      <div className="w-full h-2 rounded-full bg-white border border-[#0D0D0F] overflow-hidden">
                        <div
                          className="h-full bg-[#901D78] transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => setActiveBookcaseIndex(bc.index)}
                      className={`nexo-btn w-full py-1.5 text-xs ${
                        activeBookcaseIndex === bc.index
                          ? 'bg-[#0D0D0F] text-[#F5D000]'
                          : bc.unlocked
                          ? 'nexo-btn-yellow'
                          : 'bg-white text-[#1C1C22]'
                      }`}
                    >
                      {activeBookcaseIndex === bc.index
                        ? 'Viendo esta biblioteca ahora'
                        : bc.unlocked
                        ? 'Ir a esta biblioteca →'
                        : 'Previsualizar en la habitación →'}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Unlockable 3D Ornaments */}
            <div className="space-y-2 pt-2 border-t-2 border-[#0D0D0F]/15">
              <h3 className="font-mono-nexo text-[11px] font-bold uppercase tracking-[0.09em] text-[#901D78]">
                Lámparas, trofeos y adornos 3D
              </h3>

              {achievements.map((ach) => {
                const pct = Math.round((ach.progress / ach.target) * 100);
                const isPlaced = Boolean(decor[ach.decorId]);

                return (
                  <div
                    key={ach.decorId}
                    className={`rounded-[10px] border-2 border-[#0D0D0F] p-3 space-y-2 ${
                      ach.unlocked
                        ? 'bg-white shadow-[3px_3px_0_#901D78]'
                        : 'bg-[#EAE5D7]/70 opacity-90'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-9 h-9 rounded-[8px] border-2 border-[#0D0D0F] flex items-center justify-center text-lg shrink-0 ${
                            ach.unlocked ? 'bg-[#F5D000]' : 'bg-[#F4F1E8] grayscale'
                          }`}
                        >
                          {ach.emoji}
                        </div>
                        <div>
                          <span className="font-mono-nexo text-[9px] uppercase tracking-wider text-[#901D78] font-bold">
                            {ach.title}
                          </span>
                          <h4 className="font-display font-bold text-xs text-[#0D0D0F] leading-tight">
                            {ach.name}
                          </h4>
                        </div>
                      </div>

                      {ach.unlocked ? (
                        <span className="px-1.5 py-0.5 rounded-[4px] bg-emerald-100 border border-emerald-700 text-emerald-900 font-mono-nexo text-[9px] font-bold flex items-center gap-0.5">
                          <Check className="w-3 h-3" /> LISTO
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.5 rounded-[4px] bg-white border border-[#0D0D0F]/30 text-[#5A5A66] font-mono-nexo text-[9px] flex items-center gap-0.5">
                          <Lock className="w-3 h-3" /> {ach.progress}/{ach.target}
                        </span>
                      )}
                    </div>

                    <p className="text-[11px] text-[#5A5A66]">{ach.description}</p>

                    {!ach.unlocked ? (
                      <div className="w-full h-2 rounded-full bg-white border border-[#0D0D0F] overflow-hidden">
                        <div
                          className="h-full bg-[#901D78] transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          if (!isPlaced) toggleDecor(ach.decorId);
                          setTab('decor');
                        }}
                        className={`nexo-btn w-full py-1.5 text-xs ${
                          isPlaced ? 'bg-[#EAE5D7] text-[#0D0D0F]' : 'nexo-btn-yellow'
                        }`}
                      >
                        {isPlaced ? 'Mover en mi estante →' : 'Colocar en mi estante 3D'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'settings' && (
          <div className="space-y-5">
            {/* 1. Room Lighting Mode (Day / Sunset / Night) */}
            <div className="space-y-2">
              <h3 className="font-mono-nexo text-[11px] font-bold uppercase tracking-[0.09em] text-[#901D78] flex items-center gap-1.5">
                <Sun className="w-3.5 h-3.5" />
                Iluminación de la habitación
              </h3>
              <div className="grid grid-cols-3 gap-2">
                {(Object.keys(SHELF_THEMES) as ShelfThemeId[]).map((id) => {
                  const t = SHELF_THEMES[id];
                  const active = themeId === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setThemeId(id)}
                      className={`flex flex-col items-center justify-center gap-1 py-2.5 px-2 rounded-[10px] border-2 border-[#0D0D0F] transition cursor-pointer ${
                        active
                          ? 'bg-[#F5D000] text-[#0D0D0F] shadow-[3px_3px_0_#0D0D0F]'
                          : 'bg-white text-[#1C1C22] hover:bg-[#F7EAF4]'
                      }`}
                    >
                      <span className="text-lg leading-none">{t.emoji}</span>
                      <span className="text-xs font-display font-bold">{t.shortLabel}</span>
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-[#5A5A66]">
                {SHELF_THEMES[themeId]?.description}
              </p>
            </div>

            {/* 2. Wood Color Finish (Per Active Bookcase!) */}
            <div className="space-y-2 pt-3 border-t-2 border-[#0D0D0F]/15">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-mono-nexo text-[11px] font-bold uppercase tracking-[0.09em] text-[#901D78] flex items-center gap-1.5">
                  <Palette className="w-3.5 h-3.5" />
                  Color de la madera
                </h3>
                <span className="font-mono-nexo text-[10px] px-2 py-0.5 rounded bg-[#0D0D0F] text-[#F5D000]">
                  {activeBookcaseModel.emoji} {activeBookcaseModel.shortName}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(WOOD_FINISHES) as WoodFinishId[]).map((id) => {
                  const w = WOOD_FINISHES[id];
                  const active = currentWoodFinish === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setWoodFinish(id, activeBookcaseModel.id)}
                      className={`flex items-center gap-2.5 px-3 py-2 rounded-[10px] border-2 border-[#0D0D0F] text-left transition cursor-pointer ${
                        active
                          ? 'bg-[#901D78] text-white shadow-[3px_3px_0_#0D0D0F]'
                          : 'bg-white text-[#1C1C22] hover:bg-[#F7EAF4]'
                      }`}
                    >
                      <span
                        className="w-5 h-5 rounded-full border-2 border-[#0D0D0F] shrink-0"
                        style={{ backgroundColor: w.swatch }}
                      />
                      <span className="text-xs font-display font-bold truncate">{w.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Minimalist Wallpapers */}
            <div className="space-y-2 pt-3 border-t-2 border-[#0D0D0F]/15">
              <h3 className="font-mono-nexo text-[11px] font-bold uppercase tracking-[0.09em] text-[#901D78] flex items-center gap-1.5">
                <Wallpaper className="w-3.5 h-3.5" />
                Papel tapiz minimalista (pared)
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(WALLPAPERS) as WallpaperId[]).map((id) => {
                  const wp = WALLPAPERS[id];
                  const active = currentWallpaper === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setWallpaperId(id)}
                      className={`flex items-center gap-2.5 px-3 py-2 rounded-[10px] border-2 border-[#0D0D0F] text-left transition cursor-pointer ${
                        active
                          ? 'bg-[#F5D000] text-[#0D0D0F] shadow-[3px_3px_0_#0D0D0F]'
                          : 'bg-white text-[#1C1C22] hover:bg-[#F7EAF4]'
                      }`}
                    >
                      <span
                        className="w-6 h-6 rounded-[6px] border-2 border-[#0D0D0F] shrink-0"
                        style={{
                          background: wp.previewBg,
                          backgroundSize: id === 'sage-dots' ? '8px 8px' : '12px 12px',
                        }}
                      />
                      <span className="text-xs font-display font-bold truncate">{wp.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4. Quick Jump, Visibility Toggle & Primary Bookcase Selector */}
            <div className="space-y-2 pt-3 border-t-2 border-[#0D0D0F]/15">
              <h3 className="font-mono-nexo text-[11px] font-bold uppercase tracking-[0.09em] text-[#901D78]">
                Bibliotecas en tu habitación
              </h3>
              <p className="text-[11px] text-[#5A5A66]">
                Elegí cuáles mostrar con el ojo y marcá con ⭐ tu biblioteca principal.
              </p>
              <div className="grid grid-cols-2 gap-2">
                {bookcaseUnlocks.map((bc) => {
                  const isHidden = hiddenSet.has(bc.id);
                  const active = activeBookcaseIndex === bc.index && !isHidden;
                  const isPrimary = primaryBookcaseIndex === bc.index && !isHidden;
                  const canHide = isHidden || visibleCount > 1;

                  return (
                    <div
                      key={bc.id}
                      className={`rounded-[10px] border-2 border-[#0D0D0F] p-2 transition flex flex-col justify-between gap-1.5 ${
                        isHidden
                          ? 'bg-[#EAE5D7]/60 text-[#5A5A66] opacity-75'
                          : active
                          ? 'bg-[#0D0D0F] text-[#F5D000] shadow-[3px_3px_0_#901D78]'
                          : 'bg-white text-[#1C1C22]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            if (isHidden) toggleBookcaseVisibility(bc.id);
                            setActiveBookcaseIndex(bc.index);
                          }}
                          className="text-left min-w-0 flex-1 cursor-pointer"
                        >
                          <div className="flex items-center gap-1">
                            <span className="text-xs font-display font-bold truncate">
                              {bc.emoji} {bc.shortName}
                            </span>
                            {!bc.unlocked && <Lock className="w-3 h-3 shrink-0 opacity-70" />}
                          </div>
                          <span
                            className={`block font-mono-nexo text-[9px] mt-0.5 ${
                              active ? 'text-white/75' : 'text-[#5A5A66]'
                            }`}
                          >
                            {isHidden ? 'Oculta' : bc.mountedLabel}
                          </span>
                        </button>

                        {/* Visibility Toggle (Show / Hide bookcase in room) */}
                        <button
                          type="button"
                          disabled={!canHide}
                          onClick={() => toggleBookcaseVisibility(bc.id)}
                          title={
                            isHidden
                              ? 'Mostrar en mi habitación'
                              : canHide
                              ? 'Ocultar de mi habitación'
                              : 'Siempre debe quedar al menos 1 biblioteca visible'
                          }
                          className={`p-1 rounded-[5px] border transition shrink-0 ${
                            !canHide
                              ? 'opacity-30 cursor-not-allowed border-transparent'
                              : isHidden
                              ? 'bg-white text-[#5A5A66] border-[#0D0D0F]/30 hover:bg-[#F5D000] hover:text-[#0D0D0F] cursor-pointer'
                              : active
                              ? 'bg-white/10 text-white border-white/25 hover:bg-white/20 cursor-pointer'
                              : 'bg-[#F4F1E8] text-[#1C1C22] border-[#0D0D0F]/25 hover:bg-[#EAE5D7] cursor-pointer'
                          }`}
                        >
                          {isHidden ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                        </button>
                      </div>

                      {bc.unlocked && !isHidden && (
                        <button
                          type="button"
                          onClick={() => setPrimaryBookcaseIndex(bc.index)}
                          className={`w-full py-1 px-1.5 rounded-[5px] border font-mono-nexo text-[9px] font-bold flex items-center justify-center gap-1 cursor-pointer transition ${
                            isPrimary
                              ? 'bg-[#F5D000] text-[#0D0D0F] border-[#0D0D0F]'
                              : active
                              ? 'bg-white/10 text-white border-white/25 hover:bg-[#F5D000] hover:text-[#0D0D0F]'
                              : 'bg-[#F4F1E8] text-[#5A5A66] border-[#0D0D0F]/30 hover:bg-[#F5D000] hover:text-[#0D0D0F]'
                          }`}
                        >
                          <Star className={`w-2.5 h-2.5 ${isPrimary ? 'fill-current' : ''}`} />
                          {isPrimary ? 'PRINCIPAL' : 'Hacer principal'}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Safe 2-step Reset Demo */}
            <div className="pt-3 border-t-2 border-[#0D0D0F]/15">
              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="nexo-btn bg-white text-[#5A5A66] hover:text-[#0D0D0F] hover:bg-[#EAE5D7] w-full py-2 text-xs flex items-center justify-center gap-2"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Restaurar biblioteca de ejemplo
                </button>
              ) : (
                <div className="rounded-[10px] border-2 border-red-700 bg-red-50 p-2.5 space-y-2">
                  <p className="text-[11px] font-medium text-red-800 text-center">
                    ¿Reemplazar tus libros locales por los 6 libros de ejemplo?
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="nexo-btn bg-white text-[#0D0D0F] py-1.5 text-xs"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        resetDemoLibrary();
                        setConfirmReset(false);
                        setOpen(false);
                      }}
                      className="nexo-btn bg-red-700 text-white py-1.5 text-xs"
                    >
                      Sí, restaurar
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
