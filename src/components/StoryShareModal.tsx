import { useEffect, useState } from 'react';
import { Check, Download, Instagram, Loader2, Share2, X } from 'lucide-react';
import { useLibraryStore } from '../store/useLibraryStore';
import {
  generateReviewStoryCard,
  generateShelfieStoryCard,
  shareOrDownloadStoryCard,
  type StoryCardTheme,
} from '../utils/instagramCard';
import { buildLibraryShareUrl, buildReviewShareUrl } from '../services/cloudSync';

const THEME_OPTIONS: Array<{ id: StoryCardTheme; label: string; dot: string }> = [
  { id: 'paper', label: 'Papel', dot: '#F4F1E8' },
  { id: 'purple', label: 'Púrpura', dot: '#901D78' },
  { id: 'night', label: 'Noche', dot: '#0D0D0F' },
];

export function StoryShareModal() {
  const target = useLibraryStore((s) => s.storyShareTarget);
  const setTarget = useLibraryStore((s) => s.setStoryShareTarget);
  const profile = useLibraryStore((s) => s.profile);
  const viewingProfile = useLibraryStore((s) => s.viewingProfile);
  const books = useLibraryStore((s) => s.books);
  const viewingBooks = useLibraryStore((s) => s.viewingBooks);

  const [theme, setTheme] = useState<StoryCardTheme>('purple');
  const [previewUrl, setPreviewUrl] = useState('');
  const [generating, setGenerating] = useState(false);
  const [actionMsg, setActionMsg] = useState('');

  const activeProfile = viewingProfile || profile;
  const activeBooks = viewingProfile ? viewingBooks : books;

  useEffect(() => {
    if (!target) {
      setPreviewUrl('');
      setActionMsg('');
      return;
    }

    let cancelled = false;
    setGenerating(true);
    setActionMsg('');

    const run = async () => {
      try {
        const url =
          target.mode === 'review'
            ? await generateReviewStoryCard({
                book: target.book,
                username: activeProfile?.username,
                theme,
              })
            : await generateShelfieStoryCard({
                username: activeProfile?.username,
                bookCount: activeBooks.length,
                readCount: activeBooks.filter((b) => b.readingStatus === 'read').length,
                theme,
              });
        if (!cancelled) setPreviewUrl(url);
      } finally {
        if (!cancelled) setGenerating(false);
      }
    };
    run();

    return () => {
      cancelled = true;
    };
  }, [target, theme, activeProfile?.username, activeBooks]);

  if (!target) return null;

  const handleShare = async () => {
    if (!previewUrl) return;
    const username = activeProfile?.username || '';
    const shareUrl =
      target.mode === 'review' && username
        ? buildReviewShareUrl(username, target.book.id)
        : username
        ? buildLibraryShareUrl(username)
        : 'https://biblio.nexoliterario.com/';

    const filename =
      target.mode === 'review'
        ? `biblionexo-resena-${target.book.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`
        : `biblionexo-estanteria-3d.png`;

    const outcome = await shareOrDownloadStoryCard({
      dataUrl: previewUrl,
      filename,
      title: target.mode === 'review' ? `Reseña de ${target.book.title}` : 'Mi Biblioteca 3D en BiblioNexo',
      text:
        target.mode === 'review'
          ? `Mirá mi reseña de "${target.book.title}" en BiblioNexo:`
          : 'Mirá mi biblioteca virtual 3D en BiblioNexo:',
      url: shareUrl,
    });

    setActionMsg(
      outcome === 'shared'
        ? '¡Listo! También copiamos tu link para el sticker de enlace.'
        : '¡Imagen 9:16 descargada y link copiado! Subila directo a tus Instagram Stories.'
    );
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) setTarget(null);
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D0D0F]/80 backdrop-blur-sm p-3 sm:p-5"
    >
      <div className="w-full max-w-md max-h-[94dvh] overflow-y-auto nexo-card-cream text-[#1C1C22]">
        <div className="flex items-center justify-between px-5 py-4 bg-[#901D78] nexo-chevron-bg text-white border-b-2 border-[#0D0D0F]">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] bg-[#0D0D0F] font-mono-nexo text-[10px] uppercase tracking-[0.09em] mb-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#F5D000]" />
              FORMATO 9:16 · INSTAGRAM STORIES
            </div>
            <h2 className="font-display text-xl font-bold leading-none flex items-center gap-2">
              <Instagram className="w-5 h-5 text-[#F5D000]" />
              {target.mode === 'review' ? 'Tarjeta de reseña' : 'Shelfie de tu estantería 3D'}
            </h2>
          </div>
          <button
            onClick={() => setTarget(null)}
            className="nexo-icon-btn w-9 h-9 flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          {/* Style selector */}
          <div className="grid grid-cols-3 gap-2">
            {THEME_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTheme(opt.id)}
                className={`py-2 px-2.5 rounded-[8px] border-2 border-[#0D0D0F] text-xs font-display font-bold flex items-center justify-center gap-2 cursor-pointer transition ${
                  theme === opt.id
                    ? 'bg-[#F5D000] text-[#0D0D0F] shadow-[2px_2px_0_#0D0D0F]'
                    : 'bg-white text-[#1C1C22] hover:bg-[#F7EAF4]'
                }`}
              >
                <span
                  className="w-3.5 h-3.5 rounded-full border border-[#0D0D0F]"
                  style={{ backgroundColor: opt.dot }}
                />
                {opt.label}
              </button>
            ))}
          </div>

          {/* 9:16 Preview */}
          <div className="mx-auto w-[235px] sm:w-[255px] aspect-[9/16] rounded-[14px] overflow-hidden border-2 border-[#0D0D0F] shadow-[5px_5px_0_#0D0D0F] bg-[#0D0D0F] flex items-center justify-center">
            {generating || !previewUrl ? (
              <div className="flex flex-col items-center gap-2 text-white/80 text-xs">
                <Loader2 className="w-6 h-6 animate-spin text-[#F5D000]" />
                Generando tarjeta...
              </div>
            ) : (
              <img
                src={previewUrl}
                alt="Vista previa Story 9:16"
                className="w-full h-full object-cover"
              />
            )}
          </div>

          {actionMsg && (
            <div className="text-xs font-medium text-emerald-900 bg-emerald-50 border-2 border-emerald-700 rounded-[8px] px-3.5 py-2 flex items-center gap-2">
              <Check className="w-4 h-4 shrink-0" />
              <span>{actionMsg}</span>
            </div>
          )}

          <button
            type="button"
            disabled={generating || !previewUrl}
            onClick={handleShare}
            className="nexo-btn nexo-btn-primary w-full py-3 px-4 text-sm flex items-center justify-center gap-2"
          >
            {typeof navigator !== 'undefined' && 'share' in navigator ? (
              <Share2 className="w-4 h-4 text-[#F5D000]" />
            ) : (
              <Download className="w-4 h-4 text-[#F5D000]" />
            )}
            Compartir en Instagram / Descargar PNG
          </button>

          <p className="text-[11px] text-center text-[#5A5A66]">
            Al compartir o descargar, copiamos automáticamente tu enlace de BiblioNexo para que lo
            pegues en el sticker de enlace de tu Story.
          </p>
        </div>
      </div>
    </div>
  );
}
