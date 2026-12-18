export interface NexoCatalogItem {
  id: string;
  title: string;
  author: string;
  genre: string;
  categoryKey: string;
  badge: string;
  comingSoon: boolean;
  synopsis: string;
  coverUrl: string;
  storeUrl: string;
  pageCount: number;
  spineColor: string;
  accentColor: string;
  textColor: string;
}

export const NEXO_BOOKS_CSV_URL =
  'https://docs.google.com/spreadsheets/d/e/2PACX-1vS9FrkpbnHLLDLHnkzHq0zHePPd15ezNlFfGh_EEcbKaejQW16ZRVz1ChWKBfCMnLS2_rIYGwT5uvUI/pub?output=csv';

const GENRE_STYLE: Record<
  string,
  { spineColor: string; accentColor: string; textColor: string; defaultPages: number }
> = {
  'fantasia-scifi': {
    spineColor: '#192a3e',
    accentColor: '#F5D000',
    textColor: '#F4F1E8',
    defaultPages: 310,
  },
  terror: {
    spineColor: '#25101c',
    accentColor: '#E79AD7',
    textColor: '#F4F1E8',
    defaultPages: 245,
  },
  poesia: {
    spineColor: '#901D78',
    accentColor: '#F5D000',
    textColor: '#FFFFFF',
    defaultPages: 112,
  },
  romance: {
    spineColor: '#6D145B',
    accentColor: '#F7EAF4',
    textColor: '#FFFFFF',
    defaultPages: 265,
  },
  ficcion: {
    spineColor: '#2c221d',
    accentColor: '#F5D000',
    textColor: '#F4F1E8',
    defaultPages: 235,
  },
};

function getGenreStyle(categoryKey: string) {
  return GENRE_STYLE[categoryKey] || GENRE_STYLE.ficcion;
}

/**
 * Converts a nexoliterario.com book image URL to use our bundled local /nexo-books/ assets
 * (works seamlessly on GitHub Pages subpaths, custom domains, and offline without CORS issues).
 */
export function resolveNexoCoverUrl(rawUrl: string): string {
  if (!rawUrl) return '';
  if (rawUrl.startsWith('https://nexoliterario.com/assets/img/books/')) {
    const fileName = rawUrl.slice('https://nexoliterario.com/assets/img/books/'.length);
    return `${import.meta.env.BASE_URL}nexo-books/${fileName}`;
  }
  return rawUrl;
}

export function isNexoReaderUrl(url?: string): boolean {
  return Boolean(url && url.includes('ebooks.nexoliterario.com'));
}

export const NEXO_READER_ANTHOLOGIES: NexoCatalogItem[] = [
  {
    id: 'ecos-del-mas-alla',
    title: 'Ecos del Más Allá',
    author: 'Varios Autores · Nexo Editorial',
    genre: 'Antología · Terror & Microrrelatos',
    categoryKey: 'terror',
    badge: 'Ebook NexoReader',
    comingSoon: false,
    synopsis:
      'Antología de 21 microrrelatos de terror, suspenso y lo sobrenatural reunidos por Nexo Editorial. Disponible para leer en formato interactivo en NexoReader.',
    coverUrl: 'https://nexoliterario.com/assets/img/books/ecos-del-mas-alla.jpg',
    storeUrl: 'https://ebooks.nexoliterario.com/?book=ecos-del-mas-alla',
    pageCount: 24,
    spineColor: '#181618',
    accentColor: '#c81e1e',
    textColor: '#f0ece6',
  },
  {
    id: 'de-hadas-y-veneno',
    title: 'De Hadas y Veneno',
    author: 'Varios Autores · Nexo Editorial',
    genre: 'Antología · Fantasía & Microrrelatos',
    categoryKey: 'fantasia-scifi',
    badge: 'Ebook NexoReader',
    comingSoon: false,
    synopsis:
      'Antología de 65 microrrelatos de fantasía divididos en dos tomos —Promesa y Maldición— donde la magia, el bosque y el peligro conviven en pocas palabras. Disponible en NexoReader.',
    coverUrl: 'https://nexoliterario.com/assets/img/books/de-hadas-y-veneno.jpg',
    storeUrl: 'https://ebooks.nexoliterario.com/?book=de-hadas-y-veneno',
    pageCount: 72,
    spineColor: '#161214',
    accentColor: '#c94fb0',
    textColor: '#f5efe6',
  },
  {
    id: 'ventana-exterior',
    title: 'Ventana Exterior',
    author: 'Varios Autores · Nexo Editorial',
    genre: 'Antología · Ciencia Ficción',
    categoryKey: 'fantasia-scifi',
    badge: 'Ebook NexoReader',
    comingSoon: false,
    synopsis:
      'Una mirada especulativa hacia el futuro a través de 27 microrrelatos de ciencia ficción escritos por más de veinte autores. Disponible para leer gratis en NexoReader.',
    coverUrl: 'https://nexoliterario.com/assets/img/books/ventana-exterior.jpg',
    storeUrl: 'https://ebooks.nexoliterario.com/?book=ventana-exterior',
    pageCount: 31,
    spineColor: '#101533',
    accentColor: '#22d3ee',
    textColor: '#ffffff',
  },
];

