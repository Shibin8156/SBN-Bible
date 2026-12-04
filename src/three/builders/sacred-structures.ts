import * as THREE from "three";
import type { SanctuaryMaterialLibrary } from "../materials";
import type { BuiltExhibit, PartTargetRef } from "../exhibits";
import {
  addContactShadow,
  addLayeredFlame,
  createCurvedHornGeometry,
  createSculptedCherub,
  tagExplodable,
  tagInteractivePart,
} from "./exhibit-utils";

/**
 * 3. TABERNACLE SANCTUARY & COURTYARD (Exodus 26–27, 30, 38)
 */
export function buildTabernacleExhibit(mats: SanctuaryMaterialLibrary): BuiltExhibit {
  const root = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const explodables: THREE.Object3D[] = [];
  const animatedFlames: THREE.Object3D[] = [];
  const partTargets: PartTargetRef[] = [];
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };

  const floorGeo = track(new THREE.BoxGeometry(11.8, 0.12, 7.0));
  const floor = new THREE.Mesh(floorGeo, mats.courtyardStone);
  floor.position.y = -0.06;
  floor.receiveShadow = true;
  root.add(floor);

  // Part 1: Exact 60 Courtyard Pillars (20 N, 20 S, 10 W, 10 E) + Bronze Sockets + Silver Capitals + Connecting Rods
  const courtyardGroup = new THREE.Group();
  const postPositions: [number, number][] = [];
  // 20 North & 20 South pillars along x = [-5.2 .. 5.2]
  for (let i = 0; i < 20; i++) {
    const px = -5.2 + (i / 19) * 10.4;
    postPositions.push([px, -2.9]);
    postPositions.push([px, 2.9]);
  }
  // 10 West pillars strictly between corners + 6 side-East + 4 East Gate pillars = 60 total
  for (let j = 1; j <= 10; j++) {
    const pz = -2.9 + (j / 11) * 5.8;
    postPositions.push([-5.2, pz]);
  }
  // East wall: 3 north + 4 gate + 3 south = 10 pillars
  [-2.35, -1.8, -1.25, -0.88, -0.3, 0.3, 0.88, 1.25, 1.8, 2.35].forEach((pz) => {
    postPositions.push([5.2, pz]);
  });

  const postGeo = track(new THREE.CylinderGeometry(0.038, 0.04, 1.06, 10));
  const bronzeSocketGeo = track(new THREE.CylinderGeometry(0.075, 0.09, 0.12, 10));
  const silverCapGeo = track(new THREE.CylinderGeometry(0.056, 0.046, 0.08, 10));

  const postInst = new THREE.InstancedMesh(postGeo, mats.acaciaWood, postPositions.length);
  const socketInst = new THREE.InstancedMesh(bronzeSocketGeo, mats.hammeredBronze, postPositions.length);
  const capInst = new THREE.InstancedMesh(silverCapGeo, mats.silverCap, postPositions.length);

  postInst.castShadow = true;
  const dummy = new THREE.Object3D();
  postPositions.forEach(([px, pz], idx) => {
    dummy.position.set(px, 0.53, pz);
    dummy.updateMatrix();
    postInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(px, 0.06, pz);
    dummy.updateMatrix();
    socketInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(px, 1.08, pz);
    dummy.updateMatrix();
    capInst.setMatrixAt(idx, dummy.matrix);
  });
  postInst.instanceMatrix.needsUpdate = true;
  socketInst.instanceMatrix.needsUpdate = true;
  capInst.instanceMatrix.needsUpdate = true;
  postInst.computeBoundingSphere();
  socketInst.computeBoundingSphere();
  capInst.computeBoundingSphere();
  courtyardGroup.add(postInst, socketInst, capInst);

  // Silver connecting rods along top of perimeter (Exod 27:10–11)
  const rodNSGeo = track(new THREE.CylinderGeometry(0.015, 0.015, 10.4, 8));
  rodNSGeo.rotateZ(Math.PI / 2);
  const rodN = new THREE.Mesh(rodNSGeo, mats.silverCap);
  rodN.position.set(0, 1.04, -2.9);
  const rodS = new THREE.Mesh(rodNSGeo, mats.silverCap);
  rodS.position.set(0, 1.04, 2.9);
  const rodWGeo = track(new THREE.CylinderGeometry(0.015, 0.015, 5.8, 8));
  rodWGeo.rotateX(Math.PI / 2);
  const rodW = new THREE.Mesh(rodWGeo, mats.silverCap);
  rodW.position.set(-5.2, 1.04, 0);
  courtyardGroup.add(rodN, rodS, rodW);

  // Fine Twined Linen Perimeter Hangings + Embroidered East Gate Screen
  const wallNGeo = track(new THREE.BoxGeometry(10.4, 0.94, 0.035));
  const wallN = new THREE.Mesh(wallNGeo, mats.linenWall);
  wallN.position.set(0, 0.51, -2.9);
  wallN.castShadow = true;
  const wallS = new THREE.Mesh(wallNGeo, mats.linenWall);
  wallS.position.set(0, 0.51, 2.9);
  wallS.castShadow = true;
  const wallWGeo = track(new THREE.BoxGeometry(0.035, 0.94, 5.8));
  const wallW = new THREE.Mesh(wallWGeo, mats.linenWall);
  wallW.position.set(-5.2, 0.51, 0);
  wallW.castShadow = true;

  // East Linen Wings flanking the 20-cubit embroidered Gate Screen (Exod 27:14–16)
  const eastSideGeo = track(new THREE.BoxGeometry(0.035, 0.94, 2.02));
  const eastWingN = new THREE.Mesh(eastSideGeo, mats.linenWall);
  eastWingN.position.set(5.2, 0.51, -1.89);
  const eastWingS = new THREE.Mesh(eastSideGeo, mats.linenWall);
  eastWingS.position.set(5.2, 0.51, 1.89);

  const eastGateGeo = track(new THREE.BoxGeometry(0.045, 0.96, 1.76));
  const eastGate = new THREE.Mesh(eastGateGeo, mats.sacredVeil);
  eastGate.position.set(5.2, 0.52, 0);
  eastGate.castShadow = true;
  courtyardGroup.add(wallN, wallS, wallW, eastWingN, eastWingS, eastGate);
  tagInteractivePart(courtyardGroup, "courtyard_posts", partTargets, [5.2, 1.05, 0], [3.5, 2.1, 3.6]);
  root.add(courtyardGroup);

  // Part 2: Brazen Altar of Burnt Offering (Exod 27:1–8 — Bronze Frame, Grating, Horns, Poles, Ramp)
  const altarGroup = new THREE.Group();
  altarGroup.position.set(2.85, 0, 0);

  const altarBody = new THREE.Mesh(track(new THREE.BoxGeometry(1.16, 0.66, 1.16)), mats.hammeredBronze);
  altarBody.position.y = 0.33;
  altarBody.castShadow = true;
  altarBody.receiveShadow = true;
  altarGroup.add(altarBody);

  // Mid-height bronze ledge/grate band (karkov — Exod 27:5)
  const ledgeGeo = track(new THREE.BoxGeometry(1.26, 0.07, 1.26));
  const ledge = new THREE.Mesh(ledgeGeo, mats.hammeredBronze);
  ledge.position.y = 0.44;
  altarGroup.add(ledge);

  // Sloped Earthen/Stone Altar Approach Ramp (Exod 20:26 — no exposed steps)
  const rampShape = new THREE.Shape();
  rampShape.moveTo(0, 0);
  rampShape.lineTo(0.85, 0);
  rampShape.lineTo(0, 0.56);
  rampShape.closePath();
  const rampGeo = track(new THREE.ExtrudeGeometry(rampShape, { depth: 0.48, bevelEnabled: false }));
  rampGeo.translate(0, 0, -0.24);
  const rampMesh = new THREE.Mesh(rampGeo, mats.courtyardStone);
  rampMesh.position.set(0.58, 0, 0);
  rampMesh.castShadow = true;
  rampMesh.receiveShadow = true;
  altarGroup.add(rampMesh);

  // Carrying Staves (Exod 27:6–7)
  const altarPoleGeo = track(new THREE.CylinderGeometry(0.025, 0.025, 1.85, 10));
  altarPoleGeo.rotateZ(Math.PI / 2);
  [-0.64, 0.64].forEach((pz) => {
    const p = new THREE.Mesh(altarPoleGeo, mats.hammeredBronze);
    p.position.set(0, 0.44, pz);
    altarGroup.add(p);
  });

  // 4 Curved Upturned Bronze Horns (Exod 27:2)
  const bHornGeo = createCurvedHornGeometry(0.24, 0.06, track);
  [
    [-0.52, -0.52, -1, -1],
    [0.52, -0.52, 1, -1],
    [-0.52, 0.52, -1, 1],
    [0.52, 0.52, 1, 1],
  ].forEach(([hx, hz, sx, sz]) => {
    const horn = new THREE.Mesh(bHornGeo, mats.hammeredBronze);
    horn.position.set(hx, 0.65, hz);
    horn.scale.set(sx, 1, sz);
    horn.castShadow = true;
    altarGroup.add(horn);
  });

  // Glowing Embers + Wood Logs + Layered Burnt-Offering Fire
  const emberBed = new THREE.Mesh(track(new THREE.BoxGeometry(0.82, 0.06, 0.82)), mats.incenseEmber);
  emberBed.position.y = 0.67;
  altarGroup.add(emberBed);
  const logGeo = track(new THREE.CylinderGeometry(0.04, 0.04, 0.68, 8));
  logGeo.rotateZ(Math.PI / 2);
  [-0.14, 0.14].forEach((lz) => {
    const log = new THREE.Mesh(logGeo, mats.acaciaWood);
    log.position.set(0, 0.72, lz);
    log.rotation.y = lz * 1.4;
    altarGroup.add(log);
  });
  addLayeredFlame(altarGroup, 0, 0.72, 0, 2.35, 0.4, mats, animatedFlames, track);

  tagExplodable(altarGroup, 0.5, 0.35, 0);
  explodables.push(altarGroup);
  tagInteractivePart(altarGroup, "brazen_altar", partTargets, [0, 0.95, 0], [1.9, 1.5, 2.2]);
  root.add(altarGroup);

  // Part 3: Bronze Laver (Kiyor — Exod 30:18, Basin + Pedestal Foot Basin)
  const laverGroup = new THREE.Group();
  laverGroup.position.set(1.15, 0, 0);
  const laverPts = [
    new THREE.Vector2(0.36, 0.0),
    new THREE.Vector2(0.34, 0.06),
    new THREE.Vector2(0.24, 0.12),
    new THREE.Vector2(0.11, 0.32),
    new THREE.Vector2(0.42, 0.58),
    new THREE.Vector2(0.45, 0.69),
    new THREE.Vector2(0.39, 0.69),
    new THREE.Vector2(0.34, 0.56),
    new THREE.Vector2(0.0, 0.51),
  ];
  const laverGeo = track(new THREE.LatheGeometry(laverPts, 30));
  const laverMesh = new THREE.Mesh(laverGeo, mats.hammeredBronze);
  laverMesh.castShadow = true;
  laverGroup.add(laverMesh);

  const waterGeo = track(new THREE.CircleGeometry(0.37, 26));
  waterGeo.rotateX(-Math.PI / 2);
  const waterDisk = new THREE.Mesh(waterGeo, mats.waterSurface);
  waterDisk.position.y = 0.63;
  laverGroup.add(waterDisk);

  tagExplodable(laverGroup, 0.2, 0.45, 0);
  explodables.push(laverGroup);
  tagInteractivePart(laverGroup, "bronze_laver", partTargets, [0, 0.72, 0], [1.4, 1.35, 1.8]);
  root.add(laverGroup);

  // Part 4: Tabernacle Sanctuary Tent (Gold-Overlaid Vertical Boards + Silver Sockets + 5 Bars + 4 Roof Layers)
  const tentBase = new THREE.Group();
  tentBase.position.set(-2.2, 0, 0);

  const tentFloor = new THREE.Mesh(track(new THREE.BoxGeometry(3.85, 0.04, 1.6)), mats.darkPlinthStone);
  tentFloor.position.y = 0.02;
  tentFloor.receiveShadow = true;
  tentBase.add(tentFloor);

  // Individual Gold-Plated Upright Boards (Qerashim — 20 per side, 8 west) via InstancedMesh
  const qereshGeo = track(new THREE.BoxGeometry(0.17, 1.24, 0.075));
  const silverBaseGeo = track(new THREE.BoxGeometry(0.18, 0.08, 0.1));
  const boardPositions: Array<{ x: number; z: number; rotY: number }> = [];
  for (let i = 0; i < 20; i++) {
    const bx = -1.78 + (i / 19) * 3.56;
    boardPositions.push({ x: bx, z: -0.74, rotY: 0 });
    boardPositions.push({ x: bx, z: 0.74, rotY: 0 });
  }
  for (let j = 0; j < 8; j++) {
    const bz = -0.62 + (j / 7) * 1.24;
    boardPositions.push({ x: -1.85, z: bz, rotY: Math.PI / 2 });
  }
  const boardInst = new THREE.InstancedMesh(qereshGeo, mats.brushedGold, boardPositions.length);
  const sockInst = new THREE.InstancedMesh(silverBaseGeo, mats.silverCap, boardPositions.length);
  boardInst.castShadow = true;
  boardPositions.forEach((bp, idx) => {
    dummy.position.set(bp.x, 0.68, bp.z);
    dummy.rotation.set(0, bp.rotY, 0);
    dummy.updateMatrix();
    boardInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(bp.x, 0.06, bp.z);
    dummy.updateMatrix();
    sockInst.setMatrixAt(idx, dummy.matrix);
  });
  boardInst.instanceMatrix.needsUpdate = true;
  sockInst.instanceMatrix.needsUpdate = true;
  boardInst.computeBoundingSphere();
  sockInst.computeBoundingSphere();
  tentBase.add(boardInst, sockInst);

  // Horizontal Gold Crossbars along exterior (Exod 26:26–29)
  const barGeo = track(new THREE.CylinderGeometry(0.018, 0.018, 3.74, 8));
  barGeo.rotateZ(Math.PI / 2);
  [0.36, 0.68, 1.0].forEach((by) => {
    [-0.8, 0.8].forEach((bz) => {
      const bar = new THREE.Mesh(barGeo, mats.castGoldTrim);
      bar.position.set(0, by, bz);
      tentBase.add(bar);
    });
  });

  // 4 Gold-Overlaid Pillars supporting the Inner Veil + 5 Outer Entrance Pillars (Exod 26:32, 37)
  const veilPillarGeo = track(new THREE.CylinderGeometry(0.026, 0.028, 1.26, 10));
  [-0.54, -0.18, 0.18, 0.54].forEach((vz) => {
    const vp = new THREE.Mesh(veilPillarGeo, mats.castGoldTrim);
    vp.position.set(-0.62, 0.66, vz);
    tentBase.add(vp);
  });
  [-0.56, -0.28, 0, 0.28, 0.56].forEach((ez) => {
    const ep = new THREE.Mesh(veilPillarGeo, mats.castGoldTrim);
    ep.position.set(1.88, 0.66, ez);
    tentBase.add(ep);
  });

  // Inner Embroidered Cherubim Veil (Exod 26:31)
  const innerVeil = new THREE.Mesh(track(new THREE.BoxGeometry(0.035, 1.22, 1.38)), mats.sacredVeil);
  innerVeil.position.set(-0.62, 0.65, 0);
  tentBase.add(innerVeil);

  // Detailed Interior Miniature Sacred Furnishings
  // Mini Ark + Cherubim inside Most Holy Place
  const miniArk = new THREE.Group();
  miniArk.position.set(-1.26, 0.04, 0);
  const mChest = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.28, 0.28)), mats.castGoldTrim);
  mChest.position.y = 0.14;
  miniArk.add(mChest);
  [-0.14, 0.14].forEach((cx) => {
    const mc = createSculptedCherub(0.24, mats, track, { wingSpan: 0.7, wingHeight: 0.6 });
    mc.position.set(cx, 0.28, 0);
    if (cx > 0) mc.rotation.y = Math.PI;
    miniArk.add(mc);
  });
  tentBase.add(miniArk);

  // Mini 7-branched Menorah (South of Holy Place)
  const miniMenorah = new THREE.Group();
  miniMenorah.position.set(0.35, 0.04, 0.44);
  const mBase = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.12, 0.06, 12)), mats.castGoldTrim);
  mBase.position.y = 0.03;
  const mStem = new THREE.Mesh(track(new THREE.CylinderGeometry(0.016, 0.022, 0.42, 10)), mats.castGoldTrim);
  mStem.position.y = 0.24;
  const mArms = new THREE.Mesh(track(new THREE.TorusGeometry(0.14, 0.014, 8, 16, Math.PI)), mats.castGoldTrim);
  mArms.rotation.z = Math.PI;
  mArms.position.y = 0.44;
  miniMenorah.add(mBase, mStem, mArms);
  tentBase.add(miniMenorah);

  // Mini Showbread Table (North of Holy Place) & Mini Incense Altar (before Veil)
  const miniTable = new THREE.Mesh(track(new THREE.BoxGeometry(0.38, 0.24, 0.22)), mats.castGoldTrim);
  miniTable.position.set(0.35, 0.16, -0.44);
  const miniIncense = new THREE.Mesh(track(new THREE.BoxGeometry(0.2, 0.32, 0.2)), mats.castGoldTrim);
  miniIncense.position.set(-0.32, 0.2, 0);
  tentBase.add(miniTable, miniIncense);

  // 4-Layer Liftable Tabernacle Roof Coverings (Exod 26:1–14)
  const roofGroup = new THREE.Group();
  roofGroup.position.y = 1.33;

  const layer1 = new THREE.Mesh(track(new THREE.BoxGeometry(3.92, 0.04, 1.66)), mats.sacredVeil);
  layer1.castShadow = true;
  tagExplodable(layer1, 0, 0.1, 0);
  explodables.push(layer1);

  const layer2 = new THREE.Mesh(track(new THREE.BoxGeometry(4.02, 0.04, 1.78)), mats.goatHairDark);
  layer2.position.y = 0.055;
  layer2.castShadow = true;
  tagExplodable(layer2, 0, 0.42, 0);
  explodables.push(layer2);

  const layer3 = new THREE.Mesh(track(new THREE.BoxGeometry(4.1, 0.04, 1.88)), mats.ramSkinRed);
  layer3.position.y = 0.105;
  layer3.castShadow = true;
  tagExplodable(layer3, 0, 0.78, 0);
  explodables.push(layer3);

  const layer4 = new THREE.Mesh(track(new THREE.BoxGeometry(4.18, 0.045, 1.98)), mats.tachashHide);
  layer4.position.y = 0.155;
  layer4.castShadow = true;
  tagExplodable(layer4, 0, 1.15, 0);
  explodables.push(layer4);

  roofGroup.add(layer1, layer2, layer3, layer4);
  tagExplodable(roofGroup, 0, 1.15, 0);
  explodables.push(roofGroup);
  tagInteractivePart(roofGroup, "tent_roof", partTargets, [0, 0.15, 0], [3.2, 2.2, 3.6]);
  tagInteractivePart(tentBase, "tent_roof", [], [0, 0, 0], [3.2, 2.2, 3.6]);
  tentBase.add(roofGroup);
  root.add(tentBase);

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
 * 4. SOLOMON'S TEMPLE (1 Kings 6–7 · 2 Chronicles 3–4)
 */
