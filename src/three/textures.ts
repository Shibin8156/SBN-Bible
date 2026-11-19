import * as THREE from "three";

export interface ProceduralTexturePack {
  goldBump: THREE.CanvasTexture;
  bronzeBump: THREE.CanvasTexture;
  woodAlbedo: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  cedarAlbedo: THREE.CanvasTexture;
  cedarBump: THREE.CanvasTexture;
  pitchWoodAlbedo: THREE.CanvasTexture;
  stoneAlbedo: THREE.CanvasTexture;
  stoneBump: THREE.CanvasTexture;
  jerusalemStoneAlbedo: THREE.CanvasTexture;
  jerusalemStoneBump: THREE.CanvasTexture;
  tabletDecal: THREE.CanvasTexture;
  veilAlbedo: THREE.CanvasTexture;
  ephodAlbedo: THREE.CanvasTexture;
  breadCrustAlbedo: THREE.CanvasTexture;
  waterRippleBump: THREE.CanvasTexture;
  bakedBrickAlbedo: THREE.CanvasTexture;
  bakedBrickBump: THREE.CanvasTexture;
  bitumenAlbedo: THREE.CanvasTexture;
  linenShroudAlbedo: THREE.CanvasTexture;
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

  // 1. Brushed Gold Micro-Grain Bump Map (Linear)
  const [goldCanvas, goldCtx] = makeCanvas(256, 256);
  {
    const rng = mulberry32(101);
    goldCtx.fillStyle = "#808080";
    goldCtx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y++) {
      const shade = Math.floor(114 + rng() * 28);
      goldCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
      goldCtx.fillRect(0, y, 256, 1);
    }
    for (let i = 0; i < 420; i++) {
      const x = rng() * 256;
      const y = rng() * 256;
      const len = 18 + rng() * 64;
      const v = rng() > 0.5 ? 168 : 92;
      goldCtx.strokeStyle = `rgba(${v},${v},${v},0.22)`;
      goldCtx.lineWidth = 1;
      goldCtx.beginPath();
      goldCtx.moveTo(x, y);
      goldCtx.lineTo(x + len, y);
      goldCtx.stroke();
    }
  }
  const goldBump = register(new THREE.CanvasTexture(goldCanvas), false, 2, 2);

  // 2. Hammered Bronze Dimple Bump Map (Linear)
  const [bronzeCanvas, bronzeCtx] = makeCanvas(256, 256);
  {
    const rng = mulberry32(202);
    bronzeCtx.fillStyle = "#787878";
    bronzeCtx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 520; i++) {
      const cx = rng() * 256;
      const cy = rng() * 256;
      const r = 3 + rng() * 8;
      const g = bronzeCtx.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, "rgba(52,52,52,0.55)");
      g.addColorStop(0.75, "rgba(138,138,138,0.3)");
      g.addColorStop(1, "rgba(120,120,120,0)");
      bronzeCtx.fillStyle = g;
      bronzeCtx.beginPath();
      bronzeCtx.arc(cx, cy, r, 0, Math.PI * 2);
      bronzeCtx.fill();
    }
  }
  const bronzeBump = register(new THREE.CanvasTexture(bronzeCanvas), false, 2, 2);

  // 3. Acacia Wood Albedo + Bump
  const [woodCanvas, woodCtx] = makeCanvas(512, 512);
  const [woodBCanvas, woodBCtx] = makeCanvas(512, 512);
  {
    const rng = mulberry32(303);
    woodCtx.fillStyle = "#5c3921";
    woodCtx.fillRect(0, 0, 512, 512);
    woodBCtx.fillStyle = "#808080";
    woodBCtx.fillRect(0, 0, 512, 512);

    for (let y = 0; y < 512; y += 2) {
      const wave = Math.sin(y * 0.045) * 14 + Math.sin(y * 0.13) * 5;
      const dark = Math.floor(rng() * 26);
      woodCtx.strokeStyle = `rgb(${84 - dark}, ${52 - Math.floor(dark * 0.7)}, ${30 - Math.floor(dark * 0.4)})`;
      woodCtx.lineWidth = 1.6;
      woodCtx.beginPath();
      woodCtx.moveTo(0, y);
      for (let x = 0; x <= 512; x += 32) {
        woodCtx.lineTo(x, y + Math.sin((x + wave) * 0.025) * 3.5);
      }
      woodCtx.stroke();

      const bv = 115 + Math.floor(rng() * 34);
      woodBCtx.strokeStyle = `rgb(${bv},${bv},${bv})`;
      woodBCtx.lineWidth = 1.5;
      woodBCtx.beginPath();
      woodBCtx.moveTo(0, y);
      for (let x = 0; x <= 512; x += 32) {
        woodBCtx.lineTo(x, y + Math.sin((x + wave) * 0.025) * 3.5);
      }
      woodBCtx.stroke();
    }
  }
  const woodAlbedo = register(new THREE.CanvasTexture(woodCanvas), true, 1, 1);
  const woodBump = register(new THREE.CanvasTexture(woodBCanvas), false, 1, 1);

  // 3b. Warm Lebanese Cedar Planks (Albedo + Bump) for Solomon's Temple & Noah's Ark Decks
  const [cedarCanvas, cedarCtx] = makeCanvas(512, 512);
  const [cedarBCanvas, cedarBCtx] = makeCanvas(512, 512);
  {
    const rng = mulberry32(319);
    cedarCtx.fillStyle = "#8a5230";
    cedarCtx.fillRect(0, 0, 512, 512);
    cedarBCtx.fillStyle = "#828282";
    cedarBCtx.fillRect(0, 0, 512, 512);

    for (let y = 0; y < 512; y += 2) {
      const d = Math.floor((rng() - 0.5) * 24);
      cedarCtx.fillStyle = `rgb(${136 + d}, ${82 + Math.floor(d * 0.6)}, ${46 + Math.floor(d * 0.4)})`;
      cedarCtx.fillRect(0, y, 512, 2);
      const bv = 128 + d;
      cedarBCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      cedarBCtx.fillRect(0, y, 512, 2);
    }
    // Horizontal plank seams
    for (let py = 0; py < 512; py += 64) {
      cedarCtx.fillStyle = "rgba(42, 22, 10, 0.55)";
      cedarCtx.fillRect(0, py, 512, 3);
      cedarBCtx.fillStyle = "rgb(40,40,40)";
      cedarBCtx.fillRect(0, py, 512, 3);
    }
  }
  const cedarAlbedo = register(new THREE.CanvasTexture(cedarCanvas), true, 2, 2);
  const cedarBump = register(new THREE.CanvasTexture(cedarBCanvas), false, 2, 2);

  // 3c. Bitumen-Pitched Gopher Wood Hull Planks (Noah's Ark)
  const [pitchCanvas, pitchCtx] = makeCanvas(512, 512);
  {
    const rng = mulberry32(355);
    pitchCtx.fillStyle = "#2b211a";
    pitchCtx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 3) {
      const shift = Math.floor((rng() - 0.5) * 14);
      pitchCtx.fillStyle = `rgb(${44 + shift}, ${33 + shift}, ${26 + Math.floor(shift * 0.7)})`;
      pitchCtx.fillRect(0, y, 512, 3);
    }
    for (let py = 0; py < 512; py += 42) {
      pitchCtx.fillStyle = "rgba(10, 8, 6, 0.85)";
      pitchCtx.fillRect(0, py, 512, 4);
      // Subtle pitch sheen highlight edge
      pitchCtx.fillStyle = "rgba(96, 72, 50, 0.25)";
      pitchCtx.fillRect(0, py + 4, 512, 2);
    }
  }
  const pitchWoodAlbedo = register(new THREE.CanvasTexture(pitchCanvas), true, 3, 2);

  // 4. Desert Travertine Limestone Floor Albedo + Bump
  const [stoneCanvas, stoneCtx] = makeCanvas(512, 512);
  const [stoneBCanvas, stoneBCtx] = makeCanvas(512, 512);
  {
    const rng = mulberry32(404);
    stoneCtx.fillStyle = "#cfc3ab";
    stoneCtx.fillRect(0, 0, 512, 512);
    stoneBCtx.fillStyle = "#888888";
    stoneBCtx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 3600; i++) {
      const x = rng() * 512;
      const y = rng() * 512;
      const r = 0.8 + rng() * 2.6;
      const delta = Math.floor((rng() - 0.5) * 30);
      stoneCtx.fillStyle = `rgb(${205 + delta}, ${193 + delta}, ${169 + delta})`;
      stoneCtx.fillRect(x, y, r, r);

      const bv = 128 + delta * 1.4;
      stoneBCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      stoneBCtx.fillRect(x, y, r, r);
    }

    stoneCtx.strokeStyle = "rgba(110, 96, 74, 0.45)";
    stoneCtx.lineWidth = 2;
    stoneBCtx.strokeStyle = "rgb(55, 55, 55)";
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

  // 4b. Dressed Royal Jerusalem Limestone Ashlar (Solomon's Temple)
  const [jCanvas, jCtx] = makeCanvas(512, 512);
  const [jBCanvas, jBCtx] = makeCanvas(512, 512);
  {
    const rng = mulberry32(477);
    jCtx.fillStyle = "#e8e0cf";
    jCtx.fillRect(0, 0, 512, 512);
    jBCtx.fillStyle = "#909090";
    jBCtx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2200; i++) {
      const d = Math.floor((rng() - 0.5) * 18);
      jCtx.fillStyle = `rgb(${230 + d}, ${222 + d}, ${205 + d})`;
      jCtx.fillRect(rng() * 512, rng() * 512, 2.2, 2.2);
    }
    const rowH = 64;
    jCtx.strokeStyle = "rgba(130, 118, 96, 0.48)";
    jCtx.lineWidth = 2.5;
    jBCtx.strokeStyle = "rgb(50,50,50)";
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
    for (let row = 0; row < 8; row++) {
      const off = (row % 2) * 64;
      for (let x = off; x <= 512; x += 128) {
        jCtx.beginPath();
        jCtx.moveTo(x, row * rowH);
        jCtx.lineTo(x, (row + 1) * rowH);
        jCtx.stroke();
        jBCtx.beginPath();
        jBCtx.moveTo(x, row * rowH);
        jBCtx.lineTo(x, (row + 1) * rowH);
        jBCtx.stroke();
      }
    }
  }
  const jerusalemStoneAlbedo = register(new THREE.CanvasTexture(jCanvas), true, 3, 2);
  const jerusalemStoneBump = register(new THREE.CanvasTexture(jBCanvas), false, 3, 2);

  // 5. Decalogue Sapphire/Lapis Stone Tablet Engraving Texture
  const [tabCanvas, tabCtx] = makeCanvas(256, 384);
  {
    const rng = mulberry32(505);
    const grad = tabCtx.createLinearGradient(0, 0, 256, 384);
    grad.addColorStop(0, "#24344d");
    grad.addColorStop(0.55, "#1b273b");
    grad.addColorStop(1, "#121a28");
    tabCtx.fillStyle = grad;
    tabCtx.fillRect(0, 0, 256, 384);

    for (let i = 0; i < 650; i++) {
      tabCtx.fillStyle =
        rng() > 0.5 ? "rgba(218, 178, 92, 0.08)" : "rgba(255, 255, 255, 0.04)";
      tabCtx.fillRect(rng() * 256, rng() * 384, 2, 2);
    }

    tabCtx.strokeStyle = "rgba(220, 184, 98, 0.72)";
    tabCtx.lineWidth = 3;
    tabCtx.strokeRect(18, 22, 220, 340);

    tabCtx.fillStyle = "rgba(235, 206, 134, 0.88)";
    tabCtx.font = "bold 24px serif";
    tabCtx.textAlign = "center";
    const lines = [
      "א · אָנֹכִי ה׳",
      "ב · לֹא יִהְיֶה",
      "ג · לֹא תִשָּׂא",
      "ד · זָכוֹר אֶת",
      "ה · כַּבֵּד אֶת",
    ];
    lines.forEach((line, idx) => {
      tabCtx.fillText(line, 128, 92 + idx * 54);
    });
  }
  const tabletDecal = register(new THREE.CanvasTexture(tabCanvas), true, 1, 1);

  // 6. Tabernacle Sacred Woven Veil (Blue, Purple, Scarlet & Fine Linen)
  const [veilCanvas, veilCtx] = makeCanvas(512, 512);
  {
    const bands = ["#1f3a6e", "#5b2467", "#9b2323", "#ebe2cf", "#1f3a6e"];
    const bw = 512 / bands.length;
    bands.forEach((c, idx) => {
      veilCtx.fillStyle = c;
      veilCtx.fillRect(idx * bw, 0, bw + 1, 512);
    });
    veilCtx.strokeStyle = "rgba(222, 185, 102, 0.36)";
    veilCtx.lineWidth = 2;
    for (let y = 12; y < 512; y += 24) {
      veilCtx.beginPath();
      veilCtx.moveTo(0, y);
      veilCtx.lineTo(512, y);
      veilCtx.stroke();
    }
    for (let x = 10; x < 512; x += 12) {
      veilCtx.strokeStyle = "rgba(0, 0, 0, 0.14)";
      veilCtx.beginPath();
      veilCtx.moveTo(x, 0);
      veilCtx.lineTo(x, 512);
      veilCtx.stroke();
    }
  }
  const veilAlbedo = register(new THREE.CanvasTexture(veilCanvas), true, 1, 1);

  // 6b. High Priest's Spun-Gold & Royal Ephod Textile
  const [ephodCanvas, ephodCtx] = makeCanvas(512, 512);
  {
    ephodCtx.fillStyle = "#192d57";
    ephodCtx.fillRect(0, 0, 512, 512);
    const stripes = ["#213d73", "#582266", "#8d2024", "#e4dac3"];
    for (let x = 0; x < 512; x += 32) {
      ephodCtx.fillStyle = stripes[(x / 32) % stripes.length];
      ephodCtx.fillRect(x, 0, 28, 512);
    }
    // Diagonal beaten gold thread lattice embroidery
    ephodCtx.strokeStyle = "rgba(232, 192, 92, 0.58)";
    ephodCtx.lineWidth = 2;
    for (let i = -512; i < 1024; i += 24) {
      ephodCtx.beginPath();
      ephodCtx.moveTo(i, 0);
      ephodCtx.lineTo(i + 512, 512);
      ephodCtx.stroke();
      ephodCtx.beginPath();
      ephodCtx.moveTo(i, 512);
      ephodCtx.lineTo(i + 512, 0);
      ephodCtx.stroke();
    }
  }
  const ephodAlbedo = register(new THREE.CanvasTexture(ephodCanvas), true, 1, 1);

  // 7. Showbread Golden Baked Loaf Crust Texture
  const [breadCanvas, breadCtx] = makeCanvas(256, 256);
  {
    const rng = mulberry32(717);
    const bg = breadCtx.createRadialGradient(128, 128, 24, 128, 128, 130);
    bg.addColorStop(0, "#e6b86a");
    bg.addColorStop(0.65, "#c98b3e");
    bg.addColorStop(1, "#9a5d22");
    breadCtx.fillStyle = bg;
    breadCtx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 600; i++) {
      breadCtx.fillStyle = rng() > 0.5 ? "rgba(255,235,190,0.2)" : "rgba(110,60,18,0.18)";
      breadCtx.fillRect(rng() * 256, rng() * 256, 2.5, 2.5);
    }
    // Cross-scored top marks
    breadCtx.strokeStyle = "rgba(118, 66, 22, 0.45)";
    breadCtx.lineWidth = 4;
    for (let p = 56; p <= 200; p += 48) {
      breadCtx.beginPath();
      breadCtx.moveTo(p, 24);
      breadCtx.lineTo(p, 232);
      breadCtx.stroke();
    }
  }
  const breadCrustAlbedo = register(new THREE.CanvasTexture(breadCanvas), true, 1, 1);

  // 8. Concentric Water Ripple Bump Map
  const [waterCanvas, waterCtx] = makeCanvas(256, 256);
  {
    waterCtx.fillStyle = "#808080";
    waterCtx.fillRect(0, 0, 256, 256);
    for (let r = 8; r < 140; r += 10) {
      waterCtx.strokeStyle = r % 20 === 8 ? "rgba(195,195,195,0.45)" : "rgba(70,70,70,0.45)";
      waterCtx.lineWidth = 2.5;
      waterCtx.beginPath();
      waterCtx.arc(128, 128, r, 0, Math.PI * 2);
      waterCtx.stroke();
    }
  }
  const waterRippleBump = register(new THREE.CanvasTexture(waterCanvas), false, 3, 3);

  // 9. Soft Radial Contact Shadow Map (Alpha)
  const [shCanvas, shCtx] = makeCanvas(256, 256);
  {
    const g = shCtx.createRadialGradient(128, 128, 12, 128, 128, 124);
    g.addColorStop(0, "rgba(0, 0, 0, 0.85)");
    g.addColorStop(0.5, "rgba(0, 0, 0, 0.38)");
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
        const delta = Math.floor((rng() - 0.5) * 26);
        brickCtx.fillStyle = `rgb(${182 + delta}, ${122 + Math.floor(delta * 0.7)}, ${73 + Math.floor(delta * 0.5)})`;
        brickCtx.fillRect(bx + 2, by + 2, brickW - 4, rowH - 4);
        const bv = 134 + delta;
        brickBCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
        brickBCtx.fillRect(bx + 2, by + 2, brickW - 4, rowH - 4);
      }
      // Bitumen dark mortar joint line
      brickCtx.fillStyle = "rgba(32, 26, 22, 0.78)";
      brickCtx.fillRect(0, row * rowH, 512, 3);
      brickBCtx.fillStyle = "rgb(42,42,42)";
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
    for (let i = 0; i < 900; i++) {
      const v = 22 + Math.floor(rng() * 24);
      bitCtx.fillStyle = `rgb(${v + 4},${v},${v - 2})`;
      bitCtx.fillRect(rng() * 256, rng() * 256, 3, 3);
    }
  }
  const bitumenAlbedo = register(new THREE.CanvasTexture(bitCanvas), true, 2, 2);

  // 12. Woven Fine Burial Linen Shroud (Garden Tomb)
  const [shroudCanvas, shroudCtx] = makeCanvas(256, 256);
  {
    shroudCtx.fillStyle = "#eae3d4";
    shroudCtx.fillRect(0, 0, 256, 256);
    shroudCtx.strokeStyle = "rgba(175, 162, 138, 0.25)";
    shroudCtx.lineWidth = 1;
    for (let i = 0; i < 256; i += 6) {
      shroudCtx.beginPath();
      shroudCtx.moveTo(i, 0);
      shroudCtx.lineTo(i, 256);
      shroudCtx.stroke();
      shroudCtx.beginPath();
      shroudCtx.moveTo(0, i);
      shroudCtx.lineTo(256, i);
      shroudCtx.stroke();
    }
  }
  const linenShroudAlbedo = register(new THREE.CanvasTexture(shroudCanvas), true, 2, 2);

  return {
    goldBump,
    bronzeBump,
    woodAlbedo,
    woodBump,
    cedarAlbedo,
    cedarBump,
    pitchWoodAlbedo,
    stoneAlbedo,
    stoneBump,
    jerusalemStoneAlbedo,
    jerusalemStoneBump,
    tabletDecal,
    veilAlbedo,
    ephodAlbedo,
    breadCrustAlbedo,
    waterRippleBump,
    bakedBrickAlbedo,
    bakedBrickBump,
    bitumenAlbedo,
    linenShroudAlbedo,
    contactShadow,
    dispose: () => {
      for (const tex of created) tex.dispose();
    },
  };
}