const RAW_NEXO_BOOKS: Array<{
  id: string;
  title: string;
  author: string;
  genre: string;
  categoryKey: string;
  badge: string;
  comingSoon?: boolean;
  synopsis: string;
  coverUrl: string;
  storeUrl?: string;
}> = [
  {
    id: 'misteriosas-criaturas',
    title: 'Misteriosas Criaturas',
    author: 'Graciela Oña',
    genre: 'Fantasía & Misterio',
    categoryKey: 'fantasia-scifi',
    badge: 'Lanzamiento',
    comingSoon: true,
    synopsis:
      'El mar oculta la belleza y el terror de lo incomprensible. Un universo enigmático y fantástico que muy pronto se suma al catálogo de Nexo Editorial.',
    coverUrl: 'https://nexoliterario.com/assets/img/books/misteriosas-criaturas.jpg',
    storeUrl: 'https://nexoliterario.store/',
  },
  {
    id: 'ad-astra',
    title: 'Ad Astra',
    author: 'José Luis Escalona',
    genre: 'Ciencia Ficción',
    categoryKey: 'fantasia-scifi',
    badge: 'Destacado',
    synopsis:
      'Una aventura retrofuturista ambientada en los años 80 que sigue a un ex piloto de Malvinas convocado para una riesgosa misión espacial secreta.',
    coverUrl: 'https://nexoliterario.com/assets/img/books/ad-astra.jpg',
    storeUrl: 'https://nexoliterario.store/',
  },
  {
    id: 'habitantes-de-la-nada',
    title: 'Los Habitantes de la Nada',
    author: 'Ana Laura Guzmán',
    genre: 'Fantasía Oscura & Thriller',
    categoryKey: 'terror',
    badge: 'Novedad',
    synopsis:
      'Una obra que invita a recorrer los límites de la realidad a través de la fantasía oscura, el suspenso y el thriller psicológico.',
    coverUrl: 'https://nexoliterario.com/assets/img/books/habitantes-de-la-nada.jpg',
    storeUrl: 'https://nexoliterario.store/',
  },
  {
    id: 'juego-de-ninos',
    title: 'Juego de Niños',
    author: 'Julieta P. Carrizo',
    genre: 'Terror & Suspenso',
    categoryKey: 'terror',
    badge: 'Feria del Libro 2026',
    synopsis:
      'Trece relatos de horror psicológico y suspenso que exploran las sombras de la infancia y los miedos más profundos.',
    coverUrl: 'https://nexoliterario.com/assets/img/books/juego-de-ninos.jpg',
    storeUrl: 'https://nexoliterario.store/',
  },
  {
    id: 'herencia-de-sangre',
    title: 'Herencia de Sangre',
    author: 'Vanina Márquez',
    genre: 'Sobrenatural',
    categoryKey: 'terror',
    badge: 'Destacado',
    synopsis:
      'Primera novela de la autora: un intenso drama familiar atravesado por elementos sobrenaturales y secretos del pasado.',
    coverUrl: 'https://nexoliterario.com/assets/img/books/herencia-de-sangre.jpg',
    storeUrl: 'https://nexoliterario.store/',
  },
  {
    id: 'cien-espinas',
    title: 'Cien Espinas',
    author: 'Micaela Aguirre',
    genre: 'Poesía',
    categoryKey: 'poesia',
    badge: 'Poesía',
    synopsis:
      'Poemario íntimo y emotivo de una de las voces poéticas contemporáneas más apreciadas de la escena nacional.',
    coverUrl: 'https://nexoliterario.com/assets/img/books/cien-espinas.jpg',
    storeUrl: 'https://nexoliterario.store/',
  },
  {
    id: 'dragon-del-mar',
    title: 'Dragón del Mar',
    author: 'José Rego',
    genre: 'Ficción Histórica',
    categoryKey: 'ficcion',
    badge: 'Feria del Libro 2026',
    synopsis:
      'Novela histórica y de aventuras con un universo marítimo cuidadosamente construido y personajes memorables.',
    coverUrl: 'https://nexoliterario.com/assets/img/books/dragon-del-mar.jpg',
    storeUrl: 'https://nexoliterario.store/',
  },
  {
    id: 'puente-de-sangre',
    title: 'Puente de Sangre',
    author: 'Nicolás Almirón',
    genre: 'Terror & Narrativa Oscura',
    categoryKey: 'terror',
    badge: 'Catálogo',
    synopsis:
      'Relatos intensos y atmósferas inquietantes donde el terror psicológico y lo sobrenatural cruzan sus propios límites.',
    coverUrl: 'https://nexoliterario.com/assets/img/books/puente-de-sangre.jpg',
    storeUrl: 'https://nexoliterario.store/',
  },
  {
    id: 'tinta-en-las-paredes',
    title: 'Tinta en las Paredes',
    author: 'Marisol Grade',
    genre: 'Terror & Misterio',
    categoryKey: 'terror',
    badge: 'Catálogo',
    synopsis:
      'Antología personal de cuentos oscuros que explora lo inquietante y lo misterioso con una mirada contemporánea.',
    coverUrl: 'https://nexoliterario.com/assets/img/books/tinta-en-las-paredes.jpg',
    storeUrl: 'https://nexoliterario.store/',
  },
  {
    id: 'entre-lo-efimero',
    title: 'Entre lo efímero',
    author: 'Emma Casartelli',
    genre: 'Novela Romántica',
    categoryKey: 'romance',
    badge: 'Catálogo',
    synopsis:
      'Una novela romántica sensible sobre los vínculos, el paso del tiempo y las emociones que dejan huella.',
    coverUrl: 'https://nexoliterario.com/assets/img/books/entre-lo-efimero.jpg',
    storeUrl: 'https://nexoliterario.store/',
  },
  {
    id: '1861',
    title: '1861. El año del terremoto',
    author: 'María del Carmen Viñuela',
    genre: 'Ficción Histórica',
    categoryKey: 'ficcion',
    badge: 'Catálogo',
    synopsis:
      'Novela histórica mendocina que reconstruye la memoria sísmica y las historias humanas detrás del gran terremoto de 1861.',
    coverUrl: 'https://nexoliterario.com/assets/img/books/1861.jpg',
    storeUrl: 'https://nexoliterario.store/',
  },
  {
    id: 'donde-todo-es-azul',
    title: 'Donde todo es Azul',
    author: 'María Alejandra Gil',
    genre: 'Narrativa Contemporánea',
    categoryKey: 'ficcion',
    badge: 'Catálogo',
    synopsis:
      'Una obra de sensibilidad profunda que recorre emociones, paisajes interiores y vínculos humanos con mirada contemporánea.',
    coverUrl: 'https://nexoliterario.com/assets/img/books/donde-todo-es-azul.jpg',
    storeUrl: 'https://nexoliterario.store/',
  },
  {
    id: 'pelea-sin-cuadrilatero',
    title: 'Pelea sin Cuadrilátero',
    author: 'Martín Valenzuela',
    genre: 'Cuentos & Ficción',
    categoryKey: 'ficcion',
    badge: 'Feria del Libro 2026',
    synopsis:
      'Cuentos directos, intensos y con pulso urbano presentados en la Feria del Libro de Mendoza 2026.',
    coverUrl: 'https://nexoliterario.com/assets/img/books/pelea-sin-cuadrilatero.jpg',
    storeUrl: 'https://nexoliterario.store/',
  },
  {
    id: 'poesia-sencilla',
    title: 'Poesía sencilla para gente sencilla',
    author: 'Juan Hidalgo',
    genre: 'Poesía',
    categoryKey: 'poesia',
    badge: 'Feria del Libro 2026',
    synopsis:
      'Versos cercanos y honestos pensados para leer sin apuro, emocionarse con lo cotidiano y reencontrarse con la belleza simple.',
    coverUrl: 'https://nexoliterario.com/assets/img/books/poesia-sencilla.jpg',
    storeUrl: 'https://nexoliterario.store/',
  },
  {
    id: 'hasta-la-poesia-siempre',
    title: 'Hasta la Poesía Siempre',
    author: 'Daniel De Monte',
    genre: 'Poesía',
    categoryKey: 'poesia',
    badge: 'Catálogo',
    synopsis:
      'Poemario mendocino que celebra la palabra viva, la memoria del territorio y el oficio poético.',
    coverUrl: 'https://nexoliterario.com/assets/img/books/hasta-la-poesia-siempre.jpg',
    storeUrl: 'https://nexoliterario.store/',
  },
  {
    id: 'todas-las-verdades-del-mundo',
    title: 'Todas las verdades del mundo',
    author: 'Marcelo Passano',
    genre: 'Narrativa',
    categoryKey: 'ficcion',
    badge: 'Catálogo',
    synopsis:
      'Una obra narrativa que indaga en las múltiples miradas sobre la experiencia humana y las verdades que nos atraviesan.',
    coverUrl: 'https://nexoliterario.com/assets/img/books/todas-las-verdades-del-mundo.jpg',
    storeUrl: 'https://nexoliterario.store/',
  },
  {
    id: 'la-nina-que-desafio-a-la-vida',
    title: 'La niña que desafió a la vida',
    author: 'Leticia González',
    genre: 'Narrativa',
    categoryKey: 'ficcion',
    badge: 'Catálogo',
    synopsis:
      'Una historia conmovedora marcada por la valentía, la fuerza emotiva y el espíritu de superación.',
    coverUrl: 'https://nexoliterario.com/assets/img/books/la-nina-que-desafio-a-la-vida.jpg',
    storeUrl: 'https://nexoliterario.store/',
  },
  {
    id: 'historias-indebidas',
    title: 'Historias Indebidas',
    author: 'Lelia Musa',
    genre: 'Relatos & Ficción',
    categoryKey: 'ficcion',
    badge: 'Catálogo',
    synopsis:
      'Relatos atrapantes y provocadores con estética pictórica y una mirada singular sobre lo inesperado.',
    coverUrl: 'https://nexoliterario.com/assets/img/books/historias-indebidas.jpg',
    storeUrl: 'https://nexoliterario.store/',
  },
  {
    id: 'las-huellas-de-la-bestia',
    title: 'Las Huellas de la Bestia',
    author: 'Priscila P. Alarcón',
    genre: 'Juvenil & Emotiva',
    categoryKey: 'romance',
    badge: 'Catálogo',
    synopsis:
      'Una obra sensible e ilustrada que recorre heridas, transformación personal y vínculos profundos.',
    coverUrl: 'https://nexoliterario.com/assets/img/books/las-huellas-de-la-bestia.jpg',
    storeUrl: 'https://nexoliterario.store/',
  },
  {
    id: 'miradas-del-destino',
    title: 'Miradas del Destino',
    author: 'Melisa Rico',
    genre: 'Juvenil & Romance',
    categoryKey: 'romance',
    badge: 'Catálogo',
    synopsis:
      'Novela juvenil romántica llena de sensibilidad e inocencia, escrita por una joven promesa de la literatura mendocina.',
    coverUrl: 'https://nexoliterario.com/assets/img/books/miradas-del-destino.jpg',
    storeUrl: 'https://nexoliterario.store/',
  },
  {
    id: 'crisis-evolutiva',
    title: 'Crisis Evolutiva. Parte I: Voces Interiores',
    author: 'Carlos Galea Buzzin',
    genre: 'Fantasía & Suspenso',
    categoryKey: 'fantasia-scifi',
    badge: 'Catálogo',
    synopsis:
      'La psicóloga Natasha Rommel descubre a Katya, una niña con capacidades extraordinarias, y se ve arrastrada a una red de conspiraciones e intrigas internacionales.',
    coverUrl: 'https://nexoliterario.com/assets/img/books/crisis-evolutiva.jpg',
    storeUrl: 'https://nexoliterario.store/',
  },
  {
    id: 'autoconomia',
    title: 'Autoconomía',
    author: 'Tomás Rinaldi',
    genre: 'Ficción & Reflexión',
    categoryKey: 'ficcion',
    badge: 'Catálogo',
    synopsis:
      'Una propuesta original presentada en la Feria del Libro de Mendoza que combina mirada crítica, narrativa e identidad.',
    coverUrl: 'https://nexoliterario.com/assets/img/books/autoconomia.jpg',
    storeUrl: 'https://nexoliterario.store/',
  },
];

