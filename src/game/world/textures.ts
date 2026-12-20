import * as THREE from 'three';

export interface ProceduralTexturePack {
  roadAsphalt: THREE.CanvasTexture;
  roadNormal: THREE.CanvasTexture;
  roadRoughness: THREE.CanvasTexture;
  sidewalk: THREE.CanvasTexture;
  terrainDetail: THREE.CanvasTexture;
  terrainNormal: THREE.CanvasTexture;
  terrainRoughness: THREE.CanvasTexture;
  bridgeStone: THREE.CanvasTexture;
  bridgeNormal: THREE.CanvasTexture;
  woodCabin: THREE.CanvasTexture;
  roofShingle: THREE.CanvasTexture;
  skyscraperGlass: THREE.CanvasTexture;
  industrialSteel: THREE.CanvasTexture;
  digitalFacade: THREE.CanvasTexture;
  waterNormal: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  backpackEmblem: THREE.CanvasTexture;
  sweaterKnit: THREE.CanvasTexture;
  cargoFabric: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finishColorTex(
  canvas: HTMLCanvasElement,
  aniso: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, aniso);
  tex.needsUpdate = true;
  return tex;
}

function finishDataTex(
  canvas: HTMLCanvasElement,
  aniso: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, aniso);
  tex.needsUpdate = true;
  return tex;
}

/** Generate a seamless-ish RGB normal map from a simple procedural height pattern */
function makeNoiseNormal(size: number, scale: number, aniso: number, repeat: number): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(size, size);
  const img = ctx.createImageData(size, size);
  const h = new Float32Array(size * size);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const nx = (x / size) * Math.PI * 2;
      const ny = (y / size) * Math.PI * 2;
      h[y * size + x] =
        Math.sin(nx * 4) * Math.cos(ny * 4) * 0.4 +
        Math.sin(nx * 9 + ny * 7) * 0.25 +
        Math.cos(nx * 15 - ny * 11) * 0.15;
    }
  }
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const hl = h[y * size + ((x - 1 + size) % size)];
      const hr = h[y * size + ((x + 1) % size)];
      const hu = h[((y - 1 + size) % size) * size + x];
      const hd = h[((y + 1) % size) * size + x];
      const dx = (hl - hr) * scale;
      const dy = (hu - hd) * scale;
      const dz = 1.0;
      const len = Math.hypot(dx, dy, dz);
      const idx = (y * size + x) * 4;
      img.data[idx] = Math.round(((dx / len) * 0.5 + 0.5) * 255);
      img.data[idx + 1] = Math.round(((dy / len) * 0.5 + 0.5) * 255);
      img.data[idx + 2] = Math.round(((dz / len) * 0.5 + 0.5) * 255);
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return finishDataTex(c, aniso, repeat, repeat);
}

