import * as THREE from "three";
import type { SanctuaryMaterialLibrary } from "../materials";
import type { BuiltExhibit, PartTargetRef } from "../exhibits";
import {
  createArchedTabletGeometry,
  createFacetedGemGeometry,
  createTaperedTubeGeometry,
} from "../geometry-helpers";
import {
  addContactShadow,
  addLayeredFlame,
  createAlmondBlossomNode,
  createCurvedHornGeometry,
  createSculptedCherub,
  tagExplodable,
  tagInteractivePart,
} from "./exhibit-utils";

/**
 * 1. ARK OF THE COVENANT (Exodus 25:10–22 · Hebrews 9:4)
 */
export function buildArkExhibit(mats: SanctuaryMaterialLibrary): BuiltExhibit {
  const root = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const explodables: THREE.Object3D[] = [];
  const partTargets: PartTargetRef[] = [];
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };

  addContactShadow(root, 4.8, 3.6, mats, track);

  // Stepped bevelled stone plinth with subtle inlaid gold fillet
  const plinthShape = new THREE.Shape();
  plinthShape.moveTo(-1.38, -0.88);
  plinthShape.lineTo(1.38, -0.88);
  plinthShape.lineTo(1.38, 0.88);
  plinthShape.lineTo(-1.38, 0.88);
  plinthShape.closePath();

  const plinthGeo = track(
    new THREE.ExtrudeGeometry(plinthShape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.035,
      bevelSegments: 3,
    })
  );
  plinthGeo.rotateX(-Math.PI / 2);
  const plinth = new THREE.Mesh(plinthGeo, mats.darkPlinthStone);
  plinth.position.y = 0.03;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  root.add(plinth);

  // Gold inlay border on plinth top
  const inlayShape = new THREE.Shape();
  inlayShape.moveTo(-1.24, -0.74);
  inlayShape.lineTo(1.24, -0.74);
  inlayShape.lineTo(1.24, 0.74);
  inlayShape.lineTo(-1.24, 0.74);
  inlayShape.closePath();
  const inlayHole = new THREE.Path();
  inlayHole.moveTo(-1.2, -0.7);
  inlayHole.lineTo(1.2, -0.7);
  inlayHole.lineTo(1.2, 0.7);
  inlayHole.lineTo(-1.2, 0.7);
  inlayHole.closePath();
  inlayShape.holes.push(inlayHole);
  const inlayGeo = track(new THREE.ExtrudeGeometry(inlayShape, { depth: 0.01, bevelEnabled: false }));
  inlayGeo.rotateX(-Math.PI / 2);
  const inlay = new THREE.Mesh(inlayGeo, mats.castGoldTrim);
  inlay.position.y = 0.2;
  root.add(inlay);

  // Four Cast-Gold Flared Corner Feet (Exodus 25:12)
  const footPts = [
    new THREE.Vector2(0.088, 0.0),
    new THREE.Vector2(0.082, 0.035),
    new THREE.Vector2(0.056, 0.075),
    new THREE.Vector2(0.068, 0.14),
    new THREE.Vector2(0.0, 0.14),
  ];
  const footGeo = track(new THREE.LatheGeometry(footPts, 18));
  [
    [-0.95, -0.52],
    [0.95, -0.52],
    [-0.95, 0.52],
    [0.95, 0.52],
  ].forEach(([fx, fz]) => {
    const foot = new THREE.Mesh(footGeo, mats.castGoldTrim);
    foot.position.set(fx, 0.2, fz);
    foot.castShadow = true;
    root.add(foot);
  });

  // Inner Acacia Timber Chest (hollow walls + floor so interior relics sit naturally inside!)
  const woodCoreGroup = new THREE.Group();
  woodCoreGroup.position.y = 0.78;
  const woodFloorGeo = track(new THREE.BoxGeometry(1.96, 0.08, 1.1));
  const woodFloor = new THREE.Mesh(woodFloorGeo, mats.acaciaWood);
  woodFloor.position.y = -0.38;
  woodFloor.receiveShadow = true;

  const woodFBGeo = track(new THREE.BoxGeometry(1.96, 0.84, 0.06));
  const wFront = new THREE.Mesh(woodFBGeo, mats.acaciaWood);
  wFront.position.z = 0.52;
  const wBack = new THREE.Mesh(woodFBGeo, mats.acaciaWood);
  wBack.position.z = -0.52;

  const woodLRGeo = track(new THREE.BoxGeometry(0.06, 0.84, 0.98));
  const wLeft = new THREE.Mesh(woodLRGeo, mats.acaciaWood);
  wLeft.position.x = -0.95;
  const wRight = new THREE.Mesh(woodLRGeo, mats.acaciaWood);
  wRight.position.x = 0.95;

  woodCoreGroup.add(woodFloor, wFront, wBack, wLeft, wRight);
  tagInteractivePart(woodCoreGroup, "gold_shell", [], [0, 0, 0], [2.4, 0.6, 2.5]);
  root.add(woodCoreGroup);

  // Outer Hammered-Gold Overlay Frame with Recessed Coffered Panels + Crown Rim (Zer)
  const goldChestGroup = new THREE.Group();
  goldChestGroup.position.y = 0.78;

  const buildFramedSidePanel = (w: number, h: number, depth: number) => {
    const g = new THREE.Group();
    const plate = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, depth)), mats.brushedGold);
    plate.castShadow = true;
    plate.receiveShadow = true;
    g.add(plate);

    // Raised perimeter border molding
    const topBar = new THREE.Mesh(
      track(new THREE.BoxGeometry(w + 0.02, 0.075, depth + 0.025)),
      mats.castGoldTrim
    );
    topBar.position.y = h * 0.5 - 0.038;
    const botBar = new THREE.Mesh(
      track(new THREE.BoxGeometry(w + 0.02, 0.075, depth + 0.025)),
      mats.castGoldTrim
    );
    botBar.position.y = -h * 0.5 + 0.038;
    const stileGeo = track(new THREE.BoxGeometry(0.08, h, depth + 0.025));
    const leftStile = new THREE.Mesh(stileGeo, mats.castGoldTrim);
    leftStile.position.x = -w * 0.5 + 0.04;
    const rightStile = new THREE.Mesh(stileGeo, mats.castGoldTrim);
    rightStile.position.x = w * 0.5 - 0.04;
    const centerStile = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.06, h - 0.14, depth + 0.02)),
      mats.castGoldTrim
    );
    g.add(topBar, botBar, leftStile, rightStile, centerStile);
    return g;
  };

  const frontPanel = buildFramedSidePanel(2.08, 0.9, 0.045);
  frontPanel.position.z = 0.58;
  tagExplodable(frontPanel, 0, 0, 0.68);
  explodables.push(frontPanel);
  goldChestGroup.add(frontPanel);

  const backPanel = buildFramedSidePanel(2.08, 0.9, 0.045);
  backPanel.position.z = -0.58;
  tagExplodable(backPanel, 0, 0, -0.68);
  explodables.push(backPanel);
  goldChestGroup.add(backPanel);

  const leftPanel = buildFramedSidePanel(1.12, 0.9, 0.045);
  leftPanel.rotation.y = Math.PI / 2;
  leftPanel.position.x = -1.015;
  tagExplodable(leftPanel, -0.58, 0, 0);
  explodables.push(leftPanel);
  goldChestGroup.add(leftPanel);

  const rightPanel = buildFramedSidePanel(1.12, 0.9, 0.045);
  rightPanel.rotation.y = Math.PI / 2;
  rightPanel.position.x = 1.015;
  tagExplodable(rightPanel, 0.58, 0, 0);
  explodables.push(rightPanel);
  goldChestGroup.add(rightPanel);

  // Moulded Gold Crown Rim (Zer, Exod 25:11)
  const crownOuterShape = new THREE.Shape();
  crownOuterShape.moveTo(-1.09, -0.65);
  crownOuterShape.lineTo(1.09, -0.65);
  crownOuterShape.lineTo(1.09, 0.65);
  crownOuterShape.lineTo(-1.09, 0.65);
  crownOuterShape.closePath();

  const crownHole = new THREE.Path();
  crownHole.moveTo(-0.96, -0.52);
  crownHole.lineTo(0.96, -0.52);
  crownHole.lineTo(0.96, 0.52);
  crownHole.lineTo(-0.96, 0.52);
  crownHole.closePath();
  crownOuterShape.holes.push(crownHole);

  const crownGeo = track(
    new THREE.ExtrudeGeometry(crownOuterShape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.028,
      bevelSegments: 3,
    })
  );
  crownGeo.rotateX(-Math.PI / 2);
  const crownRim = new THREE.Mesh(crownGeo, mats.castGoldTrim);
  crownRim.position.y = 0.43;
  crownRim.castShadow = true;
  tagExplodable(crownRim, 0, 0.36, 0);
  explodables.push(crownRim);
  goldChestGroup.add(crownRim);

  tagInteractivePart(goldChestGroup, "gold_shell", partTargets, [0.9, 0.05, 0.62], [2.4, 0.6, 2.5]);
  root.add(goldChestGroup);

  // Four Cast-Gold Corner Carrying Rings + Two Acacia-Overlaid-Gold Poles (Exod 25:12–15)
  const polesRoot = new THREE.Group();
  const ringGeo = track(new THREE.TorusGeometry(0.088, 0.024, 14, 28));
  const collarGeo = track(new THREE.CylinderGeometry(0.045, 0.045, 0.07, 14));
  collarGeo.rotateZ(Math.PI / 2);
  const poleGeo = track(new THREE.CylinderGeometry(0.036, 0.036, 3.65, 18));
  poleGeo.rotateZ(Math.PI / 2);
  const finialPts = [
    new THREE.Vector2(0.036, 0.0),
    new THREE.Vector2(0.058, 0.03),
    new THREE.Vector2(0.048, 0.065),
    new THREE.Vector2(0.0, 0.095),
  ];
  const finialGeo = track(new THREE.LatheGeometry(finialPts, 16));
  finialGeo.rotateZ(-Math.PI / 2);

  [-0.64, 0.64].forEach((zSide) => {
    const poleGroup = new THREE.Group();
    poleGroup.position.set(0, 0.43, zSide);

    const poleMesh = new THREE.Mesh(poleGeo, mats.brushedGold);
    poleMesh.castShadow = true;
    poleGroup.add(poleMesh);

    const capR = new THREE.Mesh(finialGeo, mats.castGoldTrim);
    capR.position.x = 1.82;
    poleGroup.add(capR);

    const capL = new THREE.Mesh(finialGeo, mats.castGoldTrim);
    capL.rotation.y = Math.PI;
    capL.position.x = -1.82;
    poleGroup.add(capL);

    [-0.95, 0.95].forEach((rx) => {
      const ring = new THREE.Mesh(ringGeo, mats.castGoldTrim);
      ring.position.set(rx, 0, 0);
      ring.rotation.y = Math.PI / 2;
      poleGroup.add(ring);

      const collar = new THREE.Mesh(collarGeo, mats.castGoldTrim);
      collar.position.set(rx, 0, 0);
      poleGroup.add(collar);
    });

    tagExplodable(poleGroup, 0, 0, zSide > 0 ? 0.85 : -0.85);
    explodables.push(poleGroup);
    polesRoot.add(poleGroup);
  });
  tagInteractivePart(polesRoot, "poles", partTargets, [-1.45, 0.45, 0.65], [-1.2, 0.9, 2.4]);
  root.add(polesRoot);

  // Sacred Interior Relics (Hebrews 9:4 — Twin Arched Tablets, Golden Manna Jar, Aaron's Budded Rod)
  const relicsGroup = new THREE.Group();
  relicsGroup.position.y = 0.56;

  // Arched twin Stone Tablets (Commandments 1–5 on Left, 6–10 on Right)
  const tabGeo = track(createArchedTabletGeometry(0.42, 0.58, 0.055));
  const tab1 = new THREE.Mesh(tabGeo, mats.tabletStoneLeft);
  tab1.position.set(-0.56, 0.04, -0.08);
  tab1.rotation.set(-0.22, 0.18, 0.03);
  tab1.castShadow = true;
  relicsGroup.add(tab1);

  const tab2 = new THREE.Mesh(tabGeo, mats.tabletStoneRight);
  tab2.position.set(-0.08, 0.04, -0.02);
  tab2.rotation.set(-0.18, -0.1, -0.03);
  tab2.castShadow = true;
  relicsGroup.add(tab2);

  // Turned Golden Omer Jar of Manna (with lid finial & golden manna wafers)
  const jarPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.11, 0.0),
    new THREE.Vector2(0.12, 0.035),
    new THREE.Vector2(0.175, 0.16),
    new THREE.Vector2(0.16, 0.28),
    new THREE.Vector2(0.085, 0.36),
    new THREE.Vector2(0.115, 0.42),
    new THREE.Vector2(0.095, 0.43),
    new THREE.Vector2(0.0, 0.43),
  ];
  const jarGeo = track(new THREE.LatheGeometry(jarPts, 28));
  const mannaJar = new THREE.Mesh(jarGeo, mats.castGoldTrim);
  mannaJar.position.set(0.44, 0.02, -0.14);
  mannaJar.castShadow = true;
  relicsGroup.add(mannaJar);

  // Golden Omer lid slightly lifted beside/atop
  const lidPts = [
    new THREE.Vector2(0.09, 0.0),
    new THREE.Vector2(0.115, 0.02),
    new THREE.Vector2(0.03, 0.065),
    new THREE.Vector2(0.045, 0.095),
    new THREE.Vector2(0.0, 0.115),
  ];
  const jarLidGeo = track(new THREE.LatheGeometry(lidPts, 20));
  const jarLid = new THREE.Mesh(jarLidGeo, mats.brushedGold);
  jarLid.position.set(0.44, 0.44, -0.14);
  relicsGroup.add(jarLid);

  // Aaron's Budding Almond Rod (Numbers 17:8 — gnarled branch with twigs, blossoms & almonds)
  const rodGroup = new THREE.Group();
  const staffCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.74, 0.15, 0.28),
    new THREE.Vector3(-0.15, 0.19, 0.31),
    new THREE.Vector3(0.38, 0.17, 0.27),
    new THREE.Vector3(0.76, 0.21, 0.23),
  ]);
  const staffGeo = track(
    createTaperedTubeGeometry(staffCurve, 28, 10, (t) => 0.028 * (1 - t * 0.36))
  );
  const staffMesh = new THREE.Mesh(staffGeo, mats.acaciaWood);
  staffMesh.castShadow = true;
  rodGroup.add(staffMesh);

  // Small lateral shoots + 5-petal white almond blossoms + green almond drupes
  const petalGeo = track(new THREE.SphereGeometry(0.024, 8, 8));
  petalGeo.scale(1.22, 0.45, 0.82);
  const stamenGeo = track(new THREE.SphereGeometry(0.014, 8, 6));
  const almondGeo = track(new THREE.SphereGeometry(0.028, 10, 8));
  almondGeo.scale(1.45, 0.85, 0.85);

  [0.48, 0.7, 0.9].forEach((bt, idx) => {
    const pt = staffCurve.getPointAt(bt);
    const flower = new THREE.Group();
    flower.position.copy(pt).add(new THREE.Vector3(0, 0.044, (idx % 2 === 0 ? 1 : -1) * 0.03));
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      const pet = new THREE.Mesh(petalGeo, mats.almondBlossomWhite);
      pet.position.set(Math.cos(a) * 0.028, 0.009, Math.sin(a) * 0.028);
      pet.rotation.y = -a;
      flower.add(pet);
    }
    const center = new THREE.Mesh(stamenGeo, mats.castGoldTrim);
    center.position.y = 0.015;
    flower.add(center);
    rodGroup.add(flower);

    if (idx < 2) {
      const almond = new THREE.Mesh(almondGeo, mats.almondBudGreen);
      almond.position.copy(pt).add(new THREE.Vector3(0.06, 0.03, -0.026));
      almond.rotation.z = 0.3;
      rodGroup.add(almond);
    }
  });
  relicsGroup.add(rodGroup);

  tagExplodable(relicsGroup, 0, 1.15, 0);
  explodables.push(relicsGroup);
  tagInteractivePart(relicsGroup, "relics", partTargets, [0, 0.48, 0], [0.8, 1.0, 1.9]);
  root.add(relicsGroup);

  // Mercy Seat (Kapporet) + Two Sculpted Winged Cherubim (Exod 25:17–22)
  const mercyGroup = new THREE.Group();
  mercyGroup.position.y = 1.29;

  const lidShape = new THREE.Shape();
  lidShape.moveTo(-1.05, -0.59);
  lidShape.lineTo(1.05, -0.59);
  lidShape.lineTo(1.05, 0.59);
  lidShape.lineTo(-1.05, 0.59);
  lidShape.closePath();

  const lidGeo = track(
    new THREE.ExtrudeGeometry(lidShape, {
      depth: 0.075,
      bevelEnabled: true,
      bevelThickness: 0.022,
      bevelSize: 0.022,
      bevelSegments: 3,
    })
  );
  lidGeo.rotateX(-Math.PI / 2);
  const lidMesh = new THREE.Mesh(lidGeo, mats.brushedGold);
  lidMesh.castShadow = true;
  lidMesh.receiveShadow = true;
  mercyGroup.add(lidMesh);

  [-1, 1].forEach((dir) => {
    const cherub = createSculptedCherub(1.0, mats, track, {
      wingSpan: 0.56,
      wingHeight: 0.62,
      bowed: true,
    });
    cherub.position.set(dir * 0.76, 0.085, 0);
    if (dir > 0) cherub.rotation.y = Math.PI;
    mercyGroup.add(cherub);
  });

  tagExplodable(mercyGroup, 0, 1.72, 0);
  explodables.push(mercyGroup);
  tagInteractivePart(mercyGroup, "mercy_seat", partTargets, [0, 0.75, 0], [1.4, 0.6, 2.0]);
  root.add(mercyGroup);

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
 * 2. GOLDEN LAMPSTAND / MENORAH (Exodus 25:31–40)
 */
