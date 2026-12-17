import type { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import type { Book, DecorSettings, ShelfThemeId, UserProfile } from '../types/book';

function getAppBaseUrl(): string {
  return `${window.location.origin}${window.location.pathname}`;
}

export function buildLibraryShareUrl(username: string): string {
  const clean = username.replace(/^@/, '').toLowerCase();
  return `${getAppBaseUrl()}#/@${clean}`;
}

export function buildReviewShareUrl(username: string, bookId: string): string {
  const clean = username.replace(/^@/, '').toLowerCase();
  return `${getAppBaseUrl()}#/@${clean}/libro/${encodeURIComponent(bookId)}`;
}

export async function generateNoncePair(): Promise<{ rawNonce: string; hashedNonce: string }> {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  const rawNonce = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  const encoded = new TextEncoder().encode(rawNonce);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  const hashedNonce = Array.from(new Uint8Array(digest), (b) =>
    b.toString(16).padStart(2, '0')
  ).join('');
  return { rawNonce, hashedNonce };
}

export async function signInWithGoogleIdToken(idToken: string, rawNonce: string) {
  const { error } = await supabase.auth.signInWithIdToken({
    provider: 'google',
    token: idToken,
    nonce: rawNonce,
  });
  if (error) throw error;
}

export async function signInWithGoogle() {
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: getAppBaseUrl(),
    },
  });
  if (error) throw error;
}

export async function signInWithMagicLink(email: string) {
  const { error } = await supabase.auth.signInWithOtp({
    email: email.trim(),
    options: {
      emailRedirectTo: getAppBaseUrl(),
    },
  });
  if (error) throw error;
}

export async function signOutCloud() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

function sanitizeUsername(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9_]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 18);
  return cleaned.length >= 3 ? cleaned : `lector_${Math.floor(1000 + Math.random() * 9000)}`;
}

interface DbProfileRow {
  id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
  theme_id: string | null;
  decor: DecorSettings | null;
  is_public: boolean | null;
}

function mapDbProfile(row: DbProfileRow): UserProfile {
  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name || row.username,
    avatarUrl: row.avatar_url || '',
    themeId: (row.theme_id as ShelfThemeId) || 'nexo-editorial',
    decor: row.decor || { candle: true, plant: true, fairyLights: true, mug: true },
    isPublic: row.is_public ?? true,
  };
}

interface DbBookRow {
  id: string;
  user_id: string;
  title: string;
  author: string | null;
  publisher: string | null;
  synopsis: string | null;
  page_count: number | null;
  isbn: string | null;
  cover_url: string | null;
  spine_url?: string | null;
  back_cover_url?: string | null;
  spine_color: string | null;
  accent_color: string | null;
  text_color: string | null;
  sprayed_edge_color: string | null;
  reading_status: string | null;
  rating: number | null;
  notes: string | null;
  review: string | null;
  shelf_index: number | null;
  sort_order: number | null;
  display_mode: string | null;
  nexo_id: string | null;
  is_nexo_edition: boolean | null;
  store_url: string | null;
  genre: string | null;
  created_at: number | null;
}

function mapDbBook(row: DbBookRow): Book {
  return {
    id: row.id,
    title: row.title,
    author: row.author || 'Autor desconocido',
    publisher: row.publisher || '',
    synopsis: row.synopsis || '',
    pageCount: row.page_count || 260,
    isbn: row.isbn || '',
    coverDataUrl: row.cover_url || '',
    spineDataUrl: row.spine_url || undefined,
    backCoverDataUrl: row.back_cover_url || undefined,
    spineColor: row.spine_color || '#2d221c',
    accentColor: row.accent_color || '#F5D000',
    textColor: row.text_color || '#f5efe6',
    sprayedEdgeColor: row.sprayed_edge_color || undefined,
    readingStatus: (row.reading_status as Book['readingStatus']) || 'unread',
    rating: row.rating || 0,
    notes: row.notes || '',
    review: row.review || '',
    shelfIndex: row.shelf_index ?? 0,
    order: row.sort_order ?? 0,
    displayMode: (row.display_mode as Book['displayMode']) || 'spine',
    nexoId: row.nexo_id || undefined,
    isNexoEdition: Boolean(row.is_nexo_edition),
    storeUrl: row.store_url || undefined,
    genre: row.genre || undefined,
    createdAt: row.created_at || Date.now(),
  };
}

export async function getOrCreateProfile(
  authUser: User,
  defaultTheme: ShelfThemeId,
  defaultDecor: DecorSettings
): Promise<UserProfile> {
  const { data: existing } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', authUser.id)
    .maybeSingle();

  if (existing) {
    return mapDbProfile(existing as DbProfileRow);
  }

  const emailPrefix = authUser.email?.split('@')[0] || 'lector';
  const baseUsername = sanitizeUsername(
    (authUser.user_metadata?.full_name as string) || emailPrefix
  );
  const displayName =
    (authUser.user_metadata?.full_name as string) ||
    (authUser.user_metadata?.name as string) ||
    emailPrefix;
  const avatarUrl = (authUser.user_metadata?.avatar_url as string) || '';

  // Try base username first, then append random digits if username is taken
  let lastErrorMsg = '';
  for (let attempt = 0; attempt < 4; attempt++) {
    const candidate =
      attempt === 0
        ? baseUsername
        : `${baseUsername.slice(0, 18)}_${Math.floor(100 + Math.random() * 899)}`;

    const { data, error } = await supabase
      .from('profiles')
      .insert({
        id: authUser.id,
        username: candidate,
        display_name: displayName,
        avatar_url: avatarUrl,
        theme_id: defaultTheme,
        decor: defaultDecor,
        is_public: true,
      })
      .select('*')
      .single();

    if (!error && data) {
      return mapDbProfile(data as DbProfileRow);
    }

    lastErrorMsg = error?.message || '';

    // If a concurrent call already created our profile row (profiles_pkey conflict), fetch and return it!
    const { data: raced } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', authUser.id)
      .maybeSingle();

    if (raced) {
      return mapDbProfile(raced as DbProfileRow);
    }
  }

  throw new Error(
    lastErrorMsg
      ? `No se pudo crear el perfil de usuario: ${lastErrorMsg}`
      : 'No se pudo crear el perfil de usuario.'
  );
}

