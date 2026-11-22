import * as THREE from "three";
import type { Measure3DDomain } from "../lib/measures-ai";
import { createProceduralTexturePack, type ProceduralTexturePack } from "./textures";
import { createSanctuaryMaterials, type SanctuaryMaterialLibrary } from "./materials";

export interface MeasureSceneDynamicParams {
  /** Normalized comparison metric: length in m, weight in g, currency in denarii, volume in L, or hour 0..12 */
  metricValue: number;
  unitId: string;
  isRoyal?: boolean;
}

export interface BuiltMeasureScene {
  domain: Measure3DDomain;
  root: THREE.Group;
  cameraPos: THREE.Vector3;
  cameraTarget: THREE.Vector3;
  updateDynamic: (params: MeasureSceneDynamicParams, dt: number) => boolean;
  dispose: () => void;
}

interface ResourceTracker {
  geos: THREE.BufferGeometry[];
  mats: THREE.Material[];
  texs: THREE.Texture[];
}

function makeTracker(): ResourceTracker {
  return { geos: [], mats: [], texs: [] };
}

function trackGeo<T extends THREE.BufferGeometry>(t: ResourceTracker, g: T): T {
  t.geos.push(g);
  return g;
}

function trackMat<T extends THREE.Material>(t: ResourceTracker, m: T): T {
  t.mats.push(m);
  return m;
}

function trackTex<T extends THREE.Texture>(t: ResourceTracker, tex: T): T {
  t.texs.push(tex);
  return tex;
}

function addShadowDisc(
  parent: THREE.Object3D,
  mats: SanctuaryMaterialLibrary,
  tracker: ResourceTracker,
  radius: number,
  x = 0,
  z = 0,
  y = 0.015
) {
  const geo = trackGeo(tracker, new THREE.CircleGeometry(radius, 36));
  const mesh = new THREE.Mesh(geo, mats.contactShadow);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, y, z);
  mesh.renderOrder = 1;
  parent.add(mesh);
}

function buildMuseumPlinth(
  tracker: ResourceTracker,
  mats: SanctuaryMaterialLibrary,
  width: number,
  depth: number
): THREE.Group {
  const plinth = new THREE.Group();

  const slabGeo = trackGeo(tracker, new THREE.BoxGeometry(width, 0.18, depth));
  const slab = new THREE.Mesh(slabGeo, mats.jerusalemAshlar);
  slab.position.y = -0.09;
  slab.receiveShadow = true;
  slab.castShadow = true;
  plinth.add(slab);

  const trimGeo = trackGeo(tracker, new THREE.BoxGeometry(width + 0.06, 0.04, depth + 0.06));
  const trim = new THREE.Mesh(trimGeo, mats.hammeredBronze);
  trim.position.y = -0.015;
  trim.receiveShadow = true;
  plinth.add(trim);

  const baseGeo = trackGeo(tracker, new THREE.BoxGeometry(width + 0.24, 0.14, depth + 0.24));
  const base = new THREE.Mesh(baseGeo, mats.darkPlinthStone);
  base.position.y = -0.24;
  base.receiveShadow = true;
  plinth.add(base);

  return plinth;
}

function makeCanvasTexture(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  aniso = 4
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (ctx) draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, Math.min(8, aniso));
  tex.needsUpdate = true;
  return tex;
}

