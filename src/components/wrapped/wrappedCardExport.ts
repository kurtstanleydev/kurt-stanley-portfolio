import type { Wrapped2026Stats } from './wrappedStats';
import type { ShareCardPalette } from './wrappedThemes';

function roundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/**
 * Renders a 1080x1350 (4:5) Apple Bento Keepsake poster PNG directly via HTML5
 * Canvas matching the live Bento card (consistency ring, 12-month bars, streak,
 * shipped count, archetype, and 52-week contribution fingerprint).
 */
export async function exportWrappedCardPng(
  stats: Wrapped2026Stats,
  palette: ShareCardPalette,
  profileName: string,
  handle: string
): Promise<boolean> {
  if (typeof document === 'undefined') return false;
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with fallback system fonts.
    }
  }

  const width = 1080;
  const height = 1350;
  const pad = 64;
  const gap = 22;
  const innerW = width - pad * 2;
  const isLight = palette.id === 'ivory';
  const tileBg = isLight ? 'rgba(11, 11, 13, 0.055)' : 'rgba(255, 255, 255, 0.075)';
  const tileStroke = isLight ? 'rgba(11, 11, 13, 0.11)' : 'rgba(255, 255, 255, 0.13)';

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;

  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, width, height);

  // Header folio
  ctx.fillStyle = palette.muted;
  ctx.font = '500 20px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(profileName.toUpperCase(), pad + 6, 98);
  ctx.textAlign = 'right';
  ctx.fillStyle = palette.accent;
  ctx.fillText('2026 WRAPPED', width - pad - 6, 98);
  ctx.textAlign = 'left';

  const drawTile = (x: number, y: number, w: number, h: number) => {
    roundedRectPath(ctx, x, y, w, h, 26);
    ctx.fillStyle = tileBg;
    ctx.fill();
    ctx.strokeStyle = tileStroke;
    ctx.lineWidth = 2;
    ctx.stroke();
  };

  // Row 1 (Full Width): Contributions + Consistency Ring
  const r1Y = 134;
  const r1H = 264;
  drawTile(pad, r1Y, innerW, r1H);

  ctx.fillStyle = palette.muted;
  ctx.font = '500 18px "JetBrains Mono", monospace';
  ctx.fillText('2026 CONTRIBUTIONS', pad + 38, r1Y + 56);

  ctx.fillStyle = palette.ink;
  ctx.font = '600 96px "Inter", system-ui, sans-serif';
  ctx.fillText(stats.totalContributions.toLocaleString(), pad + 38, r1Y + 168);

  ctx.fillStyle = palette.muted;
  ctx.font = '400 21px "JetBrains Mono", monospace';
  ctx.fillText(
    `${stats.activeDays} / ${stats.totalDays} active days  ·  ${stats.weeklyAvg} avg / week`,
    pad + 38,
    r1Y + 218
  );

  // Consistency Ring
  const ringCx = width - pad - 122;
  const ringCy = r1Y + r1H / 2;
  const ringR = 68;
  ctx.beginPath();
  ctx.arc(ringCx, ringCy, ringR, 0, Math.PI * 2);
  ctx.strokeStyle = tileStroke;
  ctx.lineWidth = 12;
  ctx.stroke();

  const pctFrac = Math.min(1, Math.max(0, stats.consistencyPct / 100));
  ctx.beginPath();
  ctx.arc(ringCx, ringCy, ringR, -Math.PI / 2, -Math.PI / 2 + pctFrac * Math.PI * 2);
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 12;
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.fillStyle = palette.ink;
  ctx.font = '600 32px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${stats.consistencyPct}%`, ringCx, ringCy);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  // Row 2: Best Streak + Peak Month & 12-Bar Silhouette
  const halfW = (innerW - gap) / 2;
  const r2Y = r1Y + r1H + gap;
  const r2H = 260;
  drawTile(pad, r2Y, halfW, r2H);
  drawTile(pad + halfW + gap, r2Y, halfW, r2H);

  ctx.fillStyle = palette.muted;
  ctx.font = '500 18px "JetBrains Mono", monospace';
  ctx.fillText('BEST STREAK', pad + 34, r2Y + 52);

  ctx.fillStyle = palette.accent;
  ctx.font = '600 84px "Inter", system-ui, sans-serif';
  ctx.fillText(`${stats.longestStreak}`, pad + 34, r2Y + 158);
  const streakNumW = ctx.measureText(`${stats.longestStreak}`).width;
  ctx.fillStyle = palette.muted;
  ctx.font = '400 28px "JetBrains Mono", monospace';
  ctx.fillText('days', pad + 48 + streakNumW, r2Y + 154);

  ctx.fillStyle = palette.muted;
  ctx.font = '400 20px "JetBrains Mono", monospace';
  ctx.fillText(stats.longestStreakRange, pad + 34, r2Y + 216);

  // Peak cell (right)
  const r2Rx = pad + halfW + gap;
  ctx.fillStyle = palette.muted;
  ctx.font = '500 18px "JetBrains Mono", monospace';
  ctx.fillText('PEAK', r2Rx + 34, r2Y + 52);
  ctx.textAlign = 'right';
  ctx.fillStyle = palette.accent;
  ctx.fillText(`${stats.peakCount} · ${stats.peakDateLabel}`, r2Rx + halfW - 34, r2Y + 52);
  ctx.textAlign = 'left';

  const maxMonth = Math.max(...stats.monthly.map((m) => m.count), 1);
  const barsX = r2Rx + 34;
  const barsW = halfW - 68;
  const barGap = 8;
  const barW = (barsW - barGap * 11) / 12;
  const barBaseY = r2Y + 178;
  stats.monthly.forEach((m, idx) => {
    const bh = Math.max(14, Math.round((m.count / maxMonth) * 96));
    const bx = barsX + idx * (barW + barGap);
    ctx.fillStyle = m.index === stats.peakMonth.index ? palette.accent : tileStroke;
    roundedRectPath(ctx, bx, barBaseY - bh, barW, bh, 4);
    ctx.fill();
  });

  ctx.fillStyle = palette.muted;
  ctx.font = '400 20px "JetBrains Mono", monospace';
  ctx.fillText(`Top month: ${stats.peakMonth.fullLabel}`, r2Rx + 34, r2Y + 216);

  // Row 3: Shipped + Archetype
  const r3Y = r2Y + r2H + gap;
  const r3H = 228;
  drawTile(pad, r3Y, halfW, r3H);
  drawTile(r2Rx, r3Y, halfW, r3H);

  ctx.fillStyle = palette.muted;
  ctx.font = '500 18px "JetBrains Mono", monospace';
  ctx.fillText('SHIPPED', pad + 34, r3Y + 52);
  ctx.fillStyle = palette.ink;
  ctx.font = '600 72px "Inter", system-ui, sans-serif';
  ctx.fillText(`0${stats.projects2026.length}`, pad + 34, r3Y + 144);
  const shipW = ctx.measureText(`0${stats.projects2026.length}`).width;
  ctx.fillStyle = palette.muted;
  ctx.font = '400 24px "JetBrains Mono", monospace';
  ctx.fillText('systems', pad + 48 + shipW, r3Y + 140);
  ctx.font = '400 20px "JetBrains Mono", monospace';
  ctx.fillText(`${stats.uniqueTechCount} technologies shipped`, pad + 34, r3Y + 190);

  const archetypeLabel = stats.archetypeTitle
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .replace(/^The\s+/i, '');
  ctx.fillStyle = palette.muted;
  ctx.font = '500 18px "JetBrains Mono", monospace';
  ctx.fillText('ARCHETYPE', r2Rx + 34, r3Y + 52);
  ctx.fillStyle = palette.ink;
  ctx.font = '600 38px "Inter", system-ui, sans-serif';
  ctx.fillText(archetypeLabel, r2Rx + 34, r3Y + 132);
  ctx.fillStyle = palette.muted;
  ctx.font = '400 19px "JetBrains Mono", monospace';
  ctx.fillText(
    stats.topStack.slice(0, 4).map((s) => s.name).join(' · '),
    r2Rx + 34,
    r3Y + 190
  );

  // Row 4 (Full Width): 52-Week Footprint
  const r4Y = r3Y + r3H + gap;
  const r4H = 294;
  drawTile(pad, r4Y, innerW, r4H);

  ctx.fillStyle = palette.muted;
  ctx.font = '500 18px "JetBrains Mono", monospace';
  ctx.fillText('52-WEEK CONTRIBUTION FOOTPRINT', pad + 34, r4Y + 50);

  const weeks = stats.weeks.slice(-52);
  const gridInnerW = innerW - 68;
  const colCount = Math.max(weeks.length, 52);
  const cellGap = 4;
  const cellSize = Math.floor((gridInnerW - cellGap * (colCount - 1)) / colCount);
  const totalGridW = colCount * cellSize + (colCount - 1) * cellGap;
  const offsetX = pad + 34 + Math.floor((gridInnerW - totalGridW) / 2);
  const gridY = r4Y + 78;

  for (let wIdx = 0; wIdx < weeks.length; wIdx += 1) {
    const week = weeks[wIdx];
    for (let dIdx = 0; dIdx < Math.min(week.length, 7); dIdx += 1) {
      const day = week[dIdx];
      ctx.fillStyle = palette.heatLevels[day.level] ?? palette.heatLevels[0];
      roundedRectPath(
        ctx,
        offsetX + wIdx * (cellSize + cellGap),
        gridY + dIdx * (cellSize + cellGap),
        cellSize,
        cellSize,
        3
      );
      ctx.fill();
    }
  }

  ctx.fillStyle = palette.muted;
  ctx.font = '400 19px "JetBrains Mono", monospace';
  ctx.fillText(`github.com/${handle}`, pad + 34, r4Y + r4H - 30);
  ctx.textAlign = 'right';
  ctx.fillText('kurt-stanley-portfolio.vercel.app/2026', width - pad - 34, r4Y + r4H - 30);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        resolve(false);
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `kurt-stanley-2026-bento-${palette.id}.png`;
      document.body.appendChild(link);
      link.click();
      window.setTimeout(() => {
        link.remove();
        URL.revokeObjectURL(url);
      }, 250);
      resolve(true);
    }, 'image/png');
  });
}