export function buildMenorahExhibit(mats: SanctuaryMaterialLibrary): BuiltExhibit {
  const root = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const explodables: THREE.Object3D[] = [];
  const animatedFlames: THREE.Object3D[] = [];
  const partTargets: PartTargetRef[] = [];
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };

  addContactShadow(root, 3.8, 3.8, mats, track);

  // Stone Plinth + Stepped Fluted Beaten-Gold Pedestal Base
  const baseGroup = new THREE.Group();
  const plinthGeo = track(new THREE.CylinderGeometry(0.92, 1.04, 0.14, 12));
  const plinth = new THREE.Mesh(plinthGeo, mats.darkPlinthStone);
  plinth.position.y = 0.07;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  baseGroup.add(plinth);

  const basePts = [
    new THREE.Vector2(0.7, 0.0),
    new THREE.Vector2(0.68, 0.08),
    new THREE.Vector2(0.55, 0.14),
    new THREE.Vector2(0.52, 0.22),
    new THREE.Vector2(0.36, 0.34),
    new THREE.Vector2(0.22, 0.45),
    new THREE.Vector2(0.15, 0.54),
    new THREE.Vector2(0.12, 0.58),
  ];
  const baseGeo = track(new THREE.LatheGeometry(basePts, 32));
  const basePedestal = new THREE.Mesh(baseGeo, mats.brushedGold);
  basePedestal.position.y = 0.14;
  basePedestal.castShadow = true;
  baseGroup.add(basePedestal);

  // Decorative cast-gold collar rings on base
  const baseRingGeo = track(new THREE.TorusGeometry(0.54, 0.018, 10, 28));
  baseRingGeo.rotateX(Math.PI / 2);
  const baseRing = new THREE.Mesh(baseRingGeo, mats.castGoldTrim);
  baseRing.position.y = 0.31;
  baseGroup.add(baseRing);

  tagInteractivePart(baseGroup, "base", partTargets, [0, 0.38, 0.45], [1.6, 0.65, 2.1]);
  root.add(baseGroup);

  // Central Turned Shaft with 4 Almond-Blossom Calyx/Knop/Flower Nodes (Exod 25:34)
  const stemPts = [
    new THREE.Vector2(0.115, 0.0),
    new THREE.Vector2(0.082, 0.18),
    new THREE.Vector2(0.074, 0.62),
    new THREE.Vector2(0.07, 1.15),
    new THREE.Vector2(0.065, 1.85),
  ];
  const stemGroup = new THREE.Group();
  stemGroup.position.y = 0.72;
  const stemGeo = track(new THREE.LatheGeometry(stemPts, 28));
  const stemMesh = new THREE.Mesh(stemGeo, mats.brushedGold);
  stemMesh.castShadow = true;
  stemGroup.add(stemMesh);

  [0.26, 0.66, 1.06, 1.52].forEach((ny) => {
    const blossom = createAlmondBlossomNode(1.65, mats, track);
    blossom.position.y = ny;
    stemGroup.add(blossom);
  });

  tagExplodable(stemGroup, 0, 0.25, 0);
  explodables.push(stemGroup);
  tagInteractivePart(stemGroup, "stem", partTargets, [0, 0.85, 0.14], [1.3, 0.3, 2.0]);
  root.add(stemGroup);

  // Six Symmetrical Curved Branches (3 Almond Blossoms Each — Exod 25:33)
  const branchConfigs = [
    { startY: 1.0, spanX: 1.2, explodeX: -0.55 },
    { startY: 1.0, spanX: -1.2, explodeX: 0.55 },
    { startY: 1.38, spanX: 0.82, explodeX: -0.35 },
    { startY: 1.38, spanX: -0.82, explodeX: 0.35 },
    { startY: 1.78, spanX: 0.44, explodeX: -0.2 },
    { startY: 1.78, spanX: -0.44, explodeX: 0.2 },
  ];

  const topY = 2.57;
  const lampPositions: number[] = [0];
  let firstBranchRef: THREE.Group | null = null;

  branchConfigs.forEach((cfg, idx) => {
    const branchGroup = new THREE.Group();
    const midX = cfg.spanX * 0.64;
    const midY = cfg.startY + (topY - cfg.startY) * 0.38;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, cfg.startY, 0),
      new THREE.Vector3(midX, midY, 0),
      new THREE.Vector3(cfg.spanX, topY - 0.14, 0),
      new THREE.Vector3(cfg.spanX, topY, 0),
    ]);

    const tubeGeo = track(new THREE.TubeGeometry(curve, 34, 0.036, 14, false));
    const branchMesh = new THREE.Mesh(tubeGeo, mats.brushedGold);
    branchMesh.castShadow = true;
    branchGroup.add(branchMesh);

    [0.32, 0.62, 0.88].forEach((t) => {
      const pt = curve.getPointAt(t);
      const tan = curve.getTangentAt(t);
      const blossom = createAlmondBlossomNode(1.08, mats, track);
      blossom.position.copy(pt);
      blossom.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan);
      branchGroup.add(blossom);
    });

    tagExplodable(branchGroup, -cfg.explodeX, 0.18, 0);
    explodables.push(branchGroup);
    if (idx === 0) {
      firstBranchRef = branchGroup;
    } else {
      tagInteractivePart(branchGroup, "branches", [], [0, 0, 0], [1.2, 0.4, 2.3]);
    }
    root.add(branchGroup);
    lampPositions.push(cfg.spanX);
  });

  if (firstBranchRef) {
    tagInteractivePart(firstBranchRef, "branches", partTargets, [0.9, 1.9, 0], [0.8, 0.2, 2.3]);
  }

  // Seven Almond-Flower Oil Cups, Golden Oil Pools, Wicks & Layered Flames
  const lampsGroup = new THREE.Group();
  const cupPts = [
    new THREE.Vector2(0.035, 0.0),
    new THREE.Vector2(0.055, 0.025),
    new THREE.Vector2(0.088, 0.08),
    new THREE.Vector2(0.112, 0.118),
    new THREE.Vector2(0.095, 0.122),
    new THREE.Vector2(0.072, 0.085),
    new THREE.Vector2(0.0, 0.07),
  ];
  const cupGeo = track(new THREE.LatheGeometry(cupPts, 22));
  const oilGeo = track(new THREE.CircleGeometry(0.08, 18));
  oilGeo.rotateX(-Math.PI / 2);
  const wickGeo = track(new THREE.CylinderGeometry(0.008, 0.01, 0.035, 8));

  lampPositions.forEach((lx, idx) => {
    const cup = new THREE.Mesh(cupGeo, mats.castGoldTrim);
    cup.position.set(lx, topY, 0);
    cup.castShadow = true;
    lampsGroup.add(cup);

    const oil = new THREE.Mesh(oilGeo, mats.brushedGold);
    oil.position.set(lx, topY + 0.092, 0);
    lampsGroup.add(oil);

    const wick = new THREE.Mesh(wickGeo, mats.acaciaWood);
    wick.position.set(lx, topY + 0.105, 0);
    lampsGroup.add(wick);

    addLayeredFlame(lampsGroup, lx, topY + 0.115, 0, 1.05, idx * 1.15, mats, animatedFlames, track);
  });

  tagExplodable(lampsGroup, 0, 0.55, 0);
  explodables.push(lampsGroup);
  tagInteractivePart(lampsGroup, "lamps", partTargets, [0, topY + 0.25, 0], [0.35, 0.35, 2.1]);
  root.add(lampsGroup);

  return {
    root,
    explodables,
    animatedFlames,
    animatedSmoke: [],
    partTargets,
    dispose: () => {
      for (const g of geos) g.dispose();
    },
  };
}