export const NEXO_CATALOG_FALLBACK: NexoCatalogItem[] = [
  ...NEXO_READER_ANTHOLOGIES,
  ...RAW_NEXO_BOOKS.map((item) => {
    const style = getGenreStyle(item.categoryKey);
    return {
      id: item.id,
      title: item.title,
      author: item.author,
      genre: item.genre,
      categoryKey: item.categoryKey,
      badge: item.badge,
      comingSoon: Boolean(item.comingSoon),
      synopsis: item.synopsis,
      coverUrl: item.coverUrl,
      storeUrl: item.storeUrl || 'https://nexoliterario.store/',
      pageCount: style.defaultPages,
      spineColor: style.spineColor,
      accentColor: style.accentColor,
      textColor: style.textColor,
    };
  }),
];

/** Simple RFC-4180 CSV parser for Nexo's live Google Sheets catalog */
function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];
    const next = csvText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell.trim());
      rows.push(row);
      row = [];
      cell = '';
      i++;
    } else if (ch === '\n') {
      row.push(cell.trim());
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    rows.push(row);
  }
  return rows;
}

/**
 * Fetches live books from Nexo Editorial's public Google Sheets CSV and merges them
 * cleanly with the embedded fallback catalog.
 */
export async function fetchLiveNexoCatalog(): Promise<{
  items: NexoCatalogItem[];
  source: 'live' | 'fallback';
}> {
  try {
    const res = await fetch(NEXO_BOOKS_CSV_URL, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const csv = await res.text();
    const rows = parseCsvRows(csv);
    if (rows.length < 2) return { items: NEXO_CATALOG_FALLBACK, source: 'fallback' };

    const headers = rows[0].map((h) => h.toLowerCase().trim());
    const idxOf = (...names: string[]) =>
      headers.findIndex((h) => names.some((n) => h === n || h.includes(n)));

    const iId = idxOf('id', 'slug');
    const iTitle = idxOf('title', 'titulo', 'título');
    const iAuthor = idxOf('author', 'autor');
    const iGenre = idxOf('genre', 'genero', 'género');
    const iCategory = idxOf('category', 'categoria');
    const iBadge = idxOf('badge', 'etiqueta');
    const iSynopsis = idxOf('synopsis', 'sinopsis', 'desc');
    const iCover = idxOf('cover', 'portada', 'img', 'image');
    const iStore = idxOf('store', 'url', 'link', 'tienda');
    const iPages = idxOf('page', 'pagina', 'página');

    const fallbackMap = new Map(NEXO_CATALOG_FALLBACK.map((b) => [b.id, b]));
    const parsed: NexoCatalogItem[] = [];

    for (let r = 1; r < rows.length; r++) {
      const cols = rows[r];
      const title = iTitle >= 0 ? cols[iTitle] : '';
      if (!title) continue;

      const rawId =
        (iId >= 0 && cols[iId]) ||
        title
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '');

      const fb = fallbackMap.get(rawId);
      const categoryKey = (iCategory >= 0 && cols[iCategory]) || fb?.categoryKey || 'ficcion';
      const style = getGenreStyle(categoryKey);
      let coverUrl = (iCover >= 0 && cols[iCover]) || fb?.coverUrl || '';
      if (coverUrl && !coverUrl.startsWith('http')) {
        coverUrl = `https://nexoliterario.com/${coverUrl.replace(/^\/+/, '')}`;
      }

      const rawPages = iPages >= 0 ? Number(cols[iPages]) : NaN;

      parsed.push({
        id: rawId,
        title,
        author: (iAuthor >= 0 && cols[iAuthor]) || fb?.author || 'Nexo Editorial',
        genre: (iGenre >= 0 && cols[iGenre]) || fb?.genre || 'Narrativa',
        categoryKey,
        badge: (iBadge >= 0 && cols[iBadge]) || fb?.badge || 'Catálogo',
        comingSoon: fb?.comingSoon || false,
        synopsis: (iSynopsis >= 0 && cols[iSynopsis]) || fb?.synopsis || '',
        coverUrl,
        storeUrl: (iStore >= 0 && cols[iStore]) || fb?.storeUrl || 'https://nexoliterario.store/',
        pageCount: !Number.isNaN(rawPages) && rawPages > 20 ? rawPages : style.defaultPages,
        spineColor: fb?.spineColor || style.spineColor,
        accentColor: fb?.accentColor || style.accentColor,
        textColor: fb?.textColor || style.textColor,
      });
    }

    if (parsed.length > 0) {
      const parsedIds = new Set(parsed.map((item) => item.id));
      const merged = [
        ...NEXO_READER_ANTHOLOGIES.filter((a) => !parsedIds.has(a.id)),
        ...parsed,
      ];
      return { items: merged, source: 'live' };
    }
    return { items: NEXO_CATALOG_FALLBACK, source: 'fallback' };
  } catch {
    return { items: NEXO_CATALOG_FALLBACK, source: 'fallback' };
  }
}

