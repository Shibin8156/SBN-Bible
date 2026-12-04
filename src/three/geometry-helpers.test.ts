import { describe, it } from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import {
  createArchedTabletGeometry,
  createFacetedGemGeometry,
  createFeatheredWingGeometry,
  createTaperedTubeGeometry,
  getExhibitShadowHalfExtent,
} from "./geometry-helpers.ts";

describe("3D geometry helpers", () => {
  it("createTaperedTubeGeometry produces valid indexed geometry with normals and UVs", () => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.2, 0.8, 0.1),
      new THREE.Vector3(0, 1.6, 0),
    ]);
    const geo = createTaperedTubeGeometry(curve, 16, 8, (t) => 0.08 * (1 - t * 0.6));

    const pos = geo.getAttribute("position");
    const norm = geo.getAttribute("normal");
    const uv = geo.getAttribute("uv");
    assert.ok(pos && pos.count > 100);
    assert.ok(norm && norm.count === pos.count);
    assert.ok(uv && uv.count === pos.count);
    assert.ok(geo.getIndex() && geo.getIndex()!.count > 0);
    geo.dispose();
  });

  it("createArchedTabletGeometry normalizes UVs within [0, 1]", () => {
    const geo = createArchedTabletGeometry(0.4, 0.56, 0.06);
    const uv = geo.getAttribute("uv");
    assert.ok(uv && uv.count > 20);
    for (let i = 0; i < uv.count; i++) {
      assert.ok(uv.getX(i) >= 0 && uv.getX(i) <= 1);
      assert.ok(uv.getY(i) >= 0 && uv.getY(i) <= 1);
    }
    geo.dispose();
  });

  it("createFacetedGemGeometry and createFeatheredWingGeometry produce valid bounding boxes", () => {
    const gem = createFacetedGemGeometry(0.14, 0.12, 0.04);
    gem.computeBoundingBox();
    assert.ok(gem.boundingBox && !gem.boundingBox.isEmpty());
    gem.dispose();

    const wing = createFeatheredWingGeometry(0.8, 0.7, 0.03);
    wing.computeBoundingBox();
    assert.ok(wing.boundingBox && !wing.boundingBox.isEmpty());
    wing.dispose();
  });

  it("getExhibitShadowHalfExtent calibrates tight shadow bounds for artifacts vs monuments", () => {
    const arkExtent = getExhibitShadowHalfExtent("ark");
    const templeExtent = getExhibitShadowHalfExtent("solomon_temple");
    assert.ok(arkExtent > 0 && arkExtent < 5);
    assert.ok(templeExtent > arkExtent);
  });
});
