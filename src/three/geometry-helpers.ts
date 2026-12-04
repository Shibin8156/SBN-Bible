import * as THREE from "three";

/**
 * Pure geometry and framing helpers for Biblical 3D Exhibits.
 * Tested independently with node:test.
 */

export type ExhibitScaleClass = "artifact" | "furnishing" | "monument";

const EXHIBIT_SHADOW_EXTENTS: Record<string, number> = {
  ark: 3.8,
  menorah: 3.8,
  breastplate: 3.4,
  nehushtan: 3.8,
  showbread_incense: 5.2,
  garden_tomb: 6.4,
  babel: 7.4,
  noahs_ark: 7.8,
  tabernacle: 8.6,
  solomon_temple: 9.0,
};

/**
 * Returns calibrated directional shadow frustum half-extent so small artifacts
 * get crisp high-density shadows while wide monuments never clip.
 */
export function getExhibitShadowHalfExtent(exhibitId: string): number {
  return EXHIBIT_SHADOW_EXTENTS[exhibitId] ?? 7.0;
}

/**
 * Builds a smooth twist-free BufferGeometry along a 3D curve with a variable
 * cross-section radius function r(t), optional squash factor on normal axis,
 * and proper UV coordinates + end caps.
 */
export function createTaperedTubeGeometry(
  curve: THREE.Curve<THREE.Vector3>,
  tubularSegments: number,
  radialSegments: number,
  radiusFn: (t: number) => number,
  options?: {
    capStart?: boolean;
    capEnd?: boolean;
    verticalSquash?: number;
  }
): THREE.BufferGeometry {
  const segsT = Math.max(4, Math.floor(tubularSegments));
  const segsR = Math.max(5, Math.floor(radialSegments));
  const capStart = options?.capStart ?? true;
  const capEnd = options?.capEnd ?? true;
  const squash = options?.verticalSquash ?? 1.0;

  const frames = curve.computeFrenetFrames(segsT, false);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const P = new THREE.Vector3();
  const N = new THREE.Vector3();
  const B = new THREE.Vector3();
  const vertex = new THREE.Vector3();

  for (let i = 0; i <= segsT; i++) {
    const t = i / segsT;
    curve.getPointAt(t, P);
    N.copy(frames.normals[i]);
    B.copy(frames.binormals[i]);
    const r = Math.max(0.0008, radiusFn(t));

    for (let j = 0; j <= segsR; j++) {
      const v = j / segsR;
      const theta = v * Math.PI * 2;
      const sin = Math.sin(theta);
      const cos = -Math.cos(theta);

      vertex.x = P.x + r * (cos * N.x + sin * squash * B.x);
      vertex.y = P.y + r * (cos * N.y + sin * squash * B.y);
      vertex.z = P.z + r * (cos * N.z + sin * squash * B.z);

      positions.push(vertex.x, vertex.y, vertex.z);
      uvs.push(t * 4, v);
    }
  }

  const stride = segsR + 1;
  for (let i = 0; i < segsT; i++) {
    for (let j = 0; j < segsR; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);

      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  if (capStart) {
    const startCenter = curve.getPointAt(0);
    const centerIdx = positions.length / 3;
    positions.push(startCenter.x, startCenter.y, startCenter.z);
    uvs.push(0, 0.5);
    for (let j = 0; j < segsR; j++) {
      indices.push(centerIdx, j + 1, j);
    }
  }

  if (capEnd) {
    const endCenter = curve.getPointAt(1);
    const centerIdx = positions.length / 3;
    positions.push(endCenter.x, endCenter.y, endCenter.z);
    uvs.push(1, 0.5);
    const lastRing = segsT * stride;
    for (let j = 0; j < segsR; j++) {
      indices.push(centerIdx, lastRing + j, lastRing + j + 1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds an arched-top stone stele geometry centered at origin on X/Z,
 * standing from y=0 to y=height, with normalized 0..1 UVs for engraved decal mapping.
 */
export function createArchedTabletGeometry(
  width: number,
  height: number,
  depth: number
): THREE.ExtrudeGeometry {
  const hw = width * 0.5;
  const archR = hw;
  const straightH = Math.max(0.05, height - archR);

  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(hw, straightH);
  shape.absarc(0, straightH, archR, 0, Math.PI, false);
  shape.lineTo(-hw, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: Math.min(0.014, depth * 0.28),
    bevelSize: Math.min(0.014, width * 0.04),
    bevelSegments: 3,
    curveSegments: 20,
  });

  geo.translate(0, 0, -depth * 0.5);

  // Normalize UVs onto front/back faces cleanly (0..1 across width & height)
  const posAttr = geo.attributes.position;
  const uvAttr = geo.attributes.uv;
  if (posAttr && uvAttr) {
    for (let i = 0; i < posAttr.count; i++) {
      const px = posAttr.getX(i);
      const py = posAttr.getY(i);
      const u = THREE.MathUtils.clamp((px + hw) / width, 0, 1);
      const v = THREE.MathUtils.clamp(py / height, 0, 1);
      uvAttr.setXY(i, u, v);
    }
    uvAttr.needsUpdate = true;
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds an octagonal emerald/step-cut beveled gemstone geometry for the
 * High Priest's Hoshen breastplate (Exodus 28:17-20).
 */
export function createFacetedGemGeometry(
  width: number,
  height: number,
  depth: number
): THREE.ExtrudeGeometry {
  const hw = width * 0.5;
  const hh = height * 0.5;
  const chamfer = Math.min(hw, hh) * 0.28;

  const shape = new THREE.Shape();
  shape.moveTo(-hw + chamfer, -hh);
  shape.lineTo(hw - chamfer, -hh);
  shape.lineTo(hw, -hh + chamfer);
  shape.lineTo(hw, hh - chamfer);
  shape.lineTo(hw - chamfer, hh);
  shape.lineTo(-hw + chamfer, hh);
  shape.lineTo(-hw, hh - chamfer);
  shape.lineTo(-hw, -hh + chamfer);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: depth * 0.45,
    bevelEnabled: true,
    bevelThickness: depth * 0.55,
    bevelSize: Math.min(hw, hh) * 0.24,
    bevelSegments: 2,
  });

  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates radial 3D points for a sculpted Cherub wing profile (layered feather silhouette).
 */
export function createFeatheredWingGeometry(
  span: number,
  height: number,
  thickness: number
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(span * 0.12, height * 0.58, span * 0.44, height * 0.98, span, height * 0.92);
  // Smooth scalloped primary & secondary feather arches
  shape.bezierCurveTo(span * 0.96, height * 0.78, span * 0.88, height * 0.68, span * 0.78, height * 0.62);
  shape.bezierCurveTo(span * 0.84, height * 0.52, span * 0.72, height * 0.44, span * 0.6, height * 0.4);
  shape.bezierCurveTo(span * 0.46, height * 0.3, span * 0.28, height * 0.14, span * 0.18, 0.02);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: thickness * 0.35,
    bevelSize: thickness * 0.35,
    bevelSegments: 2,
  });
  geo.computeVertexNormals();
  return geo;
}