export function createProceduralTextures(renderer: THREE.WebGLRenderer): ProceduralTexturePack {
  const aniso = renderer.capabilities.getMaxAnisotropy();

  // 1. Weathered Asphalt Road with grain, tire tracks, cracks, shoulder & dashed centerline
  const [rc, rctx] = makeCanvas(512, 512);
  rctx.fillStyle = '#2c3038';
  rctx.fillRect(0, 0, 512, 512);
  // Dark shoulder grime / drainage gutters
  rctx.fillStyle = 'rgba(14, 16, 20, 0.52)';
  rctx.fillRect(0, 0, 26, 512);
  rctx.fillRect(486, 0, 26, 512);
  // Subtle dark tire wear lanes
  rctx.fillStyle = 'rgba(18, 20, 26, 0.36)';
  rctx.fillRect(92, 0, 74, 512);
  rctx.fillRect(346, 0, 74, 512);
  // Asphalt aggregate speckle (multi-scale)
  for (let i = 0; i < 8500; i += 1) {
    const shade = 30 + ((i * 53) % 44);
    rctx.fillStyle = `rgb(${shade},${shade + 1},${shade + 4})`;
    const sz = i % 7 === 0 ? 3 : 2;
    rctx.fillRect((i * 97) % 512, (i * 61) % 512, sz, sz);
  }
  // Faint asphalt repair seams
  rctx.strokeStyle = 'rgba(16, 17, 22, 0.55)';
  rctx.lineWidth = 2;
  rctx.beginPath();
  rctx.moveTo(40, 140);
  rctx.lineTo(220, 152);
  rctx.lineTo(310, 138);
  rctx.stroke();
  // Crisp weathered white shoulder stripes
  rctx.fillStyle = 'rgba(218, 222, 230, 0.9)';
  rctx.fillRect(28, 0, 10, 512);
  rctx.fillRect(474, 0, 10, 512);
  // Amber dashed center line
  rctx.fillStyle = '#ebb84d';
  for (let y = 16; y < 512; y += 96) {
    rctx.fillRect(250, y, 12, 52);
  }
  const roadAsphalt = finishColorTex(rc, aniso, 1, 10);
  const roadNormal = makeNoiseNormal(128, 2.4, aniso, 10);

  // Road PBR Roughness Map (slightly smoother in tire tracks, rougher at edges)
  const [rrc, rrctx] = makeCanvas(256, 256);
  rrctx.fillStyle = '#d8d8d8';
  rrctx.fillRect(0, 0, 256, 256);
  rrctx.fillStyle = '#9e9e9e';
  rrctx.fillRect(46, 0, 38, 256);
  rrctx.fillRect(172, 0, 38, 256);
  for (let i = 0; i < 2400; i += 1) {
    const v = 175 + ((i * 29) % 70);
    rrctx.fillStyle = `rgb(${v},${v},${v})`;
    rrctx.fillRect((i * 53) % 256, (i * 41) % 256, 2, 2);
  }
  const roadRoughness = finishDataTex(rrc, aniso, 1, 10);

  // 2. Concrete Sidewalk / Curb pavers
  const [swc, swctx] = makeCanvas(256, 256);
  swctx.fillStyle = '#7e828a';
  swctx.fillRect(0, 0, 256, 256);
  swctx.strokeStyle = '#535760';
  swctx.lineWidth = 3;
  for (let y = 0; y < 256; y += 64) {
    swctx.beginPath();
    swctx.moveTo(0, y);
    swctx.lineTo(256, y);
    swctx.stroke();
  }
  for (let i = 0; i < 1200; i += 1) {
    const v = 110 + ((i * 29) % 32);
    swctx.fillStyle = `rgb(${v},${v},${v + 3})`;
    swctx.fillRect((i * 47) % 256, (i * 83) % 256, 2, 2);
  }
  const sidewalk = finishColorTex(swc, aniso, 1, 14);

  // 3. Organic Multi-Scale Terrain Detail Albedo + Roughness (breaks up flat surfaces!)
  const [tdc, tdctx] = makeCanvas(512, 512);
  tdctx.fillStyle = '#dfe2d6';
  tdctx.fillRect(0, 0, 512, 512);
  // Broad soft soil/moss patches
  for (let i = 0; i < 90; i += 1) {
    const px = (i * 113) % 512;
    const py = (i * 79) % 512;
    const rad = 18 + (i % 30);
    const v = i % 2 === 0 ? 196 : 235;
    tdctx.fillStyle = `rgba(${v},${v + 2},${v - 8},0.22)`;
    tdctx.beginPath();
    tdctx.arc(px, py, rad, 0, Math.PI * 2);
    tdctx.fill();
  }
  // Fine blades, pebbles & soil grain
  for (let i = 0; i < 9000; i += 1) {
    const v = 168 + ((i * 37) % 78);
    tdctx.fillStyle = `rgba(${v},${v + 3},${v - 5},0.36)`;
    const s = 1 + (i % 4);
    tdctx.fillRect((i * 73) % 512, (i * 41) % 512, s, s);
  }
  const terrainDetail = finishColorTex(tdc, aniso, 32, 32);
  const terrainNormal = makeNoiseNormal(128, 3.2, aniso, 34);

  const [trc, trctx] = makeCanvas(256, 256);
  trctx.fillStyle = '#e0e0e0';
  trctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3200; i += 1) {
    const v = 185 + ((i * 43) % 68);
    trctx.fillStyle = `rgb(${v},${v},${v})`;
    const s = 2 + (i % 4);
    trctx.fillRect((i * 59) % 256, (i * 89) % 256, s, s);
  }
  const terrainRoughness = finishDataTex(trc, aniso, 28, 28);

  // 4. Bridge Masonry + Normal Map
  const [bc, bctx] = makeCanvas(512, 512);
  bctx.fillStyle = '#7c7e83';
  bctx.fillRect(0, 0, 512, 512);
  bctx.strokeStyle = '#4a4d54';
  bctx.lineWidth = 4;
  for (let row = 0; row < 12; row += 1) {
    const y = row * 43;
    bctx.beginPath();
    bctx.moveTo(0, y);
    bctx.lineTo(512, y);
    bctx.stroke();
    const offset = row % 2 === 0 ? 0 : 42;
    for (let x = offset; x < 512; x += 84) {
      bctx.beginPath();
      bctx.moveTo(x, y);
      bctx.lineTo(x, y + 43);
      bctx.stroke();
      const tone = 104 + ((row * 17 + x * 7) % 34);
      bctx.fillStyle = `rgb(${tone},${tone + 2},${tone})`;
      bctx.fillRect(x + 3, y + 3, 78, 37);
    }
  }
  const bridgeStone = finishColorTex(bc, aniso, 2, 2);
  const bridgeNormal = makeNoiseNormal(128, 2.5, aniso, 3);

  // 5. Detailed Cabin Timber Planks
  const [wc, wctx] = makeCanvas(256, 256);
  wctx.fillStyle = '#6f5037';
  wctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 22) {
    const tone = 88 + ((y * 19) % 32);
    wctx.fillStyle = `rgb(${tone + 22},${tone - 2},${tone - 28})`;
    wctx.fillRect(0, y, 256, 20);
    // Subtle wood grain streak
    wctx.fillStyle = 'rgba(42,24,12,0.22)';
    wctx.fillRect(0, y + 7, 256, 2);
    wctx.fillStyle = '#362416';
    wctx.fillRect(0, y + 20, 256, 2);
  }
  const woodCabin = finishColorTex(wc, aniso, 1, 1);

  // 6. Slate Roof Shingles
  const [shc, shctx] = makeCanvas(256, 256);
  shctx.fillStyle = '#353c48';
  shctx.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 12; r += 1) {
    const y = r * 22;
    const off = r % 2 === 0 ? 0 : 16;
    for (let x = off; x < 256; x += 32) {
      const v = 46 + ((r * 13 + x * 5) % 24);
      shctx.fillStyle = `rgb(${v},${v + 5},${v + 12})`;
      shctx.fillRect(x + 1, y + 1, 30, 19);
    }
  }
  const roofShingle = finishColorTex(shc, aniso, 2, 2);

  // 7. Skyscraper Reflective Glass Curtain Wall
  const [nc, nctx] = makeCanvas(512, 512);
  nctx.fillStyle = '#11182c';
  nctx.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 16; r += 1) {
    for (let c = 0; c < 10; c += 1) {
      const hash = (r * 31 + c * 17) % 11;
      if (hash < 2) nctx.fillStyle = '#a282f2';
      else if (hash === 3) nctx.fillStyle = '#f2cc8f';
      else if (hash === 4) nctx.fillStyle = '#5c7fe0';
      else if (hash === 5) nctx.fillStyle = '#472d78';
      else nctx.fillStyle = '#1b2642';
      nctx.fillRect(c * 51 + 6, r * 32 + 5, 39, 20);
    }
  }
  const skyscraperGlass = finishColorTex(nc, aniso, 1, 2);

  // 8. Industrial Steel + Hazard Stripes
  const [ic, ictx] = makeCanvas(256, 256);
  ictx.fillStyle = '#4e4844';
  ictx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 14) {
    ictx.fillStyle = x % 28 === 0 ? '#5c544e' : '#3d3834';
    ictx.fillRect(x, 0, 7, 256);
  }
  ictx.fillStyle = '#cf923a';
  ictx.fillRect(0, 214, 256, 26);
  ictx.fillStyle = '#201c1a';
  for (let x = -32; x < 288; x += 32) {
    ictx.beginPath();
    ictx.moveTo(x, 214);
    ictx.lineTo(x + 14, 214);
    ictx.lineTo(x + 2, 240);
    ictx.lineTo(x - 12, 240);
    ictx.closePath();
    ictx.fill();
  }
  const industrialSteel = finishColorTex(ic, aniso, 1, 1);

  // 9. Digital Frontier Glass Facade
  const [dc, dctx] = makeCanvas(256, 256);
  dctx.fillStyle = '#14223a';
  dctx.fillRect(0, 0, 256, 256);
  dctx.strokeStyle = 'rgba(167, 138, 219, 0.52)';
  dctx.lineWidth = 2;
  for (let i = 0; i <= 256; i += 32) {
    dctx.beginPath();
    dctx.moveTo(i, 0);
    dctx.lineTo(i, 256);
    dctx.stroke();
    dctx.beginPath();
    dctx.moveTo(0, i);
    dctx.lineTo(256, i);
    dctx.stroke();
  }
  for (let r = 0; r < 8; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      if ((r + c * 3) % 4 === 0) {
        dctx.fillStyle = 'rgba(122, 168, 255, 0.58)';
        dctx.fillRect(c * 32 + 4, r * 32 + 12, 24, 6);
      }
    }
  }
  const digitalFacade = finishColorTex(dc, aniso, 2, 2);

  // 10. Animated Water Ripple Normal Map
  const waterNormal = makeNoiseNormal(128, 1.8, aniso, 18);

  // 11. Soft Contact Shadow
  const [sc, sctx] = makeCanvas(128, 128);
  const grad = sctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0,0,0,0.68)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.3)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  sctx.fillStyle = grad;
  sctx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(sc);
  contactShadow.colorSpace = THREE.SRGBColorSpace;

  // 12. Backpack Delta Emblem
  const [ec, ectx] = makeCanvas(128, 128);
  ectx.fillStyle = '#1f232b';
  ectx.fillRect(0, 0, 128, 128);
  ectx.strokeStyle = '#dde2ea';
  ectx.lineWidth = 7;
  ectx.beginPath();
  ectx.moveTo(64, 26);
  ectx.lineTo(96, 92);
  ectx.lineTo(32, 92);
  ectx.closePath();
  ectx.stroke();
  ectx.fillStyle = '#dde2ea';
  ectx.fillRect(58, 65, 12, 12);
  const backpackEmblem = new THREE.CanvasTexture(ec);
  backpackEmblem.colorSpace = THREE.SRGBColorSpace;

  // 13. Ribbed Oatmeal Knit Sweater Texture
  const [kc, kctx] = makeCanvas(256, 256);
  kctx.fillStyle = '#d4c3aa';
  kctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 8) {
    kctx.fillStyle = x % 16 === 0 ? 'rgba(155, 134, 108, 0.28)' : 'rgba(255, 248, 236, 0.16)';
    kctx.fillRect(x, 0, 4, 256);
  }
  for (let y = 0; y < 256; y += 6) {
    kctx.fillStyle = 'rgba(120, 100, 78, 0.08)';
    kctx.fillRect(0, y, 256, 2);
  }
  const sweaterKnit = finishColorTex(kc, aniso, 2, 2);

  // 14. Tactical Cargo Fabric Weave
  const [cc, cctx] = makeCanvas(128, 128);
  cctx.fillStyle = '#2d3748';
  cctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 4) {
    cctx.fillStyle = 'rgba(255,255,255,0.04)';
    cctx.fillRect(0, y, 128, 1);
  }
  for (let x = 0; x < 128; x += 4) {
    cctx.fillStyle = 'rgba(0,0,0,0.08)';
    cctx.fillRect(x, 0, 1, 128);
  }
  const cargoFabric = finishColorTex(cc, aniso, 2, 2);

  return {
    roadAsphalt,
    roadNormal,
    roadRoughness,
    sidewalk,
    terrainDetail,
    terrainNormal,
    terrainRoughness,
    bridgeStone,
    bridgeNormal,
    woodCabin,
    roofShingle,
    skyscraperGlass,
    industrialSteel,
    digitalFacade,
    waterNormal,
    contactShadow,
    backpackEmblem,
    sweaterKnit,
    cargoFabric,
    dispose: () => {
      [
        roadAsphalt,
        roadNormal,
        roadRoughness,
        sidewalk,
        terrainDetail,
        terrainNormal,
        terrainRoughness,
        bridgeStone,
        bridgeNormal,
        woodCabin,
        roofShingle,
        skyscraperGlass,
        industrialSteel,
        digitalFacade,
        waterNormal,
        contactShadow,
        backpackEmblem,
        sweaterKnit,
        cargoFabric,
      ].forEach((t) => t.dispose());
    },
  };
}