function normalizeStr(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const SPANISH_STOPWORDS = new Set([
  'de', 'del', 'la', 'el', 'los', 'las', 'en', 'un', 'una', 'unos', 'unas',
  'por', 'para', 'con', 'sin', 'que', 'lo', 'al', 'se', 'su', 'sus', 'es', 'no', 'si',
]);

export function searchNexoCatalog(
  query: string,
  catalog: NexoCatalogItem[] = NEXO_CATALOG_FALLBACK
): NexoCatalogItem[] {
  const q = normalizeStr(query);
  if (q.length < 3) return [];
  const tokens = q
    .split(' ')
    .filter((t) => t.length >= 3 && !SPANISH_STOPWORDS.has(t));
  if (tokens.length === 0) return [];

  return catalog.filter((book) => {
    const titleNorm = normalizeStr(book.title);
    const authorNorm = normalizeStr(book.author);
    const haystack = `${titleNorm} ${authorNorm} ${normalizeStr(book.genre)}`;
    if (titleNorm.includes(q) || authorNorm.includes(q)) return true;
    const matched = tokens.filter((t) => haystack.includes(t));
    // Require all meaningful tokens (or at least 2 strong tokens) to avoid false OCR hits
    return matched.length === tokens.length && (tokens.length >= 2 || tokens[0].length >= 4);
  });
}
