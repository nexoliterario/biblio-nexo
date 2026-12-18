import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Camera,
  Check,
  ExternalLink,
  Eye,
  Heart,
  Instagram,
  Layers,
  LayoutGrid,
  Loader2,
  MessageSquareQuote,
  Plus,
  Send,
  Share2,
  Star,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { useLibraryStore } from '../store/useLibraryStore';
import { buildReviewShareUrl } from '../services/cloudSync';
import { isNexoReaderUrl } from '../services/nexoCatalog';
import { transcribeSynopsisFromPhoto } from '../services/bookRecognition';
import {
  fetchCommunityReviewsForBook,
  findDuplicateBook,
  publishBookReview,
  toggleReviewLike,
  type CommunityReview,
} from '../services/socialService';
import {
  BOOKCASE_MODELS,
  encodeShelfIndex,
  getBookcaseIndexFromShelf,
  getLocalShelfIndex,
  type BookDisplayMode,
  type ReadingStatus,
} from '../types/book';
import { computeBookcaseUnlocks } from '../utils/achievements';

const STATUS_OPTIONS: Array<{ id: ReadingStatus; label: string }> = [
  { id: 'unread', label: 'Pendiente' },
  { id: 'reading', label: 'Leyendo' },
  { id: 'read', label: 'Leído' },
];

const DISPLAY_OPTIONS: Array<{ id: BookDisplayMode; label: string }> = [
  { id: 'spine', label: 'Lomo' },
  { id: 'front', label: 'Portada' },
  { id: 'stacked', label: 'Apilado' },
];

