import { supabase } from '../lib/supabase';
import { NEXO_CATALOG_FALLBACK, searchNexoCatalog, type NexoCatalogItem } from './nexoCatalog';

export interface RecognizedBookMetadata {
  title: string;
  author: string;
  publisher?: string;
  synopsis: string;
  pageCount: number;
  isbn?: string;
  officialCoverUrl?: string;
  spineColor?: string;
  accentColor?: string;
  textColor?: string;
  nexoId?: string;
  isNexoEdition?: boolean;
  storeUrl?: string;
  genre?: string;
}

export interface BookFacesInput {
  frontDataUrl?: string;
  spineDataUrl?: string;
  backDataUrl?: string;
  catalog?: NexoCatalogItem[];
}

interface GoogleBooksVolume {
  id: string;
  volumeInfo?: {
    title?: string;
    subtitle?: string;
    authors?: string[];
    publisher?: string;
    description?: string;
    pageCount?: number;
    industryIdentifiers?: Array<{ type: string; identifier: string }>;
    imageLinks?: {
      thumbnail?: string;
      smallThumbnail?: string;
    };
  };
}

function stripHtml(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .trim();
}

export async function searchBooksWithNexoPriority(
  query: string,
  catalog: NexoCatalogItem[] = NEXO_CATALOG_FALLBACK
): Promise<RecognizedBookMetadata[]> {
  const nexoMatches: RecognizedBookMetadata[] = searchNexoCatalog(query, catalog).map((item) => ({
    title: item.title,
    author: item.author,
    publisher: 'Nexo Editorial',
    synopsis: item.synopsis,
    pageCount: item.pageCount,
    officialCoverUrl: item.coverUrl,
    spineColor: item.spineColor,
    accentColor: item.accentColor,
    textColor: item.textColor,
    nexoId: item.id,
    isNexoEdition: true,
    storeUrl: item.storeUrl,
    genre: item.genre,
  }));

  let googleMatches: RecognizedBookMetadata[] = [];
  try {
    googleMatches = await searchGoogleBooks(query);
  } catch {
    // Keep Nexo matches if offline
  }

  return [...nexoMatches, ...googleMatches];
}

