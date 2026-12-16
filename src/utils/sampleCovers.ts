export interface CoverDesignSpec {
  title: string;
  author: string;
  subtitle?: string;
  bgTop: string;
  bgBottom: string;
  accent: string;
  textColor: string;
  motif: 'labyrinth' | 'deer' | 'moon' | 'snow' | 'hopscotch' | 'desert';
}

export function generateEditorialCover(spec: CoverDesignSpec): string {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 768;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Rich vertical gradient background
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, spec.bgTop);
  grad.addColorStop(1, spec.bgBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle paper grain
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let i = 0; i < 1600; i++) {
    const x = (i * 73) % canvas.width;
    const y = (i * 137) % canvas.height;
    ctx.fillRect(x, y, 2, 2);
  }

  // Decorative editorial border
  ctx.strokeStyle = spec.accent;
  ctx.globalAlpha = 0.65;
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 28, canvas.width - 56, canvas.height - 56);
  ctx.lineWidth = 1;
  ctx.strokeRect(38, 38, canvas.width - 76, canvas.height - 76);
  ctx.globalAlpha = 1;

  // Central geometric/symbolic illustration
  ctx.save();
  ctx.translate(canvas.width / 2, 430);
  ctx.strokeStyle = spec.accent;
  ctx.fillStyle = spec.accent;

  if (spec.motif === 'labyrinth') {
    for (let r = 115; r >= 25; r -= 22) {
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0.25 * (r % 5), Math.PI * 1.82 + 0.2 * (r % 3));
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
  } else if (spec.motif === 'deer') {
    // Mystical forest sun & antlers silhouette
    ctx.globalAlpha = 0.22;
    ctx.beginPath();
    ctx.arc(0, -10, 105, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.9;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 75);
    ctx.lineTo(0, -25);
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-55, -35, -75, -90);
    ctx.moveTo(-35, -26);
    ctx.lineTo(-22, -72);
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(55, -35, 75, -90);
    ctx.moveTo(35, -26);
    ctx.lineTo(22, -72);
    ctx.stroke();
  } else if (spec.motif === 'moon') {
    // Eclipse & stars
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.arc(0, 0, 88, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = spec.bgBottom;
    ctx.beginPath();
    ctx.arc(28, -14, 78, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = spec.accent;
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const dist = 105 + (i % 3) * 18;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * dist, Math.sin(a) * dist, i % 2 ? 2.5 : 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (spec.motif === 'snow') {
    // Glowing snowflakes
    for (let i = 0; i < 36; i++) {
      const x = Math.sin(i * 12.9898) * 140;
      const y = Math.cos(i * 78.233) * 115;
      ctx.globalAlpha = 0.25 + (i % 5) * 0.15;
      ctx.beginPath();
      ctx.arc(x, y, 2 + (i % 4) * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 0.9;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(-75, -55, 150, 110);
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.stroke();
  } else if (spec.motif === 'hopscotch') {
    ctx.lineWidth = 2.5;
    const boxes = [
      [-26, -110, 52, 42],
      [-52, -68, 52, 42],
      [0, -68, 52, 42],
      [-26, -26, 52, 42],
      [-52, 16, 52, 42],
      [0, 16, 52, 42],
      [-26, 58, 52, 42],
    ];
    for (const [x, y, w, h] of boxes) {
      ctx.strokeRect(x, y, w, h);
    }
  } else {
    // Desert horizon & sun
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(0, -25, 58, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-140, 42);
    ctx.quadraticCurveTo(-50, 10, 20, 46);
    ctx.quadraticCurveTo(80, 68, 140, 34);
    ctx.stroke();
  }
  ctx.restore();

  // Author at top
  ctx.fillStyle = spec.accent;
  ctx.font = '600 22px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(spec.author.toUpperCase(), canvas.width / 2, 102);

  // Divider
  ctx.fillStyle = spec.accent;
  ctx.globalAlpha = 0.6;
  ctx.fillRect(canvas.width / 2 - 42, 122, 84, 2);
  ctx.globalAlpha = 1;

  // Title wrapped nicely
  ctx.fillStyle = spec.textColor;
  ctx.font = '700 50px "Cormorant Garamond", Georgia, serif';
  const words = spec.title.split(' ');
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > 390 && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);

  const startY = 186;
  lines.forEach((line, idx) => {
    ctx.fillText(line, canvas.width / 2, startY + idx * 54);
  });

  // Publisher mark at bottom
  ctx.fillStyle = spec.accent;
  ctx.globalAlpha = 0.85;
  ctx.font = '500 16px Inter, sans-serif';
  ctx.fillText(spec.subtitle || 'EDICIÓN LITERARIA', canvas.width / 2, canvas.height - 64);
  ctx.globalAlpha = 1;

  return canvas.toDataURL('image/webp', 0.9);
}
