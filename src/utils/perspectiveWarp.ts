export interface Point2D {
  x: number; // normalized 0..1
  y: number; // normalized 0..1
}

export interface BookPalette {
  spineColor: string;
  accentColor: string;
  textColor: string;
}

/**
 * Rotates a dataUrl image by 90, 180, or 270 degrees clockwise (useful when a user
 * photographs a tall book spine horizontally and wants it upright).
 */
export function rotateDataUrl90(dataUrl: string, clockwise = true): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalHeight;
      canvas.height = img.naturalWidth;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      if (clockwise) {
        ctx.translate(canvas.width, 0);
        ctx.rotate(Math.PI / 2);
      } else {
        ctx.translate(0, canvas.height);
        ctx.rotate(-Math.PI / 2);
      }
      ctx.drawImage(img, 0, 0);
      resolve(canvas.toDataURL('image/jpeg', 0.92));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

/**
 * Computes 4 normalized corners for a centered/shifted rectangular frame with optional tilt angle (degrees).
 * Ideal for SlowRead-style 1-thumb spine framing without dragging 4 tiny corners.
 */
export function buildFrameCorners(params: {
  centerX: number; // 0..1
  centerY: number; // 0..1
  width: number;   // 0..1
  height: number;  // 0..1
  angleDeg: number; // -20..+20
  aspectRatio: number; // imageWidth / imageHeight
}): [Point2D, Point2D, Point2D, Point2D] {
  const { centerX, centerY, width, height, angleDeg, aspectRatio } = params;
  const rad = (angleDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const hw = width / 2;
  const hh = height / 2;

  // Work in isotropic pixel-proportional space so rotation doesn't skew the rectangle
  const local: Array<[number, number]> = [
    [-hw * aspectRatio, -hh],
    [hw * aspectRatio, -hh],
    [hw * aspectRatio, hh],
    [-hw * aspectRatio, hh],
  ];

  const clamp = (v: number) => Math.max(0.005, Math.min(0.995, v));

  return local.map(([lx, ly]) => {
    const rx = (lx * cos - ly * sin) / aspectRatio;
    const ry = lx * sin + ly * cos;
    return {
      x: clamp(centerX + rx),
      y: clamp(centerY + ry),
    };
  }) as [Point2D, Point2D, Point2D, Point2D];
}

/**
 * Solves an 8x8 linear system Ax = b via Gaussian elimination with partial pivoting
 * to find the 3x3 homography matrix mapping dst -> src.
 */
function computeHomography(
  src: [number, number][],
  dst: [number, number][]
): number[] {
  const A: number[][] = [];
  const b: number[] = [];

  for (let i = 0; i < 4; i++) {
    const [x, y] = dst[i];
    const [u, v] = src[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]);
    b.push(u);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]);
    b.push(v);
  }

  const n = 8;
  for (let i = 0; i < n; i++) {
    // Partial pivot
    let maxRow = i;
    for (let k = i + 1; k < n; k++) {
      if (Math.abs(A[k][i]) > Math.abs(A[maxRow][i])) maxRow = k;
    }
    [A[i], A[maxRow]] = [A[maxRow], A[i]];
    [b[i], b[maxRow]] = [b[maxRow], b[i]];

    const pivot = A[i][i] || 1e-10;
    for (let j = i; j < n; j++) A[i][j] /= pivot;
    b[i] /= pivot;

    for (let k = 0; k < n; k++) {
      if (k !== i) {
        const factor = A[k][i];
        for (let j = i; j < n; j++) A[k][j] -= factor * A[i][j];
        b[k] -= factor * b[i];
      }
    }
  }

  return [...b, 1];
}

/**
 * Rectifies a skewed book cover photo using 4 corner points (TL, TR, BR, BL in 0..1 coords)
 * into a flat 512x768 book cover texture and extracts its dominant color palette.
 */