export async function searchGoogleBooks(query: string): Promise<RecognizedBookMetadata[]> {
  if (!query.trim()) return [];
  const url = `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(
    query.trim()
  )}&maxResults=6&printType=books`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Google Books respondió con estado ${res.status}`);
  }
  const data = (await res.json()) as { items?: GoogleBooksVolume[] };
  if (!data.items) return [];

  return data.items.map((item) => {
    const info = item.volumeInfo || {};
    const isbn13 = info.industryIdentifiers?.find((id) => id.type === 'ISBN_13')?.identifier;
    const isbn10 = info.industryIdentifiers?.find((id) => id.type === 'ISBN_10')?.identifier;
    const rawCover = info.imageLinks?.thumbnail || info.imageLinks?.smallThumbnail;
    const officialCoverUrl = rawCover ? rawCover.replace('http://', 'https://') : undefined;

    return {
      title: info.subtitle ? `${info.title}: ${info.subtitle}` : info.title || 'Sin título',
      author: info.authors?.join(', ') || 'Autor desconocido',
      publisher: info.publisher || '',
      synopsis: info.description ? stripHtml(info.description) : '',
      pageCount: info.pageCount && info.pageCount > 20 ? info.pageCount : 260,
      isbn: isbn13 || isbn10 || '',
      officialCoverUrl,
    };
  });
}

/**
 * Exact ISBN lookup (used by the live EAN-13 barcode scanner):
 * 1. Google Books `isbn:...`
 * 2. Open Library fallback
 * 3. Cross-checks official Nexo Editorial catalog
 */
export async function lookupBookByIsbn(
  rawIsbn: string,
  catalog: NexoCatalogItem[] = NEXO_CATALOG_FALLBACK
): Promise<RecognizedBookMetadata | null> {
  const cleanIsbn = rawIsbn.replace(/[^0-9Xx]/g, '');
  if (cleanIsbn.length < 10) return null;

  // 1. Check BiblioNexo community Supabase catalog first (Argentine indie ISBNs!)
  try {
    const { data: communityHit } = await supabase
      .from('books')
      .select('title, author, publisher, synopsis, page_count, isbn, cover_url, nexo_id, is_nexo_edition, store_url, genre')
      .eq('isbn', cleanIsbn)
      .limit(1)
      .maybeSingle();

    if (communityHit?.title) {
      return {
        title: communityHit.title,
        author: communityHit.author || 'Autor desconocido',
        publisher: communityHit.publisher || '',
        synopsis: communityHit.synopsis || '',
        pageCount: communityHit.page_count || 260,
        isbn: cleanIsbn,
        officialCoverUrl: communityHit.cover_url || undefined,
        nexoId: communityHit.nexo_id || undefined,
        isNexoEdition: Boolean(communityHit.is_nexo_edition),
        storeUrl: communityHit.store_url || undefined,
        genre: communityHit.genre || undefined,
      };
    }
  } catch {
    // continue to Google Books
  }

  // 2. Try Google Books exact ISBN lookup
  try {
    const gResults = await searchGoogleBooks(`isbn:${cleanIsbn}`);
    if (gResults.length > 0) {
      const hit = { ...gResults[0], isbn: cleanIsbn };
      return enrichFromCatalogAndGoogle(hit, false, catalog);
    }
  } catch {
    // continue to fallback
  }

  // 2. Fallback to Open Library API (free, no key)
  try {
    const olRes = await fetch(
      `https://openlibrary.org/api/books?bibkeys=ISBN:${cleanIsbn}&format=json&jscmd=data`
    );
    if (olRes.ok) {
      const olJson = (await olRes.json()) as Record<
        string,
        {
          title?: string;
          authors?: Array<{ name: string }>;
          publishers?: Array<{ name: string }>;
          number_of_pages?: number;
          notes?: string | { value?: string };
          cover?: { large?: string; medium?: string };
        }
      >;
      const entry = olJson[`ISBN:${cleanIsbn}`];
      if (entry?.title) {
        const synopsis =
          typeof entry.notes === 'string'
            ? entry.notes
            : entry.notes?.value || '';
        const base: RecognizedBookMetadata = {
          title: entry.title,
          author: entry.authors?.map((a) => a.name).join(', ') || 'Autor desconocido',
          publisher: entry.publishers?.[0]?.name || '',
          synopsis,
          pageCount: entry.number_of_pages && entry.number_of_pages > 20 ? entry.number_of_pages : 260,
          isbn: cleanIsbn,
          officialCoverUrl: entry.cover?.large || entry.cover?.medium,
        };
        return enrichFromCatalogAndGoogle(base, false, catalog);
      }
    }
  } catch {
    // ignore
  }

  return null;
}

function parseInlineImage(dataUrl: string) {
  const [header, base64Data] = dataUrl.split(',');
  const mimeMatch = header.match(/data:(.*?);base64/);
  const mimeType = mimeMatch ? mimeMatch[1] : 'image/webp';
  return { mime_type: mimeType, data: base64Data };
}

async function enrichFromCatalogAndGoogle(
  base: RecognizedBookMetadata,
  hasTranscribedBackCover: boolean,
  catalog: NexoCatalogItem[]
): Promise<RecognizedBookMetadata> {
  const searchKey = `${base.title} ${base.author}`.trim();

  // 1. Prioritize official Nexo Editorial catalog
  if (searchKey) {
    const nexoHits = searchNexoCatalog(searchKey, catalog);
    if (nexoHits.length > 0) {
      const nexo = nexoHits[0];
      return {
        ...base,
        title: nexo.title,
        author: nexo.author,
        publisher: 'Nexo Editorial',
        synopsis:
          hasTranscribedBackCover && base.synopsis.length > 20
            ? base.synopsis
            : nexo.synopsis || base.synopsis,
        pageCount: nexo.pageCount,
        officialCoverUrl: nexo.coverUrl,
        nexoId: nexo.id,
        isNexoEdition: true,
        storeUrl: nexo.storeUrl,
        genre: nexo.genre,
      };
    }
  }

  // 2. Try Google Books (exact ISBN first, then title + author)
  try {
    let candidates: RecognizedBookMetadata[] = [];
    if (base.isbn) {
      candidates = await searchGoogleBooks(`isbn:${base.isbn}`);
    }
    if (candidates.length === 0 && searchKey.length >= 3) {
      const q = base.author
        ? `intitle:${base.title} inauthor:${base.author}`
        : searchKey;
      candidates = await searchGoogleBooks(q);
      if (candidates.length === 0) {
        candidates = await searchGoogleBooks(searchKey);
      }
    }

    if (candidates.length > 0) {
      const best = candidates[0];
      return {
        ...base,
        title: best.title || base.title,
        author: best.author !== 'Autor desconocido' ? best.author : base.author,
        publisher: base.publisher || best.publisher,
        isbn: base.isbn || best.isbn,
        pageCount: best.pageCount || base.pageCount,
        // Keep Gemini's clean back-cover transcription if available
        synopsis:
          hasTranscribedBackCover && base.synopsis.length > 20
            ? base.synopsis
            : best.synopsis && best.synopsis.length > 35
            ? best.synopsis
            : base.synopsis,
        officialCoverUrl: best.officialCoverUrl,
      };
    }
  } catch {
    // Keep base result if offline
  }

  return base;
}

