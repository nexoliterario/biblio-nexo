import * as THREE from 'three';
import { WALLPAPERS, type Book, type WallpaperId } from '../types/book';

export function createSpineTexture(book: Book): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 180;
  canvas.height = 768;
  const ctx = canvas.getContext('2d')!;

  // Base spine color with subtle rounded hinge shading
  const grad = ctx.createLinearGradient(0, 0, canvas.width, 0);
  grad.addColorStop(0, 'rgba(0,0,0,0.34)');
  grad.addColorStop(0.14, 'rgba(255,255,255,0.06)');
  grad.addColorStop(0.5, 'rgba(255,255,255,0.02)');
  grad.addColorStop(0.86, 'rgba(0,0,0,0.08)');
  grad.addColorStop(1, 'rgba(0,0,0,0.34)');

  ctx.fillStyle = book.spineColor || '#2d231e';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Decorative accent foil bands near top and bottom
  ctx.fillStyle = book.accentColor || '#d9a86c';
  ctx.globalAlpha = 0.78;
  ctx.fillRect(14, 34, canvas.width - 28, 4);
  ctx.fillRect(14, 46, canvas.width - 28, 1.5);
  ctx.fillRect(14, canvas.height - 52, canvas.width - 28, 1.5);
  ctx.fillRect(14, canvas.height - 40, canvas.width - 28, 4);
  ctx.globalAlpha = 1;

  // Vertical title (rotated 90deg clockwise so it reads top-to-bottom)
  ctx.save();
  ctx.translate(canvas.width / 2, canvas.height * 0.44);
  ctx.rotate(Math.PI / 2);
  ctx.fillStyle = book.textColor || '#f5efe6';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const title = book.title || 'Sin título';
  let fontSize = 36;
  ctx.font = `700 ${fontSize}px "Cormorant Garamond", Georgia, serif`;
  while (ctx.measureText(title).width > 420 && fontSize > 18) {
    fontSize -= 2;
    ctx.font = `700 ${fontSize}px "Cormorant Garamond", Georgia, serif`;
  }
  ctx.fillText(title, 0, 0);
  ctx.restore();

  // Author near bottom (rotated 90deg)
  ctx.save();
  ctx.translate(canvas.width / 2, canvas.height * 0.82);
  ctx.rotate(Math.PI / 2);
  ctx.fillStyle = book.accentColor || '#d9a86c';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '600 18px Inter, sans-serif';
  const shortAuthor =
    book.author.length > 22 ? `${book.author.slice(0, 20)}…` : book.author;
  ctx.fillText(shortAuthor.toUpperCase(), 0, 0);
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function createBackCoverTexture(book: Book): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 768;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = book.spineColor || '#2b211c';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle vignette
  const rad = ctx.createRadialGradient(256, 384, 80, 256, 384, 480);
  rad.addColorStop(0, 'rgba(255,255,255,0.04)');
  rad.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Thin frame
  ctx.strokeStyle = book.accentColor || '#d9a86c';
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 2;
  ctx.strokeRect(32, 32, canvas.width - 64, canvas.height - 64);
  ctx.globalAlpha = 1;

  // Header
  ctx.fillStyle = book.accentColor || '#d9a86c';
  ctx.font = '600 16px Inter, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SINOPSIS', 56, 94);
  ctx.fillRect(56, 106, 54, 2);

  // Wrapped synopsis text
  ctx.fillStyle = book.textColor || '#f5efe6';
  ctx.globalAlpha = 0.88;
  ctx.font = '400 22px "Cormorant Garamond", Georgia, serif';
  const text = book.synopsis || 'Sinopsis pendiente de completar.';
  const words = text.split(/\s+/);
  let line = '';
  let y = 152;
  const maxWidth = 400;
  const maxY = 580;

  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, 56, y);
      line = word;
      y += 30;
      if (y > maxY) {
        line += '…';
        break;
      }
    } else {
      line = test;
    }
  }
  if (line && y <= maxY + 30) {
    ctx.fillText(line, 56, y);
  }
  ctx.globalAlpha = 1;

  // Mini realistic ISBN barcode box at bottom right
  const bx = 326;
  const by = 636;
  ctx.fillStyle = '#f5f0e8';
  ctx.fillRect(bx, by, 130, 74);
  ctx.fillStyle = '#181412';
  for (let i = 0; i < 28; i++) {
    const barW = i % 3 === 0 ? 3 : 1.5;
    ctx.fillRect(bx + 10 + i * 4, by + 10, barW, 42);
  }
  ctx.font = '500 10px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(book.isbn || 'NEXO-LIBRARY', bx + 65, by + 65);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function createPageEdgesTexture(sprayedEdgeColor?: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = sprayedEdgeColor || '#efe6d5';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Fine page sheet lines
  for (let x = 0; x < canvas.width; x += 3) {
    const alpha = (x % 6 === 0 ? 0.14 : 0.06);
    ctx.fillStyle = `rgba(60, 42, 24, ${alpha})`;
    ctx.fillRect(x, 0, 1, canvas.height);
  }

  // Subtle top/bottom aging
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, 'rgba(0,0,0,0.12)');
  grad.addColorStop(0.08, 'rgba(0,0,0,0)');
  grad.addColorStop(0.92, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(0,0,0,0.14)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createWoodTexture(primary: string, secondary: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = primary;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle organic wood grain streaks (works cleanly on white, light oak, dark walnut & matte black)
  for (let i = 0; i < 150; i++) {
    const y = (i / 150) * 512;
    ctx.strokeStyle = i % 2 === 0 ? secondary : 'rgba(255,255,255,0.05)';
    ctx.globalAlpha = 0.16 + (i % 5) * 0.04;
    ctx.lineWidth = 1 + (i % 3);
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= 512; x += 64) {
      const wave = Math.sin(x * 0.015 + i * 0.4) * 3.5;
      ctx.lineTo(x, y + wave);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 1);
  return texture;
}

export function createWallpaperTexture(wallpaperId: WallpaperId): THREE.CanvasTexture {
  const meta = WALLPAPERS[wallpaperId] || WALLPAPERS.plain;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = meta.baseColor;
  ctx.fillRect(0, 0, 512, 512);

  if (wallpaperId === 'plain') {
    // Ultra-subtle fine paper grain
    for (let i = 0; i < 1800; i++) {
      const x = (i * 197) % 512;
      const y = (i * 353) % 512;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(0,0,0,0.018)' : 'rgba(255,255,255,0.03)';
      ctx.fillRect(x, y, 2, 2);
    }
  } else if (wallpaperId === 'stripes') {
    // Minimalist thin vertical tone-on-tone stripes
    for (let x = 0; x < 512; x += 32) {
      ctx.fillStyle = meta.accentColor;
      ctx.globalAlpha = 0.52;
      ctx.fillRect(x, 0, 6, 512);
      ctx.globalAlpha = 0.22;
      ctx.fillRect(x + 12, 0, 2, 512);
    }
    ctx.globalAlpha = 1;
  } else if (wallpaperId === 'chevron') {
    // Delicate geometric minimalist chevron / herringbone lines
    ctx.strokeStyle = meta.accentColor;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.65;
    const step = 32;
    for (let y = -step; y < 512 + step; y += step) {
      ctx.beginPath();
      for (let x = 0; x <= 512; x += step) {
        const py = y + ((x / step) % 2 === 0 ? 0 : step * 0.45);
        if (x === 0) ctx.moveTo(x, py);
        else ctx.lineTo(x, py);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else if (wallpaperId === 'plaster') {
    // Soft venetian plaster / subtle marble clouds (inspired by architectural stone walls)
    for (let i = 0; i < 48; i++) {
      const cx = (i * 137) % 512;
      const cy = (i * 211) % 512;
      const r = 60 + (i % 5) * 32;
      const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
      grad.addColorStop(0, i % 2 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(140,136,128,0.11)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 512);
    }
    // Delicate marble veins
    ctx.strokeStyle = 'rgba(130,126,118,0.14)';
    ctx.lineWidth = 1.5;
    for (let v = 0; v < 5; v++) {
      ctx.beginPath();
      let vx = 0;
      let vy = 60 + v * 95;
      ctx.moveTo(vx, vy);
      while (vx < 512) {
        vx += 36;
        vy += Math.sin(vx * 0.025 + v * 1.7) * 14;
        ctx.lineTo(vx, vy);
      }
      ctx.stroke();
    }
  } else if (wallpaperId === 'sage-dots') {
    // Minimalist sage linen with delicate architectural pin-dots
    ctx.fillStyle = 'rgba(90, 105, 86, 0.22)';
    const gap = 36;
    for (let row = 0; row < 512 / gap; row++) {
      const offset = row % 2 === 0 ? 0 : gap / 2;
      for (let col = 0; col < 512 / gap + 1; col++) {
        ctx.beginPath();
        ctx.arc(col * gap + offset, row * gap + 14, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(9, 4.5);
  return texture;
}

export function createFloorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Warm natural light-oak architectural floor planks
  ctx.fillStyle = '#c8b49a';
  ctx.fillRect(0, 0, 512, 512);

  const plankH = 64;
  const tones = ['#cbb79d', '#c2ad91', '#d0bea5', '#bfa98d'];
  for (let row = 0; row < 8; row++) {
    const y = row * plankH;
    const offset = (row % 2) * 180;
    for (let p = -1; p < 3; p++) {
      const x = p * 256 + offset;
      ctx.fillStyle = tones[(row + Math.abs(p)) % tones.length];
      ctx.fillRect(x, y, 255, plankH - 1.5);

      // Subtle wood grain inside each plank
      ctx.strokeStyle = 'rgba(95, 70, 45, 0.08)';
      ctx.lineWidth = 1;
      for (let g = 6; g < plankH - 4; g += 8) {
        ctx.beginPath();
        ctx.moveTo(x, y + g);
        ctx.lineTo(x + 255, y + g + Math.sin(g + row) * 2);
        ctx.stroke();
      }

      // Plank joint shadow
      ctx.strokeStyle = 'rgba(70, 52, 34, 0.22)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x + 0.5, y + 0.5, 255, plankH - 1);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(8, 3.5);
  return texture;
}
