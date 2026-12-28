import * as THREE from 'three'
import { GB } from 'roamwright/geometry/builder.js'
import { C, TRS, stick } from 'roamwright/geometry/primitives.js'
import { buildKeepTowers } from 'roamwright/geometry/fort-keep.js'
import { TAU } from 'roamwright/math/scalar.js'
import { addRose } from './rose.js'

const chalk = C(0xe6d8bc),
  limestone = C(0xc0b8ad),
  granite = C(0x8d8690)
const shadow = C(0x49444b),
  gold = C(0xe8b663),
  glass = C(0x262c3e)
const slate = C(0x7390a6),
  pearl = C(0xc4d3d5)

// Normalised Gothic lancet, its origin at the midpoint of the sill.
const arch = new THREE.Shape()
arch.moveTo(-0.5, 0)
arch.lineTo(-0.5, 0.76)
arch.quadraticCurveTo(-0.49, 0.915, 0, 1)
arch.quadraticCurveTo(0.49, 0.915, 0.5, 0.76)
arch.lineTo(0.5, 0)
arch.closePath()
const lancet = new THREE.ShapeGeometry(arch, 4)

export function buildCastle(scene, U, materials) {
  const wall = new GB(),
    dress = new GB()
  const masonry = (k = 1) => limestone.map((c) => c * k)
  function windowAt(x, y, z, yaw, w, h) {
    const dx = Math.sin(yaw),
      dz = Math.cos(yaw)
    dress.add(lancet, granite, TRS(x, y, z, w * 1.24, h * 1.04, 1, yaw))
    dress.add(lancet, glass, TRS(x + dx * 0.045, y, z + dz * 0.045, w, h, 1, yaw))
    dress.box(x + dx * 0.09, y, z + dz * 0.09, 0.075, h * 0.96, 0.09, granite, yaw)
    dress.box(x, y - 0.1, z, w * 1.35, 0.15, 0.28, chalk, yaw)
  }
  function needle(x, y, z, h, r) {
    dress.add(U.cyl6, chalk, TRS(x, y, z, r * 0.85, h * 0.31, r * 0.85))
    dress.add(U.cone6, pearl, TRS(x, y + h * 0.3, z, r * 1.28, h * 0.7, r * 1.28))
    dress.add(U.sph, gold, TRS(x, y + h, z, 0.13, 0.21, 0.13))
  }
  function roof(x, y, z, r, h, square = false) {
    const rim = r * 2
    const shape = square ? U.pyr : U.cone16
    dress.add(shape, slate, TRS(x, y, z, rim, h, rim))
    dress.add(shape, pearl, TRS(x, y + 0.12 * h, z, rim * 0.81, h * 0.9, rim * 0.81))
    const n = square ? 4 : 8
    for (let j = 0; j < n; j++) {
      const a = (TAU * j) / n + (square ? 0.785 : 0),
        rr = r * (square ? 1.42 : 1)
      stick(dress, [x + rr * Math.sin(a), y, z + rr * Math.cos(a)], [x, y + h, z], 0.085, chalk)
    }
    needle(x, y + h - 0.1, z, 1.35, 0.22)
  }

  // Roamwright's flared stone drums and corbel rings. The skyline is authored in metres.
  const rounds = [
    // x, z, radius, foot, parapet, spire height
    [14, -12, 4.6, 23, 63, 0],
    [-10, -2, 2.91, 22, 36, 5.1],
    [-4, -6, 2.48, 22, 32, 4.4],
    [-1, -2, 2.05, 23, 38, 0],
    [5, -19, 2.26, 23, 47, 5.5],
    [8, -23, 2.1, 24, 51, 6.3],
    [7, -11, 1.66, 22, 51, 6.25],
    [0.32, -12, 1.32, 23, 48.5, 5.7],
    [19.7, -8.8, 1.48, 0, 44.5, 6.8],
    [20, -16, 2.36, 0, 47, 5.6],
    [25, -12, 2.62, 0, 38, 4.6],
    [22, -8.3, 2.87, 0, 34, 4.4],
    [34, -11.8, 3.58, 0, 36, 5.7],
    [39, -21, 1.43, 0, 29, 3.1],
    [-17, -6, 1.2, 18, 30, 3.6],
    [8, -1, 3.69, 22, 40, 5.9],
    [18, -3, 2.56, 22, 36, 0],
  ]
  buildKeepTowers(
    { stone: wall, iron: dress, masonry },
    rounds.map(([x, z, radius, y0, y1]) => ({ x, z, radius, y0, y1 })),
    { shapes: U },
  )
  for (const [x, z, r, foot, top, spire] of rounds) {
    const count = r > 4 ? 14 : r > 2.5 ? 10 : 8
    for (const [y, extra, h, col] of [
      [top - 2, 0.29, 0.24, granite],
      [top - 0.23, 0.57, 0.34, chalk],
      [top + 0.88, 0.86, 0.23, chalk],
      [foot + 3, 0.61, 0.46, limestone],
    ]) {
      wall.add(U.cyl16, col, TRS(x, y, z, r * 2 + extra, h, r * 2 + extra))
    }
    for (let k = 0; k < count; k++) {
      const a = (TAU * k) / count,
        u = a + Math.PI / count
      const px = Math.sin(a),
        pz = Math.cos(a)
      const w = ((TAU * r) / count) * 0.46
      wall.box(x + px * r, foot, z + pz * r, 0.34, top - foot - 1, 0.76, chalk, a)
      needle(x + px * (r + 0.42), top + 1.03, z + pz * (r + 0.42), r > 4 ? 2.2 : 1.65, 0.38)
      const rows = top - foot > 15 ? 2 : 1
      for (let j = 0; j < rows; j++) {
        const end = top - 2.77 - j * (r > 4 ? 10 : 6.8)
        const h = Math.min(r > 4 ? 8 : 5, end - foot - 1.2)
        if (h > 1.2)
          windowAt(x + (r + 0.08 + j * 0.1) * Math.sin(u), end - h, z + (r + 0.08 + j * 0.1) * Math.cos(u), u, w, h)
      }
    }
    if (spire) roof(x, top + 1.32, z, r * 0.96, spire)
    else if (r > 4)
      for (let i = 0; i < 8; i++) {
        const a = (i * TAU) / 8
        needle(x + (r + 0.4) * Math.sin(a), top + 1.57, z + (r + 0.4) * Math.cos(a), 2.35, 0.25)
      }
  }

  function keep(x, z, w, d, base, top, spire) {
    wall.box(x, base, z, w, top - base, d, limestone)
    for (const [dy, margin, height, col] of [
      [-2, 1, 0.28, granite],
      [-0.8, 1.26, 0.77, limestone],
      [0, 1.55, 0.3, chalk],
    ]) {
      wall.box(x, top + dy, z, w + margin, height, d + margin, col)
    }
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2,
        cx = Math.cos(a),
        sx = Math.sin(a)
      const len = i % 2 ? d : w,
        out = i % 2 ? w / 2 : d / 2
      const n = Math.max(2, Math.round(len / 2))
      for (let j = 0; j < n; j++) {
        const q = (j / n - 0.5) * len,
          t = q + (len / n) * 0.5
        const px = x + q * cx + sx * out,
          pz = z - q * sx + cx * out
        wall.box(px, base, pz, j === 0 ? 0.75 : 0.31, top - base, 0.8, chalk, a)
        wall.box(px + sx * 0.38, top - 2, pz + cx * 0.38, 0.48, 1.48, 0.64, granite, a)
        wall.box(px + sx * 0.42, top + 0.29, pz + cx * 0.42, (len / n) * 0.51, 0.89, 0.5, limestone, a)
        needle(px + sx * 0.42, top + 1, pz + cx * 0.42, j === 0 ? 2.38 : 1.07, j === 0 ? 0.55 : 0.25)
        for (let h = top - 3; h > base + 5; h -= 6.2)
          windowAt(x + t * cx + sx * (out + 0.03), h - 4.25, z - t * sx + cx * (out + 0.03), a, 0.96, 4.25)
      }
    }
    if (spire) roof(x, top + 0.32, z, w * 0.45, spire, true)
  }
  keep(14, -4, 8.1, 7.25, 22, 44, 10.85)
  keep(2.3, -10, 7.5, 6.8, 23, 45, 8.5)
  keep(30, -17, 8.3, 8.3, 0, 44, 8.4)
  keep(11, -20, 11.2, 8.9, 23, 40, 0)
  // Low gallery ties the keep to the sea wall. Its arcade follows the cliff lip.
  wall.box(9, 21, 1.8, 30, 8, 5, granite)
  for (let j = 0; j < 17; j++) {
    const x = -5 + j * 1.74
    wall.box(x, 22.5, 4.45, 0.32, 6.55, 0.46, limestone)
    windowAt(x + 0.83, 25.5, 4.48, 0, 1.12, 2.86)
  }
  wall.box(9, 29, 1.8, 30.55, 0.36, 5.55, chalk)
  wall.box(29, -1, -12, 22, 25, 8, granite)
  wall.box(29, 24, -12, 22.7, 0.52, 8.65, limestone)
  for (let i = 0; i < 11; i++) {
    const x = 19 + i * 2
    if (x >= 25 && x <= 31) continue
    wall.box(x, 0, -7.8, 0.64, 23.9, 0.85, limestone)
    windowAt(x + 1, 13, -7.88, 0, 1.16, 8.5)
    wall.box(x, 21.85, -7.64, 0.83, 0.4, 0.92, chalk)
    wall.box(x, 11.75, -7.64, 0.87, 0.3, 0.92, chalk)
  }
  addRose(scene, wall, dress, U)
  wall.mesh(materials.stone, scene).name = 'High citadel'
  dress.mesh(materials.detail, scene).name = 'Gothic tracery'
}