export function BookInspectorPanel() {
  const viewingProfile = useLibraryStore((s) => s.viewingProfile);
  const viewingBooks = useLibraryStore((s) => s.viewingBooks);
  const myBooks = useLibraryStore((s) => s.books);
  const profile = useLibraryStore((s) => s.profile);
  const selectedBookId = useLibraryStore((s) => s.selectedBookId);
  const selectBook = useLibraryStore((s) => s.selectBook);
  const updateBook = useLibraryStore((s) => s.updateBook);
  const deleteBook = useLibraryStore((s) => s.deleteBook);
  const moveBookOrder = useLibraryStore((s) => s.moveBookOrder);
  const moveBookToShelf = useLibraryStore((s) => s.moveBookToShelf);
  const setActiveBookcaseIndex = useLibraryStore((s) => s.setActiveBookcaseIndex);
  const setDisplayMode = useLibraryStore((s) => s.setDisplayMode);
  const setReadingStatus = useLibraryStore((s) => s.setReadingStatus);
  const setAccountOpen = useLibraryStore((s) => s.setAccountOpen);
  const openSpineScannerForBook = useLibraryStore((s) => s.openSpineScannerForBook);
  const setStoryShareTarget = useLibraryStore((s) => s.setStoryShareTarget);
  const openPublicLibrary = useLibraryStore((s) => s.openPublicLibrary);
  const copyBookToMyShelf = useLibraryStore((s) => s.copyBookToMyShelf);
  const geminiApiKey = useLibraryStore((s) => s.geminiApiKey);

  const [copiedReview, setCopiedReview] = useState(false);
  const [copiedToShelf, setCopiedToShelf] = useState(false);
  const [scanningSynopsis, setScanningSynopsis] = useState(false);
  const [synopsisScanError, setSynopsisScanError] = useState('');

  // Community reviews state
  const [communityReviews, setCommunityReviews] = useState<CommunityReview[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(false);
  const [reviewDraft, setReviewDraft] = useState('');
  const [hasSpoiler, setHasSpoiler] = useState(false);
  const [publishingReview, setPublishingReview] = useState(false);
  const [publishedOk, setPublishedOk] = useState(false);
  const [reviewError, setReviewError] = useState('');
  const [revealedSpoilers, setRevealedSpoilers] = useState<Set<string>>(new Set());

  const isVisitor = Boolean(viewingProfile);
  const activeBooks = isVisitor ? viewingBooks : myBooks;
  const book = activeBooks.find((b) => b.id === selectedBookId);
  const alreadyInMyLibrary = Boolean(isVisitor && book && findDuplicateBook(myBooks, book));

  useEffect(() => {
    if (!book) return;
    setCopiedToShelf(false);
    setPublishedOk(false);
    setReviewDraft(isVisitor ? '' : book.review || '');
    setHasSpoiler(false);

    let active = true;
    setLoadingReviews(true);
    fetchCommunityReviewsForBook(book, profile?.id)
      .then((list) => {
        if (!active) return;
        setCommunityReviews(list);
        if (profile) {
          const mine = list.find((r) => r.userId === profile.id);
          if (mine) {
            setReviewDraft(mine.reviewText);
            setHasSpoiler(mine.hasSpoiler);
          }
        }
      })
      .finally(() => {
        if (active) setLoadingReviews(false);
      });

    return () => {
      active = false;
    };
  }, [book?.id, profile?.id, isVisitor]);

  if (!book) return null;

  const ownerUsername = viewingProfile?.username || profile?.username;
  const ratedReviews = communityReviews.filter((r) => r.rating > 0);
  const avgRating =
    ratedReviews.length > 0
      ? (ratedReviews.reduce((acc, r) => acc + r.rating, 0) / ratedReviews.length).toFixed(1)
      : null;

  const handleShareLink = async () => {
    if (!ownerUsername) {
      setAccountOpen(true);
      return;
    }
    const url = buildReviewShareUrl(ownerUsername, book.id);
    const shareText = book.review
      ? `Reseña de "${book.title}" por @${ownerUsername}: "${book.review.slice(0, 120)}"`
      : `Mirá "${book.title}" en la biblioteca 3D de @${ownerUsername} en BiblioNexo`;

    if (navigator.share) {
      try {
        await navigator.share({ title: `${book.title} — BiblioNexo`, text: shareText, url });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    await navigator.clipboard.writeText(url);
    setCopiedReview(true);
    setTimeout(() => setCopiedReview(false), 2200);
  };

  const handlePublishReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) {
      setAccountOpen(true);
      return;
    }
    setPublishingReview(true);
    setPublishedOk(false);
    setReviewError('');
    try {
      if (!isVisitor) {
        updateBook(book.id, { review: reviewDraft.trim() });
      }
      await publishBookReview({
        userId: profile.id,
        book,
        reviewText: reviewDraft,
        rating: book.rating || 5,
        hasSpoiler,
      });
      const updated = await fetchCommunityReviewsForBook(book, profile.id);
      setCommunityReviews(updated);
      setPublishedOk(true);
      setTimeout(() => setPublishedOk(false), 2400);
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : 'No se pudo publicar la reseña.');
    } finally {
      setPublishingReview(false);
    }
  };

  const handleToggleLike = async (rev: CommunityReview) => {
    if (!profile) {
      setAccountOpen(true);
      return;
    }
    const nextLiked = !rev.likedByMe;
    setCommunityReviews((prev) =>
      prev.map((r) =>
        r.id === rev.id
          ? {
              ...r,
              likedByMe: nextLiked,
              likesCount: Math.max(0, r.likesCount + (nextLiked ? 1 : -1)),
            }
          : r
      )
    );
    try {
      await toggleReviewLike(rev.id, profile.id, rev.likedByMe);
    } catch {
      const fresh = await fetchCommunityReviewsForBook(book, profile.id);
      setCommunityReviews(fresh);
    }
  };

  const handleCopyToMyShelf = () => {
    copyBookToMyShelf(book);
    setCopiedToShelf(true);
  };

  const hasMissingSynopsis =
    !book.synopsis ||
    book.synopsis.trim().length < 15 ||
    /^sinopsis pendiente\.?$/i.test(book.synopsis.trim()) ||
    /^sin sinopsis cargada\.?$/i.test(book.synopsis.trim());

  const handleScanSynopsisForBook = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setScanningSynopsis(true);
    setSynopsisScanError('');
    try {
      const text = await transcribeSynopsisFromPhoto(file, geminiApiKey);
      if (text) {
        updateBook(book.id, { synopsis: text });
      } else {
        setSynopsisScanError('No se detectó texto claro. Probá acercando la cámara al párrafo.');
      }
    } catch (err) {
      setSynopsisScanError(
        err instanceof Error ? err.message : 'No se pudo transcribir la sinopsis.'
      );
    } finally {
      setScanningSynopsis(false);
      e.target.value = '';
    }
  };

  return (
    <aside className="fixed inset-x-0 bottom-0 max-h-[60dvh] rounded-t-[20px] border-t-2 border-x-2 border-[#0D0D0F] bg-[#F4F1E8] shadow-[0_-6px_0_#0D0D0F] md:inset-x-auto md:right-5 md:top-[86px] md:bottom-4 md:max-h-none md:w-[400px] md:rounded-[14px] md:border-2 md:shadow-[5px_5px_0_#0D0D0F] z-30 flex flex-col overflow-hidden text-[#1C1C22]">
      {/* Mobile tactile handle */}
      <div className="md:hidden shrink-0 flex justify-center pt-2 pb-1 bg-[#901D78]">
        <span className="w-10 h-1 rounded-full bg-white/35" />
      </div>
      {/* Nexo Purple Editorial Header */}
      <div className="bg-[#901D78] nexo-chevron-bg text-white px-4 md:px-5 py-3 md:py-4 border-b-2 border-[#0D0D0F] flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] bg-[#0D0D0F] font-mono-nexo text-[10px] uppercase tracking-[0.09em] text-white mb-1.5 max-w-full">
            <span className="w-1.5 h-1.5 rounded-full bg-[#F5D000] shrink-0" />
            <span className="truncate">{book.author}</span>
          </div>
          <h2 className="font-display text-xl md:text-2xl font-bold leading-tight text-white">
            {book.title}
          </h2>
          <p className="text-xs text-white/80 mt-1">
            {book.pageCount} páginas{book.publisher ? ` · ${book.publisher}` : ''}
            {avgRating ? ` · ★ ${avgRating} (${communityReviews.length})` : ''}
          </p>
          {book.isNexoEdition && (
            <span className="inline-block mt-2 px-2 py-0.5 rounded-[4px] bg-[#F5D000] text-[#0D0D0F] font-mono-nexo text-[10px] font-bold uppercase tracking-wider">
              ✦ EDICIÓN NEXO EDITORIAL
            </span>
          )}
        </div>
        <button
          onClick={() => selectBook(null)}
          className="nexo-icon-btn w-8 h-8 flex items-center justify-center shrink-0"
          title="Devolver al estante"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable body */}
      <div className="flex-1 overflow-y-auto px-4 md:px-5 py-4 space-y-5">
        {/* Visitor Quick Action: Clone book to own 3D shelf */}
        {isVisitor && (
          <button
            type="button"
            disabled={copiedToShelf || alreadyInMyLibrary}
            onClick={handleCopyToMyShelf}
            className={`nexo-btn w-full py-2.5 px-3 text-xs flex items-center justify-center gap-1.5 ${
              copiedToShelf || alreadyInMyLibrary
                ? 'bg-emerald-100 text-emerald-900 cursor-default'
                : 'nexo-btn-yellow'
            }`}
          >
            {alreadyInMyLibrary ? (
              <>
                <Check className="w-4 h-4" />
                Ya está en tu biblioteca
              </>
            ) : copiedToShelf ? (
              <>
                <Check className="w-4 h-4" />
                ¡Sumado a tus pendientes!
              </>
            ) : (
              <>
                <Plus className="w-4 h-4" />
                Quiero leerlo · Sumar a mi estante 3D
              </>
            )}
          </button>
        )}

        {/* Reading Status & Rating */}
        <div className="space-y-3">
          {!isVisitor ? (
            <div className="grid grid-cols-3 gap-1.5">
              {STATUS_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => setReadingStatus(book.id, opt.id)}
                  className={`py-1.5 rounded-[6px] text-xs font-display font-bold border-2 border-[#0D0D0F] transition cursor-pointer ${
                    book.readingStatus === opt.id
                      ? 'bg-[#F5D000] text-[#0D0D0F] shadow-[2px_2px_0_#0D0D0F]'
                      : 'bg-white text-[#1C1C22] hover:bg-[#F7EAF4]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          ) : (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[6px] bg-[#F5D000] border-2 border-[#0D0D0F] text-xs font-display font-bold text-[#0D0D0F]">
              {STATUS_OPTIONS.find((s) => s.id === book.readingStatus)?.label || 'En estante'} · @
              {viewingProfile?.username}
            </div>
          )}

          <div className="flex items-center justify-between bg-white px-3.5 py-2 rounded-[8px] border-2 border-[#0D0D0F]">
            <span className="font-mono-nexo text-[11px] uppercase tracking-wider text-[#5A5A66]">
              Calificación
            </span>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  disabled={isVisitor}
                  onClick={() =>
                    !isVisitor &&
                    updateBook(book.id, { rating: book.rating === star ? 0 : star })
                  }
                  className={`p-0.5 transition ${isVisitor ? 'cursor-default' : 'hover:scale-110 cursor-pointer'}`}
                >
                  <Star
                    className={`w-4 h-4 ${
                      star <= book.rating
                        ? 'fill-[#F5D000] text-[#0D0D0F]'
                        : 'text-[#5A5A66]/35'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Direct NexoReader CTA when this 3D book is a NexoReader anthology ebook */}
        {isNexoReaderUrl(book.storeUrl) && (
          <a
            href={book.storeUrl}
            target="_blank"
            rel="noreferrer"
            className="nexo-btn nexo-btn-yellow w-full py-2.5 px-3.5 text-xs sm:text-sm flex items-center justify-center gap-2"
          >
            <BookOpen className="w-4 h-4 shrink-0" />
            <span>Leer esta antología en NexoReader</span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
          </a>
        )}

        {/* Share to Instagram Stories / Link Row */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setStoryShareTarget({ mode: 'review', book })}
            className="nexo-btn nexo-btn-primary py-2 px-3 text-xs flex items-center justify-center gap-1.5"
          >
            <Instagram className="w-3.5 h-3.5 text-[#F5D000]" />
            Story Instagram
          </button>
          <button
            type="button"
            onClick={handleShareLink}
            className="nexo-btn bg-white text-[#0D0D0F] hover:bg-[#F5D000] py-2 px-3 text-xs flex items-center justify-center gap-1.5"
          >
            {copiedReview ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
            {copiedReview ? '¡Link copiado!' : 'Copiar link'}
          </button>
        </div>

        {/* Synopsis */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 font-mono-nexo text-[11px] font-bold text-[#901D78] uppercase tracking-[0.09em]">
              <BookOpen className="w-3.5 h-3.5" />
              Sinopsis
            </div>
            <div className="flex items-center gap-2">
              {!isVisitor && !hasMissingSynopsis && (
                <label className="font-mono-nexo text-[10px] font-bold text-[#5A5A66] hover:text-[#901D78] flex items-center gap-1 cursor-pointer">
                  {scanningSynopsis ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Camera className="w-3 h-3" />
                  )}
                  Re-escanear
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleScanSynopsisForBook}
                    className="hidden"
                  />
                </label>
              )}
              {book.storeUrl && (
                <a
                  href={book.storeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono-nexo text-[10px] font-bold text-[#901D78] hover:underline flex items-center gap-1"
                >
                  {isNexoReaderUrl(book.storeUrl) ? 'NEXOREADER' : 'TIENDA NEXO'}{' '}
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>

          {synopsisScanError && (
            <p className="text-xs text-red-700 bg-red-50 border border-red-700 rounded-[8px] px-3 py-1.5">
              {synopsisScanError}
            </p>
          )}

          {hasMissingSynopsis && !isVisitor ? (
            <div className="bg-white rounded-[10px] p-4 border-2 border-[#0D0D0F] shadow-[3px_3px_0_#0D0D0F] space-y-2.5 text-center">
              <p className="text-xs text-[#5A5A66]">
                Este libro todavía no tiene sinopsis cargada.
              </p>
              <label className="nexo-btn nexo-btn-yellow w-full py-3 px-4 text-xs sm:text-sm inline-flex items-center justify-center gap-2 cursor-pointer">
                {scanningSynopsis ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Camera className="w-4 h-4" />
                )}
                {scanningSynopsis ? 'Transcribiendo con Gemini...' : 'Escanear solo texto de la sinopsis'}
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleScanSynopsisForBook}
                  className="hidden"
                />
              </label>
            </div>
          ) : (
            <p className="text-sm text-[#1C1C22] leading-relaxed whitespace-pre-line bg-white rounded-[10px] p-3.5 border-2 border-[#0D0D0F] shadow-[3px_3px_0_#0D0D0F]">
              {book.synopsis || 'Sin sinopsis cargada.'}
            </p>
          )}
        </div>

        {/* Community Reviews Section RIGHT BELOW SYNOPSIS */}
        <div className="space-y-3 pt-2 border-t-2 border-[#0D0D0F]/15">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 font-mono-nexo text-[11px] font-bold text-[#901D78] uppercase tracking-[0.09em]">
              <MessageSquareQuote className="w-3.5 h-3.5" />
              Reseñas de lectores ({communityReviews.length})
            </div>
            {avgRating && (
              <span className="font-mono-nexo text-[11px] font-bold px-2 py-0.5 rounded-[4px] bg-[#0D0D0F] text-[#F5D000]">
                ★ {avgRating}
              </span>
            )}
          </div>

          {/* Write / Publish your review */}
          {reviewError && (
            <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-700 rounded-[8px] px-3 py-1.5">
              {reviewError}
            </p>
          )}
          <form onSubmit={handlePublishReview} className="space-y-2 bg-white p-3 rounded-[10px] border-2 border-[#0D0D0F]">
            <textarea
              rows={2}
              value={reviewDraft}
              onChange={(e) => setReviewDraft(e.target.value)}
              placeholder={
                profile
                  ? `Escribí tu reseña pública como @${profile.username}...`
                  : 'Iniciá sesión con Google para publicar tu reseña en este libro...'
              }
              className="w-full text-xs text-[#1C1C22] placeholder:text-[#5A5A66]/75 focus:outline-none resize-none"
            />
            <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#0D0D0F]/10">
              <label className="flex items-center gap-1.5 text-[11px] text-[#5A5A66] cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasSpoiler}
                  onChange={(e) => setHasSpoiler(e.target.checked)}
                  className="accent-[#901D78]"
                />
                Spoiler
              </label>
              <button
                type="submit"
                disabled={publishingReview}
                className="nexo-btn nexo-btn-yellow px-3 py-1 text-[11px] flex items-center gap-1"
              >
                {publishingReview ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : publishedOk ? (
                  <Check className="w-3 h-3" />
                ) : (
                  <Send className="w-3 h-3" />
                )}
                {publishedOk ? '¡Publicada!' : profile ? 'Publicar reseña' : 'Entrar y publicar'}
              </button>
            </div>
          </form>

          {/* List of community reviews for this book */}
          {loadingReviews ? (
            <div className="py-4 flex items-center justify-center gap-2 text-xs text-[#5A5A66]">
              <Loader2 className="w-4 h-4 animate-spin text-[#901D78]" />
              Cargando reseñas...
            </div>
          ) : communityReviews.length === 0 ? (
            <p className="text-xs text-[#5A5A66] text-center py-2">
              Todavía no hay reseñas públicas para este libro. ¡Animate a dejar la primera!
            </p>
          ) : (
            <div className="space-y-2.5">
              {communityReviews.map((rev) => {
                const isBlurred = rev.hasSpoiler && !revealedSpoilers.has(rev.id);
                return (
                  <div
                    key={rev.id}
                    className="bg-white rounded-[10px] p-3 border-2 border-[#0D0D0F] space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          window.location.hash = `/@${rev.username}`;
                          openPublicLibrary(rev.username);
                        }}
                        className="flex items-center gap-1.5 text-xs font-display font-bold text-[#901D78] hover:underline cursor-pointer min-w-0"
                      >
                        {rev.avatarUrl ? (
                          <img
                            src={rev.avatarUrl}
                            alt={rev.username}
                            className="w-5 h-5 rounded-full border border-[#0D0D0F] object-cover shrink-0"
                          />
                        ) : (
                          <span className="w-5 h-5 rounded-full bg-[#0D0D0F] text-white flex items-center justify-center shrink-0">
                            <User className="w-3 h-3" />
                          </span>
                        )}
                        <span className="truncate">@{rev.username}</span>
                      </button>

                      <div className="flex items-center gap-0.5 shrink-0">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-3 h-3 ${
                              s <= rev.rating
                                ? 'fill-[#F5D000] text-[#0D0D0F]'
                                : 'text-[#5A5A66]/30'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    {isBlurred ? (
                      <button
                        type="button"
                        onClick={() =>
                          setRevealedSpoilers((prev) => new Set(prev).add(rev.id))
                        }
                        className="w-full py-2 px-2.5 rounded-[6px] bg-[#EAE5D7] border border-dashed border-[#0D0D0F] text-[11px] font-mono-nexo text-[#901D78] flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Eye className="w-3 h-3" />
                        SPOILER · TOCÁ PARA REVELAR
                      </button>
                    ) : (
                      <p className="text-xs text-[#1C1C22] leading-relaxed whitespace-pre-line">
                        {rev.reviewText}
                      </p>
                    )}

                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleToggleLike(rev)}
                        className={`px-2 py-0.5 rounded-[5px] border border-[#0D0D0F] text-[11px] font-mono-nexo font-bold flex items-center gap-1 cursor-pointer transition ${
                          rev.likedByMe
                            ? 'bg-[#901D78] text-white'
                            : 'bg-[#F4F1E8] text-[#1C1C22] hover:bg-[#F7EAF4]'
                        }`}
                      >
                        <Heart
                          className={`w-3 h-3 ${rev.likedByMe ? 'fill-[#F5D000] text-[#F5D000]' : ''}`}
                        />
                        {rev.likesCount}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Owner-only 3D Placement Controls & Private Notes */}
        {!isVisitor && (
          <>
            <div className="space-y-3 pt-2 border-t-2 border-[#0D0D0F]/15">
              <div className="flex items-center gap-1.5 font-mono-nexo text-[11px] font-bold text-[#901D78] uppercase tracking-[0.09em]">
                <LayoutGrid className="w-3.5 h-3.5" />
                Acomodar en el estante 3D
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {DISPLAY_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => setDisplayMode(book.id, opt.id)}
                    className={`py-2 rounded-[6px] text-xs font-display font-bold border-2 border-[#0D0D0F] transition cursor-pointer ${
                      book.displayMode === opt.id
                        ? 'bg-[#901D78] text-white shadow-[2px_2px_0_#0D0D0F]'
                        : 'bg-white text-[#1C1C22] hover:bg-[#F7EAF4]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {(() => {
                const currentBc = getBookcaseIndexFromShelf(book.shelfIndex);
                const currentLocal = getLocalShelfIndex(book.shelfIndex);
                const unlocks = computeBookcaseUnlocks(myBooks, profile?.username);
                return (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[#5A5A66]">Biblioteca</span>
                      <div className="flex flex-wrap justify-end gap-1">
                        {BOOKCASE_MODELS.map((bc) => {
                          const isUnlocked = unlocks[bc.index]?.unlocked;
                          const isCurrent = currentBc === bc.index;
                          return (
                            <button
                              key={bc.id}
                              type="button"
                              disabled={!isUnlocked}
                              onClick={() => {
                                moveBookToShelf(book.id, encodeShelfIndex(bc.index, currentLocal));
                                setActiveBookcaseIndex(bc.index);
                              }}
                              title={isUnlocked ? bc.name : `Bloqueada: ${bc.unlockDesc}`}
                              className={`px-2 py-1 rounded-[6px] text-[11px] font-display font-bold border-2 border-[#0D0D0F] transition ${
                                isCurrent
                                  ? 'bg-[#901D78] text-white'
                                  : isUnlocked
                                  ? 'bg-white text-[#1C1C22] hover:bg-[#F5D000] cursor-pointer'
                                  : 'bg-[#EAE5D7] text-[#5A5A66]/60 cursor-not-allowed'
                              }`}
                            >
                              {bc.emoji} {bc.shortName}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[#5A5A66] flex items-center gap-1">
                        <Layers className="w-3.5 h-3.5" /> Estante
                      </span>
                      <div className="flex gap-1.5">
                        {[0, 1, 2, 3].map((idx) => (
                          <button
                            key={idx}
                            onClick={() =>
                              moveBookToShelf(book.id, encodeShelfIndex(currentBc, idx))
                            }
                            className={`px-2.5 py-1.5 rounded-[6px] text-xs font-display font-bold border-2 border-[#0D0D0F] transition cursor-pointer ${
                              currentLocal === idx
                                ? 'bg-[#0D0D0F] text-[#F5D000]'
                                : 'bg-white text-[#1C1C22] hover:bg-[#EAE5D7]'
                            }`}
                          >
                            {idx + 1}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })()}

              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#5A5A66]">Orden en fila</span>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => moveBookOrder(book.id, 'left')}
                    className="px-3 py-1.5 rounded-[6px] bg-white border-2 border-[#0D0D0F] hover:bg-[#F5D000] text-xs font-display font-bold flex items-center gap-1 cursor-pointer transition"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" /> Izq
                  </button>
                  <button
                    onClick={() => moveBookOrder(book.id, 'right')}
                    className="px-3 py-1.5 rounded-[6px] bg-white border-2 border-[#0D0D0F] hover:bg-[#F5D000] text-xs font-display font-bold flex items-center gap-1 cursor-pointer transition"
                  >
                    Der <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                {/* Editable Publisher (Editorial) */}
                <div className="bg-white rounded-[8px] px-3.5 py-2 border-2 border-[#0D0D0F] flex items-center justify-between gap-2">
                  <span className="font-mono-nexo text-[10px] uppercase text-[#5A5A66] shrink-0">
                    Editorial
                  </span>
                  <input
                    type="text"
                    value={book.publisher || ''}
                    onChange={(e) => updateBook(book.id, { publisher: e.target.value })}
                    placeholder="Sin editorial"
                    className="flex-1 text-right rounded-[5px] bg-[#F4F1E8] border border-[#0D0D0F]/30 px-2 py-0.5 text-xs font-medium text-[#0D0D0F] focus:outline-none focus:border-[#901D78]"
                  />
                </div>

                {/* Live Page Count / 3D Spine Thickness control */}
                <div className="bg-white rounded-[8px] px-3.5 py-2 border-2 border-[#0D0D0F] space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-nexo text-[10px] uppercase text-[#5A5A66]">
                      Páginas (grosor 3D)
                    </span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={String(book.pageCount)}
                      onChange={(e) => {
                        const digits = e.target.value.replace(/[^0-9]/g, '').slice(0, 4);
                        const parsed = parseInt(digits, 10);
                        if (!Number.isNaN(parsed)) {
                          updateBook(book.id, {
                            pageCount: Math.max(30, Math.min(1200, parsed)),
                          });
                        }
                      }}
                      className="w-20 text-right rounded-[5px] bg-[#F4F1E8] border border-[#0D0D0F] px-2 py-0.5 text-xs font-mono-nexo font-bold text-[#0D0D0F] focus:outline-none focus:border-[#901D78]"
                    />
                  </div>
                  <input
                    type="range"
                    min={30}
                    max={1000}
                    step={10}
                    value={Math.min(1000, Math.max(30, book.pageCount || 260))}
                    onChange={(e) => updateBook(book.id, { pageCount: Number(e.target.value) })}
                    className="w-full accent-[#901D78] cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-between gap-3 bg-white rounded-[8px] px-3.5 py-2 border-2 border-[#0D0D0F]">
                  <label className="flex items-center gap-2 text-xs font-medium text-[#1C1C22] cursor-pointer">
                    <span>Lomo</span>
                    <input
                      type="color"
                      value={book.spineColor}
                      onChange={(e) => updateBook(book.id, { spineColor: e.target.value })}
                      className="w-6 h-6 rounded border border-[#0D0D0F] bg-transparent cursor-pointer"
                    />
                  </label>
                  <label className="flex items-center gap-2 text-xs font-medium text-[#1C1C22] cursor-pointer">
                    <span>Cantos</span>
                    <input
                      type="color"
                      value={book.sprayedEdgeColor || '#efe6d5'}
                      onChange={(e) => updateBook(book.id, { sprayedEdgeColor: e.target.value })}
                      className="w-6 h-6 rounded border border-[#0D0D0F] bg-transparent cursor-pointer"
                    />
                  </label>
                  {book.sprayedEdgeColor && (
                    <button
                      onClick={() => updateBook(book.id, { sprayedEdgeColor: undefined })}
                      className="text-[11px] font-mono-nexo text-[#901D78] hover:underline cursor-pointer"
                    >
                      Natural
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => openSpineScannerForBook(book.id)}
                  className="nexo-btn bg-[#F7EAF4] text-[#901D78] hover:bg-[#F5D000] hover:text-[#0D0D0F] w-full py-2 px-3 text-xs flex items-center justify-center gap-1.5"
                >
                  <Camera className="w-3.5 h-3.5" />
                  {book.spineDataUrl ? 'Re-escanear lomo físico real' : 'Escanear lomo físico real'}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="font-mono-nexo text-[11px] uppercase tracking-wider text-[#5A5A66] block">
                Notas privadas (solo vos las ves)
              </label>
              <textarea
                rows={2}
                value={book.notes}
                onChange={(e) => updateBook(book.id, { notes: e.target.value })}
                placeholder="Frases favoritas, dedicatorias o a quién se lo prestaste..."
                className="w-full rounded-[8px] bg-white border-2 border-[#0D0D0F] px-3 py-2 text-xs text-[#1C1C22] placeholder:text-[#5A5A66]/70 focus:outline-none focus:border-[#901D78] resize-none"
              />
            </div>
          </>
        )}
      </div>

      {/* Footer */}
      <div className="px-4 md:px-5 py-3 border-t-2 border-[#0D0D0F] flex items-center justify-between bg-[#EAE5D7]">
        {!isVisitor ? (
          <button
            onClick={() => deleteBook(book.id)}
            className="text-xs font-display font-bold text-red-700 hover:bg-red-100 flex items-center gap-1.5 px-2.5 py-1.5 rounded-[6px] transition cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Quitar
          </button>
        ) : (
          <span className="font-mono-nexo text-[10px] text-[#5A5A66] uppercase">
            BIBLIOTECA DE @{viewingProfile?.username}
          </span>
        )}
        <button
          onClick={() => selectBook(null)}
          className="nexo-btn nexo-btn-dark px-4 py-1.5 text-xs"
        >
          Devolver al estante
        </button>
      </div>
    </aside>
  );
}
