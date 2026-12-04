import * as THREE from "three";
import type { SanctuaryMaterialLibrary } from "../materials";
import type { BuiltExhibit, PartTargetRef } from "../exhibits";
import { createTaperedTubeGeometry } from "../geometry-helpers";
import { addContactShadow, tagExplodable, tagInteractivePart } from "./exhibit-utils";

/**
 * 8. TOWER OF BABEL (Genesis 11:1–9 · Stepped Mesopotamian Ziggurat)
 */
export function buildBabelExhibit(mats: SanctuaryMaterialLibrary): BuiltExhibit {
  const root = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const explodables: THREE.Object3D[] = [];
  const partTargets: PartTargetRef[] = [];
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };

  addContactShadow(root, 10.6, 10.6, mats, track);

  const baseApron = new THREE.Mesh(track(new THREE.BoxGeometry(7.4, 0.14, 7.4)), mats.courtyardStone);
  baseApron.position.y = 0.07;
  baseApron.receiveShadow = true;
  root.add(baseApron);

  // Inner Bitumen-Bound Mortar Core (Gen 11:3 — "slime for mortar")
  const coreGroup = new THREE.Group();
  coreGroup.position.y = 0.14;
  [
    { w: 4.9, h: 0.56, y: 0.28 },
    { w: 4.0, h: 0.54, y: 0.83 },
    { w: 3.1, h: 0.52, y: 1.36 },
    { w: 2.2, h: 0.5, y: 1.87 },
    { w: 1.4, h: 0.48, y: 2.36 },
  ].forEach((c) => {
    const cm = new THREE.Mesh(track(new THREE.BoxGeometry(c.w, c.h, c.w)), mats.bitumenCore);
    cm.position.y = c.y;
    cm.castShadow = true;
    coreGroup.add(cm);
  });
  tagInteractivePart(coreGroup, "bitumen_core", partTargets, [-1.4, 1.3, 1.4], [-2.2, 1.4, 2.4]);
  root.add(coreGroup);

  // Outer Kiln-Fired Baked Brick Stepped Terraces + Buttress Pilasters
  const tiersGroup = new THREE.Group();
  tiersGroup.position.y = 0.14;

  const tierConfigs = [
    { w: 5.8, h: 0.54, y: 0.27, ey: 0.08 },
    { w: 4.85, h: 0.52, y: 0.8, ey: 0.28 },
    { w: 3.9, h: 0.5, y: 1.31, ey: 0.52 },
    { w: 2.98, h: 0.48, y: 1.8, ey: 0.78 },
    { w: 2.12, h: 0.45, y: 2.26, ey: 1.05 },
  ];

  tierConfigs.forEach((t) => {
    const shell = new THREE.Group();
    shell.position.y = t.y;
    const thickness = 0.22;

    const fbGeo = track(new THREE.BoxGeometry(t.w, t.h, thickness));
    const f = new THREE.Mesh(fbGeo, mats.bakedBrick);
    f.position.z = t.w / 2 - thickness / 2;
    f.castShadow = true;
    f.receiveShadow = true;

    const b = new THREE.Mesh(fbGeo, mats.bakedBrick);
    b.position.z = -t.w / 2 + thickness / 2;
    b.castShadow = true;

    const lrGeo = track(new THREE.BoxGeometry(thickness, t.h, t.w - thickness * 2));
    const l = new THREE.Mesh(lrGeo, mats.bakedBrick);
    l.position.x = -t.w / 2 + thickness / 2;
    l.castShadow = true;

    const r = new THREE.Mesh(lrGeo, mats.bakedBrick);
    r.position.x = t.w / 2 - thickness / 2;
    r.castShadow = true;

    // Slight top ledge cap trim per terrace
    const ledgeGeo = track(new THREE.BoxGeometry(t.w + 0.06, 0.05, t.w + 0.06));
    const ledge = new THREE.Mesh(ledgeGeo, mats.bakedBrick);
    ledge.position.y = t.h * 0.5 - 0.015;

    shell.add(f, b, l, r);
    // Add thin perimeter cornice trim instead of solid plate so interior core stays revealed on Explode
    const trimFB = new THREE.Mesh(track(new THREE.BoxGeometry(t.w + 0.08, 0.05, 0.26)), mats.bakedBrick);
    trimFB.position.set(0, t.h * 0.5 - 0.02, t.w / 2 - thickness / 2);
    const trimFB2 = trimFB.clone();
    trimFB2.position.z = -t.w / 2 + thickness / 2;
    shell.add(trimFB, trimFB2);

    tagExplodable(shell, 0, t.ey, 0);
    explodables.push(shell);
    tiersGroup.add(shell);
  });

  // 52 Buttress Pilasters around Tiers 1 & 2 via InstancedMesh
  const pilGeo = track(new THREE.BoxGeometry(0.16, 0.54, 0.12));
  const pilInst = new THREE.InstancedMesh(pilGeo, mats.bakedBrick, 56);
  const dummy = new THREE.Object3D();
  let pIdx = 0;
  [
    { halfW: 2.94, y: 0.27, count: 4, step: 0.58 },
    { halfW: 2.46, y: 0.8, count: 3, step: 0.62 },
  ].forEach((tier, tIdx) => {
    for (let side = 0; side < 4; side++) {
      for (let k = -tier.count; k <= tier.count; k++) {
        if (side === 0 && tIdx === 0 && Math.abs(k) <= 1) continue;
        if (pIdx >= 56) break;
        const offset = k * tier.step;
        if (side === 0) {
          dummy.position.set(offset, tier.y, tier.halfW);
          dummy.rotation.y = 0;
        } else if (side === 1) {
          dummy.position.set(offset, tier.y, -tier.halfW);
          dummy.rotation.y = 0;
        } else if (side === 2) {
          dummy.position.set(tier.halfW, tier.y, offset);
          dummy.rotation.y = Math.PI / 2;
        } else {
          dummy.position.set(-tier.halfW, tier.y, offset);
          dummy.rotation.y = Math.PI / 2;
        }
        dummy.updateMatrix();
        pilInst.setMatrixAt(pIdx++, dummy.matrix);
      }
    }
  });
  pilInst.count = pIdx;
  pilInst.instanceMatrix.needsUpdate = true;
  pilInst.computeBoundingSphere();
  tiersGroup.add(pilInst);
  tagInteractivePart(tiersGroup, "ziggurat_tiers", partTargets, [2.2, 1.35, 1.8], [3.2, 1.6, 3.2]);
  root.add(tiersGroup);

  // Triple Monumental Stepped Processional Stairways (Actual Stepped Treads + Balustrade Walls)
  const stairsGroup = new THREE.Group();
  stairsGroup.position.set(0, 0.14, 2.92);

  // Central Axial Stepped Stairway (10 discrete stepped treads + flanking parapets)
  const treadGeo = track(new THREE.BoxGeometry(0.68, 0.1, 0.18));
  for (let s = 0; s < 10; s++) {
    const tread = new THREE.Mesh(treadGeo, mats.bakedBrick);
    tread.position.set(0, 0.05 + s * 0.095, 1.25 - s * 0.13);
    tread.castShadow = true;
    tread.receiveShadow = true;
    stairsGroup.add(tread);
  }
  const cBalGeo = track(new THREE.BoxGeometry(0.1, 0.22, 1.58));
  [-0.38, 0.38].forEach((bx) => {
    const bal = new THREE.Mesh(cBalGeo, mats.bakedBrick);
    bal.position.set(bx, 0.56, 0.58);
    bal.rotation.x = 0.6;
    bal.castShadow = true;
    stairsGroup.add(bal);
  });

  // Left & Right Converging Stepped Stairways
  const sideTreadGeo = track(new THREE.BoxGeometry(0.18, 0.1, 0.56));
  [-1, 1].forEach((dir) => {
    for (let s = 0; s < 8; s++) {
      const st = new THREE.Mesh(sideTreadGeo, mats.bakedBrick);
      st.position.set(dir * (1.58 - s * 0.14), 0.05 + s * 0.1, 0.06);
      st.castShadow = true;
      stairsGroup.add(st);
    }
    const sBal = new THREE.Mesh(track(new THREE.BoxGeometry(1.42, 0.22, 0.1)), mats.bakedBrick);
    sBal.position.set(dir * 1.1, 0.5, 0.36);
    sBal.rotation.z = -dir * 0.56;
    stairsGroup.add(sBal);
  });

  // Gatehouse Landing Porch + Upper Connecting Stair
  const gate = new THREE.Mesh(track(new THREE.BoxGeometry(1.16, 1.02, 0.56)), mats.bakedBrick);
  gate.position.set(0, 0.92, -0.22);
  gate.castShadow = true;
  stairsGroup.add(gate);

  tagExplodable(stairsGroup, 0, 0, 0.85);
  explodables.push(stairsGroup);
  tagInteractivePart(stairsGroup, "grand_staircase", partTargets, [0, 0.72, 0.42], [1.6, 1.1, 2.5]);
  root.add(stairsGroup);

  // Part 3: Unfinished Summit, Stepped Half-Built Courses, Bitumen Vat & Timber Hoists (Gen 11:8)
  const summitGroup = new THREE.Group();
  summitGroup.position.y = 2.64;

  // Stepped jagged unfinished brick courses
  const w1 = new THREE.Mesh(track(new THREE.BoxGeometry(1.48, 0.34, 0.2)), mats.bakedBrick);
  w1.position.set(0, 0.17, -0.64);
  const w1Top = new THREE.Mesh(track(new THREE.BoxGeometry(0.84, 0.2, 0.2)), mats.bakedBrick);
  w1Top.position.set(-0.32, 0.44, -0.64);

  const w2 = new THREE.Mesh(track(new THREE.BoxGeometry(0.92, 0.24, 0.2)), mats.bakedBrick);
  w2.position.set(-0.28, 0.12, 0.64);
  const w3 = new THREE.Mesh(track(new THREE.BoxGeometry(0.2, 0.44, 1.44)), mats.bakedBrick);
  w3.position.set(-0.64, 0.22, 0);

  // Stacked unlaid fired-brick pallets
  const brickUnitGeo = track(new THREE.BoxGeometry(0.15, 0.08, 0.09));
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 2; col++) {
      const br = new THREE.Mesh(brickUnitGeo, mats.bakedBrick);
      br.position.set(0.24 + col * 0.16, 0.04 + row * 0.085, 0.16);
      summitGroup.add(br);
    }
  }

  // Asphalt / Bitumen Mortar Vat on summit platform
  const vat = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.15, 0.16, 14)), mats.hammeredBronze);
  vat.position.set(0.35, 0.08, -0.25);
  const tarTop = new THREE.Mesh(track(new THREE.CircleGeometry(0.15, 14)), mats.bitumenCore);
  tarTop.rotation.x = -Math.PI / 2;
  tarTop.position.set(0.35, 0.165, -0.25);
  summitGroup.add(vat, tarTop);

  // Twin A-Frame Cedar Timber Hoist Cranes with Suspended Rope & Brick Basket
  const mastGeo = track(new THREE.CylinderGeometry(0.032, 0.04, 0.98, 8));
  const boomGeo = track(new THREE.CylinderGeometry(0.022, 0.026, 0.86, 8));
  const ropeGeo = track(new THREE.CylinderGeometry(0.008, 0.008, 0.42, 6));
  [
    [0.54, -0.38],
    [-0.44, 0.44],
  ].forEach(([cx, cz], idx) => {
    const mast = new THREE.Mesh(mastGeo, mats.cedarWood);
    mast.position.set(cx, 0.46, cz);
    mast.castShadow = true;
    summitGroup.add(mast);

    const boom = new THREE.Mesh(boomGeo, mats.acaciaWood);
    const dir = idx === 0 ? -1 : 1;
    boom.position.set(cx + dir * 0.22, 0.96, cz);
    boom.rotation.z = dir * -1.05;
    summitGroup.add(boom);

    const rope = new THREE.Mesh(ropeGeo, mats.linenWall);
    rope.position.set(cx + dir * 0.56, 0.88, cz);
    summitGroup.add(rope);
  });

  summitGroup.add(w1, w1Top, w2, w3);
  tagExplodable(summitGroup, 0, 1.45, 0);
  explodables.push(summitGroup);
  tagInteractivePart(summitGroup, "unfinished_crown", partTargets, [0, 0.65, 0], [1.9, 1.15, 2.3]);
  root.add(summitGroup);

  return {
    root,
    explodables,
    animatedFlames: [],
    animatedSmoke: [],
    partTargets,
    dispose: () => {
      for (const g of geos) g.dispose();
    },
  };
}

