// Merges coloured primitives into one BufferGeometry per prop.
// Options: g gloss, e emissive, rx/ry/rz rotation, r corner radius, s [sx,sy,sz].
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const tmp = new THREE.Color(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3();

export class Geo {
  constructor() { this.parts = []; }

  add(geo, x, y, z, color, o = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    S.set(...(o.s || [1, 1, 1]));
    g.applyMatrix4(M.compose(P.set(x, y, z), Q.setFromEuler(E.set(o.rx || 0, o.ry || 0, o.rz || 0)), S));
    tmp.set(color);
    this.parts.push({ g, c: [tmp.r, tmp.g, tmp.b], s: [o.g || 0, o.e || 0] });
    return this;
  }
  box(w, h, d, x, y, z, c, o = {}) {
    return this.add(o.r ? new RoundedBoxGeometry(w, h, d, o.seg || 2, Math.min(o.r, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d), x, y, z, c, o);
  }
  cyl(rt, rb, h, x, y, z, c, o = {}) { return this.add(new THREE.CylinderGeometry(rt, rb, h, o.seg || 12, 1, !!o.open), x, y, z, c, o); }
  sph(r, x, y, z, c, o = {}) { return this.add(new THREE.SphereGeometry(r, o.seg || 12, o.seg2 || 8, 0, Math.PI * 2, 0, o.cut || Math.PI), x, y, z, c, o); }
  cap(r, h, x, y, z, c, o = {}) { return this.add(new THREE.CapsuleGeometry(r, h, 3, o.seg || 10), x, y, z, c, o); }
  tor(R, r, x, y, z, c, o = {}) { return this.add(new THREE.TorusGeometry(R, r, o.seg || 8, o.seg2 || 24, o.arc || Math.PI * 2), x, y, z, c, o); }
  plane(w, h, x, y, z, c, o = {}) { return this.add(new THREE.PlaneGeometry(w, h), x, y, z, c, o); }

  build() {
    let n = 0;
    for (const p of this.parts) n += p.g.attributes.position.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = new Float32Array(n * 3), sf = new Float32Array(n * 2);
    let i = 0;
    for (const { g, c, s } of this.parts) {
      const k = g.attributes.position.count;
      pos.set(g.attributes.position.array, i * 3); nor.set(g.attributes.normal.array, i * 3); uv.set(g.attributes.uv.array, i * 2);
      for (let j = i; j < i + k; j++) { col.set(c, j * 3); sf.set(s, j * 2); }
      i += k; g.dispose();
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    out.setAttribute('color', new THREE.BufferAttribute(col, 3));
    out.setAttribute('surf', new THREE.BufferAttribute(sf, 2));
    this.parts = [];
    return out;
  }
}

export function mesh(geometry, mat) {
  const m = new THREE.Mesh(geometry, mat);
  m.frustumCulled = false; // the shader bends the world; visibility is managed by distance
  return m;
}
