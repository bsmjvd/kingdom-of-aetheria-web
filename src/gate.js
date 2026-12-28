import * as THREE from 'three'
import { GB } from 'roamwright/geometry/builder.js'
import { C, TRS, stick } from 'roamwright/geometry/primitives.js'
import { buildPortalGateway } from 'roamwright/geometry/fort-portal.js'
import { createCourtyardParts } from 'roamwright/geometry/house-kit-courtyard-parts.js'
import { HOUSE_PALETTE } from 'roamwright/geometry/house-kit-palette.js'
import { facePut } from 'roamwright/geometry/house-kit-frame.js'
import { gate, stairs, landing } from './coast.js'

const limestone = C(0xcbb89e),
  trim = C(0xefddb9),
  gold = C(0xefaf45)
const joint = C(0x736257),
  plinth = C(0x948271),
  blue = C(0x095c69),
  bronze = C(0x593f26)

// A split pennant with a sun compass worked into the cloth.
function banner(b, x, y, z, w, h) {
  const point = (u, v) => [x + u * w, y + v * h, z + 0.04 * Math.sin(8 * u + 2 * v)]
  const panel = (a, d, c, col, off = 0) => {
    for (const [px, py, pz] of [a, d, c]) b.raw(px, py, pz + off, 0, 0, 1, ...col)
  }
  for (let i = 0; i < 12; i++) {
    const u = i / 12 - 0.5,
      v = u + 1 / 12
    const p = point(u, 1),
      q = point(v, 1),
      r = point(u, 0.43 * Math.abs(u)),
      s = point(v, 0.43 * Math.abs(v))
    const col = i === 0 || i === 11 ? gold : blue.map((k) => k * (0.88 + 0.2 * Math.cos(u * 8)))
    panel(p, r, s, col)
    panel(p, s, q, col)
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4,
      radius = i % 2 ? 0.215 : 0.33
    const ray = (t, r) => point(Math.cos(t) * r, 0.56 + (Math.sin(t) * r * w) / h)
    panel(ray(a - 0.75, 0.085), ray(a, radius), ray(a + 0.75, 0.085), gold, 0.07)
  }
  b.box(x, y + h, z, w + 0.36, 0.08, 0.11, gold)
}

function post(b, light, U, x, y, z, lamp) {
  b.box(x, y, z, 0.73, 1.13, 0.73, limestone)
  b.box(x, y + 1.13, z, 0.87, 0.11, 0.87, joint)
  b.box(x, y + 1.24, z, 0.8, 0.13, 0.8, trim)
  if (lamp) {
    b.box(x, y + 1.37, z, 0.38, 0.17, 0.38, bronze)
    light.box(x, y + 1.54, z, 0.3, 0.44, 0.3, C(0xffcb67))
    for (const dx of [-0.15, 0.15])
      for (const dz of [-0.15, 0.15]) b.box(x + dx, y + 1.54, z + dz, 0.04, 0.44, 0.04, bronze)
    b.add(U.pyr, bronze, TRS(x, y + 1.98, z, 0.57, 0.33, 0.57))
    b.add(U.sph, gold, TRS(x, y + 2.31, z, 0.13, 0.19, 0.13))
  }
}

