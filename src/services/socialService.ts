import { supabase } from '../lib/supabase';
import type { Book, ShelfThemeId } from '../types/book';

export interface CommunityReview {
  id: string;
  bookKey: string;
  bookId: string | null;
  bookTitle: string;
  bookAuthor: string;
  bookCoverUrl: string;
  userId: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  rating: number;
  reviewText: string;
  hasSpoiler: boolean;
  likesCount: number;
  likedByMe: boolean;
  createdAt: string;
}

export interface PublicLibrarySummary {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  themeId: ShelfThemeId;
  bookCount: number;
}

function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/**
 * Canonical identifier so reviews for the same book match across all readers
 * (whether scanned physically or added from Catálogo Nexo).
 */
export function computeBookKey(book: Pick<Book, 'nexoId' | 'isbn' | 'title' | 'author'>): string {
  if (book.nexoId) return `nexo:${book.nexoId}`;
  const cleanIsbn = (book.isbn || '').replace(/[^0-9Xx]/g, '');
  if (cleanIsbn.length >= 10) return `isbn:${cleanIsbn}`;
  return `title:${norm(book.title)}::${norm(book.author || '')}`;
}

/**
 * Finds an existing duplicate book in a user's library by nexoId, ISBN, or normalized title+author.
 */
export function findDuplicateBook(
  books: Book[],
  candidate: Pick<Book, 'nexoId' | 'isbn' | 'title' | 'author'>
): Book | undefined {
  const candTitle = norm(candidate.title || '');
  if (!candTitle && !candidate.nexoId && !candidate.isbn) return undefined;

  const candAuthor = norm(candidate.author || '');
  const candIsbn = (candidate.isbn || '').replace(/[^0-9Xx]/g, '');
  const candKey = computeBookKey(candidate);

  return books.find((b) => {
    if (candidate.nexoId && b.nexoId && candidate.nexoId === b.nexoId) return true;
    const bIsbn = (b.isbn || '').replace(/[^0-9Xx]/g, '');
    if (candIsbn.length >= 10 && bIsbn.length >= 10 && candIsbn === bIsbn) return true;
    if (computeBookKey(b) === candKey) return true;

    // Also match exact normalized title when author matches or one side is unknown
    const bTitle = norm(b.title || '');
    if (candTitle.length >= 3 && bTitle === candTitle) {
      const bAuthor = norm(b.author || '');
      const unknownA = !candAuthor || candAuthor === 'autor desconocido';
      const unknownB = !bAuthor || bAuthor === 'autor desconocido';
      if (unknownA || unknownB || candAuthor === bAuthor) return true;
    }
    return false;
  });
}

export function countSharedBooks(myBooks: Book[], theirBooks: Book[]): number {
  const myKeys = new Set(myBooks.map((b) => computeBookKey(b)));
  let shared = 0;
  const counted = new Set<string>();
  for (const b of theirBooks) {
    const k = computeBookKey(b);
    if (myKeys.has(k) && !counted.has(k)) {
      counted.add(k);
      shared++;
    }
  }
  return shared;
}

interface RawReviewRow {
  id: string;
  book_key: string;
  book_id: string | null;
  book_title: string;
  book_author: string | null;
  book_cover_url: string | null;
  user_id: string;
  rating: number | null;
  review_text: string;
  has_spoiler: boolean | null;
  created_at: string;
  profiles?:
    | { username: string; display_name: string | null; avatar_url: string | null }
    | Array<{ username: string; display_name: string | null; avatar_url: string | null }>;
  review_likes?: Array<{ user_id: string }>;
}

