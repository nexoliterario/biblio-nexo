import { useEffect } from 'react';
import { Sparkles, Trophy, X } from 'lucide-react';
import { useLibraryStore } from '../store/useLibraryStore';

export function AchievementToast() {
  const toast = useLibraryStore((s) => s.achievementToast);
  const dismiss = useLibraryStore((s) => s.dismissAchievementToast);
  const toggleDecor = useLibraryStore((s) => s.toggleDecor);
  const decor = useLibraryStore((s) => s.decor);
  const setSettingsOpen = useLibraryStore((s) => s.setSettingsOpen);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => {
      dismiss();
    }, 9000);
    return () => clearTimeout(timer);
  }, [toast, dismiss]);

  if (!toast) return null;

  const handleEquipNow = () => {
    if (!decor[toast.decorId]) {
      toggleDecor(toast.decorId);
    }
    dismiss();
    setSettingsOpen(true, 'decor');
  };

  return (
    <div className="fixed top-[68px] md:top-[84px] left-1/2 -translate-x-1/2 z-50 w-[calc(100vw-1.5rem)] max-w-md animate-bounce-once">
      <div className="bg-[#0D0D0F] text-white border-2 border-[#0D0D0F] rounded-[12px] shadow-[5px_5px_0_#F5D000] overflow-hidden">
        <div className="bg-[#901D78] nexo-chevron-bg px-3.5 py-1.5 flex items-center justify-between border-b-2 border-[#0D0D0F]">
          <span className="font-mono-nexo text-[10px] font-bold uppercase tracking-widest text-[#F5D000] flex items-center gap-1.5">
            <Trophy className="w-3.5 h-3.5" />
            ¡LOGRO DESBLOQUEADO! · {toast.title}
          </span>
          <button
            onClick={dismiss}
            className="text-white/80 hover:text-white p-0.5 cursor-pointer"
            aria-label="Cerrar notificación"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3.5 flex items-center gap-3">
          <div className="w-12 h-12 rounded-[10px] bg-[#F5D000] border-2 border-white/20 flex items-center justify-center text-2xl shrink-0">
            {toast.emoji}
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-display font-bold text-sm text-white leading-tight">
              Ganaste: <span className="text-[#F5D000]">{toast.name}</span>
            </p>
            <p className="text-[11px] text-white/75 mt-0.5 leading-snug">{toast.description}</p>
            <button
              type="button"
              onClick={handleEquipNow}
              className="mt-2 nexo-btn nexo-btn-yellow px-3 py-1 text-[11px] inline-flex items-center gap-1"
            >
              <Sparkles className="w-3 h-3" />
              Colocar en mi estante 3D
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
