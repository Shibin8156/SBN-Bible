import * as THREE from "three";

export interface ProceduralTexturePack {
  goldBump: THREE.CanvasTexture;
  goldRoughness: THREE.CanvasTexture;
  bronzeBump: THREE.CanvasTexture;
  bronzeRoughness: THREE.CanvasTexture;
  woodAlbedo: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  cedarAlbedo: THREE.CanvasTexture;
  cedarBump: THREE.CanvasTexture;
  pitchWoodAlbedo: THREE.CanvasTexture;
  stoneAlbedo: THREE.CanvasTexture;
  stoneBump: THREE.CanvasTexture;
  jerusalemStoneAlbedo: THREE.CanvasTexture;
  jerusalemStoneBump: THREE.CanvasTexture;
  cliffRockAlbedo: THREE.CanvasTexture;
  cliffRockBump: THREE.CanvasTexture;
  tabletDecalLeft: THREE.CanvasTexture;
  tabletDecalRight: THREE.CanvasTexture;
  tabletBump: THREE.CanvasTexture;
  veilAlbedo: THREE.CanvasTexture;
  veilBump: THREE.CanvasTexture;
  ephodAlbedo: THREE.CanvasTexture;
  ephodBump: THREE.CanvasTexture;
  breadCrustAlbedo: THREE.CanvasTexture;
  breadBump: THREE.CanvasTexture;
  waterRippleBump: THREE.CanvasTexture;
  bakedBrickAlbedo: THREE.CanvasTexture;
  bakedBrickBump: THREE.CanvasTexture;
  bitumenAlbedo: THREE.CanvasTexture;
  serpentScaleAlbedo: THREE.CanvasTexture;
  serpentScaleBump: THREE.CanvasTexture;
  linenShroudAlbedo: THREE.CanvasTexture;
  linenShroudBump: THREE.CanvasTexture;
  oliveLeafAlbedo: THREE.CanvasTexture;
  oliveBarkAlbedo: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas context unavailable");
  return [canvas, ctx];
}

// Deterministic pseudo-random helper for crisp repeatable procedural textures
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function drawCherubEmblem(
  ctx: CanvasRenderingContext2D,
  bumpCtx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number
) {
  const drawOn = (target: CanvasRenderingContext2D, color: string, lw: number) => {
    target.save();
    target.translate(cx, cy);
    target.scale(scale, scale);
    target.strokeStyle = color;
    target.fillStyle = color;
    target.lineWidth = lw;
    target.lineCap = "round";
    target.lineJoin = "round";

    // Stylized robed silhouette & haloed head (Exodus 26:31 woven cherubim motif)
    target.beginPath();
    target.arc(0, -18, 6, 0, Math.PI * 2);
    target.fill();

    target.beginPath();
    target.moveTo(-7, -9);
    target.lineTo(7, -9);
    target.lineTo(10, 20);
    target.lineTo(-10, 20);
    target.closePath();
    target.fill();

    // Outstretched arched wings (left & right with feather strokes)
    [-1, 1].forEach((dir) => {
      target.beginPath();
      target.moveTo(dir * 5, -7);
      target.quadraticCurveTo(dir * 26, -28, dir * 42, -16);
      target.quadraticCurveTo(dir * 30, -2, dir * 10, 4);
      target.closePath();
      target.stroke();

      for (let f = 0; f < 4; f++) {
        const fx = dir * (13 + f * 7);
        const fy = -11 - f * 2.5;
        target.beginPath();
        target.moveTo(fx, fy);
        target.lineTo(fx + dir * 6, fy + 10);
        target.stroke();
      }
    });

    target.restore();
  };

  drawOn(ctx, "rgba(236, 198, 108, 0.85)", 2.2);
  drawOn(bumpCtx, "rgba(220, 220, 220, 0.9)", 2.8);
}

