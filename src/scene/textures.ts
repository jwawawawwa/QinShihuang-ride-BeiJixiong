import * as THREE from 'three';

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  pixelated = false
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (pixelated) {
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
  }
  tex.needsUpdate = true;
  return tex;
}

export interface SceneTexturePack {
  wallFloor: THREE.CanvasTexture;
  wallBrick: THREE.CanvasTexture;
  hillGrass: THREE.CanvasTexture;
  bearFur: THREE.CanvasTexture;
  dinoSkin: THREE.CanvasTexture;
  emperorRobe: THREE.CanvasTexture;
  emperorFace: THREE.CanvasTexture;
  capeFabric: THREE.CanvasTexture;
  cyberGrid: THREE.CanvasTexture;
}

export function createSceneTextures(): SceneTexturePack {
  // 1. Great Wall stone brick roadway
  const [floorCanvas, fctx] = makeCanvas(256, 256);
  fctx.fillStyle = '#6f6c68';
  fctx.fillRect(0, 0, 256, 256);
  const rows = 8;
  const cols = 4;
  const bh = 256 / rows;
  const bw = 256 / cols;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (bw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const shade = 108 + ((r * 37 + c * 53) % 34);
      const warm = ((r + c) % 3) * 4;
      fctx.fillStyle = `rgb(${shade + warm}, ${shade}, ${shade - 4})`;
      fctx.fillRect(c * bw + offset + 2, r * bh + 2, bw - 4, bh - 4);
      fctx.fillStyle = 'rgba(40,36,32,0.18)';
      fctx.fillRect(c * bw + offset + 4, r * bh + bh - 6, bw - 8, 3);
    }
  }
  const grad = fctx.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, 'rgba(30,26,22,0.4)');
  grad.addColorStop(0.15, 'rgba(0,0,0,0)');
  grad.addColorStop(0.85, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(30,26,22,0.4)');
  fctx.fillStyle = grad;
  fctx.fillRect(0, 0, 256, 256);

  // 2. Battlement / parapet brick wall
  const [brickCanvas, bctx] = makeCanvas(256, 256);
  bctx.fillStyle = '#574e44';
  bctx.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 10; r++) {
    const y = r * 25.6;
    const off = (r % 2) * 28;
    for (let c = -1; c < 6; c++) {
      const base = 122 + ((r * 29 + c * 41) % 32);
      bctx.fillStyle = `rgb(${base + 14}, ${base + 4}, ${base - 14})`;
      bctx.fillRect(c * 52 + off + 2, y + 2, 48, 21.6);
      bctx.fillStyle = 'rgba(255,240,210,0.14)';
      bctx.fillRect(c * 52 + off + 2, y + 2, 48, 4);
    }
  }

  // 3. Hillside grass
  const [grassCanvas, gctx] = makeCanvas(256, 256);
  gctx.fillStyle = '#476b2d';
  gctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 650; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    const g = 96 + (i % 45);
    gctx.fillStyle = `rgba(${Math.floor(g * 0.62)}, ${g}, ${Math.floor(g * 0.32)}, 0.48)`;
    gctx.fillRect(x, y, 16, 4);
  }

  // 4. Polar bear plush snowy white fur (smooth organic fur strokes, zero grid artifacts)
  const [furCanvas, furCtx] = makeCanvas(512, 512);
  const furGrad = furCtx.createLinearGradient(0, 0, 0, 512);
  furGrad.addColorStop(0, '#ffffff');
  furGrad.addColorStop(0.58, '#f1f5fa');
  furGrad.addColorStop(1, '#d8e0eb');
  furCtx.fillStyle = furGrad;
  furCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1800; i++) {
    const h1 = Math.sin(i * 12.9898 + 1.23) * 43758.5453;
    const h2 = Math.sin(i * 78.233 + 4.56) * 43758.5453;
    const x = (h1 - Math.floor(h1)) * 512;
    const y = (h2 - Math.floor(h2)) * 512;
    furCtx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.5)' : 'rgba(182,194,210,0.12)';
    furCtx.fillRect(x, y, 3, 16);
  }

  // 5. T-Rex reptilian scales texture (512x512 vibrant emerald/olive scales)
  const [dinoCanvas, dctx] = makeCanvas(512, 512);
  const dinoGrad = dctx.createLinearGradient(0, 0, 0, 512);
  dinoGrad.addColorStop(0, '#3a8c3f');
  dinoGrad.addColorStop(0.55, '#4ca644');
  dinoGrad.addColorStop(1, '#c8d67a');
  dctx.fillStyle = dinoGrad;
  dctx.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 24; r++) {
    for (let c = 0; c < 24; c++) {
      const cx = c * 22 + (r % 2) * 11;
      const cy = r * 22;
      dctx.fillStyle = (r + c) % 5 === 0 ? 'rgba(22, 68, 28, 0.34)' : 'rgba(130, 210, 90, 0.22)';
      dctx.beginPath();
      dctx.arc(cx, cy, 8, 0, Math.PI * 2);
      dctx.fill();
      dctx.strokeStyle = 'rgba(20, 58, 24, 0.26)';
      dctx.lineWidth = 1.5;
      dctx.stroke();
    }
  }

  // 6. High-Detail 512x512 Qin Shi Huang Imperial Mianfu Dragon Robe (精细龙袍纹理)
  const [robeCanvas, rctx] = makeCanvas(512, 512);
  rctx.fillStyle = '#190f13';
  rctx.fillRect(0, 0, 512, 512);
  // Rich crimson side panels with gold border
  rctx.fillStyle = '#7d1320';
  rctx.fillRect(0, 0, 86, 512);
  rctx.fillRect(426, 0, 86, 512);
  rctx.fillStyle = '#e8b949';
  rctx.fillRect(82, 0, 8, 512);
  rctx.fillRect(422, 0, 8, 512);

  // Layered ceremonial cross-collar (交领右衽)
  rctx.strokeStyle = '#f2c75a';
  rctx.lineWidth = 18;
  rctx.beginPath();
  rctx.moveTo(118, 0);
  rctx.lineTo(256, 184);
  rctx.lineTo(394, 0);
  rctx.stroke();

  rctx.strokeStyle = '#a81826';
  rctx.lineWidth = 9;
  rctx.beginPath();
  rctx.moveTo(136, 0);
  rctx.lineTo(256, 160);
  rctx.lineTo(376, 0);
  rctx.stroke();

  // Golden imperial dragon medallion on chest
  rctx.save();
  rctx.translate(256, 224);
  rctx.strokeStyle = '#f5ca5c';
  rctx.lineWidth = 7;
  rctx.beginPath();
  rctx.arc(0, 0, 44, 0, Math.PI * 2);
  rctx.stroke();
  rctx.fillStyle = '#b91c2b';
  rctx.fill();
  rctx.fillStyle = '#ffe596';
  rctx.font = '900 46px "Noto Serif SC", serif';
  rctx.textAlign = 'center';
  rctx.textBaseline = 'middle';
  rctx.fillText('秦', 0, 3);
  rctx.restore();

  // Imperial gold-and-jade waist belt (玉带)
  rctx.fillStyle = '#c48322';
  rctx.fillRect(40, 286, 432, 44);
  rctx.fillStyle = '#ffe58f';
  rctx.fillRect(204, 278, 104, 60);
  rctx.strokeStyle = '#63141a';
  rctx.lineWidth = 6;
  rctx.strokeRect(212, 286, 88, 44);
  rctx.fillStyle = '#22d3ee';
  rctx.fillRect(238, 296, 36, 24); // Jade inlay!

  // Golden cloud & wave motif on lower hem
  rctx.strokeStyle = '#eab74b';
  rctx.lineWidth = 7;
  for (let i = 0; i < 8; i++) {
    const cx = 110 + (i % 4) * 98;
    const cy = i < 4 ? 386 : 446;
    rctx.beginPath();
    rctx.arc(cx, cy, 24, 0, Math.PI * 1.6);
    rctx.stroke();
  }
  rctx.fillStyle = '#d99f33';
  rctx.fillRect(0, 480, 512, 32);

  // 7. High-Detail 512x512 Qin Shi Huang Face (精细立体五官与帝王胡须)
  const [faceCanvas, faceCtx] = makeCanvas(512, 512);
  const skinGrad = faceCtx.createRadialGradient(256, 220, 30, 256, 256, 260);
  skinGrad.addColorStop(0, '#f3d2b0');
  skinGrad.addColorStop(0.75, '#e2b68c');
  skinGrad.addColorStop(1, '#c69368');
  faceCtx.fillStyle = skinGrad;
  faceCtx.fillRect(0, 0, 512, 512);

  // Hairline & temples
  faceCtx.fillStyle = '#181111';
  faceCtx.fillRect(0, 0, 74, 410);
  faceCtx.fillRect(438, 0, 74, 410);
  faceCtx.fillRect(0, 0, 512, 92);

  // Nose bridge & shading
  faceCtx.fillStyle = 'rgba(155, 100, 62, 0.35)';
  faceCtx.beginPath();
  faceCtx.moveTo(240, 190);
  faceCtx.lineTo(272, 190);
  faceCtx.lineTo(286, 282);
  faceCtx.lineTo(226, 282);
  faceCtx.closePath();
  faceCtx.fill();

  // Sharp fierce imperial eyebrows (剑眉)
  faceCtx.fillStyle = '#120c0c';
  faceCtx.beginPath();
  faceCtx.moveTo(112, 174);
  faceCtx.lineTo(224, 198);
  faceCtx.lineTo(218, 218);
  faceCtx.lineTo(106, 194);
  faceCtx.closePath();
  faceCtx.fill();

  faceCtx.beginPath();
  faceCtx.moveTo(400, 174);
  faceCtx.lineTo(288, 198);
  faceCtx.lineTo(294, 218);
  faceCtx.lineTo(406, 194);
  faceCtx.closePath();
  faceCtx.fill();

  // Expressive stern eyes with crisp eyelids & catchlights
  for (const [ex, dir] of [
    [172, 1],
    [340, -1],
  ]) {
    faceCtx.fillStyle = '#ffffff';
    faceCtx.beginPath();
    faceCtx.ellipse(ex, 228, 38, 16, dir * 0.08, 0, Math.PI * 2);
    faceCtx.fill();

    faceCtx.strokeStyle = '#181010';
    faceCtx.lineWidth = 6;
    faceCtx.stroke();

    faceCtx.fillStyle = '#150e0e';
    faceCtx.beginPath();
    faceCtx.arc(ex + dir * 4, 228, 14, 0, Math.PI * 2);
    faceCtx.fill();

    faceCtx.fillStyle = '#ffffff';
    faceCtx.beginPath();
    faceCtx.arc(ex + dir * 4 - 4, 223, 4.5, 0, Math.PI * 2);
    faceCtx.fill();
  }

  // Authoritative imperial mustache
  faceCtx.fillStyle = '#161010';
  faceCtx.beginPath();
  faceCtx.moveTo(256, 290);
  faceCtx.quadraticCurveTo(170, 284, 128, 356);
  faceCtx.quadraticCurveTo(188, 322, 256, 316);
  faceCtx.quadraticCurveTo(324, 322, 384, 356);
  faceCtx.quadraticCurveTo(342, 284, 256, 290);
  faceCtx.fill();

  // Stern mouth
  faceCtx.fillStyle = '#993d3d';
  faceCtx.fillRect(214, 330, 84, 14);
  faceCtx.fillStyle = '#4f1818';
  faceCtx.fillRect(214, 336, 84, 4);

  // Full imperial chin beard
  faceCtx.fillStyle = '#140e0e';
  faceCtx.beginPath();
  faceCtx.moveTo(176, 356);
  faceCtx.lineTo(336, 356);
  faceCtx.lineTo(304, 480);
  faceCtx.lineTo(256, 504);
  faceCtx.lineTo(208, 480);
  faceCtx.closePath();
  faceCtx.fill();

  // 8. Imperial Cape Fabric (512x512)
  const [capeCanvas, cctx] = makeCanvas(512, 512);
  cctx.fillStyle = '#620e19';
  cctx.fillRect(0, 0, 512, 512);
  cctx.strokeStyle = '#eec052';
  cctx.lineWidth = 26;
  cctx.strokeRect(18, 18, 476, 476);
  cctx.fillStyle = '#f5ca5c';
  cctx.font = '900 240px "Noto Serif SC", serif';
  cctx.textAlign = 'center';
  cctx.textBaseline = 'middle';
  cctx.fillText('秦', 256, 266);

  // 9. Cyber Great Wall Neon Grid
  const [cyberCanvas, cyCtx] = makeCanvas(256, 256);
  cyCtx.fillStyle = '#0d091a';
  cyCtx.fillRect(0, 0, 256, 256);
  cyCtx.strokeStyle = '#22d3ee';
  cyCtx.lineWidth = 3;
  for (let i = 0; i <= 256; i += 32) {
    cyCtx.beginPath();
    cyCtx.moveTo(i, 0);
    cyCtx.lineTo(i, 256);
    cyCtx.stroke();
    cyCtx.beginPath();
    cyCtx.moveTo(0, i);
    cyCtx.lineTo(256, i);
    cyCtx.stroke();
  }
  cyCtx.strokeStyle = '#ff2a5f';
  cyCtx.lineWidth = 6;
  cyCtx.strokeRect(4, 4, 248, 248);

  return {
    wallFloor: finalizeTexture(floorCanvas, 1, 6, true),
    wallBrick: finalizeTexture(brickCanvas, 4, 1, true),
    hillGrass: finalizeTexture(grassCanvas, 6, 6, false),
    bearFur: finalizeTexture(furCanvas, 1, 1, false),
    dinoSkin: finalizeTexture(dinoCanvas, 2, 2, false),
    emperorRobe: finalizeTexture(robeCanvas, 1, 1, false),
    emperorFace: finalizeTexture(faceCanvas, 1, 1, false),
    capeFabric: finalizeTexture(capeCanvas, 1, 1, false),
    cyberGrid: finalizeTexture(cyberCanvas, 1, 6, false),
  };
}
