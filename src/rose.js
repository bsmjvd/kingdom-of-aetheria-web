import * as THREE from 'three'
import { GB } from 'roamwright/geometry/builder.js'
import { C, TRS, stick } from 'roamwright/geometry/primitives.js'
import { gate } from './coast.js'

// The mark above the shore, repeated in a leaded glass rose opposite the inner doors.
export function addRose(scene, stone, detail, U) {
  const glass = new GB(),
    cx = gate.x,
    cy = 14.76,
    cz = -7.17
  const dark = C(0x372f37),
    gold = C(0xe9ac43),
    ivory = C(0xffe8ad),
    stoneTrim = C(0xe0cdaf)
  const circle = new THREE.CircleGeometry(1, 64)
  const rim = new THREE.TorusGeometry(1, 0.025, 6, 64)
  const p = (a, r, d = 0) => [cx + r * Math.cos(a), cy + r * Math.sin(a), cz + d]
  const line = (a, b, w = 0.028, col = gold) => stick(detail, a, b, w, col)
  const pane = (a, b, c, col) => {
    for (const v of [a, b, c]) glass.raw(...v, 0, 0, 1, ...col)
  }
  const ring = (r, d, col, width = 1) => detail.add(rim, col, TRS(cx, cy, cz + d, r, r, width))
  for (const side of [-1, 1]) {
    const x = cx + side * 3.64
    stone.box(x, 4, cz - 0.43, 0.51, 18, 1.21, stoneTrim)
    stone.box(x, 10.64, cz - 0.31, 0.8, 0.31, 1.31, ivory)
    stone.box(x, 18.6, cz - 0.31, 0.88, 0.36, 1.32, stoneTrim)
    stone.add(U.pyr, ivory, TRS(x, 18.96, cz - 0.31, 0.79, 1.95, 1.05))
  }
  stone.box(cx, 3, cz - 0.62, 7.32, 17, 1.18, C(0x776f6b))
  stone.box(cx, 10.62, cz, 7.44, 0.33, 0.5, stoneTrim)
  stone.add(circle, dark, TRS(cx, cy, cz, 3.45, 3.45, 1))
  ring(3.45, 0.03, stoneTrim, 5)
  ring(3.24, 0.09, gold, 2)
  ring(3.03, 0.08, ivory, 2)
  ring(1.76, 0.14, gold, 2)
  ring(1.12, 0.14, ivory, 2)
  ring(0.33, 0.19, gold)
  for (let k = 0; k < 32; k++) {
    const a = (k * Math.PI) / 16,
      b = a + Math.PI / 16
    pane(p(a, 3.15, 0.05), p(b, 3.15, 0.05), p(a, 1.78, 0.05), C(k % 2 ? 0x1d577d : 0x0d3f68))
    pane(p(b, 3.15, 0.05), p(a, 1.78, 0.05), p(b, 1.78, 0.05), C(k % 2 ? 0x21768a : 0x226484))
    pane(p(a, 1.72, 0.055), p(b, 1.72, 0.055), p(a, 0, 0.055), C(k % 2 ? 0x2f99a3 : 0x1a647e))
    line(p(a, 1.76, 0.11), p(a, 3.18, 0.11), 0.047, dark)
    if (k % 2) continue
    const mid = p(a, 2.44, 0.106)
    const rays = [p(a, 3, 0.13), p(a + 0.13, 2.35, 0.13), p(a, 1.8, 0.13), p(a - 0.13, 2.35, 0.13)]
    for (let i = 0; i < 4; i++) {
      line(rays[i], rays[(i + 1) % 4], 0.042)
      pane(mid, rays[i], rays[(i + 1) % 4], C(i % 2 ? 0x54c0c1 : 0x2888a1))
    }
    const star = p(a, k % 8 === 0 ? 2.81 : k % 4 === 0 ? 2.04 : 1.31, 0.17)
    for (const side of [-1, 1]) {
      const foot = p(a + (side * Math.PI) / 16, 0.52, 0.17)
      pane(p(a, 0, 0.17), foot, star, side > 0 ? C(0xf8be56) : ivory)
      line(foot, star, 0.053, bronze)
    }
    detail.add(U.sph, ivory, TRS(...p(a, 3.46, 0.17), 0.145, 0.145, 0.12))
  }
  glass.add(circle, C(0xfff2bd), TRS(cx, cy, cz + 0.2, 0.33, 0.33, 1))
  glass.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), scene, false).name =
    'Rose glass'
}
const bronze = C(0xb87936)
