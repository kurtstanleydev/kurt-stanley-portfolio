import * as THREE from 'three';

/**
 * Procedural PBR CanvasTextures for the Nocturnal Obsidian Proving Ground:
 * dual albedo + wet-sheen roughness asphalt deck, architectural floor stencils,
 * bay indices, boost chevrons, soft contact shadow/glow decals, and plaques.
 */
export function createAsphaltPbrTextures(): {
  albedo: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const size = 512;

  // Albedo canvas: dark architectural basalt slabs with micro-aggregate + subtle lane joints
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d');
  if (aCtx) {
    aCtx.fillStyle = '#0e1016';
    aCtx.fillRect(0, 0, size, size);

    // Subtle concrete aggregate noise
    for (let i = 0; i < 3600; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const lum = 14 + Math.floor(Math.random() * 18);
      aCtx.fillStyle = `rgb(${lum},${lum + 1},${lum + 5})`;
      aCtx.fillRect(x, y, 2, 2);
    }

    // Fine quarter sub-grid
    aCtx.strokeStyle = 'rgba(255, 255, 255, 0.036)';
    aCtx.lineWidth = 1;
    const step = size / 4;
    for (let i = 1; i < 4; i++) {
      const p = i * step + 0.5;
      aCtx.beginPath();
      aCtx.moveTo(p, 0);
      aCtx.lineTo(p, size);
      aCtx.moveTo(0, p);
      aCtx.lineTo(size, p);
      aCtx.stroke();
    }

    // Primary slab seam + corner registration tick
    aCtx.strokeStyle = 'rgba(255, 255, 255, 0.088)';
    aCtx.lineWidth = 1.5;
    aCtx.strokeRect(0.75, 0.75, size - 1.5, size - 1.5);

    aCtx.fillStyle = 'rgba(255, 77, 28, 0.42)';
    aCtx.fillRect(0, 0, 12, 2);
    aCtx.fillRect(0, 0, 2, 12);
  }

  // Roughness canvas: refined micro-asphalt variation + subtle brushed concrete sheen (zero polka-dot blobs)
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d');
  if (rCtx) {
    rCtx.fillStyle = '#cfcfcf'; // ~0.81 satin architectural basalt baseline
    rCtx.fillRect(0, 0, size, size);

    // Subtle directional brushed concrete streaks
    for (let i = 0; i < 160; i++) {
      const y = Math.random() * size;
      const v = 186 + Math.floor(Math.random() * 36);
      rCtx.fillStyle = `rgba(${v},${v},${v},0.35)`;
      rCtx.fillRect(0, y, size, 2 + Math.random() * 4);
    }

    // Fine mineral aggregate micro-speckle
    for (let i = 0; i < 2400; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const v = 168 + Math.floor(Math.random() * 58);
      rCtx.fillStyle = `rgb(${v},${v},${v})`;
      rCtx.fillRect(x, y, 2, 2);
    }

    // Crisp slab joints stay matte
    rCtx.strokeStyle = '#efefef';
    rCtx.lineWidth = 3;
    rCtx.strokeRect(1.5, 1.5, size - 3, size - 3);
  }

  const albedo = new THREE.CanvasTexture(albedoCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.wrapS = THREE.RepeatWrapping;
  albedo.wrapT = THREE.RepeatWrapping;
  albedo.repeat.set(22, 22);
  albedo.anisotropy = 4;

  const roughness = new THREE.CanvasTexture(roughCanvas);
  roughness.wrapS = THREE.RepeatWrapping;
  roughness.wrapT = THREE.RepeatWrapping;
  roughness.repeat.set(22, 22);
  roughness.anisotropy = 4;

  return { albedo, roughness };
}

export function createSoftRadialTexture(
  innerColor: string,
  outerColor: string
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
    grad.addColorStop(0, innerColor);
    grad.addColorStop(0.55, innerColor.replace(/[\d.]+\)$/, '0.28)'));
    grad.addColorStop(1, outerColor);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createLetterBlockTexture(char: string, accent = false): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = accent ? '#FF4D1C' : '#181b24';
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = accent ? 'rgba(255, 255, 255, 0.36)' : 'rgba(255, 255, 255, 0.18)';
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

    ctx.fillStyle = 'rgba(244, 242, 237, 0.62)';
    ctx.font = '600 22px ui-monospace, SFMono-Regular, monospace';
    ctx.textAlign = 'left';
    ctx.fillText(kicker.toUpperCase(), 78, 43, w - 102);

    ctx.fillStyle = '#F4F2ED';
    ctx.font = '700 50px Inter, system-ui, sans-serif';
    ctx.fillText(title.toUpperCase(), 24, 118, w - 48);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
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

export function createGantryBannerTexture(
  code: string,
  title: string,
  accentHex = '#FF4D1C'
): THREE.CanvasTexture {
  const w = 768;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0d0f15';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, w - 8, h - 8);

    ctx.fillStyle = accentHex;
    ctx.fillRect(28, 36, 10, 56);

    ctx.fillStyle = accentHex;
    ctx.font = '700 32px ui-monospace, monospace';
    ctx.textBaseline = 'middle';
    ctx.fillText(code, 58, 66);

    ctx.fillStyle = '#F4F2ED';
    ctx.font = '700 42px Inter, system-ui, sans-serif';
    ctx.fillText(title.toUpperCase(), 164, 66, w - 196);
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
    ctx.fillStyle = '#101219';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(255, 77, 28, 0.45)';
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
    ctx.fillStyle = '#12141c';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#FF4D1C';
    ctx.font = '600 24px ui-monospace, monospace';
    ctx.fillText(`${indexLabel} // ${category.toUpperCase()}`, 32, 62);
    ctx.fillStyle = '#F4F2ED';
    ctx.font = '700 42px Inter, system-ui, sans-serif';
    ctx.fillText(title.slice(0, 22), 32, 168, w - 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createPlaqueHeaderTexture(
  indexLabel: string,
  title: string,
  stackSummary: string,
  year: string,
  accentHex: string
): THREE.CanvasTexture {
  const w = 640;
  const h = 112;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0c0e14';
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 0, 6, h);

    ctx.fillStyle = accentHex;
    ctx.font = '700 24px ui-monospace, monospace';
    ctx.fillText(indexLabel, 24, 46);

    const cleanTitle = title.length > 28 ? title.split(/\s[—–-]\s/)[0].slice(0, 28) : title;
    ctx.fillStyle = '#F4F2ED';
    ctx.font = '700 30px Inter, system-ui, sans-serif';
    ctx.fillText(cleanTitle, 76, 46, w - 184);

    ctx.fillStyle = 'rgba(244, 242, 237, 0.54)';
    ctx.font = '500 20px ui-monospace, monospace';
    ctx.fillText(stackSummary.toUpperCase(), 76, 86, w - 184);

    ctx.fillStyle = 'rgba(244, 242, 237, 0.6)';
    ctx.font = '600 20px ui-monospace, monospace';
    ctx.textAlign = 'right';
    ctx.fillText(year, w - 24, 46);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