export function createProceduralTexturePack(maxAnisotropy: number): ProceduralTexturePack {
  const aniso = Math.max(1, Math.min(8, maxAnisotropy || 1));
  const created: THREE.Texture[] = [];

  const register = (
    tex: THREE.CanvasTexture,
    isColor: boolean,
    repeatX = 1,
    repeatY = 1
  ): THREE.CanvasTexture => {
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = aniso;
    tex.needsUpdate = true;
    created.push(tex);
    return tex;
  };

  // 1. Brushed & Hand-Beaten Gold Bump + Roughness (Linear)
  const [goldCanvas, goldCtx] = makeCanvas(512, 512);
  const [goldRCanvas, goldRCtx] = makeCanvas(512, 512);
  {
    const rng = mulberry32(101);
    goldCtx.fillStyle = "#808080";
    goldCtx.fillRect(0, 0, 512, 512);
    goldRCtx.fillStyle = "#484848"; // base ~0.28 roughness when multiplied
    goldRCtx.fillRect(0, 0, 512, 512);

    for (let y = 0; y < 512; y++) {
      const shade = Math.floor(116 + rng() * 24);
      goldCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
      goldCtx.fillRect(0, y, 512, 1);
    }
    for (let i = 0; i < 950; i++) {
      const x = rng() * 512;
      const y = rng() * 512;
      const len = 24 + rng() * 88;
      const v = rng() > 0.5 ? 168 : 96;
      goldCtx.strokeStyle = `rgba(${v},${v},${v},0.22)`;
      goldCtx.lineWidth = 1.2;
      goldCtx.beginPath();
      goldCtx.moveTo(x, y);
      goldCtx.lineTo(x + len, y);
      goldCtx.stroke();

      const rv = Math.floor(55 + rng() * 55);
      goldRCtx.strokeStyle = `rgba(${rv},${rv},${rv},0.28)`;
      goldRCtx.beginPath();
      goldRCtx.moveTo(x, y);
      goldRCtx.lineTo(x + len, y);
      goldRCtx.stroke();
    }
    // Subtle beaten-gold planishing dimples
    for (let i = 0; i < 240; i++) {
      const cx = rng() * 512;
      const cy = rng() * 512;
      const r = 6 + rng() * 14;
      const g = goldCtx.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, "rgba(104,104,104,0.22)");
      g.addColorStop(0.8, "rgba(148,148,148,0.12)");
      g.addColorStop(1, "rgba(128,128,128,0)");
      goldCtx.fillStyle = g;
      goldCtx.beginPath();
      goldCtx.arc(cx, cy, r, 0, Math.PI * 2);
      goldCtx.fill();
    }
  }
  const goldBump = register(new THREE.CanvasTexture(goldCanvas), false, 2, 2);
  const goldRoughness = register(new THREE.CanvasTexture(goldRCanvas), false, 2, 2);

  // 2. Hammered Bronze Dimple Bump + Roughness (Linear)
  const [bronzeCanvas, bronzeCtx] = makeCanvas(512, 512);
  const [bronzeRCanvas, bronzeRCtx] = makeCanvas(512, 512);
  {
    const rng = mulberry32(202);
    bronzeCtx.fillStyle = "#7a7a7a";
    bronzeCtx.fillRect(0, 0, 512, 512);
    bronzeRCtx.fillStyle = "#727272";
    bronzeRCtx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 1100; i++) {
      const cx = rng() * 512;
      const cy = rng() * 512;
      const r = 4 + rng() * 11;
      const g = bronzeCtx.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, "rgba(46,46,46,0.58)");
      g.addColorStop(0.76, "rgba(154,154,154,0.34)");
      g.addColorStop(1, "rgba(122,122,122,0)");
      bronzeCtx.fillStyle = g;
      bronzeCtx.beginPath();
      bronzeCtx.arc(cx, cy, r, 0, Math.PI * 2);
      bronzeCtx.fill();

      const rg = bronzeRCtx.createRadialGradient(cx, cy, 0, cx, cy, r);
      rg.addColorStop(0, "rgba(165,165,165,0.42)"); // darker dimple centers stay rougher (oxidized)
      rg.addColorStop(0.8, "rgba(85,85,85,0.28)"); // hammered ridges polish shinier
      rg.addColorStop(1, "rgba(114,114,114,0)");
      bronzeRCtx.fillStyle = rg;
      bronzeRCtx.beginPath();
      bronzeRCtx.arc(cx, cy, r, 0, Math.PI * 2);
      bronzeRCtx.fill();
    }
  }
  const bronzeBump = register(new THREE.CanvasTexture(bronzeCanvas), false, 2, 2);
  const bronzeRoughness = register(new THREE.CanvasTexture(bronzeRCanvas), false, 2, 2);

  // 3. Acacia Wood Albedo + Bump (richer grain & subtle board seams)
  const [woodCanvas, woodCtx] = makeCanvas(512, 512);
  const [woodBCanvas, woodBCtx] = makeCanvas(512, 512);
  {
    const rng = mulberry32(303);
    woodCtx.fillStyle = "#613c22";
    woodCtx.fillRect(0, 0, 512, 512);
    woodBCtx.fillStyle = "#808080";
    woodBCtx.fillRect(0, 0, 512, 512);

    for (let y = 0; y < 512; y += 2) {
      const wave = Math.sin(y * 0.045) * 14 + Math.sin(y * 0.13) * 5;
      const dark = Math.floor(rng() * 28);
      woodCtx.strokeStyle = `rgb(${94 - dark}, ${58 - Math.floor(dark * 0.65)}, ${33 - Math.floor(dark * 0.45)})`;
      woodCtx.lineWidth = 1.7;
      woodCtx.beginPath();
      woodCtx.moveTo(0, y);
      for (let x = 0; x <= 512; x += 32) {
        woodCtx.lineTo(x, y + Math.sin((x + wave) * 0.025) * 3.8);
      }
      woodCtx.stroke();

      const bv = 112 + Math.floor(rng() * 38);
      woodBCtx.strokeStyle = `rgb(${bv},${bv},${bv})`;
      woodBCtx.lineWidth = 1.5;
      woodBCtx.beginPath();
      woodBCtx.moveTo(0, y);
      for (let x = 0; x <= 512; x += 32) {
        woodBCtx.lineTo(x, y + Math.sin((x + wave) * 0.025) * 3.8);
      }
      woodBCtx.stroke();
    }
    // Natural knots
    for (let k = 0; k < 5; k++) {
      const kx = 60 + rng() * 392;
      const ky = 60 + rng() * 392;
      const g = woodCtx.createRadialGradient(kx, ky, 2, kx, ky, 22);
      g.addColorStop(0, "rgba(38,20,10,0.68)");
      g.addColorStop(1, "rgba(38,20,10,0)");
      woodCtx.fillStyle = g;
      woodCtx.beginPath();
      woodCtx.ellipse(kx, ky, 22, 10, 0, 0, Math.PI * 2);
      woodCtx.fill();
    }
  }
  const woodAlbedo = register(new THREE.CanvasTexture(woodCanvas), true, 1, 1);
  const woodBump = register(new THREE.CanvasTexture(woodBCanvas), false, 1, 1);

  // 3b. Warm Lebanese Cedar Planks (Albedo + Bump)
  const [cedarCanvas, cedarCtx] = makeCanvas(512, 512);
  const [cedarBCanvas, cedarBCtx] = makeCanvas(512, 512);
  {
    const rng = mulberry32(319);
    cedarCtx.fillStyle = "#915532";
    cedarCtx.fillRect(0, 0, 512, 512);
    cedarBCtx.fillStyle = "#848484";
    cedarBCtx.fillRect(0, 0, 512, 512);

    for (let y = 0; y < 512; y += 2) {
      const d = Math.floor((rng() - 0.5) * 26);
      cedarCtx.fillStyle = `rgb(${144 + d}, ${86 + Math.floor(d * 0.6)}, ${49 + Math.floor(d * 0.4)})`;
      cedarCtx.fillRect(0, y, 512, 2);
      const bv = 130 + d;
      cedarBCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      cedarBCtx.fillRect(0, y, 512, 2);
    }
    for (let py = 0; py < 512; py += 64) {
      cedarCtx.fillStyle = "rgba(42, 22, 10, 0.58)";
      cedarCtx.fillRect(0, py, 512, 3);
      cedarBCtx.fillStyle = "rgb(36,36,36)";
      cedarBCtx.fillRect(0, py, 512, 3);
      // Alternating end joints
      const jx = ((py / 64) % 2) * 256 + 128;
      cedarCtx.fillRect(jx, py, 3, 64);
      cedarBCtx.fillRect(jx, py, 3, 64);
    }
  }
  const cedarAlbedo = register(new THREE.CanvasTexture(cedarCanvas), true, 2, 2);
  const cedarBump = register(new THREE.CanvasTexture(cedarBCanvas), false, 2, 2);

  // 3c. Bitumen-Pitched Gopher Wood Hull Planks (Noah's Ark)
  const [pitchCanvas, pitchCtx] = makeCanvas(512, 512);
  {
    const rng = mulberry32(355);
    pitchCtx.fillStyle = "#2d221b";
    pitchCtx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 3) {
      const shift = Math.floor((rng() - 0.5) * 16);
      pitchCtx.fillStyle = `rgb(${48 + shift}, ${35 + shift}, ${27 + Math.floor(shift * 0.7)})`;
      pitchCtx.fillRect(0, y, 512, 3);
    }
    for (let py = 0; py < 512; py += 42) {
      pitchCtx.fillStyle = "rgba(10, 8, 6, 0.88)";
      pitchCtx.fillRect(0, py, 512, 4);
      pitchCtx.fillStyle = "rgba(106, 78, 54, 0.28)";
      pitchCtx.fillRect(0, py + 4, 512, 2);
      // Wooden dowel pegs along seams
      for (let px = 32; px < 512; px += 128) {
        pitchCtx.fillStyle = "rgba(18, 12, 8, 0.85)";
        pitchCtx.beginPath();
        pitchCtx.arc(px + ((py / 42) % 2) * 64, py + 12, 2.5, 0, Math.PI * 2);
        pitchCtx.fill();
      }
    }
  }
  const pitchWoodAlbedo = register(new THREE.CanvasTexture(pitchCanvas), true, 3, 2);

  // 4. Desert Travertine Limestone Floor Albedo + Bump
  const [stoneCanvas, stoneCtx] = makeCanvas(512, 512);
  const [stoneBCanvas, stoneBCtx] = makeCanvas(512, 512);
  {
    const rng = mulberry32(404);
    stoneCtx.fillStyle = "#aa9b80";
    stoneCtx.fillRect(0, 0, 512, 512);
    stoneBCtx.fillStyle = "#888888";
    stoneBCtx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 4200; i++) {
      const x = rng() * 512;
      const y = rng() * 512;
      const r = 0.9 + rng() * 2.8;
      const delta = Math.floor((rng() - 0.5) * 32);
      stoneCtx.fillStyle = `rgb(${168 + delta}, ${153 + delta}, ${126 + delta})`;
      stoneCtx.fillRect(x, y, r, r);

      const bv = 128 + delta * 1.4;
      stoneBCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      stoneBCtx.fillRect(x, y, r, r);
    }

    stoneCtx.strokeStyle = "rgba(82, 68, 50, 0.58)";
    stoneCtx.lineWidth = 2.5;
    stoneBCtx.strokeStyle = "rgb(45, 45, 45)";
    stoneBCtx.lineWidth = 3;
    const step = 128;
    for (let y = 0; y <= 512; y += step) {
      stoneCtx.beginPath();
      stoneCtx.moveTo(0, y);
      stoneCtx.lineTo(512, y);
      stoneCtx.stroke();
      stoneBCtx.beginPath();
      stoneBCtx.moveTo(0, y);
      stoneBCtx.lineTo(512, y);
      stoneBCtx.stroke();
    }
    for (let row = 0; row < 4; row++) {
      const offset = (row % 2) * (step / 2);
      for (let x = offset; x <= 512; x += step) {
        stoneCtx.beginPath();
        stoneCtx.moveTo(x, row * step);
        stoneCtx.lineTo(x, (row + 1) * step);
        stoneCtx.stroke();
        stoneBCtx.beginPath();
        stoneBCtx.moveTo(x, row * step);
        stoneBCtx.lineTo(x, (row + 1) * step);
        stoneBCtx.stroke();
      }
    }
  }
  const stoneAlbedo = register(new THREE.CanvasTexture(stoneCanvas), true, 6, 6);
  const stoneBump = register(new THREE.CanvasTexture(stoneBCanvas), false, 6, 6);

  // 4b. Dressed Royal Jerusalem Limestone Ashlar (Margin-Drafted Bossed Ashlars)
  const [jCanvas, jCtx] = makeCanvas(512, 512);
  const [jBCanvas, jBCtx] = makeCanvas(512, 512);
  {
    const rng = mulberry32(477);
    jCtx.fillStyle = "#c4b496";
    jCtx.fillRect(0, 0, 512, 512);
    jBCtx.fillStyle = "#888888";
    jBCtx.fillRect(0, 0, 512, 512);

    const rowH = 64;
    const colW = 128;
    for (let row = 0; row < 8; row++) {
      const off = (row % 2) * 64;
      for (let col = -1; col < 5; col++) {
        const bx = col * colW + off;
        const by = row * rowH;
        const delta = Math.floor((rng() - 0.5) * 18);
        jCtx.fillStyle = `rgb(${198 + delta}, ${182 + delta}, ${152 + delta})`;
        jCtx.fillRect(bx + 2, by + 2, colW - 4, rowH - 4);
        // Margin-drafted recessed chisel edge
        jCtx.strokeStyle = "rgba(132, 114, 86, 0.72)";
        jCtx.lineWidth = 3;
        jCtx.strokeRect(bx + 7, by + 7, colW - 14, rowH - 14);

        jBCtx.fillStyle = "rgb(162,162,162)";
        jBCtx.fillRect(bx + 8, by + 8, colW - 16, rowH - 16);
        jBCtx.strokeStyle = "rgb(88,88,88)";
        jBCtx.lineWidth = 4;
        jBCtx.strokeRect(bx + 4, by + 4, colW - 8, rowH - 8);
      }
    }
    for (let i = 0; i < 2400; i++) {
      const d = Math.floor((rng() - 0.5) * 20);
      jCtx.fillStyle = `rgba(${190 + d}, ${174 + d}, ${146 + d}, 0.55)`;
      jCtx.fillRect(rng() * 512, rng() * 512, 2.2, 2.2);
    }
    jCtx.strokeStyle = "rgba(96, 82, 62, 0.78)";
    jCtx.lineWidth = 2.5;
    jBCtx.strokeStyle = "rgb(36,36,36)";
    jBCtx.lineWidth = 3;
    for (let y = 0; y <= 512; y += rowH) {
      jCtx.beginPath();
      jCtx.moveTo(0, y);
      jCtx.lineTo(512, y);
      jCtx.stroke();
      jBCtx.beginPath();
      jBCtx.moveTo(0, y);
      jBCtx.lineTo(512, y);
      jBCtx.stroke();
    }
  }
  const jerusalemStoneAlbedo = register(new THREE.CanvasTexture(jCanvas), true, 3, 2);
  const jerusalemStoneBump = register(new THREE.CanvasTexture(jBCanvas), false, 3, 2);

  // 4c. Rough-Hewn Bedrock Limestone Cliff (Garden Tomb & Sinai Outcrop — NO brick lines)
  const [cliffCanvas, cliffCtx] = makeCanvas(512, 512);
  const [cliffBCanvas, cliffBCtx] = makeCanvas(512, 512);
  {
    const rng = mulberry32(499);
    cliffCtx.fillStyle = "#9c8d74";
    cliffCtx.fillRect(0, 0, 512, 512);
    cliffBCtx.fillStyle = "#808080";
    cliffBCtx.fillRect(0, 0, 512, 512);

    // Geological limestone bedding strata
    for (let y = 0; y < 512; y += 6) {
      const wave = Math.sin(y * 0.03) * 14;
      const d = Math.floor((rng() - 0.5) * 28);
      cliffCtx.fillStyle = `rgba(${148 + d}, ${134 + d}, ${110 + d}, 0.55)`;
      cliffCtx.fillRect(0, y + (wave % 4), 512, 6);
      const bv = 128 + d * 1.6;
      cliffBCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      cliffBCtx.fillRect(0, y, 512, 6);
    }
    // Chisel & weathering pits
    for (let i = 0; i < 720; i++) {
      const x = rng() * 512;
      const y = rng() * 512;
      const len = 12 + rng() * 28;
      const ang = -0.35 + (rng() - 0.5) * 0.25;
      const dark = rng() > 0.42;
      cliffCtx.strokeStyle = dark ? "rgba(76,64,48,0.48)" : "rgba(202,188,162,0.32)";
      cliffCtx.lineWidth = 2.2;
      cliffCtx.beginPath();
      cliffCtx.moveTo(x, y);
      cliffCtx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      cliffCtx.stroke();

      cliffBCtx.strokeStyle = dark ? "rgb(52,52,52)" : "rgb(184,184,184)";
      cliffBCtx.lineWidth = 2.4;
      cliffBCtx.beginPath();
      cliffBCtx.moveTo(x, y);
      cliffBCtx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      cliffBCtx.stroke();
    }
  }
  const cliffRockAlbedo = register(new THREE.CanvasTexture(cliffCanvas), true, 2, 2);
  const cliffRockBump = register(new THREE.CanvasTexture(cliffBCanvas), false, 2, 2);

  // 5. Twin Decalogue Sapphire/Lapis Stone Tablets (Commandments 1–5 & 6–10 + Engraved Bump)
  const buildTabletDecal = (lines: string[], seed: number) => {
    const [canvas, ctx] = makeCanvas(256, 384);
    const rng = mulberry32(seed);
    const grad = ctx.createLinearGradient(0, 0, 256, 384);
    grad.addColorStop(0, "#273b59");
    grad.addColorStop(0.55, "#1b2940");
    grad.addColorStop(1, "#121c2d");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 384);

    // Lapis pyrite flecks
    for (let i = 0; i < 800; i++) {
      ctx.fillStyle = rng() > 0.45 ? "rgba(224, 186, 98, 0.11)" : "rgba(255, 255, 255, 0.05)";
      ctx.fillRect(rng() * 256, rng() * 384, 2, 2);
    }

    // Arched gold border matching arched stele silhouette
    ctx.strokeStyle = "rgba(232, 196, 106, 0.85)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(22, 362);
    ctx.lineTo(22, 134);
    ctx.arc(128, 134, 106, Math.PI, 0, false);
    ctx.lineTo(234, 362);
    ctx.closePath();
    ctx.stroke();

    ctx.fillStyle = "rgba(242, 214, 144, 0.94)";
    ctx.font = "bold 22px serif";
    ctx.textAlign = "center";
    lines.forEach((line, idx) => {
      ctx.fillText(line, 128, 132 + idx * 46);
    });
    return canvas;
  };

  const tabLeftCanvas = buildTabletDecal(
    ["א · אָנֹכִי ה׳", "ב · לֹא יִהְיֶה", "ג · לֹא תִשָּׂא", "ד · זָכוֹר אֶת", "ה · כַּבֵּד אֶת"],
    505
  );
  const tabRightCanvas = buildTabletDecal(
    ["ו · לֹא תִרְצָח", "ז · לֹא תִנְאָף", "ח · לֹא תִגְנֹב", "ט · לֹא תַעֲנֶה", "י · לֹא תַחְמֹד"],
    509
  );
  const [tabBCanvas, tabBCtx] = makeCanvas(256, 384);
  {
    tabBCtx.fillStyle = "#888888";
    tabBCtx.fillRect(0, 0, 256, 384);
    tabBCtx.strokeStyle = "#484848";
    tabBCtx.lineWidth = 5;
    tabBCtx.beginPath();
    tabBCtx.moveTo(22, 362);
    tabBCtx.lineTo(22, 134);
    tabBCtx.arc(128, 134, 106, Math.PI, 0, false);
    tabBCtx.lineTo(234, 362);
    tabBCtx.closePath();
    tabBCtx.stroke();
    tabBCtx.fillStyle = "#363636";
    tabBCtx.font = "bold 22px serif";
    tabBCtx.textAlign = "center";
    for (let i = 0; i < 5; i++) {
      tabBCtx.fillRect(58, 120 + i * 46, 140, 10);
    }
  }
  const tabletDecalLeft = register(new THREE.CanvasTexture(tabLeftCanvas), true, 1, 1);
  const tabletDecalRight = register(new THREE.CanvasTexture(tabRightCanvas), true, 1, 1);
  const tabletBump = register(new THREE.CanvasTexture(tabBCanvas), false, 1, 1);

  // 6. Tabernacle Sacred Woven Veil with Embroidered Cherubim (Exod 26:31)
  const [veilCanvas, veilCtx] = makeCanvas(512, 512);
  const [veilBCanvas, veilBCtx] = makeCanvas(512, 512);
  {
    const bands = ["#1b356b", "#572264", "#982124", "#ede3ce", "#1b356b"];
    const bw = 512 / bands.length;
    bands.forEach((c, idx) => {
      veilCtx.fillStyle = c;
      veilCtx.fillRect(idx * bw, 0, bw + 1, 512);
    });
    veilBCtx.fillStyle = "#7a7a7a";
    veilBCtx.fillRect(0, 0, 512, 512);

    // Fine twined linen cross-weave
    for (let y = 0; y < 512; y += 6) {
      veilCtx.fillStyle = y % 12 === 0 ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)";
      veilCtx.fillRect(0, y, 512, 2);
      veilBCtx.fillStyle = y % 12 === 0 ? "#8e8e8e" : "#6b6b6b";
      veilBCtx.fillRect(0, y, 512, 2);
    }
    for (let x = 0; x < 512; x += 6) {
      veilCtx.fillStyle = "rgba(0, 0, 0, 0.1)";
      veilCtx.fillRect(x, 0, 1.5, 512);
    }

    // Gold brocade borders & woven Cherubim figures per Exodus 26:31
    veilCtx.strokeStyle = "rgba(232, 194, 100, 0.65)";
    veilCtx.lineWidth = 3;
    veilCtx.strokeRect(10, 10, 492, 492);
    [128, 384].forEach((cy) => {
      [128, 384].forEach((cx) => {
        drawCherubEmblem(veilCtx, veilBCtx, cx, cy, 1.35);
      });
    });
    drawCherubEmblem(veilCtx, veilBCtx, 256, 256, 1.45);
  }
  const veilAlbedo = register(new THREE.CanvasTexture(veilCanvas), true, 1, 1);
  const veilBump = register(new THREE.CanvasTexture(veilBCanvas), false, 1, 1);

  // 6b. High Priest's Spun-Gold & Royal Ephod Textile + Gold Thread Relief Bump
  const [ephodCanvas, ephodCtx] = makeCanvas(512, 512);
  const [ephodBCanvas, ephodBCtx] = makeCanvas(512, 512);
  {
    ephodCtx.fillStyle = "#192d57";
    ephodCtx.fillRect(0, 0, 512, 512);
    ephodBCtx.fillStyle = "#707070";
    ephodBCtx.fillRect(0, 0, 512, 512);
    const stripes = ["#1e3b72", "#592266", "#912024", "#e7dec8"];
    for (let x = 0; x < 512; x += 32) {
      ephodCtx.fillStyle = stripes[(x / 32) % stripes.length];
      ephodCtx.fillRect(x, 0, 28, 512);
    }
    ephodCtx.strokeStyle = "rgba(236, 196, 94, 0.66)";
    ephodCtx.lineWidth = 2.4;
    ephodBCtx.strokeStyle = "#d4d4d4";
    ephodBCtx.lineWidth = 2.5;
    for (let i = -512; i < 1024; i += 24) {
      ephodCtx.beginPath();
      ephodCtx.moveTo(i, 0);
      ephodCtx.lineTo(i + 512, 512);
      ephodCtx.stroke();
      ephodCtx.beginPath();
      ephodCtx.moveTo(i, 512);
      ephodCtx.lineTo(i + 512, 0);
      ephodCtx.stroke();

      ephodBCtx.beginPath();
      ephodBCtx.moveTo(i, 0);
      ephodBCtx.lineTo(i + 512, 512);
      ephodBCtx.stroke();
      ephodBCtx.beginPath();
      ephodBCtx.moveTo(i, 512);
      ephodBCtx.lineTo(i + 512, 0);
      ephodBCtx.stroke();
    }
  }
  const ephodAlbedo = register(new THREE.CanvasTexture(ephodCanvas), true, 1, 1);
  const ephodBump = register(new THREE.CanvasTexture(ephodBCanvas), false, 1, 1);

  // 7. Showbread Golden Baked Loaf Crust Texture + Bump
  const [breadCanvas, breadCtx] = makeCanvas(256, 256);
  const [breadBCanvas, breadBCtx] = makeCanvas(256, 256);
  {
    const rng = mulberry32(717);
    const bg = breadCtx.createRadialGradient(128, 128, 24, 128, 128, 130);
    bg.addColorStop(0, "#ebc074");
    bg.addColorStop(0.65, "#cb8d40");
    bg.addColorStop(1, "#985a20");
    breadCtx.fillStyle = bg;
    breadCtx.fillRect(0, 0, 256, 256);
    breadBCtx.fillStyle = "#888888";
    breadBCtx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 750; i++) {
      const bx = rng() * 256;
      const by = rng() * 256;
      const isLight = rng() > 0.5;
      breadCtx.fillStyle = isLight ? "rgba(255,235,190,0.22)" : "rgba(110,60,18,0.2)";
      breadCtx.fillRect(bx, by, 2.5, 2.5);
      breadBCtx.fillStyle = isLight ? "rgb(156,156,156)" : "rgb(104,104,104)";
      breadBCtx.fillRect(bx, by, 2.5, 2.5);
    }
    breadCtx.strokeStyle = "rgba(118, 66, 22, 0.52)";
    breadCtx.lineWidth = 4;
    breadBCtx.strokeStyle = "rgb(45,45,45)";
    breadBCtx.lineWidth = 4;
    for (let p = 56; p <= 200; p += 48) {
      breadCtx.beginPath();
      breadCtx.moveTo(p, 24);
      breadCtx.lineTo(p, 232);
      breadCtx.stroke();
      breadBCtx.beginPath();
      breadBCtx.moveTo(p, 24);
      breadBCtx.lineTo(p, 232);
      breadBCtx.stroke();
    }
  }
  const breadCrustAlbedo = register(new THREE.CanvasTexture(breadCanvas), true, 1, 1);
  const breadBump = register(new THREE.CanvasTexture(breadBCanvas), false, 1, 1);

  // 8. Soft Multi-Center Water Ripple Bump Map
  const [waterCanvas, waterCtx] = makeCanvas(256, 256);
  {
    const rng = mulberry32(808);
    waterCtx.fillStyle = "#808080";
    waterCtx.fillRect(0, 0, 256, 256);
    for (let c = 0; c < 6; c++) {
      const wx = 40 + rng() * 176;
      const wy = 40 + rng() * 176;
      for (let r = 10; r <= 70; r += 14) {
        waterCtx.strokeStyle = r % 28 === 10 ? "rgba(182,182,182,0.26)" : "rgba(78,78,78,0.26)";
        waterCtx.lineWidth = 2.4;
        waterCtx.beginPath();
        waterCtx.arc(wx, wy, r, 0, Math.PI * 2);
        waterCtx.stroke();
      }
    }
  }
  const waterRippleBump = register(new THREE.CanvasTexture(waterCanvas), false, 2, 2);

  // 9. Soft Radial Contact Shadow Map (Alpha)
  const [shCanvas, shCtx] = makeCanvas(256, 256);
  {
    const g = shCtx.createRadialGradient(128, 128, 10, 128, 128, 124);
    g.addColorStop(0, "rgba(0, 0, 0, 0.88)");
    g.addColorStop(0.45, "rgba(0, 0, 0, 0.44)");
    g.addColorStop(1, "rgba(0, 0, 0, 0)");
    shCtx.fillStyle = g;
    shCtx.fillRect(0, 0, 256, 256);
  }
  const contactShadow = register(new THREE.CanvasTexture(shCanvas), true, 1, 1);
  contactShadow.wrapS = THREE.ClampToEdgeWrapping;
  contactShadow.wrapT = THREE.ClampToEdgeWrapping;

  // 10. Mesopotamian Sun-Fired Baked Brick Albedo + Bump (Tower of Babel)
  const [brickCanvas, brickCtx] = makeCanvas(512, 512);
  const [brickBCanvas, brickBCtx] = makeCanvas(512, 512);
  {
    const rng = mulberry32(909);
    brickCtx.fillStyle = "#b57a49";
    brickCtx.fillRect(0, 0, 512, 512);
    brickBCtx.fillStyle = "#888888";
    brickBCtx.fillRect(0, 0, 512, 512);

    const rowH = 32;
    const brickW = 64;
    for (let row = 0; row < 16; row++) {
      const off = (row % 2) * (brickW / 2);
      for (let col = -1; col < 9; col++) {
        const bx = col * brickW + off;
        const by = row * rowH;
        const delta = Math.floor((rng() - 0.5) * 32);
        brickCtx.fillStyle = `rgb(${182 + delta}, ${122 + Math.floor(delta * 0.7)}, ${73 + Math.floor(delta * 0.5)})`;
        brickCtx.fillRect(bx + 2, by + 2, brickW - 4, rowH - 4);
        const bv = 136 + delta;
        brickBCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
        brickBCtx.fillRect(bx + 2, by + 2, brickW - 4, rowH - 4);
      }
      brickCtx.fillStyle = "rgba(30, 24, 20, 0.82)";
      brickCtx.fillRect(0, row * rowH, 512, 3);
      brickBCtx.fillStyle = "rgb(38,38,38)";
      brickBCtx.fillRect(0, row * rowH, 512, 3);
    }
  }
  const bakedBrickAlbedo = register(new THREE.CanvasTexture(brickCanvas), true, 3, 2);
  const bakedBrickBump = register(new THREE.CanvasTexture(brickBCanvas), false, 3, 2);

  // 11. Bitumen Mortar Core (Tower of Babel)
  const [bitCanvas, bitCtx] = makeCanvas(256, 256);
  {
    const rng = mulberry32(918);
    bitCtx.fillStyle = "#221e1b";
    bitCtx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1100; i++) {
      const v = 22 + Math.floor(rng() * 26);
      bitCtx.fillStyle = `rgb(${v + 4},${v},${v - 2})`;
      bitCtx.fillRect(rng() * 256, rng() * 256, 3, 3);
    }
  }
  const bitumenAlbedo = register(new THREE.CanvasTexture(bitCanvas), true, 2, 2);

  // 12. Forged Bronze Serpent Scales Albedo + Bump (Nehushtan — Num 21:9)
  const [serpCanvas, serpCtx] = makeCanvas(256, 256);
  const [serpBCanvas, serpBCtx] = makeCanvas(256, 256);
  {
    serpCtx.fillStyle = "#b87835";
    serpCtx.fillRect(0, 0, 256, 256);
    serpBCtx.fillStyle = "#5a5a5a";
    serpBCtx.fillRect(0, 0, 256, 256);

    const stepX = 24;
    const stepY = 18;
    for (let row = -1; row < 16; row++) {
      const off = (row % 2) * (stepX * 0.5);
      for (let col = -1; col < 13; col++) {
        const cx = col * stepX + off;
        const cy = row * stepY;

        const g = serpCtx.createRadialGradient(cx, cy - 2, 1, cx, cy, stepX * 0.6);
        g.addColorStop(0, "#df9f52");
        g.addColorStop(0.7, "#aa6b2e");
        g.addColorStop(1, "#6b3f19");
        serpCtx.fillStyle = g;
        serpCtx.beginPath();
        serpCtx.moveTo(cx, cy - stepY * 0.6);
        serpCtx.lineTo(cx + stepX * 0.55, cy);
        serpCtx.lineTo(cx, cy + stepY * 0.65);
        serpCtx.lineTo(cx - stepX * 0.55, cy);
        serpCtx.closePath();
        serpCtx.fill();

        const bg = serpBCtx.createRadialGradient(cx, cy, 1, cx, cy, stepX * 0.55);
        bg.addColorStop(0, "#dedede");
        bg.addColorStop(0.75, "#929292");
        bg.addColorStop(1, "#383838");
        serpBCtx.fillStyle = bg;
        serpBCtx.beginPath();
        serpBCtx.moveTo(cx, cy - stepY * 0.55);
        serpBCtx.lineTo(cx + stepX * 0.5, cy);
        serpBCtx.lineTo(cx, cy + stepY * 0.6);
        serpBCtx.lineTo(cx - stepX * 0.5, cy);
        serpBCtx.closePath();
        serpBCtx.fill();
      }
    }
  }
  const serpentScaleAlbedo = register(new THREE.CanvasTexture(serpCanvas), true, 4, 2);
  const serpentScaleBump = register(new THREE.CanvasTexture(serpBCanvas), false, 4, 2);

  // 13. Woven Fine Burial Linen & Courtyard Linen (Albedo + Bump)
  const [shroudCanvas, shroudCtx] = makeCanvas(256, 256);
  const [shroudBCanvas, shroudBCtx] = makeCanvas(256, 256);
  {
    shroudCtx.fillStyle = "#ece5d6";
    shroudCtx.fillRect(0, 0, 256, 256);
    shroudBCtx.fillStyle = "#7c7c7c";
    shroudBCtx.fillRect(0, 0, 256, 256);

    shroudCtx.strokeStyle = "rgba(168, 155, 132, 0.28)";
    shroudCtx.lineWidth = 1;
    shroudBCtx.strokeStyle = "#9c9c9c";
    shroudBCtx.lineWidth = 1;
    for (let i = 0; i < 256; i += 5) {
      shroudCtx.beginPath();
      shroudCtx.moveTo(i, 0);
      shroudCtx.lineTo(i, 256);
      shroudCtx.stroke();
      shroudCtx.beginPath();
      shroudCtx.moveTo(0, i);
      shroudCtx.lineTo(256, i);
      shroudCtx.stroke();

      shroudBCtx.beginPath();
      shroudBCtx.moveTo(i, 0);
      shroudBCtx.lineTo(i, 256);
      shroudBCtx.stroke();
      shroudBCtx.beginPath();
      shroudBCtx.moveTo(0, i);
      shroudBCtx.lineTo(256, i);
      shroudBCtx.stroke();
    }
    // Subtle woven selvedge stripe
    shroudCtx.fillStyle = "rgba(182, 166, 138, 0.22)";
    shroudCtx.fillRect(0, 18, 256, 6);
    shroudCtx.fillRect(0, 232, 256, 6);
  }
  const linenShroudAlbedo = register(new THREE.CanvasTexture(shroudCanvas), true, 2, 2);
  const linenShroudBump = register(new THREE.CanvasTexture(shroudBCanvas), false, 2, 2);

  // 14. Mediterranean Olive Leaf Canopy & Gnarled Olive Bark
  const [leafCanvas, leafCtx] = makeCanvas(256, 256);
  {
    const rng = mulberry32(951);
    leafCtx.fillStyle = "#516b48";
    leafCtx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 420; i++) {
      const lx = rng() * 256;
      const ly = rng() * 256;
      const ang = rng() * Math.PI;
      leafCtx.save();
      leafCtx.translate(lx, ly);
      leafCtx.rotate(ang);
      leafCtx.fillStyle = rng() > 0.4 ? "rgba(138, 158, 126, 0.55)" : "rgba(56, 78, 48, 0.6)";
      leafCtx.beginPath();
      leafCtx.ellipse(0, 0, 9, 3, 0, 0, Math.PI * 2);
      leafCtx.fill();
      leafCtx.restore();
    }
  }
  const oliveLeafAlbedo = register(new THREE.CanvasTexture(leafCanvas), true, 2, 2);

  const [barkCanvas, barkCtx] = makeCanvas(256, 256);
  {
    const rng = mulberry32(977);
    barkCtx.fillStyle = "#695543";
    barkCtx.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 3) {
      const d = Math.floor((rng() - 0.5) * 28);
      barkCtx.fillStyle = `rgb(${102 + d}, ${84 + Math.floor(d * 0.8)}, ${66 + Math.floor(d * 0.6)})`;
      barkCtx.fillRect(x, 0, 3, 256);
    }
  }
  const oliveBarkAlbedo = register(new THREE.CanvasTexture(barkCanvas), true, 2, 2);

  return {
    goldBump,
    goldRoughness,
    bronzeBump,
    bronzeRoughness,
    woodAlbedo,
    woodBump,
    cedarAlbedo,
    cedarBump,
    pitchWoodAlbedo,
    stoneAlbedo,
    stoneBump,
    jerusalemStoneAlbedo,
    jerusalemStoneBump,
    cliffRockAlbedo,
    cliffRockBump,
    tabletDecalLeft,
    tabletDecalRight,
    tabletBump,
    veilAlbedo,
    veilBump,
    ephodAlbedo,
    ephodBump,
    breadCrustAlbedo,
    breadBump,
    waterRippleBump,
    bakedBrickAlbedo,
    bakedBrickBump,
    bitumenAlbedo,
    serpentScaleAlbedo,
    serpentScaleBump,
    linenShroudAlbedo,
    linenShroudBump,
    oliveLeafAlbedo,
    oliveBarkAlbedo,
    contactShadow,
    dispose: () => {
      for (const tex of created) tex.dispose();
    },
  };
}