/**
 * Primary production engine for ALL BiblioNexo users:
 * Calls our Supabase Edge Function `analyze-book` (which runs Gemini 2.5 Flash securely
 * server-side with zero API key needed in the browser).
 */
export async function analyzeBookFacesWithEdgeFunction(
  input: BookFacesInput
): Promise<RecognizedBookMetadata> {
  const { frontDataUrl, spineDataUrl, backDataUrl, catalog = NEXO_CATALOG_FALLBACK } = input;

  const { data, error } = await supabase.functions.invoke('analyze-book', {
    body: {
      frontDataUrl: frontDataUrl || undefined,
      spineDataUrl: spineDataUrl || undefined,
      backDataUrl: backDataUrl || undefined,
    },
  });

  if (error) {
    throw new Error(error.message || 'El servicio de IA no está disponible todavía.');
  }

  if (data?.error) {
    throw new Error(String(data.error));
  }

  const parsed = (data || {}) as Partial<RecognizedBookMetadata>;
  const result: RecognizedBookMetadata = {
    title: parsed.title || '',
    author: parsed.author || '',
    publisher: parsed.publisher || '',
    isbn: (parsed.isbn || '').replace(/[^0-9Xx]/g, ''),
    synopsis: parsed.synopsis || '',
    pageCount:
      typeof parsed.pageCount === 'number' && parsed.pageCount > 20 ? parsed.pageCount : 260,
    spineColor: parsed.spineColor,
    accentColor: parsed.accentColor,
    textColor: parsed.textColor,
  };

  return enrichFromCatalogAndGoogle(result, Boolean(backDataUrl), catalog);
}

/**
 * Optional direct Gemini 2.5 Flash call if a user configured their own personal API key in Settings.
 */
export async function analyzeBookFacesWithGemini(
  input: BookFacesInput & { apiKey: string }
): Promise<RecognizedBookMetadata> {
  const { frontDataUrl, spineDataUrl, backDataUrl, apiKey, catalog = NEXO_CATALOG_FALLBACK } =
    input;

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
    apiKey.trim()
  )}`;

  const parts: Array<Record<string, unknown>> = [
    {
      text: `Analizá las imágenes escaneadas de un mismo libro físico (puede incluir portada, lomo y/o contratapa).