export async function updateUserProfile(
  userId: string,
  patch: Partial<{
    username: string;
    displayName: string;
    themeId: ShelfThemeId;
    decor: DecorSettings;
    isPublic: boolean;
  }>
): Promise<UserProfile> {
  const payload: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (patch.username !== undefined) {
    const clean = patch.username.trim().toLowerCase().replace(/^@/, '');
    if (!/^[a-z0-9_]{3,24}$/.test(clean)) {
      throw new Error('El usuario debe tener 3 a 24 caracteres (letras minúsculas, números o _).');
    }
    payload.username = clean;
  }
  if (patch.displayName !== undefined) payload.display_name = patch.displayName.trim();
  if (patch.themeId !== undefined) payload.theme_id = patch.themeId;
  if (patch.decor !== undefined) payload.decor = patch.decor;
  if (patch.isPublic !== undefined) payload.is_public = patch.isPublic;

  const { data, error } = await supabase
    .from('profiles')
    .update(payload)
    .eq('id', userId)
    .select('*')
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new Error('Ese @usuario ya está ocupado. Probá con otro.');
    }
    throw new Error(error.message);
  }
  return mapDbProfile(data as DbProfileRow);
}

async function uploadCoverIfDataUrl(
  userId: string,
  fileSlug: string,
  coverDataUrl?: string
): Promise<string | undefined> {
  if (!coverDataUrl) return undefined;
  if (!coverDataUrl.startsWith('data:image/')) {
    return coverDataUrl;
  }
  try {
    const res = await fetch(coverDataUrl);
    const blob = await res.blob();
    const ext = blob.type.includes('png') ? 'png' : blob.type.includes('jpeg') ? 'jpg' : 'webp';
    const path = `${userId}/${fileSlug}.${ext}`;
    const { error } = await supabase.storage
      .from('book-covers')
      .upload(path, blob, { upsert: true, contentType: blob.type });
    if (error) return coverDataUrl;
    const { data } = supabase.storage.from('book-covers').getPublicUrl(path);
    return data.publicUrl;
  } catch {
    return coverDataUrl;
  }
}

export async function fetchUserBooksCloud(userId: string): Promise<Book[]> {
  const { data, error } = await supabase
    .from('books')
    .select('*')
    .eq('user_id', userId)
    .order('shelf_index', { ascending: true })
    .order('sort_order', { ascending: true });

  if (error) throw error;
  return (data || []).map((row) => mapDbBook(row as DbBookRow));
}

export async function upsertBookCloud(userId: string, book: Book): Promise<Book> {
  const [coverUrl, spineUrl, backCoverUrl] = await Promise.all([
    uploadCoverIfDataUrl(userId, book.id, book.coverDataUrl),
    uploadCoverIfDataUrl(userId, `${book.id}-spine`, book.spineDataUrl),
    uploadCoverIfDataUrl(userId, `${book.id}-back`, book.backCoverDataUrl),
  ]);

  const baseRow = {
    id: book.id,
    user_id: userId,
    title: book.title,
    author: book.author,
    publisher: book.publisher || '',
    synopsis: book.synopsis,
    page_count: book.pageCount,
    isbn: book.isbn || '',
    cover_url: coverUrl || '',
    spine_color: book.spineColor,
    accent_color: book.accentColor,
    text_color: book.textColor,
    sprayed_edge_color: book.sprayedEdgeColor || null,
    reading_status: book.readingStatus,
    rating: book.rating,
    notes: book.notes,
    review: book.review || '',
    shelf_index: book.shelfIndex,
    sort_order: book.order,
    display_mode: book.displayMode,
    nexo_id: book.nexoId || null,
    is_nexo_edition: Boolean(book.isNexoEdition),
    store_url: book.storeUrl || null,
    genre: book.genre || null,
    created_at: book.createdAt,
  };

  const fullRow = {
    ...baseRow,
    spine_url: spineUrl || null,
    back_cover_url: backCoverUrl || null,
  };

  let { error } = await supabase.from('books').upsert(fullRow, { onConflict: 'id' });
  // Graceful fallback if spine_url / back_cover_url columns aren't migrated yet
  if (error && error.message?.includes('column')) {
    const retry = await supabase.from('books').upsert(baseRow, { onConflict: 'id' });
    error = retry.error;
  }
  if (error) throw error;
  return {
    ...book,
    coverDataUrl: coverUrl || book.coverDataUrl,
    spineDataUrl: spineUrl || book.spineDataUrl,
    backCoverDataUrl: backCoverUrl || book.backCoverDataUrl,
  };
}

export async function deleteBookCloud(bookId: string): Promise<void> {
  const { error } = await supabase.from('books').delete().eq('id', bookId);
  if (error) throw error;
}

export async function fetchPublicLibraryByUsername(
  username: string
): Promise<{ profile: UserProfile; books: Book[] } | null> {
  const clean = username.trim().toLowerCase().replace(/^@/, '');
  const { data: profileRow, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('username', clean)
    .eq('is_public', true)
    .maybeSingle();

  if (error || !profileRow) return null;
  const profile = mapDbProfile(profileRow as DbProfileRow);
  const books = await fetchUserBooksCloud(profile.id);
  return { profile, books };
}