export function buildSolomonTempleExhibit(mats: SanctuaryMaterialLibrary): BuiltExhibit {
  const root = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const explodables: THREE.Object3D[] = [];
  const animatedFlames: THREE.Object3D[] = [];
  const partTargets: PartTargetRef[] = [];
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };

  addContactShadow(root, 13.8, 9.4, mats, track, 0.01);

  const plaza = new THREE.Mesh(track(new THREE.BoxGeometry(12.2, 0.14, 7.8)), mats.courtyardStone);
  plaza.position.y = -0.05;
  plaza.receiveShadow = true;
  root.add(plaza);

  const podium = new THREE.Mesh(track(new THREE.BoxGeometry(7.4, 0.36, 4.4)), mats.jerusalemAshlar);
  podium.position.set(-1.3, 0.18, 0);
  podium.castShadow = true;
  podium.receiveShadow = true;
  root.add(podium);

  // Ceremonial East Limestone Steps
  const stepGeo = track(new THREE.BoxGeometry(0.46, 0.12, 2.65));
  for (let s = 0; s < 3; s++) {
    const step = new THREE.Mesh(stepGeo, mats.jerusalemAshlar);
    step.position.set(2.58 + s * 0.38, 0.3 - s * 0.1, 0);
    step.receiveShadow = true;
    root.add(step);
  }

  // Part 1: Molten Sea on 12 Sculpted Bronze Oxen (1 Kings 7:23–26)
  const moltenSeaGroup = new THREE.Group();
  moltenSeaGroup.position.set(4.15, 0.02, 2.0);

  const seaPlinth = new THREE.Mesh(track(new THREE.CylinderGeometry(1.14, 1.26, 0.1, 28)), mats.darkPlinthStone);
  seaPlinth.position.y = 0.05;
  moltenSeaGroup.add(seaPlinth);

  // 12 Sculpted Bronze Oxen (barrel body + neck + head + curved horns + 4 legs)
  const oxTorsoGeo = track(new THREE.CylinderGeometry(0.085, 0.095, 0.28, 12));
  oxTorsoGeo.rotateZ(Math.PI / 2);
  const oxNeckGeo = track(new THREE.CylinderGeometry(0.055, 0.075, 0.14, 10));
  oxNeckGeo.rotateZ(-0.55);
  const oxHeadGeo = track(new THREE.BoxGeometry(0.11, 0.09, 0.095));
  const oxLegGeo = track(new THREE.CylinderGeometry(0.02, 0.016, 0.13, 8));
  const oxHornGeo = track(new THREE.ConeGeometry(0.015, 0.09, 6));

  for (let q = 0; q < 4; q++) {
    const baseAngle = (q * Math.PI) / 2;
    for (let t = -1; t <= 1; t++) {
      const ang = baseAngle + t * 0.24;
      const ox = new THREE.Group();
      ox.position.set(Math.cos(ang) * 0.58, 0.21, Math.sin(ang) * 0.58);
      ox.rotation.y = -ang;

      const body = new THREE.Mesh(oxTorsoGeo, mats.hammeredBronze);
      body.castShadow = true;
      ox.add(body);

      const neck = new THREE.Mesh(oxNeckGeo, mats.hammeredBronze);
      neck.position.set(0.14, 0.06, 0);
      ox.add(neck);

      const head = new THREE.Mesh(oxHeadGeo, mats.hammeredBronze);
      head.position.set(0.22, 0.09, 0);
      ox.add(head);

      [-0.045, 0.045].forEach((hz) => {
        const horn = new THREE.Mesh(oxHornGeo, mats.castGoldTrim);
        horn.position.set(0.24, 0.15, hz);
        horn.rotation.x = hz > 0 ? -0.45 : 0.45;
        ox.add(horn);
      });

      [
        [-0.09, -0.05],
        [0.09, -0.05],
        [-0.09, 0.05],
        [0.09, 0.05],
      ].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(oxLegGeo, mats.hammeredBronze);
        leg.position.set(lx, -0.075, lz);
        ox.add(leg);
      });

      moltenSeaGroup.add(ox);
    }
  }

  // Lily-flower rimmed Molten Sea Basin (1 Kgs 7:26)
  const basinPts = [
    new THREE.Vector2(0.0, 0.26),
    new THREE.Vector2(0.46, 0.31),
    new THREE.Vector2(0.84, 0.54),
    new THREE.Vector2(0.95, 0.86),
    new THREE.Vector2(1.08, 0.99), // flared lily-blossom rim
    new THREE.Vector2(0.97, 1.01),
    new THREE.Vector2(0.86, 0.85),
    new THREE.Vector2(0.45, 0.44),
    new THREE.Vector2(0.0, 0.39),
  ];
  const basinMesh = new THREE.Mesh(track(new THREE.LatheGeometry(basinPts, 36)), mats.hammeredBronze);
  basinMesh.castShadow = true;
  moltenSeaGroup.add(basinMesh);

  // Two rows of sculpted bronze knops/gourds encircling Sea exterior (1 Kgs 7:24)
  const seaBandGeo = track(new THREE.TorusGeometry(0.91, 0.022, 10, 36));
  seaBandGeo.rotateX(Math.PI / 2);
  const seaBand = new THREE.Mesh(seaBandGeo, mats.castGoldTrim);
  seaBand.position.y = 0.74;
  moltenSeaGroup.add(seaBand);

  const seaWaterGeo = track(new THREE.CircleGeometry(0.89, 32));
  seaWaterGeo.rotateX(-Math.PI / 2);
  const seaWater = new THREE.Mesh(seaWaterGeo, mats.waterSurface);
  seaWater.position.y = 0.9;
  moltenSeaGroup.add(seaWater);

  tagExplodable(moltenSeaGroup, 0.7, 0.35, 0.4);
  explodables.push(moltenSeaGroup);
  tagInteractivePart(moltenSeaGroup, "molten_sea", partTargets, [0, 1.05, 0], [1.9, 1.6, 2.2]);
  root.add(moltenSeaGroup);

  // 10 Wheeled Bronze Lavers (5 North + 5 South — 1 Kings 7:27–39)
  const wheeledStandGeo = track(new THREE.BoxGeometry(0.32, 0.24, 0.32));
  const smallBasinGeo = track(new THREE.CylinderGeometry(0.17, 0.1, 0.14, 14));
  const wheelGeo = track(new THREE.CylinderGeometry(0.065, 0.065, 0.03, 12));
  wheelGeo.rotateX(Math.PI / 2);
  for (let i = 0; i < 5; i++) {
    const wx = -2.2 + i * 0.85;
    [-2.75, 2.75].forEach((wz) => {
      const lav = new THREE.Group();
      lav.position.set(wx, 0.06, wz);
      const stand = new THREE.Mesh(wheeledStandGeo, mats.hammeredBronze);
      stand.position.y = 0.16;
      lav.add(stand);
      const bowl = new THREE.Mesh(smallBasinGeo, mats.hammeredBronze);
      bowl.position.y = 0.35;
      lav.add(bowl);
      [
        [-0.12, -0.17],
        [0.12, -0.17],
        [-0.12, 0.17],
        [0.12, 0.17],
      ].forEach(([ox, oz]) => {
        const wh = new THREE.Mesh(wheelGeo, mats.castGoldTrim);
        wh.position.set(ox, 0.065, oz);
        lav.add(wh);
      });
      root.add(lav);
    });
  }

  // Courtyard Brazen Altar (2 Chron 4:1)
  const courtAltar = new THREE.Mesh(track(new THREE.BoxGeometry(1.56, 0.74, 1.56)), mats.hammeredBronze);
  courtAltar.position.set(4.15, 0.37, -1.75);
  courtAltar.castShadow = true;
  root.add(courtAltar);
  const cHornGeo = createCurvedHornGeometry(0.24, 0.055, track);
  [
    [-0.7, -0.7, -1, -1],
    [0.7, -0.7, 1, -1],
    [-0.7, 0.7, -1, 1],
    [0.7, 0.7, 1, 1],
  ].forEach(([hx, hz, sx, sz]) => {
    const ch = new THREE.Mesh(cHornGeo, mats.hammeredBronze);
    ch.position.set(4.15 + hx, 0.72, -1.75 + hz);
    ch.scale.set(sx, 1, sz);
    root.add(ch);
  });
  addLayeredFlame(root, 4.15, 0.76, -1.75, 2.5, 0.7, mats, animatedFlames, track);

  // Part 2: Twin Free-Standing Bronze Pillars — Jachin & Boaz (1 Kings 7:15–22)
  const pillarsGroup = new THREE.Group();
  pillarsGroup.position.set(2.08, 0.36, 0);

  const pillarPts = [
    new THREE.Vector2(0.26, 0.0),
    new THREE.Vector2(0.24, 0.14),
    new THREE.Vector2(0.17, 0.24),
    new THREE.Vector2(0.16, 1.88),
    new THREE.Vector2(0.26, 2.05),
    new THREE.Vector2(0.29, 2.26), // rounded bowl capital
    new THREE.Vector2(0.2, 2.4),
    new THREE.Vector2(0.36, 2.62), // lily-petal rim flaring outward
    new THREE.Vector2(0.22, 2.65),
  ];
  const pillarGeo = track(new THREE.LatheGeometry(pillarPts, 28));
  const ringGarlandGeo = track(new THREE.TorusGeometry(0.28, 0.03, 10, 24));
  ringGarlandGeo.rotateX(Math.PI / 2);
  const pomBeadGeo = track(new THREE.SphereGeometry(0.032, 8, 6));

  [-0.96, 0.96].forEach((pz) => {
    const col = new THREE.Mesh(pillarGeo, mats.hammeredBronze);
    col.position.z = pz;
    col.castShadow = true;
    pillarsGroup.add(col);

    [2.1, 2.26].forEach((gy) => {
      const garland = new THREE.Mesh(ringGarlandGeo, mats.castGoldTrim);
      garland.position.set(0, gy, pz);
      pillarsGroup.add(garland);

      // Ring of cast bronze pomegranates (1 Kgs 7:20)
      for (let p = 0; p < 12; p++) {
        const pa = (p / 12) * Math.PI * 2;
        const bead = new THREE.Mesh(pomBeadGeo, mats.hammeredBronze);
        bead.position.set(Math.cos(pa) * 0.29, gy, pz + Math.sin(pa) * 0.29);
        pillarsGroup.add(bead);
      }
    });
  });

  tagExplodable(pillarsGroup, 0.75, 0.25, 0);
  explodables.push(pillarsGroup);
  tagInteractivePart(pillarsGroup, "jachin_boaz", partTargets, [0, 2.55, 0.95], [2.4, 1.2, 2.5]);
  root.add(pillarsGroup);

  // Part 3: Jerusalem Stone Sanctuary Walls, Splayed Clerestory Windows & 3-Story Stepped Side Chambers
  const wallsGroup = new THREE.Group();
  wallsGroup.position.set(-1.3, 0.36, 0);

  const mainWallGeo = track(new THREE.BoxGeometry(6.2, 2.42, 0.28));
  const nWall = new THREE.Mesh(mainWallGeo, mats.jerusalemAshlar);
  nWall.position.set(-0.2, 1.21, -1.25);
  nWall.castShadow = true;
  nWall.receiveShadow = true;

  const sWall = new THREE.Mesh(mainWallGeo, mats.jerusalemAshlar);
  sWall.position.set(-0.2, 1.21, 1.25);
  sWall.castShadow = true;
  sWall.receiveShadow = true;

  const wWall = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 2.42, 2.78)), mats.jerusalemAshlar);
  wWall.position.set(-3.2, 1.21, 0);
  wWall.castShadow = true;

  // Splayed narrow clerestory windows above side chambers (1 Kings 6:4)
  const winFrameGeo = track(new THREE.BoxGeometry(0.32, 0.34, 0.34));
  for (let i = 0; i < 6; i++) {
    const wx = -2.3 + i * 0.85;
    [-1.26, 1.26].forEach((wz) => {
      const win = new THREE.Mesh(winFrameGeo, mats.carvedRockDark);
      win.position.set(wx, 1.98, wz);
      wallsGroup.add(win);
    });
  }

  // Porch (Ulam) framing piers + Carved Gold Doors (1 Kgs 6:31–35)
  const porchFrameGeo = track(new THREE.BoxGeometry(0.32, 2.5, 0.58));
  const porchL = new THREE.Mesh(porchFrameGeo, mats.jerusalemAshlar);
  porchL.position.set(2.85, 1.25, -1.06);
  const porchR = new THREE.Mesh(porchFrameGeo, mats.jerusalemAshlar);
  porchR.position.set(2.85, 1.25, 1.06);
  const porchLint = new THREE.Mesh(track(new THREE.BoxGeometry(0.36, 0.38, 2.72)), mats.jerusalemAshlar);
  porchLint.position.set(2.85, 2.55, 0);

  const goldDoorGeo = track(new THREE.BoxGeometry(0.08, 1.82, 0.66));
  const doorL = new THREE.Mesh(goldDoorGeo, mats.brushedGold);
  doorL.position.set(2.38, 0.91, -0.38);
  doorL.rotation.y = -0.38;
  const doorR = new THREE.Mesh(goldDoorGeo, mats.brushedGold);
  doorR.position.set(2.38, 0.91, 0.38);
  doorR.rotation.y = 0.38;

  // Three Stepped Stories of Side Chambers (1 Kings 6:6 — wider each rising story)
  [
    { h: 0.48, y: 0.24, zOff: 1.56, depth: 0.38 },
    { h: 0.48, y: 0.72, zOff: 1.61, depth: 0.46 },
    { h: 0.48, y: 1.2, zOff: 1.66, depth: 0.54 },
  ].forEach((tier) => {
    const wGeo = track(new THREE.BoxGeometry(5.6, tier.h, tier.depth));
    const wN = new THREE.Mesh(wGeo, mats.jerusalemAshlar);
    wN.position.set(-0.45, tier.y, -tier.zOff);
    wN.castShadow = true;
    const wS = new THREE.Mesh(wGeo, mats.jerusalemAshlar);
    wS.position.set(-0.45, tier.y, tier.zOff);
    wS.castShadow = true;
    wallsGroup.add(wN, wS);
  });

  wallsGroup.add(nWall, sWall, wWall, porchL, porchR, porchLint, doorL, doorR);
  root.add(wallsGroup);

  // Part 4: Interior Holy Place & Most Holy Place (Cedar Flooring, 10 Menorahs, Giant Olivewood Cherubim)
  const innerGroup = new THREE.Group();
  innerGroup.position.set(-1.3, 0.36, 0);

  const cedarFloor = new THREE.Mesh(track(new THREE.BoxGeometry(5.7, 0.06, 2.2)), mats.cedarWood);
  cedarFloor.position.set(-0.2, 0.03, 0);
  cedarFloor.receiveShadow = true;
  innerGroup.add(cedarFloor);

  const debirPartGeo = track(new THREE.BoxGeometry(0.1, 2.0, 0.68));
  const partN = new THREE.Mesh(debirPartGeo, mats.brushedGold);
  partN.position.set(-1.15, 1.0, -0.78);
  const partS = new THREE.Mesh(debirPartGeo, mats.brushedGold);
  partS.position.set(-1.15, 1.0, 0.78);
  innerGroup.add(partN, partS);

  // 10 Branched Golden Lampstands (5 N + 5 S — 1 Kgs 7:49)
  const lStemGeo = track(new THREE.CylinderGeometry(0.02, 0.035, 0.44, 8));
  const lArmsGeo = track(new THREE.TorusGeometry(0.11, 0.012, 6, 14, Math.PI));
  for (let i = 0; i < 5; i++) {
    const lx = -0.7 + i * 0.62;
    [-0.82, 0.82].forEach((lz) => {
      const m = new THREE.Group();
      m.position.set(lx, 0.06, lz);
      const st = new THREE.Mesh(lStemGeo, mats.castGoldTrim);
      st.position.y = 0.22;
      const ar = new THREE.Mesh(lArmsGeo, mats.castGoldTrim);
      ar.rotation.z = Math.PI;
      ar.position.y = 0.42;
      m.add(st, ar);
      innerGroup.add(m);
    });
  }

  const miniIncense = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.56, 0.32)), mats.castGoldTrim);
  miniIncense.position.set(-0.85, 0.3, 0);
  innerGroup.add(miniIncense);

  // Twin Towering 10-Cubit Olivewood-and-Gold Cherubim (1 Kgs 6:23–28)
  [-0.58, 0.58].forEach((cz) => {
    const ch = createSculptedCherub(1.42, mats, track, {
      wingSpan: 0.75,
      wingHeight: 0.68,
      bowed: false,
    });
    ch.position.set(-2.25, 0.06, cz);
    ch.rotation.y = Math.PI * 0.5;
    innerGroup.add(ch);
  });

  const debirArk = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, 0.38, 0.36)), mats.brushedGold);
  debirArk.position.set(-2.25, 0.25, 0);
  innerGroup.add(debirArk);

  tagInteractivePart(innerGroup, "inner_sanctum", partTargets, [-1.2, 1.2, 0], [3.0, 3.6, 2.2]);
  root.add(innerGroup);

  // Part 5: Liftable Cedar & Gold Coffered Roof Assembly
  const roofGroup = new THREE.Group();
  roofGroup.position.set(-1.3, 2.82, 0);

  const roofDeck = new THREE.Mesh(track(new THREE.BoxGeometry(6.7, 0.18, 2.95)), mats.cedarWood);
  roofDeck.castShadow = true;
  roofGroup.add(roofDeck);

  // Exposed ceiling beams & gold cornice parapet
  const beamGeo = track(new THREE.BoxGeometry(0.14, 0.12, 2.98));
  for (let bx = -2.8; bx <= 2.81; bx += 0.7) {
    const beam = new THREE.Mesh(beamGeo, mats.castGoldTrim);
    beam.position.set(bx, -0.06, 0);
    roofGroup.add(beam);
  }
  const cornice = new THREE.Mesh(track(new THREE.BoxGeometry(6.85, 0.12, 3.1)), mats.brushedGold);
  cornice.position.y = 0.14;
  roofGroup.add(cornice);

  tagExplodable(roofGroup, 0, 2.15, 0);
  explodables.push(roofGroup);
  tagInteractivePart(roofGroup, "temple_roof", partTargets, [0.4, 0.28, 0], [4.2, 2.3, 4.4]);
  root.add(roofGroup);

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
 * 5. NOAH'S ARK VESSEL (Genesis 6:14–16 · 300 × 50 × 30 Cubits, Three Decks + Tsohar)
 */