export function buildGate(scene, U, materials) {
  const b = new GB(),
    metal = new GB(),
    light = new GB()
  const { x, y, z } = gate,
    { front, rear } = landing
  const mid = (front + rear) / 2
  b.box(x, -1, mid, 15, y + 0.62, front - rear, plinth)
  b.box(x, y - 0.38, mid, 15.22, 0.38, front - rear + 0.15, limestone)
  for (let i = 0; i < stairs.length; i++) {
    const step = stairs[i]
    b.box(x, -0.6, step.z, 6.6, step.y + 0.5, step.depth, plinth)
    b.box(x, step.y - 0.1, step.z, 6.6, 0.1, step.depth, trim)
    for (const s of [-1, 1]) {
      const px = x + s * 3.32
      b.box(px, -0.6, step.z, 0.54, step.y + 1.37, step.depth, plinth)
      b.box(px, step.y + 0.77, step.z, 0.62, 0.17, step.depth, limestone)
      if (i % 8 === 0 || i === 47) post(b, light, U, px, step.y, step.z, i % 16 === 0)
    }
  }
  for (const s of [-1, 1]) {
    b.box(x + s * 7.25, y, mid, 0.5, 1, front - rear, plinth)
    b.box(x + s * 7.25, y + 1, mid, 0.64, 0.14, front - rear, trim)
    b.box(x + s * 5.3, y, front - 0.25, 4.4, 1, 0.5, limestone)
    b.box(x + s * 5.3, y + 1, front - 0.25, 4.5, 0.15, 0.65, trim)
    for (const dz of [front - 0.34, rear + 0.35, z - 6]) post(b, light, U, x + s * 7.18, y, dz, true)
  }
  b.box(x, y, rear + 0.35, 15, 0.96, 0.7, limestone)
  b.box(x, y + 0.96, rear + 0.35, 15, 0.18, 0.84, trim)
  for (const dx of [-3.4, 3.4]) post(b, light, U, x + dx, y, rear + 0.35, true)

  // Fortification's open portal, with the very same archRing used by createHouseKit.
  const group = new THREE.Group()
  group.position.set(x, y, z)
  const stone = new GB(),
    wood = new GB(),
    wall = new GB()
  const { archRing } = createCourtyardParts({ U, palette: HOUSE_PALETTE })
  buildPortalGateway({ stone, wall, wood }, 0, limestone, trim, blue, C(0x603b29), { archRing, box: U.box })
  for (const sign of [-1, 1]) {
    stone.box(sign * 3.35, 0, -1.25, 1.7, 6.45, 2.5, plinth)
    stone.box(sign * 5.85, 0, -1.5, 3.3, 12.2, 2, limestone)
    stone.box(sign * 5.85, 0, 2.45, 3.4, 0.6, 0.38, plinth)
    for (const a of [4.4, 7.25]) {
      stone.add(U.cyl, trim, TRS(sign * a, 0, 2.47, 0.46, 10.6, 0.46))
      for (const h of [0.36, 1.13, 4.5, 9.95, 10.38])
        stone.add(U.cyl, plinth, TRS(sign * a, h, 2.47, 0.63, 0.17, 0.63))
    }
    banner(metal, sign * 5.85, 3.8, 2.8, 1.84, 5.9)
    banner(metal, sign * 5.85, 3, -2.65, 1.84, 6.7)
    for (const h of [0.45, 2.24, 4.02]) {
      metal.box(sign * 2.4, h, -1.3, 0.22, 0.14, 2.37, bronze)
      for (let k = 0; k < 5; k++)
        metal.add(U.sph, gold, TRS(sign * 2.28, h + 0.07, -0.32 - k * 0.5, 0.07, 0.085, 0.085))
    }
    for (let k = 0; k < 10; k++)
      wood.box(sign * 2.31, 0, -0.22 - k * 0.24, 0.03, 4.4, 0.212, C(k % 2 ? 0x79482e : 0x77432b))
    for (const dz of [-2.51, 0.03]) {
      stone.box(sign * 2.75, 0, dz, 0.36, 4.66, 0.32, trim)
      stone.box(sign * 2.75, 0, dz, 0.47, 0.38, 0.41, joint)
    }
  }
  stone.box(0, 4.6, -1.28, 5.1, 1.85, 2.47, plinth)
  stone.box(0, 6.45, -1.27, 8.5, 4.67, 2.46, limestone)
  stone.box(0, 11.12, -1.48, 15, 1.88, 2.04, limestone)
  for (const h of [10.48, 12.15, 12.75]) stone.box(0, h, 0.0, 15.42, 0.22, 5.25, trim)
  archRing(stone, facePut(0, 0, 0), trim, 0, 4.8, 4.6, 2.46, 0.2, 0.28, 0.32, U.box, 31)
  archRing(stone, facePut(0, 0, 0), plinth, 0, 4.8, 4.1, -2.51, 0.36, 0.28, 0.32, U.box, 27)
  for (let k = -7; k <= 7; k++) {
    stone.box(k * 0.95, 12.38, 2.55, 0.24, 0.31, 0.27, plinth)
    metal.add(U.pyr, gold, TRS(k * 0.95, 11.03, 2.66, 0.36, 0.55, 0.29))
  }
  stick(metal, [0, 8.8, 1.45], [0, 3.88, 1.45], 0.045, bronze)
  metal.add(U.pyr, bronze, TRS(0, 3.66, 1.45, 0.74, 0.43, 0.74))
  for (const dx of [-0.22, 0.22])
    for (const dz of [-0.22, 0.22]) metal.box(dx, 3.04, 1.45 + dz, 0.036, 0.63, 0.036, bronze)
  for (const h of [3.16, 3.52]) metal.box(0, h, 1.45, 0.48, 0.03, 0.48, bronze)
  metal.box(0, 2.95, 1.45, 0.53, 0.11, 0.53, bronze)
  light.box(x, y + 3.06, z + 1.45, 0.44, 0.6, 0.44, C(0xffc468))
  const lamp = new THREE.PointLight(0xffb54b, 17, 6, 2)
  lamp.position.set(0, 3.29, 1.45)
  group.add(lamp)
  stone.mesh(materials.stone, group).name = 'Sun Gate'
  wall.mesh(materials.detail, group)
  wood.mesh(materials.detail, group)
  metal.mesh(materials.detail, group)
  scene.add(group)
  b.mesh(materials.stone, scene).name = 'Causeway'
  light.mesh(new THREE.MeshBasicMaterial({ vertexColors: true }), scene, false)
}
