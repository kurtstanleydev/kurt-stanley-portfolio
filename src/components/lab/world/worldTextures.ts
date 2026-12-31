import * as THREE from 'three';

/**
 * Procedural CanvasTextures for the Nocturnal Obsidian Proving Ground:
 * architectural grid asphalt, directional road signage, boost chevron pads,
 * project monolith plaques, and knockable 3D letter block faces.
 */
export function createAsphaltGridTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0d0e13';
    ctx.fillRect(0, 0, size, size);

    // Subtle micro-concrete grain
    for (let i = 0; i < 2400; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const lum = 14 + Math.floor(Math.random() * 14);
      ctx.fillStyle = `rgb(${lum},${lum + 1},${lum + 4})`;
      ctx.fillRect(x, y, 2, 2);
    }

    // Secondary architectural sub-grid
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.032)';
    ctx.lineWidth = 1;
    const step = size / 4;
    for (let i = 1; i < 4; i++) {
      const p = i * step + 0.5;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, size);
      ctx.moveTo(0, p);
      ctx.lineTo(size, p);
      ctx.stroke();
    }

    // Primary tile border hairline + corner ticks
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.075)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(0.75, 0.75, size - 1.5, size - 1.5);

    ctx.fillStyle = 'rgba(255, 77, 28, 0.34)';
    ctx.fillRect(0, 0, 10, 2);
    ctx.fillRect(0, 0, 2, 10);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(22, 22);
  tex.anisotropy = 4;
  return tex;
}

export function createLetterBlockTexture(char: string, accent = false): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = accent ? '#FF4D1C' : '#171920';
    ctx.fillRect(0, 0, size, size);

    // Subtle chamfer frame
    ctx.strokeStyle = accent ? 'rgba(255, 255, 255, 0.32)' : 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, size - 20, size - 20);

    ctx.fillStyle = accent ? '#070709' : '#F4F2ED';
    ctx.font = '700 148px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(char, size / 2, size / 2 + 8);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGroundLabelTexture(
  kicker: string,
  title: string,
  accentHex = '#FF4D1C'
): THREE.CanvasTexture {
  const w = 768;
  const h = 192;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = accentHex;
    ctx.fillRect(24, 34, 42, 4);

    ctx.fillStyle = 'rgba(244, 242, 237, 0.58)';
    ctx.font = '600 22px ui-monospace, SFMono-Regular, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(kicker.toUpperCase(), 78, 43, w - 102);

    ctx.fillStyle = '#F4F2ED';
    ctx.font = '700 50px Inter, system-ui, sans-serif';
    ctx.fillText(title.toUpperCase(), 24, 118, w - 48);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(24, 152);
    ctx.lineTo(w - 24, 152);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createBoostChevronTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#111218';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(255, 77, 28, 0.35)';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, w - 16, h - 16);

    ctx.strokeStyle = '#FF4D1C';
    ctx.lineWidth = 18;
    ctx.lineCap = 'square';
    for (let i = 0; i < 3; i++) {
      const y = 135 + i * 130;
      ctx.beginPath();
      ctx.moveTo(46, y + 48);
      ctx.lineTo(w / 2, y - 34);
      ctx.lineTo(w - 46, y + 48);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createProjectFallbackTexture(
  indexLabel: string,
  title: string,
  category: string
): THREE.CanvasTexture {
  const w = 512;
  const h = 320;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#121319';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#FF4D1C';
    ctx.font = '600 24px ui-monospace, monospace';
    ctx.fillText(`${indexLabel} // ${category.toUpperCase()}`, 32, 62);
    ctx.fillStyle = '#F4F2ED';
    ctx.font = '700 44px Inter, system-ui, sans-serif';
    ctx.fillText(title.slice(0, 20), 32, 168);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPlaqueHeaderTexture(
  indexLabel: string,
  title: string,
  year: string
): THREE.CanvasTexture {
  const w = 512;
  const h = 96;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0e1015';
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#FF4D1C';
    ctx.font = '700 24px ui-monospace, monospace';
    ctx.fillText(indexLabel, 22, 56);

    ctx.fillStyle = '#F4F2ED';
    ctx.font = '700 28px Inter, system-ui, sans-serif';
    ctx.fillText(title.slice(0, 22), 78, 56);

    ctx.fillStyle = 'rgba(244, 242, 237, 0.55)';
    ctx.font = '500 20px ui-monospace, monospace';
    ctx.textAlign = 'right';
    ctx.fillText(year, w - 22, 56);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