/**
 * 6. TABLE OF SHOWBREAD & GOLDEN ALTAR OF INCENSE (Exod 25:23–30, 30:1–10, Lev 24:5–9)
 */
export function buildShowbreadIncenseExhibit(mats: SanctuaryMaterialLibrary): BuiltExhibit {
  const root = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const explodables: THREE.Object3D[] = [];
  const animatedSmoke: THREE.Object3D[] = [];
  const partTargets: PartTargetRef[] = [];
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };

  addContactShadow(root, 5.8, 3.8, mats, track);

  // Bevelled Shared Sanctuary Plinth
  const plinthShape = new THREE.Shape();
  plinthShape.moveTo(-2.22, -1.2);
  plinthShape.lineTo(2.22, -1.2);
  plinthShape.lineTo(2.22, 1.2);
  plinthShape.lineTo(-2.22, 1.2);
  plinthShape.closePath();
  const plinthGeo = track(
    new THREE.ExtrudeGeometry(plinthShape, {
      depth: 0.12,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.03,
      bevelSegments: 2,
    })
  );
  plinthGeo.rotateX(-Math.PI / 2);
  const plinth = new THREE.Mesh(plinthGeo, mats.darkPlinthStone);
  plinth.position.y = 0.025;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  root.add(plinth);

  // LEFT: TABLE OF SHOWBREAD (SHULCHAN)
  const tableGroup = new THREE.Group();
  tableGroup.position.set(-0.95, 0.145, 0);

  const legPts = [
    new THREE.Vector2(0.068, 0.0),
    new THREE.Vector2(0.062, 0.05),
    new THREE.Vector2(0.038, 0.12),
    new THREE.Vector2(0.048, 0.46),
    new THREE.Vector2(0.065, 0.56),
    new THREE.Vector2(0.048, 0.88),
  ];
  const legGeo = track(new THREE.LatheGeometry(legPts, 16));
  const ringGeo = track(new THREE.TorusGeometry(0.064, 0.016, 10, 20));
  [
    [-0.82, -0.44],
    [0.82, -0.44],
    [-0.82, 0.44],
    [0.82, 0.44],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, mats.brushedGold);
    leg.position.set(lx, 0, lz);
    leg.castShadow = true;
    tableGroup.add(leg);

    const ring = new THREE.Mesh(ringGeo, mats.castGoldTrim);
    ring.position.set(lx, 0.52, lz > 0 ? lz + 0.06 : lz - 0.06);
    ring.rotation.y = Math.PI / 2;
    tableGroup.add(ring);
  });

  // Handbreadth Apron Frame (Misgeret — Exod 25:25) + Lower Crown Trim
  const apronF = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.78, 0.13, 0.05)),
    mats.castGoldTrim
  );
  apronF.position.set(0, 0.52, 0.44);
  const apronB = apronF.clone();
  apronB.position.z = -0.44;
  const apronS = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.05, 0.13, 0.92)),
    mats.castGoldTrim
  );
  apronS.position.set(-0.84, 0.52, 0);
  const apronSR = apronS.clone();
  apronSR.position.x = 0.84;
  tableGroup.add(apronF, apronB, apronS, apronSR);

  // Inner Acacia Tabletop + Bevelled Gold Top Plate + Raised Crown Rim (Zer)
  const woodTop = new THREE.Mesh(track(new THREE.BoxGeometry(1.84, 0.08, 1.0)), mats.acaciaWood);
  woodTop.position.y = 0.89;
  tableGroup.add(woodTop);

  const goldTop = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.94, 0.065, 1.08)),
    mats.brushedGold
  );
  goldTop.position.y = 0.96;
  goldTop.castShadow = true;
  goldTop.receiveShadow = true;
  tagExplodable(goldTop, 0, 0.3, 0);
  explodables.push(goldTop);
  tableGroup.add(goldTop);

  // Scalloped crown rim border (Zer)
  const zerShape = new THREE.Shape();
  zerShape.moveTo(-1.01, -0.57);
  zerShape.lineTo(1.01, -0.57);
  zerShape.lineTo(1.01, 0.57);
  zerShape.lineTo(-1.01, 0.57);
  zerShape.closePath();
  const zerHole = new THREE.Path();
  zerHole.moveTo(-0.92, -0.48);
  zerHole.lineTo(0.92, -0.48);
  zerHole.lineTo(0.92, 0.48);
  zerHole.lineTo(-0.92, 0.48);
  zerHole.closePath();
  zerShape.holes.push(zerHole);
  const zerGeo = track(
    new THREE.ExtrudeGeometry(zerShape, {
      depth: 0.09,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2,
    })
  );
  zerGeo.rotateX(-Math.PI / 2);
  const zerMesh = new THREE.Mesh(zerGeo, mats.castGoldTrim);
  zerMesh.position.y = 0.98;
  tableGroup.add(zerMesh);

  // Carrying Staves (Exod 25:27–28)
  const poleGeo = track(new THREE.CylinderGeometry(0.026, 0.026, 2.75, 14));
  poleGeo.rotateZ(Math.PI / 2);
  [-0.51, 0.51].forEach((pz) => {
    const pole = new THREE.Mesh(poleGeo, mats.brushedGold);
    pole.position.set(0, 0.52, pz);
    tagExplodable(pole, 0, 0, pz > 0 ? 0.52 : -0.52);
    explodables.push(pole);
    tableGroup.add(pole);
  });

  tagInteractivePart(tableGroup, "showbread_table", partTargets, [0, 0.68, 0.56], [-0.4, 1.25, 2.35]);
  root.add(tableGroup);

  // 12 Sculpted Cushion Loaves + Golden Divider Trays + 2 Frankincense Bowls + 2 Libation Flagons
  const loavesGroup = new THREE.Group();
  loavesGroup.position.set(-0.95, 1.15, 0);

  const loafPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.19, 0.0),
    new THREE.Vector2(0.22, 0.025),
    new THREE.Vector2(0.21, 0.052),
    new THREE.Vector2(0.15, 0.068),
    new THREE.Vector2(0.0, 0.072),
  ];
  const loafGeo = track(new THREE.LatheGeometry(loafPts, 24));
  const trayGeo = track(new THREE.CylinderGeometry(0.22, 0.22, 0.008, 22));

  const censerPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.055, 0.0),
    new THREE.Vector2(0.04, 0.025),
    new THREE.Vector2(0.125, 0.085),
    new THREE.Vector2(0.115, 0.095),
    new THREE.Vector2(0.0, 0.04),
  ];
  const censerGeo = track(new THREE.LatheGeometry(censerPts, 20));
  const resinGeo = track(new THREE.DodecahedronGeometry(0.024, 0));

  const pitcherPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.078, 0.0),
    new THREE.Vector2(0.115, 0.11),
    new THREE.Vector2(0.09, 0.19),
    new THREE.Vector2(0.042, 0.24),
    new THREE.Vector2(0.072, 0.31),
    new THREE.Vector2(0.0, 0.31),
  ];
  const pitcherGeo = track(new THREE.LatheGeometry(pitcherPts, 22));

  [-0.36, 0.36].forEach((colX) => {
    for (let layer = 0; layer < 6; layer++) {
      const ly = layer * 0.074;
      const loaf = new THREE.Mesh(loafGeo, mats.bakedBread);
      loaf.position.set(colX, ly, 0);
      loaf.castShadow = true;
      loavesGroup.add(loaf);

      if (layer > 0) {
        const tray = new THREE.Mesh(trayGeo, mats.castGoldTrim);
        tray.position.set(colX, ly - 0.004, 0);
        loavesGroup.add(tray);
      }
    }
    const censer = new THREE.Mesh(censerGeo, mats.castGoldTrim);
    censer.position.set(colX, 0.45, 0);
    censer.castShadow = true;
    loavesGroup.add(censer);

    // Pure white frankincense resin tears piled inside golden bowl (Lev 24:7)
    for (let r = 0; r < 6; r++) {
      const a = (r / 6) * Math.PI * 2;
      const rx = r === 0 ? 0 : Math.cos(a) * 0.042;
      const rz = r === 0 ? 0 : Math.sin(a) * 0.042;
      const tear = new THREE.Mesh(resinGeo, mats.frankincenseResin);
      tear.position.set(colX + rx, 0.515 + (r === 0 ? 0.015 : 0), rz);
      loavesGroup.add(tear);
    }
  });

  // Two golden libation flagons + shallow libation bowls (Exod 25:29)
  [-0.76, 0.76].forEach((px) => {
    const jug = new THREE.Mesh(pitcherGeo, mats.castGoldTrim);
    jug.position.set(px, 0, -0.2);
    jug.castShadow = true;
    loavesGroup.add(jug);

    const bowl = new THREE.Mesh(censerGeo, mats.brushedGold);
    bowl.scale.set(0.85, 0.75, 0.85);
    bowl.position.set(px, 0, 0.22);
    loavesGroup.add(bowl);
  });

  tagExplodable(loavesGroup, 0, 0.75, 0);
  explodables.push(loavesGroup);
  tagInteractivePart(loavesGroup, "twelve_loaves", partTargets, [0, 0.56, 0], [-0.15, 0.95, 1.85]);
  root.add(loavesGroup);

  // RIGHT: GOLDEN ALTAR OF INCENSE (MIZBEACH HAKETORET — Exod 30:1–10)
  const incenseGroup = new THREE.Group();
  incenseGroup.position.set(1.25, 0.145, 0);

  const altarWood = new THREE.Mesh(track(new THREE.BoxGeometry(0.66, 1.24, 0.66)), mats.acaciaWood);
  altarWood.position.y = 0.62;
  altarWood.castShadow = true;
  incenseGroup.add(altarWood);

  const buildSheathPanel = (w: number, h: number) => {
    const g = new THREE.Group();
    const baseP = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, 0.036)), mats.brushedGold);
    baseP.castShadow = true;
    const frameT = new THREE.Mesh(track(new THREE.BoxGeometry(w, 0.07, 0.05)), mats.castGoldTrim);
    frameT.position.y = h * 0.5 - 0.035;
    const frameB = frameT.clone();
    frameB.position.y = -h * 0.5 + 0.035;
    g.add(baseP, frameT, frameB);
    return g;
  };

  const sheathF = buildSheathPanel(0.76, 1.24);
  sheathF.position.set(0, 0.62, 0.37);
  tagExplodable(sheathF, 0, 0, 0.45);
  explodables.push(sheathF);

  const sheathB = buildSheathPanel(0.76, 1.24);
  sheathB.position.set(0, 0.62, -0.37);
  tagExplodable(sheathB, 0, 0, -0.45);
  explodables.push(sheathB);

  const sheathL = buildSheathPanel(0.72, 1.24);
  sheathL.rotation.y = Math.PI / 2;
  sheathL.position.set(-0.37, 0.62, 0);
  tagExplodable(sheathL, -0.42, 0, 0);
  explodables.push(sheathL);

  const sheathR = buildSheathPanel(0.72, 1.24);
  sheathR.rotation.y = Math.PI / 2;
  sheathR.position.set(0.37, 0.62, 0);
  tagExplodable(sheathR, 0.42, 0, 0);
  explodables.push(sheathR);

  // Bevelled Golden Altar Cap & Crown Rim (Zer — Exod 30:3)
  const capShape = new THREE.Shape();
  capShape.moveTo(-0.42, -0.42);
  capShape.lineTo(0.42, -0.42);
  capShape.lineTo(0.42, 0.42);
  capShape.lineTo(-0.42, 0.42);
  capShape.closePath();
  const capGeo = track(
    new THREE.ExtrudeGeometry(capShape, {
      depth: 0.085,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 2,
    })
  );
  capGeo.rotateX(-Math.PI / 2);
  const altarCap = new THREE.Mesh(capGeo, mats.castGoldTrim);
  altarCap.position.y = 1.24;
  altarCap.castShadow = true;
  tagExplodable(altarCap, 0, 0.45, 0);
  explodables.push(altarCap);

  // Curved Upturned Corner Horns (Exod 30:2)
  const hornGeo = createCurvedHornGeometry(0.22, 0.052, track);
  [
    [-0.36, -0.36, -1, -1],
    [0.36, -0.36, 1, -1],
    [-0.36, 0.36, -1, 1],
    [0.36, 0.36, 1, 1],
  ].forEach(([hx, hz, sx, sz]) => {
    const h = new THREE.Mesh(hornGeo, mats.castGoldTrim);
    h.position.set(hx, 1.32, hz);
    h.scale.set(sx, 1, sz);
    h.castShadow = true;
    tagExplodable(h, hx * 0.6, 0.55, hz * 0.6);
    explodables.push(h);
    incenseGroup.add(h);
  });

  // Carrying rings & gold staves beneath the crown (Exod 30:4–5)
  const altarPoleGeo = track(new THREE.CylinderGeometry(0.022, 0.022, 1.38, 12));
  altarPoleGeo.rotateZ(Math.PI / 2);
  [-0.41, 0.41].forEach((pz) => {
    const aPole = new THREE.Mesh(altarPoleGeo, mats.brushedGold);
    aPole.position.set(0, 1.12, pz);
    tagExplodable(aPole, 0, 0.25, pz > 0 ? 0.45 : -0.45);
    explodables.push(aPole);
    incenseGroup.add(aPole);
  });

  incenseGroup.add(sheathF, sheathB, sheathL, sheathR, altarCap);
  tagInteractivePart(incenseGroup, "incense_altar", partTargets, [0, 0.85, 0.4], [0.85, 1.2, 2.0]);
  root.add(incenseGroup);

  // Glowing Embers + Soft Layered Ascending Smoke Wisps
  const plumeGroup = new THREE.Group();
  plumeGroup.position.set(1.25, 1.48, 0);

  const censerPanGeo = track(new THREE.CylinderGeometry(0.28, 0.21, 0.06, 20));
  const censerPan = new THREE.Mesh(censerPanGeo, mats.castGoldTrim);
  plumeGroup.add(censerPan);

  const coalGeo = track(new THREE.DodecahedronGeometry(0.042, 0));
  for (let c = 0; c < 9; c++) {
    const ca = (c / 9) * Math.PI * 2;
    const cr = c === 0 ? 0 : 0.11;
    const coal = new THREE.Mesh(coalGeo, mats.incenseEmber);
    coal.position.set(Math.cos(ca) * cr, 0.036, Math.sin(ca) * cr);
    coal.rotation.set(c, c * 0.7, 0);
    plumeGroup.add(coal);
  }

  // Organic volumetric smoke puffs (instead of rigid torus rings!)
  const puffGeo = track(new THREE.IcosahedronGeometry(0.085, 1));
  for (let w = 0; w < 8; w++) {
    const wisp = new THREE.Mesh(puffGeo, mats.incenseSmoke);
    wisp.userData.phase = w * 0.82;
    wisp.position.y = 0.12 + w * 0.13;
    animatedSmoke.push(wisp);
    plumeGroup.add(wisp);
  }
  tagExplodable(plumeGroup, 0, 0.5, 0);
  explodables.push(plumeGroup);
  tagInteractivePart(plumeGroup, "incense_plumes", partTargets, [0, 0.45, 0], [0.65, 0.85, 1.8]);
  root.add(plumeGroup);

  return {
    root,
    explodables,
    animatedFlames: [],
    animatedSmoke,
    partTargets,
    dispose: () => {
      for (const g of geos) g.dispose();
    },
  };
}