export function buildNoahsArkExhibit(mats: SanctuaryMaterialLibrary): BuiltExhibit {
  const root = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const explodables: THREE.Object3D[] = [];
  const partTargets: PartTargetRef[] = [];
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };

  addContactShadow(root, 12.2, 4.4, mats, track);

  const hullGroup = new THREE.Group();
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-4.26, -0.94);
  hullShape.lineTo(4.26, -0.94);
  hullShape.lineTo(4.52, -0.58);
  hullShape.lineTo(4.52, 0.58);
  hullShape.lineTo(4.26, 0.94);
  hullShape.lineTo(-4.26, 0.94);
  hullShape.lineTo(-4.52, 0.58);
  hullShape.lineTo(-4.52, -0.58);
  hullShape.closePath();

  const hullKeelGeo = track(
    new THREE.ExtrudeGeometry(hullShape, {
      depth: 0.34,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.05,
      bevelSegments: 2,
    })
  );
  hullKeelGeo.rotateX(-Math.PI / 2);
  const hullKeel = new THREE.Mesh(hullKeelGeo, mats.pitchedWood);
  hullKeel.position.y = 0.05;
  hullKeel.castShadow = true;
  hullKeel.receiveShadow = true;
  hullGroup.add(hullKeel);

  // Heavy lower keel beam & timber cradles
  const keelBeam = new THREE.Mesh(track(new THREE.BoxGeometry(8.9, 0.14, 0.28)), mats.acaciaWood);
  keelBeam.position.y = 0.07;
  hullGroup.add(keelBeam);

  // Outer Pitched Hull Walls (Explodable to inspect 3 interior decks cleanly)
  const sideWallGeo = track(new THREE.BoxGeometry(8.8, 1.32, 0.08));
  const portWall = new THREE.Mesh(sideWallGeo, mats.pitchedWood);
  portWall.position.set(0, 1.04, -0.94);
  portWall.castShadow = true;
  tagExplodable(portWall, 0, 0, -0.98);
  explodables.push(portWall);

  const stbdWall = new THREE.Mesh(sideWallGeo, mats.pitchedWood);
  stbdWall.position.set(0, 1.04, 0.94);
  stbdWall.castShadow = true;
  tagExplodable(stbdWall, 0, 0, 0.98);
  explodables.push(stbdWall);

  const endCapGeo = track(new THREE.BoxGeometry(0.1, 1.32, 1.82));
  const bowWall = new THREE.Mesh(endCapGeo, mats.pitchedWood);
  bowWall.position.set(4.42, 1.04, 0);
  bowWall.castShadow = true;
  tagExplodable(bowWall, 0.85, 0, 0);
  explodables.push(bowWall);

  const sternWall = new THREE.Mesh(endCapGeo, mats.pitchedWood);
  sternWall.position.set(-4.42, 1.04, 0);
  sternWall.castShadow = true;
  tagExplodable(sternWall, -0.85, 0, 0);
  explodables.push(sternWall);

  // 26 Instanced External Timber Ribs + Horizontal Rub Rails
  const ribGeo = track(new THREE.BoxGeometry(0.085, 1.42, 0.055));
  const ribInst = new THREE.InstancedMesh(ribGeo, mats.acaciaWood, 26);
  const dummy = new THREE.Object3D();
  let rIdx = 0;
  for (let i = 0; i < 13; i++) {
    const rx = -3.9 + i * 0.65;
    dummy.position.set(rx, 1.04, 1.0);
    dummy.updateMatrix();
    ribInst.setMatrixAt(rIdx++, dummy.matrix);
    dummy.position.set(rx, 1.04, -1.0);
    dummy.updateMatrix();
    ribInst.setMatrixAt(rIdx++, dummy.matrix);
  }
  ribInst.instanceMatrix.needsUpdate = true;
  ribInst.computeBoundingSphere();
  tagExplodable(ribInst, 0, -0.15, 0);
  explodables.push(ribInst);

  // Framed Side Boarding Door & Sloped Timber Ramp (Gen 6:16)
  const doorFrame = new THREE.Mesh(track(new THREE.BoxGeometry(0.84, 0.72, 0.14)), mats.cedarWood);
  doorFrame.position.set(1.5, 0.76, 0.96);
  const ramp = new THREE.Mesh(track(new THREE.BoxGeometry(0.7, 0.06, 1.02)), mats.cedarWood);
  ramp.position.set(1.5, 0.34, 1.42);
  ramp.rotation.x = 0.42;
  ramp.castShadow = true;
  hullGroup.add(portWall, stbdWall, bowWall, sternWall, ribInst, doorFrame, ramp);

  tagInteractivePart(hullGroup, "ark_hull", partTargets, [1.5, 0.72, 1.05], [3.5, 1.4, 3.6]);
  root.add(hullGroup);

  // Part 2: Three Internal Timber Decks + Cedar Stanchions + Inter-Deck Ramps (Gen 6:16)
  const decksRoot = new THREE.Group();
  const deckGeo = track(new THREE.BoxGeometry(8.4, 0.07, 1.72));
  const stanchionGeo = track(new THREE.BoxGeometry(0.06, 0.46, 0.06));
  const innerRampGeo = track(new THREE.BoxGeometry(0.85, 0.04, 0.32));

  const deckHeights = [0.42, 0.92, 1.42];
  const deckExplodeY = [0.0, 0.65, 1.32];

  deckHeights.forEach((dy, idx) => {
    const deckGroup = new THREE.Group();
    deckGroup.position.y = dy;
    const deck = new THREE.Mesh(deckGeo, mats.cedarWood);
    deck.receiveShadow = true;
    deck.castShadow = true;
    deckGroup.add(deck);

    if (idx < 2) {
      for (let sx = -3.6; sx <= 3.61; sx += 1.8) {
        [-0.55, 0.55].forEach((sz) => {
          const post = new THREE.Mesh(stanchionGeo, mats.acaciaWood);
          post.position.set(sx, 0.25, sz);
          deckGroup.add(post);
        });
      }
      const dRamp = new THREE.Mesh(innerRampGeo, mats.oliveWood);
      dRamp.position.set(idx === 0 ? -1.4 : 1.4, 0.24, 0);
      dRamp.rotation.z = idx === 0 ? 0.52 : -0.52;
      deckGroup.add(dRamp);
    }

    tagExplodable(deckGroup, 0, deckExplodeY[idx], 0);
    explodables.push(deckGroup);
    decksRoot.add(deckGroup);
  });
  tagInteractivePart(decksRoot, "three_decks", partTargets, [-2.2, 0.98, 0.65], [-1.2, 2.2, 4.1]);
  root.add(decksRoot);

  // Part 3: Qinnim Compartments, Corral Railings & Provision Storage Jars (Gen 6:14, 21)
  const roomsGroup = new THREE.Group();
  roomsGroup.position.y = 0.96;

  const stallWallGeo = track(new THREE.BoxGeometry(0.05, 0.36, 0.56));
  const railGeo = track(new THREE.BoxGeometry(1.06, 0.04, 0.04));
  const crateGeo = track(new THREE.BoxGeometry(0.32, 0.22, 0.28));
  const amphoraPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.05, 0.0),
    new THREE.Vector2(0.085, 0.1),
    new THREE.Vector2(0.04, 0.19),
    new THREE.Vector2(0.055, 0.22),
  ];
  const amphoraGeo = track(new THREE.LatheGeometry(amphoraPts, 14));

  for (let i = -3; i <= 3; i++) {
    const sx = i * 1.08;
    const stallL = new THREE.Mesh(stallWallGeo, mats.oliveWood);
    stallL.position.set(sx, 0.18, -0.52);
    const stallR = new THREE.Mesh(stallWallGeo, mats.oliveWood);
    stallR.position.set(sx, 0.18, 0.52);
    roomsGroup.add(stallL, stallR);

    if (i < 3) {
      [-0.24, 0.24].forEach((rz) => {
        const rail = new THREE.Mesh(railGeo, mats.acaciaWood);
        rail.position.set(sx + 0.54, 0.24, rz);
        roomsGroup.add(rail);
      });
    }
    if (i % 2 === 0) {
      const crate = new THREE.Mesh(crateGeo, mats.acaciaWood);
      crate.position.set(sx + 0.38, 0.12, 0);
      const jar = new THREE.Mesh(amphoraGeo, mats.bakedBrick);
      jar.position.set(sx + 0.62, 0.02, 0.06);
      roomsGroup.add(crate, jar);
    }
  }
  tagExplodable(roomsGroup, 0, 0.65, 0);
  explodables.push(roomsGroup);
  tagInteractivePart(roomsGroup, "interior_rooms", partTargets, [0, 0.32, 0], [2.4, 2.3, 3.2]);
  root.add(roomsGroup);

  // Part 4: 1-Cubit Tsohar Skylight Band + Pitched Timber Gable Roof (Gen 6:16)
  const tsoharGroup = new THREE.Group();
  tsoharGroup.position.y = 1.72;

  const skyBand = new THREE.Mesh(track(new THREE.BoxGeometry(8.46, 0.18, 1.74)), mats.carvedRockDark);
  tsoharGroup.add(skyBand);

  const mullionGeo = track(new THREE.BoxGeometry(0.06, 0.22, 1.84));
  for (let mx = -3.8; mx <= 3.81; mx += 0.76) {
    const mullion = new THREE.Mesh(mullionGeo, mats.cedarWood);
    mullion.position.x = mx;
    tsoharGroup.add(mullion);
  }

  // Warm horizontal cedar louver rails across the 1-cubit ventilation opening
  const louverGeo = track(new THREE.BoxGeometry(8.56, 0.025, 1.82));
  const louverBar = new THREE.Mesh(louverGeo, mats.oliveWood);
  louverBar.position.y = 0.02;
  tsoharGroup.add(louverBar);

  const gableGeo = track(new THREE.BoxGeometry(9.05, 0.08, 1.18));
  const gableN = new THREE.Mesh(gableGeo, mats.pitchedWood);
  gableN.position.set(0, 0.23, -0.5);
  gableN.rotation.x = 0.25;
  gableN.castShadow = true;

  const gableS = new THREE.Mesh(gableGeo, mats.pitchedWood);
  gableS.position.set(0, 0.23, 0.5);
  gableS.rotation.x = -0.25;
  gableS.castShadow = true;

  const ridgeBeam = new THREE.Mesh(track(new THREE.BoxGeometry(9.1, 0.1, 0.16)), mats.cedarWood);
  ridgeBeam.position.y = 0.36;

  tsoharGroup.add(gableN, gableS, ridgeBeam);
  tagExplodable(tsoharGroup, 0, 1.95, 0);
  explodables.push(tsoharGroup);
  tagInteractivePart(tsoharGroup, "tsohar_roof", partTargets, [0, 0.38, 0], [3.2, 2.0, 4.2]);
  root.add(tsoharGroup);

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