Extraé con precisión los datos en español y devolvé ÚNICAMENTE un JSON válido con esta estructura:
{
  "title": "Título exacto del libro",
  "author": "Nombre del autor o autores",
  "publisher": "Editorial si aparece en portada, lomo o contratapa",
  "isbn": "ISBN de 10 o 13 dígitos solo números si aparece, si no cadena vacía",
  "synopsis": "Si hay imagen de contratapa, transcribí limpiamente el texto principal de la sinopsis (ignorando códigos de barras, precios, ISBN y datos legales). Si no hay contratapa, escribí una sinopsis breve en español si conocés el libro; si no, cadena vacía.",
  "pageCount": 260,
  "spineColor": "#hex color dominante sugerido para el lomo",
  "accentColor": "#hex color de acento armónico",
  "textColor": "#hex color de alto contraste para el texto del lomo"
}`,
    },
  ];

  if (frontDataUrl) {
    parts.push({ text: 'Imagen 1 — PORTADA:' });
    parts.push({ inline_data: parseInlineImage(frontDataUrl) });
  }
  if (spineDataUrl) {
    parts.push({ text: 'Imagen 2 — LOMO:' });
    parts.push({ inline_data: parseInlineImage(spineDataUrl) });
  }
  if (backDataUrl) {
    parts.push({ text: 'Imagen 3 — CONTRATAPA (transcribí la sinopsis):' });
    parts.push({ inline_data: parseInlineImage(backDataUrl) });
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts }],
      generationConfig: {
        temperature: 0.15,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Gemini API error (${response.status}): ${errText.slice(0, 160)}`);
  }

  const json = await response.json();
  const text: string = json?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
  const parsed = JSON.parse(text) as Partial<RecognizedBookMetadata>;

  const result: RecognizedBookMetadata = {
    title: parsed.title || '',
    author: parsed.author || '',
    publisher: parsed.publisher || '',
    isbn: (parsed.isbn || '').replace(/[^0-9Xx]/g, ''),
    synopsis: parsed.synopsis || '',
    pageCount:
      typeof parsed.pageCount === 'number' && parsed.pageCount > 20 ? parsed.pageCount : 260,
    spineColor: parsed.spineColor,
    accentColor: parsed.accentColor,
    textColor: parsed.textColor,
  };

  return enrichFromCatalogAndGoogle(result, Boolean(backDataUrl), catalog);
}

/**
 * Resizes a raw photo file to a crisp high-res JPEG (max 1280px) strictly for temporary
 * Gemini text transcription (never stored in 3D textures or Supabase Storage).
 * Uses URL.createObjectURL instead of FileReader so 12MP–48MP mobile camera photos
 * decode instantaneously without hitting mobile browser memory limits.
 */
export function prepareHighResTextPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('No se pudo leer la foto de la cámara.'));
    };
    img.onload = () => {
      try {
        const maxDim = 1280;
        const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
        const w = Math.max(1, Math.round(img.naturalWidth * scale));
        const h = Math.max(1, Math.round(img.naturalHeight * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          reject(new Error('No se pudo procesar la imagen en este navegador.'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
        URL.revokeObjectURL(objectUrl);
        resolve(dataUrl);
      } catch {
        URL.revokeObjectURL(objectUrl);
        reject(new Error('Error al preparar la foto para lectura.'));
      }
    };
    img.src = objectUrl;
  });
}

/**
 * Dedicated high-accuracy synopsis text scanner powered by Gemini 2.5 Flash
 * (via our Supabase Edge Function or personal Gemini API key).
 */
export async function transcribeSynopsisFromPhoto(
  file: File,
  personalApiKey?: string
): Promise<string> {
  const textPhotoDataUrl = await prepareHighResTextPhoto(file);

  if (personalApiKey && personalApiKey.trim()) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
      personalApiKey.trim()
    )}`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: 'Transcribí con máxima fidelidad y buena puntuación en español el texto principal de la sinopsis de este libro. Ignorá códigos de barras, ISBN, precios y datos legales. Devolvé únicamente el texto plano de la sinopsis.',
              },
              { inline_data: parseInlineImage(textPhotoDataUrl) },
            ],
          },
        ],
        generationConfig: { temperature: 0.1 },
      }),
    });
    if (!response.ok) throw new Error(`Gemini error (${response.status})`);
    const json = await response.json();
    return (json?.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
  }

  // Send BOTH `textPhotoDataUrl` (v2 synopsis mode) AND `backDataUrl` (v1 back-cover mode)
  // so transcription always works regardless of which Edge Function version is deployed.
  const { data, error } = await supabase.functions.invoke('analyze-book', {
    body: {
      mode: 'synopsis',
      textPhotoDataUrl,
      backDataUrl: textPhotoDataUrl,
    },
  });

  if (error) throw new Error(error.message || 'No se pudo transcribir el texto.');

  let parsed: Record<string, unknown> = {};
  if (typeof data === 'string') {
    try {
      parsed = JSON.parse(data) as Record<string, unknown>;
    } catch {
      return data.trim();
    }
  } else if (data && typeof data === 'object') {
    parsed = data as Record<string, unknown>;
  }

  if (parsed.error) throw new Error(String(parsed.error));
  return String(parsed.synopsis || '').trim();
}
