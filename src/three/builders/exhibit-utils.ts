import * as THREE from "three";
import type { SanctuaryMaterialLibrary } from "../materials";
import type { PartTargetRef } from "../exhibits";
import { createFeatheredWingGeometry, createTaperedTubeGeometry } from "../geometry-helpers";

export type GeoTracker = <T extends THREE.BufferGeometry>(g: T) => T;

export function tagExplodable(obj: THREE.Object3D, offsetX: number, offsetY: number, offsetZ: number) {
  obj.userData.basePos = obj.position.clone();
  obj.userData.explodeOffset = new THREE.Vector3(offsetX, offsetY, offsetZ);
}

export function tagInteractivePart(
  obj: THREE.Object3D,
  partId: string,
  partTargets: PartTargetRef[],
  anchorLocal: [number, number, number],
  focusOffset: [number, number, number]
) {
  obj.traverse((child) => {
    child.userData.partId = partId;
  });
  partTargets.push({
    partId,
    object: obj,
    anchorLocal: new THREE.Vector3(...anchorLocal),
    focusOffset: new THREE.Vector3(...focusOffset),
  });
}

export function addContactShadow(
  root: THREE.Group,
  width: number,
  depth: number,
  mats: SanctuaryMaterialLibrary,
  track: GeoTracker,
  y = 0.012
) {
  const shadowGeo = track(new THREE.PlaneGeometry(width, depth));
  const shadowMesh = new THREE.Mesh(shadowGeo, mats.contactShadow);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = y;
  root.add(shadowMesh);
  return shadowMesh;
}

/**
 * Adds a two-layer teardrop oil/altar flame (bright inner core + amber outer aura).
 */
export function addLayeredFlame(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  scale: number,
  phase: number,
  mats: SanctuaryMaterialLibrary,
  animatedFlames: THREE.Object3D[],
  track: GeoTracker
) {
  const flameGroup = new THREE.Group();
  flameGroup.position.set(x, y, z);
  flameGroup.userData.phase = phase;
  flameGroup.userData.baseY = y;

  const corePts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.022 * scale, 0.025 * scale),
    new THREE.Vector2(0.025 * scale, 0.055 * scale),
    new THREE.Vector2(0.012 * scale, 0.095 * scale),
    new THREE.Vector2(0.0, 0.125 * scale),
  ];
  const coreGeo = track(new THREE.LatheGeometry(corePts, 12));
  const core = new THREE.Mesh(coreGeo, mats.flameCore);
  flameGroup.add(core);

  const outerPts = [
    new THREE.Vector2(0.0, -0.005 * scale),
    new THREE.Vector2(0.036 * scale, 0.03 * scale),
    new THREE.Vector2(0.04 * scale, 0.075 * scale),
    new THREE.Vector2(0.018 * scale, 0.13 * scale),
    new THREE.Vector2(0.0, 0.165 * scale),
  ];
  const outerGeo = track(new THREE.LatheGeometry(outerPts, 12));
  const outer = new THREE.Mesh(outerGeo, mats.flameOuter);
  flameGroup.add(outer);

  animatedFlames.push(flameGroup);
  parent.add(flameGroup);
  return flameGroup;
}

/**
 * Sculpted Golden Cherub (Exodus 25:18-20 / 1 Kings 6:23-28):
 * Robed kneeling/standing form with bowed head and twin layered feathered wings.
 */
