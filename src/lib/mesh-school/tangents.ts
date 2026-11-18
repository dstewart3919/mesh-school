// @ts-nocheck — three 0.187 ships without TypeScript declarations.
import type { BufferGeometry } from "three";
import { BufferAttribute, Vector2, Vector3 } from "three";

const vA = new Vector3();
const vB = new Vector3();
const vC = new Vector3();
const uvA = new Vector2();
const uvB = new Vector2();
const uvC = new Vector2();
const e1 = new Vector3();
const e2 = new Vector3();
const t = new Vector3();

function flatTangents(geometry: BufferGeometry) {
  const pos = geometry.attributes.position;
  const uv = geometry.attributes.uv;
  if (!pos || !uv) return;
  const count = pos.count;
  const tangents = new Float32Array(count * 4);
  for (let i = 0; i < count; i += 3) {
    vA.fromBufferAttribute(pos, i);
    vB.fromBufferAttribute(pos, i + 1);
    vC.fromBufferAttribute(pos, i + 2);
    uvA.fromBufferAttribute(uv, i);
    uvB.fromBufferAttribute(uv, i + 1);
    uvC.fromBufferAttribute(uv, i + 2);
    e1.subVectors(vB, vA);
    e2.subVectors(vC, vA);
    const du1 = uvB.x - uvA.x;
    const dv1 = uvB.y - uvA.y;
    const du2 = uvC.x - uvA.x;
    const dv2 = uvC.y - uvA.y;
    const denom = du1 * dv2 - du2 * dv1;
    if (Math.abs(denom) < 1e-8) t.set(1, 0, 0);
    else {
      const r = 1 / denom;
      t.set((dv2 * e1.x - dv1 * e2.x) * r, (dv2 * e1.y - dv1 * e2.y) * r, (dv2 * e1.z - dv1 * e2.z) * r);
      if (t.lengthSq() > 1e-8) t.normalize();
      else t.set(1, 0, 0);
    }
    for (let k = 0; k < 3; k++) {
      const o = (i + k) * 4;
      tangents[o] = t.x;
      tangents[o + 1] = t.y;
      tangents[o + 2] = t.z;
      tangents[o + 3] = 1;
    }
  }
  geometry.setAttribute("tangent", new BufferAttribute(tangents, 4));
}

export function ensureTangents(geometry: BufferGeometry) {
  if (geometry.index && geometry.attributes.normal && geometry.attributes.uv) {
    geometry.computeTangents();
  }
  if (!geometry.attributes.tangent) flatTangents(geometry);
  return geometry;
}
