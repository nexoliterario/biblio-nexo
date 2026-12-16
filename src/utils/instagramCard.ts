import type { Book } from '../types/book';
import { resolveNexoCoverUrl } from '../services/nexoCatalog';

export type StoryCardTheme = 'paper' | 'purple' | 'night';

const STORY_THEMES: Record<
  StoryCardTheme,
  {
    bg: string;
    stripe: string;
    text: string;
    muted: string;
    cardBg: string;
    cardText: string;
    shadow: string;
    accent: string;
    logoInk: string;
  }
> = {
  paper: {
    bg: '#F4F1E8',
    stripe: 'rgba(144, 29, 120, 0.07)',
    text: '#0D0D0F',
    muted: '#5A5A66',
    cardBg: '#FFFFFF',
    cardText: '#1C1C22',
    shadow: '#0D0D0F',
    accent: '#901D78',
    logoInk: '#0D0D0F',
  },
  purple: {
    bg: '#901D78',
    stripe: 'rgba(255, 255, 255, 0.1)',
    text: '#FFFFFF',
    muted: 'rgba(255, 255, 255, 0.82)',
    cardBg: '#F4F1E8',
    cardText: '#1C1C22',
    shadow: '#0D0D0F',
    accent: '#F5D000',
    logoInk: '#FFFFFF',
  },
  night: {
    bg: '#0D0D0F',
    stripe: 'rgba(245, 208, 0, 0.08)',
    text: '#FFFFFF',
    muted: 'rgba(255, 255, 255, 0.72)',
    cardBg: '#1C1C22',
    cardText: '#F4F1E8',
    shadow: '#F5D000',
    accent: '#F5D000',
    logoInk: '#FFFFFF',
  },
};

function drawDiagonalStripes(ctx: CanvasRenderingContext2D, w: number, h: number, color: string) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 6;
  for (let i = -h; i < w + h; i += 110) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i - h * 0.7, h);
    ctx.stroke();
  }
  ctx.restore();
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
      if (lines.length >= maxLines - 1) break;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  if (lines.length === maxLines && words.join(' ').length > lines.join(' ').length) {
    lines[lines.length - 1] = `${lines[lines.length - 1].replace(/[.,;:!?]?$/, '')}…`;
  }
  return lines;
}