export function createSculptedCherub(
  scale: number,
  mats: SanctuaryMaterialLibrary,
  track: GeoTracker,
  options?: { wingSpan?: number; wingHeight?: number; bowed?: boolean }
): THREE.Group {
  const cherub = new THREE.Group();
  const wingSpan = (options?.wingSpan ?? 0.78) * scale;
  const wingHeight = (options?.wingHeight ?? 0.66) * scale;
  const bowed = options?.bowed ?? true;

  // Pedestal skirt + sculpted torso
  const torsoPts = [
    new THREE.Vector2(0.15 * scale, 0.0),
    new THREE.Vector2(0.14 * scale, 0.08 * scale),
    new THREE.Vector2(0.11 * scale, 0.22 * scale),
    new THREE.Vector2(0.095 * scale, 0.36 * scale),
    new THREE.Vector2(0.115 * scale, 0.46 * scale),
    new THREE.Vector2(0.055 * scale, 0.54 * scale),
    new THREE.Vector2(0.0, 0.55 * scale),
  ];
  const torsoGeo = track(new THREE.LatheGeometry(torsoPts, 22));
  const torso = new THREE.Mesh(torsoGeo, mats.castGoldTrim);
  torso.castShadow = true;
  cherub.add(torso);

  // Bowed head + hair/headband crest facing inward & downward toward Mercy Seat
  const headGroup = new THREE.Group();
  headGroup.position.set(0.03 * scale, 0.59 * scale, 0);
  if (bowed) headGroup.rotation.z = -0.34;

  const headGeo = track(new THREE.SphereGeometry(0.072 * scale, 18, 14));
  const head = new THREE.Mesh(headGeo, mats.castGoldTrim);
  head.scale.set(1.05, 1.12, 0.92);
  head.castShadow = true;
  headGroup.add(head);

  const filletGeo = track(new THREE.TorusGeometry(0.068 * scale, 0.011 * scale, 8, 18));
  filletGeo.rotateX(Math.PI / 2);
  const fillet = new THREE.Mesh(filletGeo, mats.brushedGold);
  fillet.position.y = 0.028 * scale;
  headGroup.add(fillet);
  cherub.add(headGroup);

  // Primary outer feathered wings + inner secondary wing tier
  const primaryWingGeo = track(createFeatheredWingGeometry(wingSpan, wingHeight, 0.024 * scale));
  const secondaryWingGeo = track(
    createFeatheredWingGeometry(wingSpan * 0.68, wingHeight * 0.62, 0.018 * scale)
  );

  [-1, 1].forEach((side) => {
    const wPrimary = new THREE.Mesh(primaryWingGeo, mats.brushedGold);
    wPrimary.position.set(0.02 * scale, 0.34 * scale, side * 0.1 * scale);
    wPrimary.rotation.y = side > 0 ? -0.26 : 0.26;
    wPrimary.rotation.z = -0.06;
    wPrimary.castShadow = true;
    cherub.add(wPrimary);

    const wSecondary = new THREE.Mesh(secondaryWingGeo, mats.castGoldTrim);
    wSecondary.position.set(0.04 * scale, 0.28 * scale, side * 0.125 * scale);
    wSecondary.rotation.y = side > 0 ? -0.34 : 0.34;
    wSecondary.rotation.z = -0.18;
    cherub.add(wSecondary);
  });

  return cherub;
}

/**
 * Almond-blossom ornamental node (Exodus 25:34: bowl/cup, knop/bulb, and flower petals).
 */
export function createAlmondBlossomNode(
  scale: number,
  mats: SanctuaryMaterialLibrary,
  track: GeoTracker
): THREE.Group {
  const g = new THREE.Group();
  const nodePts = [
    new THREE.Vector2(0.032 * scale, -0.055 * scale),
    new THREE.Vector2(0.062 * scale, -0.018 * scale),
    new THREE.Vector2(0.044 * scale, 0.012 * scale),
    new THREE.Vector2(0.078 * scale, 0.042 * scale), // flared flower calyx
    new THREE.Vector2(0.056 * scale, 0.052 * scale),
    new THREE.Vector2(0.032 * scale, 0.025 * scale),
  ];
  const geo = track(new THREE.LatheGeometry(nodePts, 18));
  const mesh = new THREE.Mesh(geo, mats.castGoldTrim);
  mesh.castShadow = true;
  g.add(mesh);
  return g;
}

/**
 * Curved upturned corner altar horn (Exodus 27:2, 30:2) using tapered Frenet tube.
 */
export function createCurvedHornGeometry(
  height: number,
  baseRadius: number,
  track: GeoTracker
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(height * 0.12, height * 0.48, height * 0.12),
    new THREE.Vector3(height * 0.32, height * 0.88, height * 0.32),
    new THREE.Vector3(height * 0.18, height, height * 0.18),
  ]);
  return track(
    createTaperedTubeGeometry(curve, 14, 10, (t) => baseRadius * Math.pow(1 - t * 0.82, 0.85))
  );
}
