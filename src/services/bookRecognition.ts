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
  onProgress?: (status: string, pct: number) => void;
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

function parseInlineImage(dataUrl: string) {
  const [header, base64Data] = dataUrl.split(',');
  const mimeMatch = header.match(/data:(.*?);base64/);
  const mimeType = mimeMatch ? mimeMatch[1] : 'image/webp';
  return { mime_type: mimeType, data: base64Data };
}

/**
 * Sends 1, 2, or 3 scanned book faces (Front Cover, Spine, Back Cover) in a single
 * Gemini 2.5 Flash request to detect title, author, publisher, ISBN, and transcribe
 * the exact Spanish synopsis from the back cover.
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

  let result: RecognizedBookMetadata = {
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

  // Enrich with Nexo Catalog first, then Google Books
  return enrichFromCatalogAndGoogle(result, Boolean(backDataUrl), catalog);
}

/** Rotates a vertical spine image -90deg onto an offscreen canvas so Tesseract reads it horizontally */
async function rotateImageForSpineOcr(dataUrl: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.height;
      canvas.height = img.width;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.translate(0, canvas.height);
      ctx.rotate(-Math.PI / 2);
      ctx.drawImage(img, 0, 0);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

function extractIsbnFromText(text: string): string {
  // Match ISBN-13 (978/979) with optional hyphens/spaces
  const isbn13 = text.match(/\b(97[89][-\s]?(?:\d[-\s]?){9}\d)\b/);
  if (isbn13) return isbn13[1].replace(/[^0-9]/g, '');
  const labeled = text.match(/ISBN(?:-1[03])?:?\s*([0-9Xx\-\s]{10,17})/i);
  if (labeled) return labeled[1].replace(/[^0-9Xx]/g, '');
  return '';
}

function cleanBackCoverSynopsis(rawText: string): string {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter((l) => {
      if (l.length < 3) return false;
      if (/^isbn/i.test(l)) return false;
      if (/^(www\.|http|@)/i.test(l)) return false;
      if (/^[\d\s\-|]+$/.test(l)) return false; // barcode numbers
      if (/^(pvp|\$|ars|usd|impreso en)/i.test(l)) return false;
      return true;
    });

  // Rejoin hyphenated line breaks and paragraphs cleanly
  const joined = lines
    .join('\n')
    .replace(/-\n/g, '')
    .replace(/([^\n.!?])\n([a-záéíóúñ])/g, '$1 $2')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return joined;
}

function extractTitleAuthorGuess(frontOcr: string, spineOcr: string): {
  title: string;
  author: string;
  query: string;
} {
  const source = `${frontOcr}\n${spineOcr}`;
  const cleanLines = source
    .split(/\r?\n/)
    .map((l) => l.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑüÜ0-9\s.,:;¿?¡!-]/g, '').trim())
    .filter((l) => l.length >= 3 && !/^\d+$/.test(l));

  const title = cleanLines[0] || '';
  const author = cleanLines.length > 1 ? cleanLines[1] : '';
  const query = cleanLines.slice(0, 3).join(' ').slice(0, 90);
  return { title, author, query };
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
          hasTranscribedBackCover && base.synopsis.length > 50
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
        // Keep the user's transcribed back-cover synopsis if clean & substantial
        synopsis:
          hasTranscribedBackCover && base.synopsis.length > 50
            ? base.synopsis
            : best.synopsis && best.synopsis.length > 35
            ? best.synopsis
            : base.synopsis,
        officialCoverUrl: best.officialCoverUrl,
      };
    }
  } catch {
    // Keep OCR/Gemini base result if offline
  }

  return base;
}

/**
 * 100% Free Local Spanish OCR (Tesseract.js) running directly in the user's browser
 * with zero API key needed: reads Back Cover (synopsis + ISBN), Front Cover, and Spine,
 * then enriches with Nexo Catalog + Google Books.
 */
export async function analyzeBookFacesWithLocalOcr(
  input: BookFacesInput
): Promise<RecognizedBookMetadata> {
  const { frontDataUrl, spineDataUrl, backDataUrl, catalog = NEXO_CATALOG_FALLBACK, onProgress } =
    input;

  onProgress?.('Cargando motor OCR en español (gratis)...', 8);
  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker('spa');

  let backText = '';
  let frontText = '';
  let spineText = '';

  try {
    if (backDataUrl) {
      onProgress?.('Transcribiendo sinopsis de la contratapa...', 32);
      const { data } = await worker.recognize(backDataUrl);
      backText = data.text || '';
    }

    if (frontDataUrl) {
      onProgress?.('Leyendo título y autor en la portada...', 62);
      const { data } = await worker.recognize(frontDataUrl);
      frontText = data.text || '';
    }

    if (spineDataUrl) {
      onProgress?.('Leyendo texto del lomo...', 80);
      const rotated = await rotateImageForSpineOcr(spineDataUrl);
      const { data } = await worker.recognize(rotated);
      spineText = data.text || '';
    }
  } finally {
    await worker.terminate();
  }

  onProgress?.('Cruzando con Catálogo Nexo y Google Books...', 92);

  const combinedForIsbn = `${backText}\n${frontText}\n${spineText}`;
  const isbn = extractIsbnFromText(combinedForIsbn);
  const transcribedSynopsis = backText ? cleanBackCoverSynopsis(backText) : '';
  const guess = extractTitleAuthorGuess(frontText, spineText);

  const base: RecognizedBookMetadata = {
    title: guess.title,
    author: guess.author,
    publisher: '',
    isbn,
    synopsis: transcribedSynopsis,
    pageCount: 260,
  };

  const enriched = await enrichFromCatalogAndGoogle(
    base,
    transcribedSynopsis.length > 50,
    catalog
  );

  onProgress?.('¡Análisis completo!', 100);
  return enriched;
}

export async function extractBackCoverSynopsisWithGemini(
  imageDataUrl: string,
  apiKey: string
): Promise<string> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
    apiKey.trim()
  )}`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            {
              text: 'Transcribí limpiamente la sinopsis de esta contratapa de libro en español. Ignorá códigos de barras, precios, ISBN y biografías cortas salvo que formen parte del texto principal. Devolvé solo el texto plano de la sinopsis.',
            },
            { inline_data: parseInlineImage(imageDataUrl) },
          ],
        },
      ],
      generationConfig: { temperature: 0.1 },
    }),
  });

  if (!response.ok) {
    throw new Error(`No se pudo leer la contratapa (${response.status})`);
  }
  const json = await response.json();
  return (json?.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
}
