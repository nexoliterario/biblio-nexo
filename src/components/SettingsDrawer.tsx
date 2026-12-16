import { Flame, KeyRound, Leaf, RotateCcw, Sparkles, Coffee, X } from 'lucide-react';
import { useLibraryStore } from '../store/useLibraryStore';
import { SHELF_THEMES, type ShelfThemeId } from '../types/book';

export function SettingsDrawer() {
  const isOpen = useLibraryStore((s) => s.isSettingsOpen);
  const setOpen = useLibraryStore((s) => s.setSettingsOpen);
  const themeId = useLibraryStore((s) => s.themeId);
  const setThemeId = useLibraryStore((s) => s.setThemeId);
  const decor = useLibraryStore((s) => s.decor);
  const toggleDecor = useLibraryStore((s) => s.toggleDecor);
  const geminiApiKey = useLibraryStore((s) => s.geminiApiKey);
  const setGeminiApiKey = useLibraryStore((s) => s.setGeminiApiKey);
  const resetDemoLibrary = useLibraryStore((s) => s.resetDemoLibrary);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#0D0D0F]/60 backdrop-blur-sm">
      <div className="w-full max-w-sm h-full bg-[#F4F1E8] border-l-2 border-[#0D0D0F] shadow-2xl flex flex-col text-[#1C1C22]">
        <div className="flex items-center justify-between px-5 py-4 bg-[#0D0D0F] text-white border-b-2 border-[#F5D000]">
          <div>
            <span className="font-mono-nexo text-[10px] uppercase tracking-widest text-[#F5D000]">
              ESTILO & AMBIENTE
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

        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Wood & Atmosphere Theme */}
          <div className="space-y-2.5">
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
                    className={`flex items-center justify-between px-3.5 py-3 rounded-[10px] border-2 border-[#0D0D0F] text-left transition cursor-pointer ${
                      themeId === id
                        ? 'bg-[#F5D000] text-[#0D0D0F] shadow-[3px_3px_0_#0D0D0F]'
                        : 'bg-white text-[#1C1C22] hover:bg-[#F7EAF4]'
                    }`}
                  >
                    <span className="text-sm font-display font-bold">{t.name}</span>
                    <div className="flex items-center gap-1.5">
                      <span
                        className="w-5 h-5 rounded-full border-2 border-[#0D0D0F]"
                        style={{ backgroundColor: t.woodPrimary }}
                      />
                      <span
                        className="w-5 h-5 rounded-full border-2 border-[#0D0D0F]"
                        style={{ backgroundColor: t.wallColor }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3D Cozy Decorations */}
          <div className="space-y-2.5">
            <h3 className="font-mono-nexo text-[11px] font-bold uppercase tracking-[0.09em] text-[#901D78]">
              Objetos 3D en estantes
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => toggleDecor('candle')}
                className={`flex items-center gap-2 px-3 py-2.5 rounded-[8px] border-2 border-[#0D0D0F] text-xs font-display font-bold transition cursor-pointer ${
                  decor.candle
                    ? 'bg-[#901D78] text-white shadow-[2px_2px_0_#0D0D0F]'
                    : 'bg-white text-[#5A5A66]'
                }`}
              >
                <Flame className="w-4 h-4 text-[#F5D000]" />
                Vela cálida
              </button>
              <button
                onClick={() => toggleDecor('plant')}
                className={`flex items-center gap-2 px-3 py-2.5 rounded-[8px] border-2 border-[#0D0D0F] text-xs font-display font-bold transition cursor-pointer ${
                  decor.plant
                    ? 'bg-[#901D78] text-white shadow-[2px_2px_0_#0D0D0F]'
                    : 'bg-white text-[#5A5A66]'
                }`}
              >
                <Leaf className="w-4 h-4 text-emerald-300" />
                Planta
              </button>
              <button
                onClick={() => toggleDecor('fairyLights')}
                className={`flex items-center gap-2 px-3 py-2.5 rounded-[8px] border-2 border-[#0D0D0F] text-xs font-display font-bold transition cursor-pointer ${
                  decor.fairyLights
                    ? 'bg-[#901D78] text-white shadow-[2px_2px_0_#0D0D0F]'
                    : 'bg-white text-[#5A5A66]'
                }`}
              >
                <Sparkles className="w-4 h-4 text-[#F5D000]" />
                Luces cálidas
              </button>
              <button
                onClick={() => toggleDecor('mug')}
                className={`flex items-center gap-2 px-3 py-2.5 rounded-[8px] border-2 border-[#0D0D0F] text-xs font-display font-bold transition cursor-pointer ${
                  decor.mug
                    ? 'bg-[#901D78] text-white shadow-[2px_2px_0_#0D0D0F]'
                    : 'bg-white text-[#5A5A66]'
                }`}
              >
                <Coffee className="w-4 h-4" />
                Taza de café
              </button>
            </div>
          </div>

          {/* Gemini Vision API Key */}
          <div className="space-y-2.5 pt-3 border-t-2 border-[#0D0D0F]/15">
            <h3 className="font-mono-nexo text-[11px] font-bold uppercase tracking-[0.09em] text-[#901D78] flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5" />
              IA de Escaneo (Gemini Flash)
            </h3>
            <p className="text-xs text-[#5A5A66] leading-relaxed">
              Opcional: pegá tu API key de Google AI Studio para que al fotografiar una portada la
              app reconozca título, autor y sinopsis automáticamente. Se guarda solo en tu navegador.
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
          <div className="pt-3 border-t-2 border-[#0D0D0F]/15">
            <button
              onClick={() => {
                resetDemoLibrary();
                setOpen(false);
              }}
              className="nexo-btn bg-white text-[#0D0D0F] hover:bg-[#EAE5D7] w-full py-2.5 text-xs flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Restaurar libros de ejemplo
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