export function warpBookCover(
  image: HTMLImageElement,
  corners: [Point2D, Point2D, Point2D, Point2D],
  outWidth = 512,
  outHeight = 768
): { dataUrl: string; palette: BookPalette } {
  // Draw source image to an offscreen canvas (capped for speed)
  const maxSrcDim = 1400;
  const scale = Math.min(1, maxSrcDim / Math.max(image.naturalWidth, image.naturalHeight));
  const srcW = Math.max(1, Math.round(image.naturalWidth * scale));
  const srcH = Math.max(1, Math.round(image.naturalHeight * scale));

  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = srcW;
  srcCanvas.height = srcH;
  const srcCtx = srcCanvas.getContext('2d');
  if (!srcCtx) {
    return {
      dataUrl: '',
      palette: { spineColor: '#2c221e', accentColor: '#d9a86c', textColor: '#f5efe6' },
    };
  }
  srcCtx.drawImage(image, 0, 0, srcW, srcH);
  const srcData = srcCtx.getImageData(0, 0, srcW, srcH).data;

  const srcPts: [number, number][] = corners.map((p) => [p.x * srcW, p.y * srcH]);
  const dstPts: [number, number][] = [
    [0, 0],
    [outWidth - 1, 0],
    [outWidth - 1, outHeight - 1],
    [0, outHeight - 1],
  ];

  const H = computeHomography(srcPts, dstPts);

  const outCanvas = document.createElement('canvas');
  outCanvas.width = outWidth;
  outCanvas.height = outHeight;
  const outCtx = outCanvas.getContext('2d')!;
  const outImg = outCtx.createImageData(outWidth, outHeight);
  const outData = outImg.data;

  for (let y = 0; y < outHeight; y++) {
    for (let x = 0; x < outWidth; x++) {
      const denom = H[6] * x + H[7] * y + H[8];
      const u = (H[0] * x + H[1] * y + H[2]) / denom;
      const v = (H[3] * x + H[4] * y + H[5]) / denom;

      const x0 = Math.floor(u);
      const y0 = Math.floor(v);
      const outIdx = (y * outWidth + x) * 4;

      if (x0 >= 0 && x0 < srcW - 1 && y0 >= 0 && y0 < srcH - 1) {
        const dx = u - x0;
        const dy = v - y0;
        const w00 = (1 - dx) * (1 - dy);
        const w10 = dx * (1 - dy);
        const w01 = (1 - dx) * dy;
        const w11 = dx * dy;

        const i00 = (y0 * srcW + x0) * 4;
        const i10 = i00 + 4;
        const i01 = i00 + srcW * 4;
        const i11 = i01 + 4;

        outData[outIdx] =
          srcData[i00] * w00 + srcData[i10] * w10 + srcData[i01] * w01 + srcData[i11] * w11;
        outData[outIdx + 1] =
          srcData[i00 + 1] * w00 +
          srcData[i10 + 1] * w10 +
          srcData[i01 + 1] * w01 +
          srcData[i11 + 1] * w11;
        outData[outIdx + 2] =
          srcData[i00 + 2] * w00 +
          srcData[i10 + 2] * w10 +
          srcData[i01 + 2] * w01 +
          srcData[i11 + 2] * w11;
        outData[outIdx + 3] = 255;
      } else {
        outData[outIdx] = 24;
        outData[outIdx + 1] = 20;
        outData[outIdx + 2] = 18;
        outData[outIdx + 3] = 255;
      }
    }
  }

  outCtx.putImageData(outImg, 0, 0);
  const palette = extractPaletteFromImageData(outImg);
  const dataUrl = outCanvas.toDataURL('image/webp', 0.88);
  return { dataUrl, palette };
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

export function extractPaletteFromImageData(imgData: ImageData): BookPalette {
  const { width, height, data } = imgData;

  // Sample the left edge (where the spine naturally connects to the front cover)
  let rSum = 0;
  let gSum = 0;
  let bSum = 0;
  let count = 0;
  const stripWidth = Math.max(12, Math.floor(width * 0.08));

  for (let y = Math.floor(height * 0.1); y < Math.floor(height * 0.9); y += 4) {
    for (let x = 2; x < stripWidth; x += 2) {
      const idx = (y * width + x) * 4;
      rSum += data[idx];
      gSum += data[idx + 1];
      bSum += data[idx + 2];
      count++;
    }
  }

  const r = count ? rSum / count : 45;
  const g = count ? gSum / count : 35;
  const b = count ? bSum / count : 30;
  const spineColor = rgbToHex(r, g, b);

  // Perceived luminance for high-contrast spine text
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  const textColor = luminance > 0.56 ? '#1c1512' : '#f7f1e7';

  // Find a vibrant accent color from the cover interior
  let bestSat = -1;
  let accentR = 217;
  let accentG = 168;
  let accentB = 108;

  for (let y = Math.floor(height * 0.15); y < Math.floor(height * 0.85); y += 16) {
    for (let x = Math.floor(width * 0.15); x < Math.floor(width * 0.85); x += 16) {
      const idx = (y * width + x) * 4;
      const pr = data[idx];
      const pg = data[idx + 1];
      const pb = data[idx + 2];
      const max = Math.max(pr, pg, pb);
      const min = Math.min(pr, pg, pb);
      const sat = max === 0 ? 0 : (max - min) / max;
      const lum = (pr + pg + pb) / (3 * 255);
      if (sat > bestSat && lum > 0.25 && lum < 0.85) {
        bestSat = sat;
        accentR = pr;
        accentG = pg;
        accentB = pb;
      }
    }
  }

  const accentColor = bestSat > 0.2 ? rgbToHex(accentR, accentG, accentB) : '#d9a86c';

  return { spineColor, accentColor, textColor };
}