function mapReviewRow(row: RawReviewRow, currentUserId?: string): CommunityReview {
  const prof = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
  const likes = row.review_likes || [];
  return {
    id: row.id,
    bookKey: row.book_key,
    bookId: row.book_id,
    bookTitle: row.book_title,
    bookAuthor: row.book_author || '',
    bookCoverUrl: row.book_cover_url || '',
    userId: row.user_id,
    username: prof?.username || 'lector',
    displayName: prof?.display_name || prof?.username || 'Lector',
    avatarUrl: prof?.avatar_url || '',
    rating: row.rating || 0,
    reviewText: row.review_text,
    hasSpoiler: Boolean(row.has_spoiler),
    likesCount: likes.length,
    likedByMe: Boolean(currentUserId && likes.some((l) => l.user_id === currentUserId)),
    createdAt: row.created_at,
  };
}

export async function fetchCommunityReviewsForBook(
  book: Pick<Book, 'nexoId' | 'isbn' | 'title' | 'author'>,
  currentUserId?: string
): Promise<CommunityReview[]> {
  const key = computeBookKey(book);
  const { data, error } = await supabase
    .from('book_reviews')
    .select(
      'id, book_key, book_id, book_title, book_author, book_cover_url, user_id, rating, review_text, has_spoiler, created_at, profiles:profiles!book_reviews_user_id_fkey(username, display_name, avatar_url), review_likes(user_id)'
    )
    .eq('book_key', key)
    .order('created_at', { ascending: false })
    .limit(40);

  if (error) return [];
  return (data || []).map((row) => mapReviewRow(row as unknown as RawReviewRow, currentUserId));
}

export async function publishBookReview(params: {
  userId: string;
  book: Book;
  reviewText: string;
  rating: number;
  hasSpoiler: boolean;
}): Promise<void> {
  const { userId, book, reviewText, rating, hasSpoiler } = params;
  const key = computeBookKey(book);
  const trimmed = reviewText.trim();

  if (!trimmed) {
    await supabase
      .from('book_reviews')
      .delete()
      .eq('book_key', key)
      .eq('user_id', userId);
    return;
  }

  const coverUrl =
    book.coverDataUrl && !book.coverDataUrl.startsWith('data:') ? book.coverDataUrl : '';

  const { error } = await supabase.from('book_reviews').upsert(
    {
      book_key: key,
      book_id: book.id,
      book_title: book.title,
      book_author: book.author,
      book_cover_url: coverUrl,
      user_id: userId,
      rating: rating || 0,
      review_text: trimmed,
      has_spoiler: hasSpoiler,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'book_key,user_id' }
  );

  if (error) throw error;
}

export async function toggleReviewLike(
  reviewId: string,
  userId: string,
  currentlyLiked: boolean
): Promise<void> {
  if (currentlyLiked) {
    await supabase
      .from('review_likes')
      .delete()
      .eq('review_id', reviewId)
      .eq('user_id', userId);
  } else {
    await supabase.from('review_likes').insert({ review_id: reviewId, user_id: userId });
  }
}

export async function fetchRecentCommunityReviews(
  limit = 20,
  currentUserId?: string
): Promise<CommunityReview[]> {
  const { data, error } = await supabase
    .from('book_reviews')
    .select(
      'id, book_key, book_id, book_title, book_author, book_cover_url, user_id, rating, review_text, has_spoiler, created_at, profiles:profiles!book_reviews_user_id_fkey(username, display_name, avatar_url), review_likes(user_id)'
    )
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) return [];
  return (data || []).map((row) => mapReviewRow(row as unknown as RawReviewRow, currentUserId));
}

export async function fetchPublicLibrariesDirectory(
  limit = 24
): Promise<PublicLibrarySummary[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, username, display_name, avatar_url, theme_id, books(count)')
    .eq('is_public', true)
    .order('updated_at', { ascending: false })
    .limit(limit);

  if (error) return [];
  return (data || []).map((row: Record<string, unknown>) => {
    const booksRel = row.books as Array<{ count: number }> | undefined;
    return {
      id: String(row.id),
      username: String(row.username),
      displayName: String(row.display_name || row.username),
      avatarUrl: String(row.avatar_url || ''),
      themeId: (row.theme_id as ShelfThemeId) || 'nexo-editorial',
      bookCount: booksRel?.[0]?.count ?? 0,
    };
  });
}