// ============================================================================
// SCENE 1: LENGTH (Cubit Rod vs 1-Metre Rule & Human Silhouette)
// ============================================================================
function buildLengthScene(
  mats: SanctuaryMaterialLibrary,
  aniso: number
): BuiltMeasureScene {
  const tracker = makeTracker();
  const root = new THREE.Group();
  root.add(buildMuseumPlinth(tracker, mats, 4.4, 2.5));

  // Modern 1-Metre Rule Texture (2.0 Three units = 1.00 m cleanly scaled for inspection)
  const metreTex = trackTex(
    tracker,
    makeCanvasTexture(
      512,
      96,
      (ctx, w, h) => {
        ctx.fillStyle = "#f2ece0";
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = "#2b251f";
        ctx.lineWidth = 2;
        ctx.strokeRect(1, 1, w - 2, h - 2);
        for (let i = 0; i <= 10; i++) {
          const x = (i / 10) * (w - 32) + 16;
          ctx.fillStyle = "#2b251f";
          ctx.fillRect(x - 1, 0, 2, i % 5 === 0 ? 32 : 20);
          ctx.font = "bold 18px monospace";
          ctx.textAlign = "center";
          ctx.fillText(`${i * 10}`, x, 58);
        }
        ctx.fillStyle = "#7c5d2f";
        ctx.font = "bold 16px sans-serif";
        ctx.textAlign = "right";
        ctx.fillText("1 METRE (100 cm)", w - 16, 82);
      },
      aniso
    )
  );
  const metreTopMat = trackMat(
    tracker,
    new THREE.MeshStandardMaterial({ map: metreTex, roughness: 0.42, metalness: 0.08 })
  );

  // 1-Metre Reference Rod sitting toward front edge
  const metreBar = new THREE.Mesh(
    trackGeo(tracker, new THREE.BoxGeometry(2.0, 0.07, 0.22)),
    [mats.darkPlinthStone, mats.darkPlinthStone, metreTopMat, mats.darkPlinthStone, mats.darkPlinthStone, mats.darkPlinthStone]
  );
  metreBar.position.set(-0.2, 0.035, 0.65);
  metreBar.castShadow = true;
  metreBar.receiveShadow = true;
  root.add(metreBar);
  addShadowDisc(root, mats, tracker, 1.1, -0.2, 0.65, 0.008);

  // Biblical Cedar Cubit Rod on brass cradle feet (44.5 cm = 0.89 units, royal 51.8 cm = 1.036 units)
  const cubitGroup = new THREE.Group();
  cubitGroup.position.set(-0.2, 0.14, 0.1);
  root.add(cubitGroup);

  const cubitFaceTex = trackTex(
    tracker,
    makeCanvasTexture(
      512,
      96,
      (ctx, w, h) => {
        ctx.fillStyle = "#9c6238";
        ctx.fillRect(0, 0, w, h);
        for (let p = 0; p <= 6; p++) {
          const x = (p / 6) * (w - 24) + 12;
          ctx.fillStyle = "#f4dca8";
          ctx.fillRect(x - 1.5, 0, 3, h);
          if (p < 6) {
            ctx.font = "bold 18px sans-serif";
            ctx.textAlign = "center";
            ctx.fillText(`PALM ${p + 1}`, x + (w - 24) / 12, 56);
          }
        }
      },
      aniso
    )
  );
  const cubitTopMat = trackMat(
    tracker,
    new THREE.MeshStandardMaterial({ map: cubitFaceTex, roughness: 0.65, metalness: 0.08 })
  );

  const cubitRodMesh = new THREE.Mesh(
    trackGeo(tracker, new THREE.BoxGeometry(0.89, 0.085, 0.18)),
    [mats.brushedGold, mats.brushedGold, cubitTopMat, mats.cedarWood, mats.cedarWood, mats.cedarWood]
  );
  cubitRodMesh.castShadow = true;
  cubitRodMesh.receiveShadow = true;
  cubitGroup.add(cubitRodMesh);

  // Two brass cradle feet
  [-0.32, 0.32].forEach((offsetX) => {
    const cradle = new THREE.Mesh(
      trackGeo(tracker, new THREE.CylinderGeometry(0.05, 0.075, 0.12, 16)),
      mats.hammeredBronze
    );
    cradle.position.set(offsetX, -0.08, 0);
    cradle.castShadow = true;
    cubitGroup.add(cradle);
  });

  // Carved Sculptural Human Figure (1.75 m tall = 2.1 scene units vertically stood for architectural clarity)
  const personGroup = new THREE.Group();
  personGroup.position.set(1.45, 0.0, -0.15);
  root.add(personGroup);
  addShadowDisc(root, mats, tracker, 0.42, 1.45, -0.15, 0.008);

  const stand = new THREE.Mesh(
    trackGeo(tracker, new THREE.CylinderGeometry(0.28, 0.31, 0.06, 24)),
    mats.hammeredBronze
  );
  stand.position.y = 0.03;
  stand.castShadow = true;
  personGroup.add(stand);

  // Legs
  [-0.075, 0.075].forEach((lx) => {
    const leg = new THREE.Mesh(
      trackGeo(tracker, new THREE.CapsuleGeometry(0.048, 0.62, 6, 12)),
      mats.oliveWood
    );
    leg.position.set(lx, 0.42, 0);
    leg.castShadow = true;
    personGroup.add(leg);
  });
  // Torso
  const torso = new THREE.Mesh(
    trackGeo(tracker, new THREE.CylinderGeometry(0.145, 0.115, 0.62, 16)),
    mats.acaciaWood
  );
  torso.position.y = 1.05;
  torso.castShadow = true;
  personGroup.add(torso);
  // Head
  const head = new THREE.Mesh(
    trackGeo(tracker, new THREE.SphereGeometry(0.12, 20, 16)),
    mats.oliveWood
  );
  head.position.y = 1.52;
  head.castShadow = true;
  personGroup.add(head);

  // Dynamic Stacked Quantity Gauge beside the figure (tracks cubit multiplier!)
  const dynamicPillarMat = trackMat(
    tracker,
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#d4a44a"),
      metalness: 0.72,
      roughness: 0.24,
      clearcoat: 0.3,
    })
  );
  const dynamicPillar = new THREE.Mesh(
    trackGeo(tracker, new THREE.BoxGeometry(0.26, 1.0, 0.26)),
    dynamicPillarMat
  );
  dynamicPillar.position.set(-1.35, 0.5, -0.35);
  dynamicPillar.castShadow = true;
  root.add(dynamicPillar);
  addShadowDisc(root, mats, tracker, 0.34, -1.35, -0.35, 0.008);

  const gaugeCap = new THREE.Mesh(
    trackGeo(tracker, new THREE.CylinderGeometry(0.18, 0.18, 0.05, 20)),
    mats.brushedGold
  );
  gaugeCap.position.set(-1.35, 1.02, -0.35);
  gaugeCap.castShadow = true;
  root.add(gaugeCap);

  let currentScaleH = 0.85;
  let currentRodScale = 1.0;

  return {
    domain: "length",
    root,
    cameraPos: new THREE.Vector3(0.2, 2.05, 3.65),
    cameraTarget: new THREE.Vector3(0, 0.62, 0),
    updateDynamic: (params, dt) => {
      // Scale visual column proportionally from ~0.4m up to ~20m clamped cleanly inside camera headroom
      const meters = Math.max(0.15, Math.min(20, params.metricValue || 1.0));
      const targetH = Math.max(0.25, Math.min(1.42, 0.25 + Math.log10(meters + 1) * 0.88));
      const targetRod = params.isRoyal || params.unitId === "royal-cubit" ? 1.16 : 1.0;

      currentScaleH = THREE.MathUtils.damp(currentScaleH, targetH, 6, dt);
      currentRodScale = THREE.MathUtils.damp(currentRodScale, targetRod, 6, dt);

      dynamicPillar.scale.y = currentScaleH;
      dynamicPillar.position.y = currentScaleH * 0.5;
      gaugeCap.position.y = currentScaleH + 0.025;
      cubitRodMesh.scale.x = currentRodScale;

      return (
        Math.abs(currentScaleH - targetH) > 0.003 ||
        Math.abs(currentRodScale - targetRod) > 0.003
      );
    },
    dispose: () => {
      tracker.geos.forEach((g) => g.dispose());
      tracker.mats.forEach((m) => m.dispose());
      tracker.texs.forEach((t) => t.dispose());
    },
  };
}