/**
 * 9. BRAZEN SERPENT STANDARD / NEHUSHTAN (Numbers 21:4–9 & John 3:14)
 */
export function buildNehushtanExhibit(mats: SanctuaryMaterialLibrary): BuiltExhibit {
  const root = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const explodables: THREE.Object3D[] = [];
  const partTargets: PartTargetRef[] = [];
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };

  addContactShadow(root, 3.6, 3.6, mats, track);

  // Part 1: Sinai Desert Sandstone Rock Outcrop + Riveted Bronze Socket
  const outcropGroup = new THREE.Group();
  const rockMainGeo = track(new THREE.DodecahedronGeometry(0.95, 1));
  rockMainGeo.scale(1.18, 0.34, 1.05);
  const rockMain = new THREE.Mesh(rockMainGeo, mats.sandstoneRock);
  rockMain.position.y = 0.16;
  rockMain.castShadow = true;
  rockMain.receiveShadow = true;
  outcropGroup.add(rockMain);

  const rockUpperGeo = track(new THREE.DodecahedronGeometry(0.62, 1));
  rockUpperGeo.scale(1.1, 0.36, 0.95);
  const rockUpper = new THREE.Mesh(rockUpperGeo, mats.cliffLimestone);
  rockUpper.position.set(0.04, 0.34, -0.04);
  rockUpper.rotation.y = 0.7;
  rockUpper.castShadow = true;
  outcropGroup.add(rockUpper);

  // Desert sandstone boulders around base
  const boulderGeo = track(new THREE.DodecahedronGeometry(0.18, 0));
  [
    [-0.78, 0.08, 0.48, 1.1],
    [0.82, 0.07, 0.35, 0.9],
    [-0.52, 0.08, -0.72, 1.0],
    [0.64, 0.06, -0.62, 0.8],
  ].forEach(([bx, by, bz, bs], idx) => {
    const b = new THREE.Mesh(boulderGeo, mats.sandstoneRock);
    b.position.set(bx, by, bz);
    b.scale.set(bs * 1.2, bs * 0.65, bs);
    b.rotation.set(idx * 0.4, idx * 0.9, 0);
    outcropGroup.add(b);
  });

  const socketPts = [
    new THREE.Vector2(0.26, 0.0),
    new THREE.Vector2(0.24, 0.06),
    new THREE.Vector2(0.16, 0.18),
    new THREE.Vector2(0.13, 0.28),
  ];
  const socket = new THREE.Mesh(track(new THREE.LatheGeometry(socketPts, 20)), mats.hammeredBronze);
  socket.position.y = 0.36;
  socket.castShadow = true;
  outcropGroup.add(socket);

  tagInteractivePart(outcropGroup, "sinai_outcrop", partTargets, [0, 0.38, 0.55], [1.4, 0.8, 1.9]);
  root.add(outcropGroup);

  // Part 2: Seasoned Acacia Battle Standard Shaft + Hammered Bronze Binding Collars
  const shaftGroup = new THREE.Group();
  shaftGroup.position.y = 0.56;

  const pole = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.052, 0.072, 2.75, 18)),
    mats.acaciaWood
  );
  pole.position.y = 1.375;
  pole.castShadow = true;
  shaftGroup.add(pole);

  const collarGeo = track(new THREE.CylinderGeometry(0.076, 0.076, 0.09, 18));
  const bandRingGeo = track(new THREE.TorusGeometry(0.076, 0.014, 8, 18));
  bandRingGeo.rotateX(Math.PI / 2);
  [0.35, 1.12, 1.92].forEach((cy) => {
    const collar = new THREE.Mesh(collarGeo, mats.hammeredBronze);
    collar.position.y = cy;
    shaftGroup.add(collar);
    const ring = new THREE.Mesh(bandRingGeo, mats.castGoldTrim);
    ring.position.y = cy;
    shaftGroup.add(ring);
  });

  tagExplodable(shaftGroup, -0.35, 0.15, 0);
  explodables.push(shaftGroup);
  tagInteractivePart(shaftGroup, "acacia_shaft", partTargets, [0, 1.0, 0.1], [1.4, 0.35, 1.8]);
  root.add(shaftGroup);

  // Part 3: Horizontal Crossbar Yoke & Ancient Gold Standard Finial
  const crossbarGroup = new THREE.Group();
  crossbarGroup.position.y = 2.86;

  const crossGeo = track(new THREE.CylinderGeometry(0.036, 0.036, 1.56, 14));
  crossGeo.rotateZ(Math.PI / 2);
  const crossBeam = new THREE.Mesh(crossGeo, mats.acaciaWood);
  crossBeam.castShadow = true;
  crossbarGroup.add(crossBeam);

  // Central yoke collar
  const yoke = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, 0.14, 0.12)), mats.hammeredBronze);
  crossbarGroup.add(yoke);

  const capPts = [
    new THREE.Vector2(0.038, 0.0),
    new THREE.Vector2(0.06, 0.03),
    new THREE.Vector2(0.05, 0.07),
    new THREE.Vector2(0.0, 0.1),
  ];
  const capGeo = track(new THREE.LatheGeometry(capPts, 14));
  capGeo.rotateZ(-Math.PI / 2);
  [-0.78, 0.78].forEach((cx) => {
    const cap = new THREE.Mesh(capGeo, mats.castGoldTrim);
    cap.position.x = cx;
    if (cx < 0) cap.rotation.y = Math.PI;
    crossbarGroup.add(cap);
  });

  // Sunburst / Ring Finial crowning the standard top
  const finialRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.15, 0.022, 12, 26)), mats.castGoldTrim);
  finialRing.position.y = 0.42;
  const finialOrb = new THREE.Mesh(track(new THREE.SphereGeometry(0.075, 16, 14)), mats.castGoldTrim);
  finialOrb.position.y = 0.42;
  const finialSpire = new THREE.Mesh(track(new THREE.ConeGeometry(0.03, 0.16, 10)), mats.castGoldTrim);
  finialSpire.position.y = 0.64;
  crossbarGroup.add(finialRing, finialOrb, finialSpire);

  tagExplodable(crossbarGroup, 0, 0.55, 0);
  explodables.push(crossbarGroup);
  tagInteractivePart(crossbarGroup, "standard_crossbar", partTargets, [0.55, 0.08, 0], [1.1, 0.45, 1.75]);
  root.add(crossbarGroup);

  // Part 4: Sculpted Scaled & Tapered Helical Bronze Serpent (Num 21:9)
  const serpentGroup = new THREE.Group();
  const serpentPts: THREE.Vector3[] = [];
  const totalSamples = 46;
  for (let i = 0; i <= totalSamples; i++) {
    const t = i / totalSamples;
    const angle = t * Math.PI * 6.4; // >3 tight coils around staff
    const radius = t < 0.76 ? 0.14 : 0.145 + (t - 0.76) * 1.38;
    const y = 1.1 + t * 1.9 + Math.sin(t * Math.PI) * 0.05;
    const x = Math.cos(angle) * radius * (t > 0.85 ? 1.45 : 1.0);
    const z = Math.sin(angle) * radius * (t > 0.85 ? 0.65 : 1.0);
    serpentPts.push(new THREE.Vector3(x, y, z));
  }
  const endPt = serpentPts[serpentPts.length - 1];
  serpentPts.push(new THREE.Vector3(endPt.x * 0.45, 3.02, 0.34));
  serpentPts.push(new THREE.Vector3(0.06, 2.94, 0.52));

  const serpentCurve = new THREE.CatmullRomCurve3(serpentPts);
  // Smooth tapered profile: pointed tail tip (t=0) -> muscular mid-coils -> sculpted neck (t=1)
  const serpentBodyGeo = track(
    createTaperedTubeGeometry(serpentCurve, 108, 14, (t) => {
      if (t < 0.18) return 0.008 + (t / 0.18) * 0.04;
      if (t > 0.84) return 0.048 - ((t - 0.84) / 0.16) * 0.014;
      return 0.048 + Math.sin(t * Math.PI) * 0.008;
    })
  );
  const serpentBody = new THREE.Mesh(serpentBodyGeo, mats.serpentBronze);
  serpentBody.castShadow = true;
  serpentGroup.add(serpentBody);

  // Sculpted Bronze Serpent Head (Upper Skull + Snout + Brow Ridges + Golden Eyes + Hood Flanges)
  const headGroup = new THREE.Group();
  headGroup.position.set(0.06, 2.93, 0.53);
  headGroup.rotation.x = 0.2;

  const skullGeo = track(new THREE.SphereGeometry(0.062, 14, 12));
  skullGeo.scale(1.15, 0.68, 1.55);
  const skull = new THREE.Mesh(skullGeo, mats.serpentBronze);
  skull.castShadow = true;
  headGroup.add(skull);

  const jawGeo = track(new THREE.SphereGeometry(0.046, 12, 10));
  jawGeo.scale(1.0, 0.42, 1.45);
  const jaw = new THREE.Mesh(jawGeo, mats.hammeredBronze);
  jaw.position.set(0, -0.025, 0.02);
  jaw.rotation.x = 0.16;
  headGroup.add(jaw);

  const eyeGeo = track(new THREE.SphereGeometry(0.012, 8, 8));
  [-0.042, 0.042].forEach((ex) => {
    const eye = new THREE.Mesh(eyeGeo, mats.castGoldTrim);
    eye.position.set(ex, 0.018, 0.035);
    headGroup.add(eye);
  });

  // Flared cobra/viper hood collar behind head
  const hoodGeo = track(new THREE.SphereGeometry(0.082, 14, 10));
  hoodGeo.scale(1.45, 0.95, 0.45);
  const hood = new THREE.Mesh(hoodGeo, mats.serpentBronze);
  hood.position.set(0, 0.01, -0.065);
  headGroup.add(hood);

  serpentGroup.add(headGroup);

  tagExplodable(serpentGroup, 0.45, 0.2, 0.45);
  explodables.push(serpentGroup);
  tagInteractivePart(serpentGroup, "bronze_serpent", partTargets, [0.1, 2.45, 0.32], [1.1, 0.35, 1.7]);
  root.add(serpentGroup);

  return {
    root,
    explodables,
    animatedFlames: [],
    animatedSmoke: [],
    partTargets,
    dispose: () => {
      for (const g of geos) g.dispose();
    },
  };
}