function loadImageSafe(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawHeaderBranding(
  ctx: CanvasRenderingContext2D,
  w: number,
  badgeText: string,
  palette: (typeof STORY_THEMES)[StoryCardTheme]
) {
  // Top black pill with yellow dot (authentic Nexo eyebrow)
  ctx.save();
  ctx.font = '700 24px "Space Mono", monospace';
  const tw = ctx.measureText(badgeText).width;
  const pillW = tw + 86;
  const pillX = (w - pillW) / 2;
  drawRoundedRect(ctx, pillX, 92, pillW, 54, 8);
  ctx.fillStyle = '#0D0D0F';
  ctx.fill();
  ctx.strokeStyle = '#F5D000';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#F5D000';
  ctx.beginPath();
  ctx.arc(pillX + 34, 119, 9, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(badgeText, pillX + 56, 120);

  // BiblioNEXO wordmark
  ctx.font = '700 64px "Space Grotesk", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = palette.logoInk;
  ctx.fillText('BiblioNEXO', w / 2, 208);
  ctx.restore();
}

function drawFooter(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  handleText: string
) {
  ctx.save();
  const barH = 110;
  ctx.fillStyle = '#0D0D0F';
  ctx.fillRect(0, h - barH, w, barH);
  ctx.fillStyle = '#F5D000';
  ctx.fillRect(0, h - barH, w, 6);

  ctx.font = '700 28px "Space Mono", monospace';
  ctx.fillStyle = '#F5D000';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(handleText, w / 2, h - barH / 2 - 12);

  ctx.font = '500 21px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText('TU BIBLIOTECA VIRTUAL 3D · NEXO EDITORIAL', w / 2, h - barH / 2 + 24);
  ctx.restore();
}

/**
 * Generates a crisp 1080x1920 (9:16) Bookstagram Story card for a single book review.
 */
export async function generateReviewStoryCard(params: {
  book: Book;
  username?: string;
  theme: StoryCardTheme;
}): Promise<string> {
  const { book, username, theme } = params;
  const W = 1080;
  const H = 1920;
  const palette = STORY_THEMES[theme];

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // Background & Nexo diagonal stripes
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, W, H);
  drawDiagonalStripes(ctx, W, H, palette.stripe);

  const badge = username ? `RESEÑA DE @${username.toUpperCase()}` : 'MI RESEÑA EN BIBLIONEXO';
  drawHeaderBranding(ctx, W, badge, palette);

  // Book Cover Frame
  const coverW = 430;
  const coverH = 645;
  const coverX = (W - coverW) / 2;
  const coverY = 278;

  // Hard neo-editorial shadow
  drawRoundedRect(ctx, coverX + 18, coverY + 18, coverW, coverH, 16);
  ctx.fillStyle = palette.shadow;
  ctx.fill();

  const coverImg = await loadImageSafe(resolveNexoCoverUrl(book.coverDataUrl));
  ctx.save();
  drawRoundedRect(ctx, coverX, coverY, coverW, coverH, 16);
  ctx.clip();
  if (coverImg) {
    ctx.drawImage(coverImg, coverX, coverY, coverW, coverH);
  } else {
    ctx.fillStyle = book.spineColor || '#901D78';
    ctx.fillRect(coverX, coverY, coverW, coverH);
  }
  ctx.restore();

  drawRoundedRect(ctx, coverX, coverY, coverW, coverH, 16);
  ctx.strokeStyle = '#0D0D0F';
  ctx.lineWidth = 8;
  ctx.stroke();

  // Title & Author
  ctx.textAlign = 'center';
  ctx.fillStyle = palette.text;
  ctx.font = '700 50px "Space Grotesk", system-ui, sans-serif';
  const titleLines = wrapText(ctx, book.title, 900, 2);
  let cursorY = 995;
  for (const line of titleLines) {
    ctx.fillText(line, W / 2, cursorY);
    cursorY += 58;
  }

  ctx.fillStyle = palette.muted;
  ctx.font = '600 30px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(book.author, W / 2, cursorY + 8);
  cursorY += 68;

  // Stars row
  const stars = book.rating > 0 ? book.rating : 5;
  ctx.font = '700 52px system-ui, sans-serif';
  const starStr = '★'.repeat(stars) + '☆'.repeat(5 - stars);
  ctx.fillStyle = '#F5D000';
  ctx.strokeStyle = '#0D0D0F';
  ctx.lineWidth = 4;
  ctx.strokeText(starStr, W / 2, cursorY);
  ctx.fillText(starStr, W / 2, cursorY);
  cursorY += 58;

  // Quote / Review Neo-Editorial Card
  const cardX = 92;
  const cardW = W - 184;
  const cardH = Math.min(470, H - 165 - cursorY);

  drawRoundedRect(ctx, cardX + 14, cursorY + 14, cardW, cardH, 20);
  ctx.fillStyle = palette.shadow;
  ctx.fill();

  drawRoundedRect(ctx, cardX, cursorY, cardW, cardH, 20);
  ctx.fillStyle = palette.cardBg;
  ctx.fill();
  ctx.strokeStyle = '#0D0D0F';
  ctx.lineWidth = 6;
  ctx.stroke();

  const quoteBody =
    book.review?.trim() ||
    book.synopsis?.trim() ||
    'Descubrí este libro en mi biblioteca virtual 3D en BiblioNexo.';
  const formattedQuote = book.review?.trim() ? `“${quoteBody}”` : quoteBody;

  ctx.fillStyle = palette.cardText;
  ctx.font = '500 32px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  const quoteLines = wrapText(ctx, formattedQuote, cardW - 96, 7);
  const lineH = 46;
  const totalTextH = quoteLines.length * lineH;
  let qy = cursorY + (cardH - totalTextH) / 2 + 28;
  for (const line of quoteLines) {
    ctx.fillText(line, W / 2, qy);
    qy += lineH;
  }

  const footerHandle = username
    ? `biblio.nexoliterario.com/#/@${username}`
    : 'biblio.nexoliterario.com';
  drawFooter(ctx, W, H, footerHandle);

  return canvas.toDataURL('image/png');
}

/**
 * Captures the live 3D Bookshelf WebGL canvas and frames it into a 1080x1920
 * Instagram Story "Shelfie" card.
 */
export async function generateShelfieStoryCard(params: {
  username?: string;
  bookCount: number;
  readCount: number;
  theme: StoryCardTheme;
}): Promise<string> {
  const { username, bookCount, readCount, theme } = params;
  const W = 1080;
  const H = 1920;
  const palette = STORY_THEMES[theme];

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, W, H);
  drawDiagonalStripes(ctx, W, H, palette.stripe);

  const badge = username
    ? `ESTANTERÍA 3D DE @${username.toUpperCase()}`
    : 'MI ESTANTERÍA VIRTUAL 3D';
  drawHeaderBranding(ctx, W, badge, palette);

  // Capture live Three.js WebGL canvas
  const webglCanvas = document.querySelector('canvas');
  const frameX = 76;
  const frameY = 278;
  const frameW = W - 152;
  const frameH = 1230;

  drawRoundedRect(ctx, frameX + 16, frameY + 16, frameW, frameH, 24);
  ctx.fillStyle = palette.shadow;
  ctx.fill();

  ctx.save();
  drawRoundedRect(ctx, frameX, frameY, frameW, frameH, 24);
  ctx.clip();
  ctx.fillStyle = '#1d1613';
  ctx.fillRect(frameX, frameY, frameW, frameH);

  if (webglCanvas) {
    // Center-crop / cover fit the live 3D canvas cleanly inside the 9:16 frame
    const srcRatio = webglCanvas.width / webglCanvas.height;
    const dstRatio = frameW / frameH;
    let dw = frameW;
    let dh = frameH;
    let dx = frameX;
    let dy = frameY;
    if (srcRatio > dstRatio) {
      dh = frameH;
      dw = frameH * srcRatio;
      dx = frameX - (dw - frameW) / 2;
    } else {
      dw = frameW;
      dh = frameW / srcRatio;
      dy = frameY - (dh - frameH) / 2;
    }
    ctx.drawImage(webglCanvas, dx, dy, dw, dh);
  }
  ctx.restore();

  drawRoundedRect(ctx, frameX, frameY, frameW, frameH, 24);
  ctx.strokeStyle = '#0D0D0F';
  ctx.lineWidth = 8;
  ctx.stroke();

  // Stats pill below shelfie
  const statsY = 1578;
  const statsText = `${bookCount} LIBROS EN ESTANTE  ·  ${readCount} LEÍDOS`;
  ctx.font = '700 28px "Space Mono", monospace';
  const sw = ctx.measureText(statsText).width + 80;
  const sx = (W - sw) / 2;
  drawRoundedRect(ctx, sx + 8, statsY + 8, sw, 72, 12);
  ctx.fillStyle = '#0D0D0F';
  ctx.fill();
  drawRoundedRect(ctx, sx, statsY, sw, 72, 12);
  ctx.fillStyle = '#F5D000';
  ctx.fill();
  ctx.strokeStyle = '#0D0D0F';
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.fillStyle = '#0D0D0F';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(statsText, W / 2, statsY + 37);

  const footerHandle = username
    ? `biblio.nexoliterario.com/#/@${username}`
    : 'biblio.nexoliterario.com';
  drawFooter(ctx, W, H, footerHandle);

  return canvas.toDataURL('image/png');
}

export async function shareOrDownloadStoryCard(params: {
  dataUrl: string;
  filename: string;
  title: string;
  text: string;
  url: string;
}): Promise<'shared' | 'downloaded'> {
  const { dataUrl, filename, title, text, url } = params;
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  const file = new File([blob], filename, { type: 'image/png' });

  // Copy link automatically so user can paste it as an Instagram Story Link Sticker
  if (navigator.clipboard) {
    navigator.clipboard.writeText(url).catch(() => {});
  }

  if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title, text, url });
      return 'shared';
    } catch {
      // User cancelled or unsupported — fall through to download
    }
  }

  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  return 'downloaded';
}