// ============================================================================
// SCENE 2: WEIGHT (Brass Two-Pan Balance Scale vs. 1 kg Calibration Weight)
// ============================================================================
function buildWeightScene(
  mats: SanctuaryMaterialLibrary,
  aniso: number
): BuiltMeasureScene {
  const tracker = makeTracker();
  const root = new THREE.Group();
  root.add(buildMuseumPlinth(tracker, mats, 3.8, 2.2));
  addShadowDisc(root, mats, tracker, 1.35, 0, 0, 0.008);

  // Turned pedestal & central brass upright pillar
  const basePlate = new THREE.Mesh(
    trackGeo(tracker, new THREE.CylinderGeometry(0.45, 0.54, 0.14, 28)),
    mats.acaciaWood
  );
  basePlate.position.y = 0.07;
  basePlate.castShadow = true;
  root.add(basePlate);

  const collar = new THREE.Mesh(
    trackGeo(tracker, new THREE.CylinderGeometry(0.12, 0.18, 0.16, 20)),
    mats.brushedGold
  );
  collar.position.y = 0.2;
  root.add(collar);

  const upright = new THREE.Mesh(
    trackGeo(tracker, new THREE.CylinderGeometry(0.055, 0.075, 1.48, 20)),
    mats.hammeredBronze
  );
  upright.position.y = 1.0;
  upright.castShadow = true;
  root.add(upright);

  const finial = new THREE.Mesh(
    trackGeo(tracker, new THREE.SphereGeometry(0.09, 18, 14)),
    mats.castGoldTrim
  );
  finial.position.y = 1.82;
  root.add(finial);

  // Tilting Balance Beam Group pivoted at (0, 1.72, 0)
  const beamPivot = new THREE.Group();
  beamPivot.position.set(0, 1.72, 0);
  root.add(beamPivot);

  const crossbar = new THREE.Mesh(
    trackGeo(tracker, new THREE.CylinderGeometry(0.032, 0.032, 2.32, 16)),
    mats.brushedGold
  );
  crossbar.rotation.z = Math.PI / 2;
  crossbar.castShadow = true;
  beamPivot.add(crossbar);

  // Central pointer needle descending down upright
  const pointer = new THREE.Mesh(
    trackGeo(tracker, new THREE.ConeGeometry(0.025, 0.34, 12)),
    mats.castGoldTrim
  );
  pointer.rotation.z = Math.PI;
  pointer.position.y = -0.17;
  beamPivot.add(pointer);

  // Helper to build a suspended pan + 3 brass suspension cords
  function createSuspendedPan(sideX: number): THREE.Group {
    const panGroup = new THREE.Group();
    panGroup.position.set(sideX, 1.72, 0);
    root.add(panGroup);

    const dish = new THREE.Mesh(
      trackGeo(tracker, new THREE.CylinderGeometry(0.46, 0.36, 0.07, 28)),
      mats.hammeredBronze
    );
    dish.position.y = -0.96;
    dish.castShadow = true;
    panGroup.add(dish);

    const rim = new THREE.Mesh(
      trackGeo(tracker, new THREE.TorusGeometry(0.45, 0.02, 10, 28)),
      mats.brushedGold
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.y = -0.92;
    panGroup.add(rim);

    // 3 Suspension Chains
    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI * 2;
      const rx = Math.cos(ang) * 0.42;
      const rz = Math.sin(ang) * 0.42;
      const len = Math.sqrt(rx * rx + rz * rz + 0.92 * 0.92);
      const cord = new THREE.Mesh(
        trackGeo(tracker, new THREE.CylinderGeometry(0.008, 0.008, len, 6)),
        mats.brushedGold
      );
      cord.position.set(rx * 0.5, -0.46, rz * 0.5);
      cord.lookAt(panGroup.position.x + rx, panGroup.position.y - 0.92, panGroup.position.z + rz);
      cord.rotateX(Math.PI / 2);
      panGroup.add(cord);
    }

    return panGroup;
  }

  const leftPan = createSuspendedPan(-1.12);
  const rightPan = createSuspendedPan(1.12);

  // Left Pan Payload: Carved Judean Domed Limestone Shekel Weight + Silver Coins Stack
  const stoneTex = trackTex(
    tracker,
    makeCanvasTexture(
      256,
      128,
      (ctx, w, h) => {
        ctx.fillStyle = "#d9cdb6";
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "#5c4a35";
        ctx.font = "bold 30px serif";
        ctx.textAlign = "center";
        ctx.fillText("𐤔 · 8 / SHEKEL", w / 2, h / 2 + 10);
      },
      aniso
    )
  );
  const domedStoneMat = trackMat(
    tracker,
    new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.78 })
  );
  const mainWeight = new THREE.Mesh(
    trackGeo(tracker, new THREE.SphereGeometry(0.22, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.65)),
    domedStoneMat
  );
  mainWeight.position.set(-0.08, -0.84, 0.02);
  mainWeight.castShadow = true;
  leftPan.add(mainWeight);

  // Right Pan Payload: Modern 1 kg Brushed Steel Calibration Cylinder
  const refTex = trackTex(
    tracker,
    makeCanvasTexture(
      256,
      128,
      (ctx, w, h) => {
        ctx.fillStyle = "#cfd5dd";
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "#1b1815";
        ctx.font = "bold 36px monospace";
        ctx.textAlign = "center";
        ctx.fillText("1 kg", w / 2, h / 2 + 12);
      },
      aniso
    )
  );
  const kgMat = trackMat(
    tracker,
    new THREE.MeshStandardMaterial({ map: refTex, metalness: 0.85, roughness: 0.25 })
  );
  const refKg = new THREE.Mesh(
    trackGeo(tracker, new THREE.CylinderGeometry(0.16, 0.17, 0.34, 24)),
    [kgMat, mats.silverCap, mats.silverCap]
  );
  refKg.position.set(0, -0.76, 0);
  refKg.castShadow = true;
  rightPan.add(refKg);

  const knob = new THREE.Mesh(
    trackGeo(tracker, new THREE.CylinderGeometry(0.06, 0.04, 0.08, 16)),
    mats.silverCap
  );
  knob.position.set(0, -0.56, 0);
  rightPan.add(knob);

  let currentTilt = 0.22;

  return {
    domain: "weight",
    root,
    cameraPos: new THREE.Vector3(0.0, 1.55, 3.65),
    cameraTarget: new THREE.Vector3(0, 0.95, 0),
    updateDynamic: (params, dt) => {
      // Compare grams against 1000 g (1 kg)
      const grams = Math.max(0.5, params.metricValue || 11.33);
      // log10 ratio gives intuitive angle from -0.26 rad (left heavier) to +0.26 rad (1 kg heavier)
      const logRatio = Math.log10(1000 / grams);
      const targetTilt = THREE.MathUtils.clamp(logRatio * 0.14, -0.26, 0.26);

      currentTilt = THREE.MathUtils.damp(currentTilt, targetTilt, 6, dt);
      beamPivot.rotation.z = -currentTilt;

      const dropOffset = Math.sin(currentTilt) * 1.12;
      leftPan.position.y = 1.72 + dropOffset;
      rightPan.position.y = 1.72 - dropOffset;

      const weightScale = THREE.MathUtils.clamp(0.55 + Math.log10(grams + 1) * 0.26, 0.55, 1.35);
      mainWeight.scale.setScalar(weightScale);

      return Math.abs(currentTilt - targetTilt) > 0.002;
    },
    dispose: () => {
      tracker.geos.forEach((g) => g.dispose());
      tracker.mats.forEach((m) => m.dispose());
      tracker.texs.forEach((t) => t.dispose());
    },
  };
}

