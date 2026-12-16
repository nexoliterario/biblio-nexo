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

export async function analyzeBookCoverWithGemini(
  imageDataUrl: string,
  apiKey: string
): Promise<RecognizedBookMetadata> {
  const [header, base64Data] = imageDataUrl.split(',');
  const mimeMatch = header.match(/data:(.*?);base64/);
  const mimeType = mimeMatch ? mimeMatch[1] : 'image/webp';

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
    apiKey.trim()
  )}`;

  const prompt = `Analizá esta portada de un libro físico. Extraé con precisión los metadatos en español y devolvé ÚNICAMENTE un JSON válido con esta estructura exacta:
{
  "title": "Título exacto del libro",
  "author": "Nombre del autor o autores",
  "publisher": "Editorial si aparece en la tapa, si no cadena vacía",
  "synopsis": "Sinopsis breve y atrapante en español (2 a 4 oraciones) si conocés el libro; si no estás seguro, dejá cadena vacía",
  "pageCount": 280,
  "spineColor": "#hex color dominante sugerido para el lomo",
  "accentColor": "#hex color de acento armónico",
  "textColor": "#hex color de alto contraste para el texto del lomo"
}`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { text: prompt },
            {
              inline_data: {
                mime_type: mimeType,
                data: base64Data,
              },
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.2,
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
    synopsis: parsed.synopsis || '',
    pageCount: typeof parsed.pageCount === 'number' && parsed.pageCount > 20 ? parsed.pageCount : 280,
    spineColor: parsed.spineColor,
    accentColor: parsed.accentColor,
    textColor: parsed.textColor,
  };

  // 1. Prioritize official Nexo Editorial catalog match first!
  if (result.title) {
    const nexoHits = searchNexoCatalog(`${result.title} ${result.author}`.trim());
    if (nexoHits.length > 0) {
      const nexo = nexoHits[0];
      return {
        ...result,
        title: nexo.title,
        author: nexo.author,
        publisher: 'Nexo Editorial',
        synopsis: nexo.synopsis || result.synopsis,
        pageCount: nexo.pageCount,
        officialCoverUrl: nexo.coverUrl,
        nexoId: nexo.id,
        isNexoEdition: true,
        storeUrl: nexo.storeUrl,
        genre: nexo.genre,
      };
    }

    // 2. Fallback to Google Books API for verified Spanish synopsis, ISBN & exact pageCount
    try {
      const q = result.author
        ? `intitle:${result.title} inauthor:${result.author}`
        : result.title;
      let candidates = await searchGoogleBooks(q);
      if (candidates.length === 0) {
        candidates = await searchGoogleBooks(`${result.title} ${result.author}`.trim());
      }
      if (candidates.length > 0) {
        const best = candidates[0];
        result = {
          ...result,
          publisher: result.publisher || best.publisher,
          synopsis: best.synopsis && best.synopsis.length > 40 ? best.synopsis : result.synopsis,
          pageCount: best.pageCount || result.pageCount,
          isbn: best.isbn || result.isbn,
          officialCoverUrl: best.officialCoverUrl,
        };
      }
    } catch {
      // Keep Gemini result if Google Books fails
    }
  }

  return result;
}

export async function extractBackCoverSynopsisWithGemini(
  imageDataUrl: string,
  apiKey: string
): Promise<string> {
  const [header, base64Data] = imageDataUrl.split(',');
  const mimeMatch = header.match(/data:(.*?);base64/);
  const mimeType = mimeMatch ? mimeMatch[1] : 'image/jpeg';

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
            {
              inline_data: {
                mime_type: mimeType,
                data: base64Data,
              },
            },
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
