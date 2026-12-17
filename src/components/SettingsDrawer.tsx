import { useMemo, useState } from 'react';
import {
  Check,
  KeyRound,
  Lock,
  Palette,
  RotateCcw,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { useLibraryStore } from '../store/useLibraryStore';
import { SHELF_THEMES, type MovableDecorId, type ShelfThemeId } from '../types/book';
import {
  BASE_DECOR_IDS,
  computeAchievements,
  DECOR_CATALOG,
  getUnlockedDecorSet,
  UNLOCKABLE_DECOR_IDS,
} from '../utils/achievements';

type DrawerTab = 'decor' | 'achievements';

export function SettingsDrawer() {
  const isOpen = useLibraryStore((s) => s.isSettingsOpen);
  const setOpen = useLibraryStore((s) => s.setSettingsOpen);
  const books = useLibraryStore((s) => s.books);
  const themeId = useLibraryStore((s) => s.themeId);
  const setThemeId = useLibraryStore((s) => s.setThemeId);
  const decor = useLibraryStore((s) => s.decor);
  const toggleDecor = useLibraryStore((s) => s.toggleDecor);
  const setDecorPlacement = useLibraryStore((s) => s.setDecorPlacement);
  const geminiApiKey = useLibraryStore((s) => s.geminiApiKey);
  const setGeminiApiKey = useLibraryStore((s) => s.setGeminiApiKey);
  const resetDemoLibrary = useLibraryStore((s) => s.resetDemoLibrary);

  const [tab, setTab] = useState<DrawerTab>('decor');

  const achievements = useMemo(() => computeAchievements(books), [books]);
  const unlockedSet = useMemo(() => getUnlockedDecorSet(books), [books]);
  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  const availableDecorIds: MovableDecorId[] = [
    ...BASE_DECOR_IDS,
    ...UNLOCKABLE_DECOR_IDS.filter((id) => unlockedSet.has(id)),
  ];

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#0D0D0F]/55 backdrop-blur-[2px]">
      <div className="w-full max-w-sm h-full bg-[#F4F1E8] border-l-2 border-[#0D0D0F] shadow-2xl flex flex-col text-[#1C1C22]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-[#0D0D0F] text-white border-b-2 border-[#F5D000]">
          <div>
            <span className="font-mono-nexo text-[10px] uppercase tracking-widest text-[#F5D000]">
              ESTILO, OBJETOS 3D & LOGROS
            </span>
            <h2 className="font-display text-xl font-bold leading-tight">
              Personalizar BiblioNexo
            </h2>
          </div>
          <button
            onClick={() => setOpen(false)}
            className="nexo-icon-btn w-8 h-8 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="shrink-0 grid grid-cols-2 gap-2 px-4 py-3 bg-[#EAE5D7] border-b-2 border-[#0D0D0F]">
          <button
            onClick={() => setTab('decor')}
            className={`py-2 rounded-[6px] text-xs font-display font-bold border-2 border-[#0D0D0F] flex items-center justify-center gap-1.5 cursor-pointer transition ${
              tab === 'decor'
                ? 'bg-[#901D78] text-white shadow-[2px_2px_0_#0D0D0F]'
                : 'bg-white text-[#1C1C22] hover:bg-[#F7EAF4]'
            }`}
          >
            <Palette className="w-3.5 h-3.5" />
            Decorar
          </button>
          <button
            onClick={() => setTab('achievements')}
            className={`py-2 rounded-[6px] text-xs font-display font-bold border-2 border-[#0D0D0F] flex items-center justify-center gap-1.5 cursor-pointer transition ${
              tab === 'achievements'
                ? 'bg-[#F5D000] text-[#0D0D0F] shadow-[2px_2px_0_#0D0D0F]'
                : 'bg-white text-[#1C1C22] hover:bg-[#F7EAF4]'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            Logros ({unlockedCount}/{achievements.length})
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-6">
          {tab === 'decor' ? (
            <>
              {/* Wood & Atmosphere Theme */}
              <div className="space-y-2">
                <h3 className="font-mono-nexo text-[11px] font-bold uppercase tracking-[0.09em] text-[#901D78]">
                  Ambiente 3D
                </h3>
                <div className="grid grid-cols-1 gap-2">
                  {(Object.keys(SHELF_THEMES) as ShelfThemeId[]).map((id) => {
                    const t = SHELF_THEMES[id];
                    return (
                      <button
                        key={id}
                        onClick={() => setThemeId(id)}
                        className={`flex items-center justify-between px-3.5 py-2.5 rounded-[10px] border-2 border-[#0D0D0F] text-left transition cursor-pointer ${
                          themeId === id
                            ? 'bg-[#F5D000] text-[#0D0D0F] shadow-[3px_3px_0_#0D0D0F]'
                            : 'bg-white text-[#1C1C22] hover:bg-[#F7EAF4]'
                        }`}
                      >
                        <span className="text-xs font-display font-bold">{t.name}</span>
                        <div className="flex items-center gap-1.5">
                          <span
                            className="w-4 h-4 rounded-full border-2 border-[#0D0D0F]"
                            style={{ backgroundColor: t.woodPrimary }}
                          />
                          <span
                            className="w-4 h-4 rounded-full border-2 border-[#0D0D0F]"
                            style={{ backgroundColor: t.wallColor }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Fairy Lights Toggle */}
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
                  Guirnalda de luces cálidas
                </span>
                <span className="font-mono-nexo text-[10px]">
                  {decor.fairyLights ? 'ACTIVA' : 'OFF'}
                </span>
              </button>

              {/* Movable 3D Objects */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="font-mono-nexo text-[11px] font-bold uppercase tracking-[0.09em] text-[#901D78]">
                    Objetos 3D móviles
                  </h3>
                  <button
                    onClick={() => setTab('achievements')}
                    className="text-[11px] font-display font-bold text-[#901D78] hover:underline cursor-pointer"
                  >
                    + Desbloquear más
                  </button>
                </div>

                <div className="space-y-2.5">
                  {availableDecorIds.map((id) => {
                    const meta = DECOR_CATALOG[id];
                    const isOn = Boolean(decor[id]);
                    const placement = decor.placements?.[id] || meta.defaultPlacement;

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
                            {/* Shelf selector */}
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono-nexo text-[10px] uppercase text-[#5A5A66]">
                                Estante
                              </span>
                              <div className="flex gap-1">
                                {[0, 1, 2, 3].map((idx) => (
                                  <button
                                    key={idx}
                                    type="button"
                                    onClick={() => setDecorPlacement(id, { shelfIndex: idx })}
                                    className={`w-7 h-6 rounded-[5px] border border-[#0D0D0F] text-[11px] font-display font-bold cursor-pointer ${
                                      placement.shelfIndex === idx
                                        ? 'bg-[#0D0D0F] text-[#F5D000]'
                                        : 'bg-[#F4F1E8] text-[#1C1C22]'
                                    }`}
                                  >
                                    {idx + 1}
                                  </button>
                                ))}
                              </div>
                            </div>

                            {/* Horizontal slider */}
                            <div className="space-y-1">
                              <div className="flex items-center justify-between font-mono-nexo text-[10px] text-[#5A5A66]">
                                <span>IZQ</span>
                                <span>POSICIÓN</span>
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
              </div>

              {/* Gemini Vision API Key */}
              <div className="space-y-2 pt-3 border-t-2 border-[#0D0D0F]/15">
                <h3 className="font-mono-nexo text-[11px] font-bold uppercase tracking-[0.09em] text-[#901D78] flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5" />
                  IA de Escaneo (Gemini opcional)
                </h3>
                <p className="text-[11px] text-[#5A5A66] leading-relaxed">
                  Sin API key se usa OCR gratuito en español. Si pegás tu clave de Google AI Studio,
                  activa Gemini 2.5 Flash.
                </p>
                <input
                  type="password"
                  value={geminiApiKey}
                  onChange={(e) => setGeminiApiKey(e.target.value)}
                  placeholder="AIzaSy..."
                  className="w-full rounded-[8px] bg-white border-2 border-[#0D0D0F] px-3 py-2 text-xs text-[#1C1C22] placeholder:text-[#5A5A66]/60 focus:outline-none focus:border-[#901D78]"
                />
              </div>

              {/* Reset Demo */}
              <div className="pt-2">
                <button
                  onClick={() => {
                    resetDemoLibrary();
                    setOpen(false);
                  }}
                  className="nexo-btn bg-white text-[#0D0D0F] hover:bg-[#EAE5D7] w-full py-2 text-xs flex items-center justify-center gap-2"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Restaurar libros de ejemplo
                </button>
              </div>
            </>
          ) : (
            /* ACHIEVEMENTS TAB */
            <div className="space-y-3">
              <p className="text-xs text-[#5A5A66] leading-relaxed">
                Completá logros leyendo, sumando libros de Nexo Editorial y escribiendo reseñas para
                desbloquear objetos 3D exclusivos para tu biblioteca.
              </p>

              {achievements.map((ach) => {
                const pct = Math.round((ach.progress / ach.target) * 100);
                const isPlaced = Boolean(decor[ach.decorId]);

                return (
                  <div
                    key={ach.decorId}
                    className={`rounded-[12px] border-2 border-[#0D0D0F] p-3.5 space-y-2.5 ${
                      ach.unlocked
                        ? 'bg-white shadow-[3px_3px_0_#901D78]'
                        : 'bg-[#EAE5D7]/70 opacity-90'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-10 h-10 rounded-[8px] border-2 border-[#0D0D0F] flex items-center justify-center text-xl shrink-0 ${
                            ach.unlocked ? 'bg-[#F5D000]' : 'bg-[#F4F1E8] grayscale'
                          }`}
                        >
                          {ach.emoji}
                        </div>
                        <div>
                          <span className="font-mono-nexo text-[9px] uppercase tracking-wider text-[#901D78] font-bold">
                            {ach.title}
                          </span>
                          <h4 className="font-display font-bold text-sm text-[#0D0D0F] leading-tight">
                            {ach.name}
                          </h4>
                        </div>
                      </div>

                      {ach.unlocked ? (
                        <span className="px-2 py-0.5 rounded-[4px] bg-emerald-100 border border-emerald-700 text-emerald-900 font-mono-nexo text-[9px] font-bold flex items-center gap-1">
                          <Check className="w-3 h-3" /> LISTO
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-[4px] bg-white border border-[#0D0D0F]/30 text-[#5A5A66] font-mono-nexo text-[9px] flex items-center gap-1">
                          <Lock className="w-3 h-3" /> {ach.progress}/{ach.target}
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-[#5A5A66]">{ach.description}</p>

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
          )}
        </div>
      </div>
    </div>
  );
}