/**
 * 10. GARDEN TOMB & ROLLED SEALING STONE (Matthew 27:57–28:6 & John 19:41, 20:1–8)
 */
export function buildGardenTombExhibit(mats: SanctuaryMaterialLibrary): BuiltExhibit {
  const root = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const explodables: THREE.Object3D[] = [];
  const partTargets: PartTargetRef[] = [];
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };

  addContactShadow(root, 8.6, 6.4, mats, track);

  const yard = new THREE.Mesh(track(new THREE.BoxGeometry(7.0, 0.14, 5.0)), mats.courtyardStone);
  yard.position.y = -0.05;
  yard.receiveShadow = true;
  root.add(yard);

  // Part 1: Rock-Hewn Bedrock Limestone Tomb Chamber & Arched Low Doorway
  const tombGroup = new THREE.Group();
  tombGroup.position.set(-0.35, 0.02, -0.65);

  const caveFloor = new THREE.Mesh(track(new THREE.BoxGeometry(3.45, 0.08, 2.35)), mats.carvedRockDark);
  caveFloor.position.y = 0.04;
  caveFloor.receiveShadow = true;
  tombGroup.add(caveFloor);

  // Rough-hewn Jerusalem Limestone Bedrock Cliff Walls (NOT brick ashlar!)
  const backRock = new THREE.Mesh(track(new THREE.BoxGeometry(3.65, 1.92, 0.44)), mats.cliffLimestone);
  backRock.position.set(0, 0.96, -1.2);
  backRock.castShadow = true;
  backRock.receiveShadow = true;

  const sideRockGeo = track(new THREE.BoxGeometry(0.44, 1.92, 2.52));
  const leftRock = new THREE.Mesh(sideRockGeo, mats.cliffLimestone);
  leftRock.position.set(-1.65, 0.96, -0.05);
  leftRock.castShadow = true;

  const rightRock = new THREE.Mesh(sideRockGeo, mats.cliffLimestone);
  rightRock.position.set(1.65, 0.96, -0.05);
  rightRock.castShadow = true;
  tombGroup.add(backRock, leftRock, rightRock);

  // Carved Front Bedrock Wall with Low Stooping Entrance Arch (John 20:5, 11)
  const frontPierGeo = track(new THREE.BoxGeometry(1.22, 1.85, 0.36));
  const frontL = new THREE.Mesh(frontPierGeo, mats.cliffLimestone);
  frontL.position.set(-1.08, 0.925, 1.08);
  frontL.castShadow = true;
  const frontR = new THREE.Mesh(frontPierGeo, mats.cliffLimestone);
  frontR.position.set(1.08, 0.925, 1.08);
  frontR.castShadow = true;

  const lintel = new THREE.Mesh(track(new THREE.BoxGeometry(3.6, 0.46, 0.4)), mats.cliffLimestone);
  lintel.position.set(0, 1.64, 1.08);
  lintel.castShadow = true;
  tagExplodable(lintel, 0, 1.4, 0);
  explodables.push(lintel);

  // Chiseled low stone threshold step
  const threshold = new THREE.Mesh(track(new THREE.BoxGeometry(1.12, 0.14, 0.42)), mats.courtyardStone);
  threshold.position.set(0, 0.07, 1.08);
  tombGroup.add(threshold);

  // Liftable Bedrock Roof & Natural Limestone Hillside Outcrops
  const roofRock = new THREE.Mesh(track(new THREE.BoxGeometry(3.9, 0.38, 2.9)), mats.cliffLimestone);
  roofRock.position.set(0, 2.04, -0.02);
  roofRock.castShadow = true;
  tagExplodable(roofRock, 0, 1.65, 0);
  explodables.push(roofRock);

  const upperHill = new THREE.Mesh(track(new THREE.BoxGeometry(3.15, 0.32, 2.05)), mats.cliffLimestone);
  upperHill.position.set(-0.1, 2.35, -0.22);
  tagExplodable(upperHill, 0, 1.75, 0);
  explodables.push(upperHill);

  const cragGeo = track(new THREE.DodecahedronGeometry(0.45, 0));
  [
    [-1.4, 2.24, -0.7],
    [1.2, 2.22, -0.55],
    [-0.2, 2.48, -0.45],
  ].forEach(([cx, cy, cz], idx) => {
    const crag = new THREE.Mesh(cragGeo, mats.cliffLimestone);
    crag.position.set(cx, cy, cz);
    crag.scale.set(1.3, 0.6, 1.1);
    crag.rotation.y = idx * 1.1;
    tagExplodable(crag, 0, 1.8, 0);
    explodables.push(crag);
    tombGroup.add(crag);
  });

  tombGroup.add(frontL, frontR, lintel, roofRock, upperHill);
  tagInteractivePart(tombGroup, "tomb_chamber", partTargets, [-1.05, 1.55, 1.2], [-2.1, 1.35, 3.2]);
  root.add(tombGroup);

  // Part 2: Carved Burial Bench, Stone Headrest, Draped Shroud & Rolled Sudarium (John 20:6–7)
  const benchGroup = new THREE.Group();
  benchGroup.position.set(-0.35, 0.1, -0.78);

  const bench = new THREE.Mesh(track(new THREE.BoxGeometry(2.28, 0.42, 0.94)), mats.courtyardStone);
  bench.position.y = 0.21;
  bench.receiveShadow = true;
  benchGroup.add(bench);

  // Carved stone pillow/headrest ledge on right end of bench
  const headrest = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 0.08, 0.78)), mats.cliffLimestone);
  headrest.position.set(0.74, 0.46, 0);
  benchGroup.add(headrest);

  // Draped multi-fold Linen Burial Shroud (ExtrudeGeometry wavy fold profile)
  const shroudShape = new THREE.Shape();
  shroudShape.moveTo(-0.52, 0);
  shroudShape.lineTo(0.52, 0);
  shroudShape.bezierCurveTo(0.54, 0.08, 0.36, 0.11, 0.2, 0.08);
  shroudShape.bezierCurveTo(0.04, 0.12, -0.15, 0.1, -0.32, 0.08);
  shroudShape.bezierCurveTo(-0.48, 0.09, -0.54, 0.04, -0.52, 0);
  shroudShape.closePath();
  const shroudGeo = track(
    new THREE.ExtrudeGeometry(shroudShape, {
      depth: 0.48,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2,
    })
  );
  shroudGeo.translate(0, 0, -0.24);
  const shroud = new THREE.Mesh(shroudGeo, mats.linenShroud);
  shroud.position.set(-0.26, 0.42, 0.02);
  shroud.rotation.y = 0.08;
  shroud.castShadow = true;
  benchGroup.add(shroud);

  // Separately Rolled Headcloth (Sudarium — John 20:7) resting on stone headrest
  const sudariumPts = [
    new THREE.Vector2(0.035, 0.0),
    new THREE.Vector2(0.085, 0.02),
    new THREE.Vector2(0.092, 0.14),
    new THREE.Vector2(0.085, 0.26),
    new THREE.Vector2(0.035, 0.28),
  ];
  const sudariumGeo = track(new THREE.LatheGeometry(sudariumPts, 18));
  sudariumGeo.rotateZ(Math.PI / 2);
  const sudarium = new THREE.Mesh(sudariumGeo, mats.linenShroud);
  sudarium.position.set(0.84, 0.56, -0.08);
  sudarium.rotation.y = -0.32;
  benchGroup.add(sudarium);

  tagExplodable(benchGroup, 0, 0.35, 0.35);
  explodables.push(benchGroup);
  tagInteractivePart(benchGroup, "burial_linens", partTargets, [0, 0.55, 0], [0.85, 1.45, 2.3]);
  root.add(benchGroup);

  // Part 3: Inclined Chiseled Rolling Groove & Heavy Millstone Disc (Matt 27:60, 28:2)
  const stoneGroup = new THREE.Group();
  stoneGroup.position.set(-0.35, 0.02, 0.68);

  const trackBase = new THREE.Mesh(track(new THREE.BoxGeometry(3.45, 0.08, 0.42)), mats.darkPlinthStone);
  trackBase.position.set(0.65, 0.04, 0.12);
  trackBase.receiveShadow = true;
  stoneGroup.add(trackBase);

  // Front retaining curb forming the chiseled stone groove channel
  const curb = new THREE.Mesh(track(new THREE.BoxGeometry(3.45, 0.14, 0.1)), mats.cliffLimestone);
  curb.position.set(0.65, 0.07, 0.34);
  stoneGroup.add(curb);

  // Heavy Millstone Sealing Disc (chamfered wheel profile via LatheGeometry, rolled aside!)
  const discPts = [
    new THREE.Vector2(0.0, -0.12),
    new THREE.Vector2(0.68, -0.12),
    new THREE.Vector2(0.78, -0.07),
    new THREE.Vector2(0.78, 0.07),
    new THREE.Vector2(0.68, 0.12),
    new THREE.Vector2(0.0, 0.12),
  ];
  const millstoneGeo = track(new THREE.LatheGeometry(discPts, 36));
  millstoneGeo.rotateX(Math.PI / 2);
  const millstone = new THREE.Mesh(millstoneGeo, mats.courtyardStone);
  millstone.position.set(1.25, 0.84, 0.12);
  millstone.castShadow = true;
  tagExplodable(millstone, 0.75, 0, 0);
  explodables.push(millstone);
  stoneGroup.add(millstone);

  tagInteractivePart(stoneGroup, "rolling_stone", partTargets, [1.25, 0.92, 0.22], [1.4, 1.15, 2.4]);
  root.add(stoneGroup);

  // Part 4: Gnarled Mediterranean Olive Tree & Dry-Stone Garden Terrace (John 19:41)
  const gardenGroup = new THREE.Group();
  gardenGroup.position.set(2.38, 0.02, -0.55);

  // Stepped dry-stone terrace planter curb
  const planter = new THREE.Mesh(track(new THREE.CylinderGeometry(0.76, 0.84, 0.22, 10)), mats.cliffLimestone);
  planter.position.y = 0.11;
  planter.receiveShadow = true;
  gardenGroup.add(planter);

  // Twisted main olive trunk + 3 diverging gnarled limbs
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.18, 0),
    new THREE.Vector3(-0.08, 0.7, 0.06),
    new THREE.Vector3(0.06, 1.35, -0.04),
    new THREE.Vector3(0.14, 1.78, 0.06),
  ]);
  const trunkGeo = track(createTaperedTubeGeometry(trunkCurve, 22, 10, (t) => 0.16 * (1 - t * 0.42)));
  const trunk = new THREE.Mesh(trunkGeo, mats.oliveWood);
  trunk.castShadow = true;
  gardenGroup.add(trunk);

  [
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.04, 1.32, 0),
      new THREE.Vector3(-0.24, 1.64, 0.18),
      new THREE.Vector3(-0.42, 1.88, 0.24),
    ]),
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.08, 1.48, -0.02),
      new THREE.Vector3(0.32, 1.72, -0.14),
      new THREE.Vector3(0.48, 1.92, -0.2),
    ]),
  ].forEach((bCurve) => {
    const bGeo = track(createTaperedTubeGeometry(bCurve, 12, 8, (t) => 0.068 * (1 - t * 0.52)));
    const branch = new THREE.Mesh(bGeo, mats.oliveWood);
    branch.castShadow = true;
    gardenGroup.add(branch);
  });

  const canopyGeo = track(new THREE.IcosahedronGeometry(0.56, 2));
  [
    [0.1, 2.08, 0.04, 1.05],
    [-0.4, 1.92, 0.24, 0.84],
    [0.48, 1.94, -0.18, 0.8],
    [0.02, 2.32, -0.05, 0.72],
  ].forEach(([cx, cy, cz, cs]) => {
    const leafCluster = new THREE.Mesh(canopyGeo, mats.gardenFoliage);
    leafCluster.position.set(cx, cy, cz);
    leafCluster.scale.set(cs * 1.18, cs * 0.74, cs);
    leafCluster.castShadow = true;
    gardenGroup.add(leafCluster);
  });

  tagInteractivePart(gardenGroup, "garden_olive", partTargets, [0, 1.7, 0.25], [1.9, 1.1, 2.6]);
  root.add(gardenGroup);

  return {
    root,
    explodables,
    animatedFlames: [],
    animatedSmoke: [],
    partTargets,
    dispose: () => {
      for (const g of geos) g.dispose();
    },
  };
}