// ============================================================================
// SCENE 3: CURRENCY (Tyrian Shekel, Silver Denarius, Widow's Mite & Bread Loaf)
// ============================================================================
function buildCurrencyScene(
  mats: SanctuaryMaterialLibrary,
  aniso: number
): BuiltMeasureScene {
  const tracker = makeTracker();
  const root = new THREE.Group();
  root.add(buildMuseumPlinth(tracker, mats, 4.0, 2.2));

  function makeCoinFaceMaterial(title: string, bg: string, fg: string, rim: string) {
    const tex = trackTex(
      tracker,
      makeCanvasTexture(
        256,
        256,
        (ctx, w, h) => {
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = rim;
          ctx.lineWidth = 14;
          ctx.beginPath();
          ctx.arc(128, 128, 108, 0, Math.PI * 2);
          ctx.stroke();

          // Embossed laurel ring
          ctx.setLineDash([6, 8]);
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.arc(128, 128, 92, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.fillStyle = fg;
          ctx.font = "bold 28px serif";
          ctx.textAlign = "center";
          ctx.fillText(title, 128, 136);
        },
        aniso
      )
    );
    return trackMat(
      tracker,
      new THREE.MeshStandardMaterial({ map: tex, metalness: 0.88, roughness: 0.24 })
    );
  }

  function createCoinEasel(
    x: number,
    z: number,
    radius: number,
    thickness: number,
    faceMat: THREE.Material,
    edgeMat: THREE.Material
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    root.add(g);
    addShadowDisc(root, mats, tracker, radius * 1.15, x, z, 0.008);

    const easel = new THREE.Mesh(
      trackGeo(tracker, new THREE.CylinderGeometry(radius * 0.72, radius * 0.86, 0.16, 20)),
      mats.darkPlinthStone
    );
    easel.position.y = 0.08;
    easel.castShadow = true;
    g.add(easel);

    const coin = new THREE.Mesh(
      trackGeo(tracker, new THREE.CylinderGeometry(radius, radius, thickness, 36)),
      [edgeMat, faceMat, faceMat]
    );
    coin.position.y = 0.22 + radius * 0.88;
    coin.rotation.x = Math.PI * 0.38;
    coin.castShadow = true;
    g.add(coin);

    return g;
  }

  const shekelMat = makeCoinFaceMaterial("STATER · 4×", "#cdd4dc", "#20252b", "#f2f5f8");
  const denariusMat = makeCoinFaceMaterial("DENARIUS", "#d6dce3", "#1b1f24", "#ffffff");
  const miteMat = makeCoinFaceMaterial("LEPTON", "#8a5632", "#f5d7a3", "#c28650");

  const staterCoin = createCoinEasel(-1.25, 0.05, 0.44, 0.09, shekelMat, mats.silverCap);
  const denariusCoin = createCoinEasel(-0.22, 0.18, 0.34, 0.065, denariusMat, mats.silverCap);
  const miteCoin = createCoinEasel(0.58, 0.28, 0.2, 0.04, miteMat, mats.hammeredBronze);

  // Right side: Scored Loaf of Daily Bread representing 1 Denarius = 1 Day's Food & Wages
  const loafGroup = new THREE.Group();
  loafGroup.position.set(1.36, 0.0, -0.05);
  root.add(loafGroup);
  addShadowDisc(root, mats, tracker, 0.56, 1.36, -0.05, 0.008);

  const tray = new THREE.Mesh(
    trackGeo(tracker, new THREE.CylinderGeometry(0.46, 0.48, 0.05, 24)),
    mats.cedarWood
  );
  tray.position.y = 0.025;
  tray.castShadow = true;
  loafGroup.add(tray);

  const loaf = new THREE.Mesh(
    trackGeo(tracker, new THREE.SphereGeometry(0.36, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.52)),
    mats.bakedBread
  );
  loaf.scale.set(1.1, 0.65, 0.88);
  loaf.position.y = 0.05;
  loaf.castShadow = true;
  loafGroup.add(loaf);

  let pulsePhase = 0;

  return {
    domain: "currency",
    root,
    cameraPos: new THREE.Vector3(0.0, 1.45, 3.25),
    cameraTarget: new THREE.Vector3(0.0, 0.4, 0.05),
    updateDynamic: (params, dt) => {
      pulsePhase += dt * 1.4;
      const id = params.unitId;
      const targetScaleStater = id === "stater" || id === "talent-money" ? 1.14 : 1.0;
      const targetScaleDenarius = id === "denarius" || id === "drachma" ? 1.15 : 1.0;
      const targetScaleMite = id === "lepton" || id === "quadrans" ? 1.24 : 1.0;

      staterCoin.scale.setScalar(THREE.MathUtils.damp(staterCoin.scale.x, targetScaleStater, 7, dt));
      denariusCoin.scale.setScalar(THREE.MathUtils.damp(denariusCoin.scale.x, targetScaleDenarius, 7, dt));
      miteCoin.scale.setScalar(THREE.MathUtils.damp(miteCoin.scale.x, targetScaleMite, 7, dt));
      void pulsePhase;

      return (
        Math.abs(staterCoin.scale.x - targetScaleStater) > 0.003 ||
        Math.abs(denariusCoin.scale.x - targetScaleDenarius) > 0.003 ||
        Math.abs(miteCoin.scale.x - targetScaleMite) > 0.003
      );
    },
    dispose: () => {
      tracker.geos.forEach((g) => g.dispose());
      tracker.mats.forEach((m) => m.dispose());
      tracker.texs.forEach((t) => t.dispose());
    },
  };
}

// ============================================================================
// SCENE 4: VOLUME (Cana Stone Jar, Terracotta Ephah Amphora & Animated 1L Cylinder)
// ============================================================================
function buildVolumeScene(
  mats: SanctuaryMaterialLibrary,
  _aniso: number
): BuiltMeasureScene {
  const tracker = makeTracker();
  const root = new THREE.Group();
  root.add(buildMuseumPlinth(tracker, mats, 4.2, 2.3));

  // 1. Terracotta Ephah / Bath Amphora (Lathe profile)
  const amphoraProfile = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.22, 0.04),
    new THREE.Vector2(0.42, 0.45),
    new THREE.Vector2(0.46, 0.78),
    new THREE.Vector2(0.2, 1.04),
    new THREE.Vector2(0.18, 1.22),
    new THREE.Vector2(0.24, 1.28),
    new THREE.Vector2(0.17, 1.28),
  ];
  const amphoraMat = trackMat(
    tracker,
    new THREE.MeshStandardMaterial({
      color: new THREE.Color("#b46b42"),
      roughness: 0.84,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })
  );
  const amphoraGroup = new THREE.Group();
  amphoraGroup.position.set(-1.15, 0, -0.1);
  root.add(amphoraGroup);
  addShadowDisc(root, mats, tracker, 0.56, -1.15, -0.1, 0.008);

  const amphoraBody = new THREE.Mesh(
    trackGeo(tracker, new THREE.LatheGeometry(amphoraProfile, 28)),
    amphoraMat
  );
  amphoraBody.castShadow = true;
  amphoraBody.receiveShadow = true;
  amphoraGroup.add(amphoraBody);

  [-1, 1].forEach((dir) => {
    const handle = new THREE.Mesh(
      trackGeo(tracker, new THREE.TorusGeometry(0.18, 0.032, 10, 20, Math.PI * 1.15)),
      amphoraMat
    );
    handle.position.set(dir * 0.29, 0.96, 0);
    handle.rotation.z = dir === 1 ? -Math.PI * 0.45 : Math.PI * 0.45;
    handle.castShadow = true;
    amphoraGroup.add(handle);
  });

  // 2. Cana Carved Limestone Water Jar (Stout carved silhouette)
  const stoneJarProfile = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.28, 0.04),
    new THREE.Vector2(0.48, 0.42),
    new THREE.Vector2(0.51, 0.88),
    new THREE.Vector2(0.32, 1.08),
    new THREE.Vector2(0.38, 1.2),
    new THREE.Vector2(0.28, 1.2),
  ];
  const stoneJar = new THREE.Mesh(
    trackGeo(tracker, new THREE.LatheGeometry(stoneJarProfile, 26)),
    mats.courtyardStone
  );
  stoneJar.position.set(0.05, 0, -0.15);
  stoneJar.castShadow = true;
  stoneJar.receiveShadow = true;
  root.add(stoneJar);
  addShadowDisc(root, mats, tracker, 0.6, 0.05, -0.15, 0.008);

  // 3. Modern Translucent Calibration Vessel + Animated Liquid Column
  const glassGroup = new THREE.Group();
  glassGroup.position.set(1.22, 0, 0.18);
  root.add(glassGroup);
  addShadowDisc(root, mats, tracker, 0.42, 1.22, 0.18, 0.008);

  const glassMat = trackMat(
    tracker,
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#dbeafe"),
      roughness: 0.12,
      metalness: 0.05,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    })
  );
  const glassWall = new THREE.Mesh(
    trackGeo(tracker, new THREE.CylinderGeometry(0.3, 0.3, 1.24, 24, 1, true)),
    glassMat
  );
  glassWall.position.y = 0.64;
  glassGroup.add(glassWall);

  const glassBase = new THREE.Mesh(
    trackGeo(tracker, new THREE.CylinderGeometry(0.31, 0.32, 0.04, 24)),
    mats.silverCap
  );
  glassBase.position.y = 0.02;
  glassGroup.add(glassBase);

  const liquidMat = trackMat(
    tracker,
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#d99a2e"),
      roughness: 0.18,
      metalness: 0.04,
      transparent: true,
      opacity: 0.84,
    })
  );
  const liquidCol = new THREE.Mesh(
    trackGeo(tracker, new THREE.CylinderGeometry(0.275, 0.275, 1.0, 24)),
    liquidMat
  );
  liquidCol.position.y = 0.54;
  glassGroup.add(liquidCol);

  let currentFill = 0.65;

  return {
    domain: "volume",
    root,
    cameraPos: new THREE.Vector3(0.0, 1.75, 3.65),
    cameraTarget: new THREE.Vector3(0.0, 0.58, 0),
    updateDynamic: (params, dt) => {
      const liters = Math.max(0.2, params.metricValue || 22);
      const targetFill = THREE.MathUtils.clamp(0.14 + Math.log10(liters + 1) * 0.44, 0.14, 1.12);
      currentFill = THREE.MathUtils.damp(currentFill, targetFill, 6, dt);
      liquidCol.scale.y = currentFill;
      liquidCol.position.y = 0.04 + currentFill * 0.5;
      return Math.abs(currentFill - targetFill) > 0.003;
    },
    dispose: () => {
      tracker.geos.forEach((g) => g.dispose());
      tracker.mats.forEach((m) => m.dispose());
      tracker.texs.forEach((t) => t.dispose());
    },
  };
}