/**
 * 7. HIGH PRIEST'S BREASTPLATE (HOSHEN) & EPHOD (Exodus 28:6–34)
 */
export function buildBreastplateExhibit(mats: SanctuaryMaterialLibrary): BuiltExhibit {
  const root = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const explodables: THREE.Object3D[] = [];
  const partTargets: PartTargetRef[] = [];
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };

  addContactShadow(root, 3.3, 3.3, mats, track);

  // Turned Stone & Gold Museum Display Stand
  const baseGeo = track(new THREE.CylinderGeometry(0.7, 0.8, 0.14, 28));
  const base = new THREE.Mesh(baseGeo, mats.darkPlinthStone);
  base.position.y = 0.07;
  base.receiveShadow = true;
  root.add(base);

  const standPostPts = [
    new THREE.Vector2(0.11, 0.0),
    new THREE.Vector2(0.08, 0.06),
    new THREE.Vector2(0.055, 0.35),
    new THREE.Vector2(0.09, 0.62),
  ];
  const standPostGeo = track(new THREE.LatheGeometry(standPostPts, 20));
  const standPost = new THREE.Mesh(standPostGeo, mats.castGoldTrim);
  standPost.position.y = 0.14;
  root.add(standPost);

  // Part 1: Blue Robe of the Ephod (Me'il) + Bells & Pomegranates Hem + Woven Gold Ephod
  const ephodGroup = new THREE.Group();
  ephodGroup.position.set(0, 1.32, 0);

  // Inner Royal Blue Robe (Exod 28:31–34) extending slightly below ephod with woven neckline binding
  const robePts = [
    new THREE.Vector2(0.54, -0.68),
    new THREE.Vector2(0.51, -0.3),
    new THREE.Vector2(0.49, 0.1),
    new THREE.Vector2(0.56, 0.53),
    new THREE.Vector2(0.24, 0.56),
  ];
  const robeGeo = track(new THREE.LatheGeometry(robePts, 28));
  robeGeo.scale(1.18, 1.0, 0.62);
  const robeMesh = new THREE.Mesh(robeGeo, mats.royalBlueCloth);
  robeMesh.castShadow = true;
  ephodGroup.add(robeMesh);

  // Bound woven collar edge around neckline opening (Exod 28:32)
  const collarGeo = track(new THREE.TorusGeometry(0.24, 0.028, 10, 28));
  collarGeo.rotateX(Math.PI / 2);
  collarGeo.scale(1.18, 1.0, 0.62);
  const collarMesh = new THREE.Mesh(collarGeo, mats.castGoldTrim);
  collarMesh.position.y = 0.56;
  ephodGroup.add(collarMesh);

  // Alternating Golden Bells & Crimson Pomegranates along visible robe hem (Exod 28:33–34)
  const bellGeo = track(new THREE.ConeGeometry(0.028, 0.048, 10));
  const pomGeo = track(new THREE.SphereGeometry(0.032, 10, 8));
  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2;
    const rx = Math.cos(ang) * 0.54 * 1.18;
    const rz = Math.sin(ang) * 0.54 * 0.62;
    const isBell = i % 2 === 0;
    const ornament = new THREE.Mesh(
      isBell ? bellGeo : pomGeo,
      isBell ? mats.castGoldTrim : mats.ramSkinRed
    );
    ornament.position.set(rx, -0.69, rz);
    ephodGroup.add(ornament);
  }

  // Outer Woven Gold, Blue, Purple & Scarlet Ephod Apron (Exod 28:6)
  const torsoPts = [
    new THREE.Vector2(0.5, -0.52),
    new THREE.Vector2(0.46, -0.1),
    new THREE.Vector2(0.53, 0.35),
    new THREE.Vector2(0.57, 0.54),
  ];
  const torsoGeo = track(new THREE.LatheGeometry(torsoPts, 28));
  torsoGeo.scale(1.2, 1.0, 0.65);
  const torsoMesh = new THREE.Mesh(torsoGeo, mats.ephodFabric);
  torsoMesh.castShadow = true;
  ephodGroup.add(torsoMesh);

  // Woven shoulder straps
  const strapGeo = track(new THREE.BoxGeometry(0.24, 0.14, 0.56));
  [-0.42, 0.42].forEach((sx) => {
    const strap = new THREE.Mesh(strapGeo, mats.ephodFabric);
    strap.position.set(sx, 0.57, 0);
    ephodGroup.add(strap);
  });

  // Artfully Woven Waist Girdle (Choshev — Exod 28:8) + neatly draped sash tails
  const beltGeo = track(new THREE.CylinderGeometry(0.51, 0.5, 0.17, 28));
  beltGeo.scale(1.2, 1.0, 0.67);
  const beltMesh = new THREE.Mesh(beltGeo, mats.brushedGold);
  beltMesh.position.y = -0.43;
  ephodGroup.add(beltMesh);

  const sashTailGeo = track(new THREE.BoxGeometry(0.085, 0.24, 0.022));
  [-0.075, 0.075].forEach((tx, idx) => {
    const tail = new THREE.Mesh(sashTailGeo, mats.ephodFabric);
    tail.position.set(tx, -0.56, 0.325);
    tail.rotation.z = idx === 0 ? 0.08 : -0.08;
    tail.rotation.x = -0.08;
    ephodGroup.add(tail);
  });

  tagInteractivePart(ephodGroup, "ephod_robe", partTargets, [-0.58, -0.1, 0.25], [-0.95, 0.35, 1.95]);
  root.add(ephodGroup);

  // Part 2: Engraved Onyx Shoulder Stones + Braided Gold Chains (Exod 28:9–14)
  const shouldersGroup = new THREE.Group();
  shouldersGroup.position.set(0, 1.96, 0);

  const bezelPts = [
    new THREE.Vector2(0.13, 0.0),
    new THREE.Vector2(0.125, 0.045),
    new THREE.Vector2(0.095, 0.06),
    new THREE.Vector2(0.0, 0.04),
  ];
  const bezelShoulderGeo = track(new THREE.LatheGeometry(bezelPts, 20));
  const onyxCabGeo = track(new THREE.SphereGeometry(0.092, 20, 14));
  onyxCabGeo.scale(1.0, 0.45, 1.28);

  [-0.42, 0.42].forEach((sx) => {
    const bezel = new THREE.Mesh(bezelShoulderGeo, mats.castGoldTrim);
    bezel.position.set(sx, 0, 0);
    shouldersGroup.add(bezel);

    const onyx = new THREE.Mesh(onyxCabGeo, mats.onyxGem);
    onyx.position.set(sx, 0.038, 0);
    shouldersGroup.add(onyx);

    // Braided Double-Strand Gold Chains (Exod 28:14) to Breastplate upper rings
    const chainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx, 0.02, 0.09),
      new THREE.Vector3(sx * 0.92, -0.14, 0.33),
      new THREE.Vector3(sx * 0.85, -0.25, 0.41),
    ]);
    const chainGeo = track(new THREE.TubeGeometry(chainCurve, 20, 0.02, 10, false));
    const chain = new THREE.Mesh(chainGeo, mats.castGoldTrim);
    shouldersGroup.add(chain);
  });

  tagExplodable(shouldersGroup, 0, 0.35, 0);
  explodables.push(shouldersGroup);
  tagInteractivePart(shouldersGroup, "onyx_shoulders", partTargets, [0.44, 0.06, 0.05], [0.8, 0.45, 1.55]);
  root.add(shouldersGroup);

  // Part 3: Urim & Thummim Sacred Double-Linen Pouch (Exod 28:30)
  const urimGroup = new THREE.Group();
  urimGroup.position.set(0, 1.44, 0.34);

  const pouchGeo = track(new THREE.BoxGeometry(0.74, 0.74, 0.045));
  const pouch = new THREE.Mesh(pouchGeo, mats.ephodFabric);
  urimGroup.add(pouch);

  // Blue lacing cords tying bottom rings of breastplate to ephod (Exod 28:28)
  const cordCurveL = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.36, -0.36, 0.05),
    new THREE.Vector3(-0.46, -0.44, -0.02),
    new THREE.Vector3(-0.5, -0.48, -0.08),
  ]);
  const cordCurveR = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.36, -0.36, 0.05),
    new THREE.Vector3(0.46, -0.44, -0.02),
    new THREE.Vector3(0.5, -0.48, -0.08),
  ]);
  const cordL = new THREE.Mesh(track(new THREE.TubeGeometry(cordCurveL, 10, 0.014, 8, false)), mats.royalBlueCloth);
  const cordR = new THREE.Mesh(track(new THREE.TubeGeometry(cordCurveR, 10, 0.014, 8, false)), mats.royalBlueCloth);
  urimGroup.add(cordL, cordR);

  const lotGeo = track(new THREE.DodecahedronGeometry(0.088, 1));
  lotGeo.scale(1.0, 1.15, 0.55);
  const urimStone = new THREE.Mesh(lotGeo, mats.whiteQuartz);
  urimStone.position.set(-0.15, 0, 0.055);
  const thummimStone = new THREE.Mesh(lotGeo, mats.onyxGem);
  thummimStone.position.set(0.15, 0, 0.055);
  urimGroup.add(urimStone, thummimStone);

  tagExplodable(urimGroup, 0, 0, 0.42);
  explodables.push(urimGroup);
  tagInteractivePart(urimGroup, "urim_thummim", partTargets, [0, -0.05, 0.1], [-0.45, 0.2, 1.45]);
  root.add(urimGroup);

  // Part 4: Hoshen Breastplate Gold Filigree Frame, 4 Corner Rings & 12 Step-Cut Tribal Gemstones
  const hoshenGroup = new THREE.Group();
  hoshenGroup.position.set(0, 1.44, 0.42);

  const plateShape = new THREE.Shape();
  plateShape.moveTo(-0.4, -0.4);
  plateShape.lineTo(0.4, -0.4);
  plateShape.lineTo(0.4, 0.4);
  plateShape.lineTo(-0.4, 0.4);
  plateShape.closePath();
  const plateBackGeo = track(
    new THREE.ExtrudeGeometry(plateShape, {
      depth: 0.04,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 2,
    })
  );
  const plateBack = new THREE.Mesh(plateBackGeo, mats.brushedGold);
  plateBack.castShadow = true;
  hoshenGroup.add(plateBack);

  // 4 Gold Corner Rings (Exod 28:23–26)
  const cornerRingGeo = track(new THREE.TorusGeometry(0.036, 0.01, 8, 18));
  [
    [-0.36, 0.36],
    [0.36, 0.36],
    [-0.36, -0.36],
    [0.36, -0.36],
  ].forEach(([cx, cy]) => {
    const cr = new THREE.Mesh(cornerRingGeo, mats.castGoldTrim);
    cr.position.set(cx, cy, 0.03);
    hoshenGroup.add(cr);
  });

  // 12 Step-Cut Bevelled Gemstones in Recessed Gold Filigree Settings (4 rows × 3 columns)
  const bezelOuterShape = new THREE.Shape();
  bezelOuterShape.moveTo(-0.092, -0.074);
  bezelOuterShape.lineTo(0.092, -0.074);
  bezelOuterShape.lineTo(0.092, 0.074);
  bezelOuterShape.lineTo(-0.092, 0.074);
  bezelOuterShape.closePath();
  const bezelHole = new THREE.Path();
  bezelHole.moveTo(-0.068, -0.052);
  bezelHole.lineTo(0.068, -0.052);
  bezelHole.lineTo(0.068, 0.052);
  bezelHole.lineTo(-0.068, 0.052);
  bezelHole.closePath();
  bezelOuterShape.holes.push(bezelHole);

  const bezelCellGeo = track(
    new THREE.ExtrudeGeometry(bezelOuterShape, {
      depth: 0.03,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
    })
  );
  const gemFacetGeo = track(createFacetedGemGeometry(0.125, 0.095, 0.032));

  let gIdx = 0;
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 3; col++) {
      const gx = (col - 1) * 0.22;
      const gy = (1.5 - row) * 0.175;

      const bezel = new THREE.Mesh(bezelCellGeo, mats.castGoldTrim);
      bezel.position.set(gx, gy, 0.032);
      hoshenGroup.add(bezel);

      const gem = new THREE.Mesh(gemFacetGeo, mats.gemMaterials[gIdx % mats.gemMaterials.length]);
      gem.position.set(gx, gy, 0.042);
      hoshenGroup.add(gem);
      gIdx++;
    }
  }

  tagExplodable(hoshenGroup, 0, 0, 0.82);
  explodables.push(hoshenGroup);
  tagInteractivePart(hoshenGroup, "gemstones_12", partTargets, [0, 0.08, 0.08], [0.15, 0.1, 1.25]);
  root.add(hoshenGroup);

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
