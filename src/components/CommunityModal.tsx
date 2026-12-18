import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Eye,
  Heart,
  Loader2,
  MessageSquareQuote,
  RefreshCw,
  Star,
  User,
  Users,
  X,
} from 'lucide-react';
import { useLibraryStore } from '../store/useLibraryStore';
import {
  fetchPublicLibrariesDirectory,
  fetchRecentCommunityReviews,
  toggleReviewLike,
  type CommunityReview,
  type PublicLibrarySummary,
} from '../services/socialService';
import { resolveNexoCoverUrl } from '../services/nexoCatalog';

type Tab = 'reviews' | 'libraries';

export function CommunityModal() {
  const isOpen = useLibraryStore((s) => s.isCommunityOpen);
  const setOpen = useLibraryStore((s) => s.setCommunityOpen);
  const profile = useLibraryStore((s) => s.profile);
  const openPublicLibrary = useLibraryStore((s) => s.openPublicLibrary);
  const setAccountOpen = useLibraryStore((s) => s.setAccountOpen);

  const [tab, setTab] = useState<Tab>('reviews');
  const [reviews, setReviews] = useState<CommunityReview[]>([]);
  const [libraries, setLibraries] = useState<PublicLibrarySummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [revealedSpoilers, setRevealedSpoilers] = useState<Set<string>>(new Set());

  const loadData = async () => {
    setLoading(true);
    try {
      const [revList, libList] = await Promise.all([
        fetchRecentCommunityReviews(24, profile?.id),
        fetchPublicLibrariesDirectory(24),
      ]);
      setReviews(revList);
      setLibraries(libList);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadData();
    }
  }, [isOpen, profile?.id]);

  if (!isOpen) return null;

  const handleVisitUser = (username: string, bookId?: string | null) => {
    window.location.hash = bookId
      ? `/@${username}/libro/${encodeURIComponent(bookId)}`
      : `/@${username}`;
    openPublicLibrary(username, bookId || undefined);
    setOpen(false);
  };

  const handleLike = async (review: CommunityReview) => {
    if (!profile) {
      setOpen(false);
      setAccountOpen(true);
      return;
    }
    const nextLiked = !review.likedByMe;
    setReviews((prev) =>
      prev.map((r) =>
        r.id === review.id
          ? {
              ...r,
              likedByMe: nextLiked,
              likesCount: Math.max(0, r.likesCount + (nextLiked ? 1 : -1)),
            }
          : r
      )
    );
    try {
      await toggleReviewLike(review.id, profile.id, review.likedByMe);
    } catch {
      loadData();
    }
  };

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D0D0F]/75 backdrop-blur-sm p-2.5 sm:p-5"
    >
      <div className="w-full max-w-4xl max-h-[92dvh] flex flex-col overflow-hidden nexo-card-cream text-[#1C1C22]">
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-5 py-4 bg-[#901D78] nexo-chevron-bg text-white border-b-2 border-[#0D0D0F]">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[4px] bg-[#0D0D0F] font-mono-nexo text-[10px] uppercase tracking-[0.09em] mb-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#F5D000]" />
              COMUNIDAD BIBLIONEXO · LECTORES Y RESEÑAS
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold uppercase tracking-tight leading-none flex items-center gap-2">
              <Users className="w-5 h-5 text-[#F5D000]" />
              Explorar Comunidad
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={loadData}
              disabled={loading}
              className="nexo-icon-btn w-9 h-9 flex items-center justify-center"
              title="Actualizar"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={() => setOpen(false)}
              className="nexo-icon-btn w-9 h-9 flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="shrink-0 px-4 sm:px-5 py-3 bg-[#EAE5D7] border-b-2 border-[#0D0D0F] flex gap-2">
          <button
            onClick={() => setTab('reviews')}
            className={`px-4 py-2 rounded-[6px] text-xs font-display font-bold border-2 border-[#0D0D0F] flex items-center gap-1.5 cursor-pointer transition ${
              tab === 'reviews'
                ? 'bg-[#0D0D0F] text-[#F5D000]'
                : 'bg-white text-[#1C1C22] hover:bg-[#F7EAF4]'
            }`}
          >
            <MessageSquareQuote className="w-3.5 h-3.5" />
            Últimas reseñas ({reviews.length})
          </button>
          <button
            onClick={() => setTab('libraries')}
            className={`px-4 py-2 rounded-[6px] text-xs font-display font-bold border-2 border-[#0D0D0F] flex items-center gap-1.5 cursor-pointer transition ${
              tab === 'libraries'
                ? 'bg-[#0D0D0F] text-[#F5D000]'
                : 'bg-white text-[#1C1C22] hover:bg-[#F7EAF4]'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Bibliotecas 3D ({libraries.length})
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center gap-2 text-sm text-[#5A5A66]">
              <Loader2 className="w-6 h-6 animate-spin text-[#901D78]" />
              Cargando comunidad...
            </div>
          ) : tab === 'reviews' ? (
            reviews.length === 0 ? (
              <div className="text-center py-12 space-y-2">
                <p className="font-display font-bold text-lg text-[#0D0D0F]">
                  ¡Sé el primero en publicar una reseña!
                </p>
                <p className="text-xs text-[#5A5A66] max-w-sm mx-auto">
                  Tocá cualquier libro de tu estantería 3D, escribí tu reseña debajo de la sinopsis
                  y va a aparecer acá para toda la comunidad.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {reviews.map((rev) => {
                  const isBlurred = rev.hasSpoiler && !revealedSpoilers.has(rev.id);
                  return (
                    <article key={rev.id} className="nexo-card p-4 flex flex-col justify-between gap-3">
                      <div className="flex gap-3">
                        {rev.bookCoverUrl ? (
                          <img
                            src={resolveNexoCoverUrl(rev.bookCoverUrl)}
                            alt={rev.bookTitle}
                            className="w-14 h-20 rounded-[5px] border-2 border-[#0D0D0F] object-cover shrink-0 bg-[#EAE5D7]"
                          />
                        ) : (
                          <div className="w-14 h-20 rounded-[5px] border-2 border-[#0D0D0F] bg-[#901D78] text-white flex items-center justify-center font-display font-bold text-lg shrink-0">
                            {rev.bookTitle.slice(0, 1)}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <h3 className="font-display font-bold text-base text-[#0D0D0F] leading-snug line-clamp-2">
                            {rev.bookTitle}
                          </h3>
                          <p className="text-xs text-[#5A5A66] truncate">{rev.bookAuthor}</p>
                          <div className="flex items-center gap-1 mt-1.5">
                            {[1, 2, 3, 4, 5].map((s) => (
                              <Star
                                key={s}
                                className={`w-3.5 h-3.5 ${
                                  s <= rev.rating
                                    ? 'fill-[#F5D000] text-[#0D0D0F]'
                                    : 'text-[#5A5A66]/30'
                                }`}
                              />
                            ))}
                          </div>
                        </div>
                      </div>

                      {isBlurred ? (
                        <button
                          type="button"
                          onClick={() =>
                            setRevealedSpoilers((prev) => new Set(prev).add(rev.id))
                          }
                          className="w-full py-3 px-3 rounded-[8px] bg-[#EAE5D7] border-2 border-dashed border-[#0D0D0F] text-xs font-mono-nexo text-[#901D78] flex items-center justify-center gap-1.5 cursor-pointer hover:bg-[#F7EAF4]"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          CONTIENE SPOILERS · TOCÁ PARA VER
                        </button>
                      ) : (
                        <p className="text-sm text-[#1C1C22] leading-relaxed whitespace-pre-line">
                          “{rev.reviewText}”
                        </p>
                      )}

                      <div className="flex items-center justify-between pt-2 border-t border-[#0D0D0F]/10">
                        <button
                          type="button"
                          onClick={() => handleVisitUser(rev.username, rev.bookId)}
                          className="flex items-center gap-2 text-xs font-display font-bold text-[#901D78] hover:underline cursor-pointer"
                        >
                          {rev.avatarUrl ? (
                            <img
                              src={rev.avatarUrl}
                              alt={rev.username}
                              className="w-6 h-6 rounded-full border border-[#0D0D0F] object-cover"
                            />
                          ) : (
                            <span className="w-6 h-6 rounded-full bg-[#0D0D0F] text-white flex items-center justify-center">
                              <User className="w-3.5 h-3.5" />
                            </span>
                          )}
                          <span>@{rev.username}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleLike(rev)}
                          className={`px-2.5 py-1 rounded-[6px] border-2 border-[#0D0D0F] text-xs font-mono-nexo font-bold flex items-center gap-1 cursor-pointer transition ${
                            rev.likedByMe
                              ? 'bg-[#901D78] text-white'
                              : 'bg-white text-[#1C1C22] hover:bg-[#F7EAF4]'
                          }`}
                        >
                          <Heart
                            className={`w-3.5 h-3.5 ${rev.likedByMe ? 'fill-[#F5D000] text-[#F5D000]' : ''}`}
                          />
                          {rev.likesCount}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )
          ) : libraries.length === 0 ? (
            <div className="text-center py-12 text-sm text-[#5A5A66]">
              Todavía no hay bibliotecas públicas registradas. ¡Iniciá sesión para publicar la tuya!
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {libraries.map((lib) => (
                <div key={lib.id} className="nexo-card p-4 flex flex-col justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {lib.avatarUrl ? (
                      <img
                        src={lib.avatarUrl}
                        alt={lib.username}
                        className="w-11 h-11 rounded-full border-2 border-[#0D0D0F] object-cover"
                      />
                    ) : (
                      <div className="w-11 h-11 rounded-full bg-[#901D78] text-white border-2 border-[#0D0D0F] flex items-center justify-center">
                        <User className="w-5 h-5" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="font-display font-bold text-base text-[#0D0D0F] truncate">
                        @{lib.username}
                      </p>
                      <p className="text-xs text-[#5A5A66] truncate">{lib.displayName}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-[#0D0D0F]/10">
                    <span className="font-mono-nexo text-[11px] font-bold text-[#901D78]">
                      {lib.bookCount} {lib.bookCount === 1 ? 'LIBRO' : 'LIBROS'}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleVisitUser(lib.username)}
                      className="nexo-btn nexo-btn-yellow px-3 py-1.5 text-xs flex items-center gap-1"
                    >
                      Visitar 3D
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