// ============================================================================
// SCENE 5: TIME (Biblical Limestone Sundial & Moving Sun Arc)
// ============================================================================
function buildTimeScene(
  mats: SanctuaryMaterialLibrary,
  aniso: number
): BuiltMeasureScene {
  const tracker = makeTracker();
  const root = new THREE.Group();
  root.add(buildMuseumPlinth(tracker, mats, 3.8, 2.5));
  addShadowDisc(root, mats, tracker, 1.0, 0, 0.05, 0.008);

  // Fluted stone column base
  const column = new THREE.Mesh(
    trackGeo(tracker, new THREE.CylinderGeometry(0.45, 0.56, 0.34, 24)),
    mats.courtyardStone
  );
  column.position.y = 0.17;
  column.castShadow = true;
  column.receiveShadow = true;
  root.add(column);

  // Engraved 12-Hour Biblical Sundial Plate
  const dialTex = trackTex(
    tracker,
    makeCanvasTexture(
      512,
      512,
      (ctx, w, h) => {
        ctx.fillStyle = "#dfd5c0";
        ctx.fillRect(0, 0, w, h);
        const cx = w / 2;
        const cy = h * 0.72;
        ctx.strokeStyle = "#8e734a";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(cx, cy, 200, Math.PI, Math.PI * 2);
        ctx.stroke();

        for (let hr = 0; hr <= 12; hr++) {
          const ang = Math.PI + (hr / 12) * Math.PI;
          const x1 = cx + Math.cos(ang) * 40;
          const y1 = cy + Math.sin(ang) * 40;
          const x2 = cx + Math.cos(ang) * 194;
          const y2 = cy + Math.sin(ang) * 194;
          ctx.strokeStyle = hr % 3 === 0 ? "#5c421e" : "#9b8564";
          ctx.lineWidth = hr % 3 === 0 ? 4 : 2;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();

          if (hr % 3 === 0) {
            const lx = cx + Math.cos(ang) * 218;
            const ly = cy + Math.sin(ang) * 218 + 6;
            ctx.fillStyle = "#3a2d1b";
            ctx.font = "bold 20px serif";
            ctx.textAlign = "center";
            const label =
              hr === 0
                ? "6 AM"
                : hr === 3
                ? "3rd (9A)"
                : hr === 6
                ? "6th (12)"
                : hr === 9
                ? "9th (3P)"
                : "6 PM";
            ctx.fillText(label, lx, ly);
          }
        }
      },
      aniso
    )
  );
  const dialTopMat = trackMat(
    tracker,
    new THREE.MeshStandardMaterial({ map: dialTex, roughness: 0.72 })
  );

  const dialSlab = new THREE.Mesh(
    trackGeo(tracker, new THREE.CylinderGeometry(1.04, 1.08, 0.14, 36)),
    [mats.courtyardStone, dialTopMat, mats.courtyardStone]
  );
  dialSlab.position.y = 0.41;
  dialSlab.receiveShadow = true;
  dialSlab.castShadow = true;
  root.add(dialSlab);

  // Central Bronze Gnomon Triangle Pin
  const gnomon = new THREE.Mesh(
    trackGeo(tracker, new THREE.ConeGeometry(0.08, 0.62, 4)),
    mats.hammeredBronze
  );
  gnomon.position.set(0, 0.72, 0.36);
  gnomon.rotation.x = -0.35;
  gnomon.castShadow = true;
  root.add(gnomon);

  // Projected Shadow Needle Pivot over the dial face
  const shadowPivot = new THREE.Group();
  shadowPivot.position.set(0, 0.49, 0.4);
  root.add(shadowPivot);

  const shadowNeedleMat = trackMat(
    tracker,
    new THREE.MeshBasicMaterial({
      color: new THREE.Color("#2a2219"),
      transparent: true,
      opacity: 0.68,
    })
  );
  const shadowNeedle = new THREE.Mesh(
    trackGeo(tracker, new THREE.BoxGeometry(0.055, 0.01, 0.78)),
    shadowNeedleMat
  );
  shadowNeedle.position.z = -0.39;
  shadowPivot.add(shadowNeedle);

  // Overhead Bronze Celestial Arc + Moving Golden Sun Orb
  const arc = new THREE.Mesh(
    trackGeo(tracker, new THREE.TorusGeometry(1.42, 0.025, 10, 48, Math.PI)),
    mats.hammeredBronze
  );
  arc.position.set(0, 0.48, -0.05);
  root.add(arc);

  const sunOrbMat = trackMat(
    tracker,
    new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd06b") })
  );
  const sunOrb = new THREE.Mesh(
    trackGeo(tracker, new THREE.SphereGeometry(0.16, 24, 18)),
    sunOrbMat
  );
  root.add(sunOrb);

  let currentHour = 6;

  return {
    domain: "time",
    root,
    cameraPos: new THREE.Vector3(0.0, 2.05, 3.35),
    cameraTarget: new THREE.Vector3(0, 0.7, 0),
    updateDynamic: (params, dt) => {
      const targetHour = THREE.MathUtils.clamp(params.metricValue ?? 6, 0.5, 11.5);
      currentHour = THREE.MathUtils.damp(currentHour, targetHour, 6, dt);

      // Sun orbits east (+X / PI) -> noon -> west (-X / 0)
      const angle = Math.PI - (currentHour / 12) * Math.PI;
      sunOrb.position.set(Math.cos(angle) * 1.42, 0.48 + Math.sin(angle) * 1.42, -0.05);

      // Shadow points opposite the sun across the dial plate
      const shadowAngle = ((currentHour - 6) / 6) * (Math.PI * 0.45);
      shadowPivot.rotation.y = -shadowAngle;

      return Math.abs(currentHour - targetHour) > 0.01;
    },
    dispose: () => {
      tracker.geos.forEach((g) => g.dispose());
      tracker.mats.forEach((m) => m.dispose());
      tracker.texs.forEach((t) => t.dispose());
    },
  };
}

export function createMeasureSceneBuilder(isSoftwareGl: boolean, maxAnisotropy: number) {
  const texPack: ProceduralTexturePack = createProceduralTexturePack(maxAnisotropy);
  const materials: SanctuaryMaterialLibrary = createSanctuaryMaterials(texPack, isSoftwareGl);

  return {
    build: (domain: Measure3DDomain): BuiltMeasureScene => {
      switch (domain) {
        case "weight":
          return buildWeightScene(materials, maxAnisotropy);
        case "currency":
          return buildCurrencyScene(materials, maxAnisotropy);
        case "volume":
          return buildVolumeScene(materials, maxAnisotropy);
        case "time":
          return buildTimeScene(materials, maxAnisotropy);
        case "length":
        default:
          return buildLengthScene(materials, maxAnisotropy);
      }
    },
    dispose: () => {
      materials.dispose();
      texPack.dispose();
    },
  };
}
