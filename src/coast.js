import { Color } from 'three'
import { GB } from 'roamwright/geometry/builder.js'
import { createCleft } from 'roamwright/geometry/cleft-plan.js'
import { buildShoreCliff } from 'roamwright/geometry/shore-cliff.js'
import { createHeightfieldMesh, heightfieldSampler } from 'roamwright/geometry/heightfield.js'
import { createNoise } from 'roamwright/math/noise.js'
import { lerp, sstep } from 'roamwright/math/scalar.js'

export const SEED = 94661
export const { fbm, vnoise } = createNoise(SEED)
export const gate = { x: 28, z: 10, y: 10.44 }
export const spawn = { x: 0, z: 80, yaw: 0, pitch: 0.244 }
export const stairs = []
let back = 40
for (let i = 0; i < 48; i++) {
  const depth = i === 15 || i === 31 ? 1.75 : 0.425
  stairs.push({ z: back - depth / 2, depth, y: gate.y - (47 - i) * 0.2 })
  back -= depth
}
export const landing = { front: back, rear: -3.5, halfWidth: 7.5 }

// Cleft Harbour's (u,v) = (east, inland) frame, rescaled to a single headland.
const cleft = createCleft({
  pts: [
    [10, -28],
    [13, -12],
    [12, -6],
    [14, -2],
  ],
  width: 6,
  ledge: 0.5,
  depth: 4,
})
const reach = {}
export function lip(x) {
  return (
    7 -
    5 * (fbm(x * 0.076, 3.1, 3, 5) - 0.5) -
    1.6 * Math.sin(x * 0.23) -
    25 * sstep(15, 23, x) -
    6 * sstep(-14, -25, x)
  )
}

export function shore(z) {
  return 22.4 - 0.012 * Math.max(0, z - 24) ** 2 + 0.48 * Math.sin(z * 0.22) - 5 * sstep(47, 70, z)
}
export function beachDistance(x, z) {
  return (x - shore(z)) / Math.hypot(1, 0.024 * (z - 24))
}

function headland(u, v) {
  const front = Math.min(
    v + lip(u),
    31 + v * 0.3 + 9 * (fbm(v * 0.07, u > 0 ? 7 : 9, 3, 3) - 0.5) - Math.abs(u - 6),
  )
  const top = 25 + v * 0.035 + (fbm(u * 0.068, v * 0.068, 4, 11) - 0.5) * 6
  const ground = lerp(-7 + front * 0.05, top, sstep(-4, 1, front))
  cleft.measure(u, v, reach)
  return lerp(ground, -cleft.depth, sstep(2, 0, reach.outside))
}

function height(x, z) {
  const beach = beachDistance(x, z)
  const noise = fbm(x * 0.105, z * 0.105, 4, 9) - 0.5
  const sand =
    Math.min(0.88, 0.13 * beach) + 0.24 * noise + 0.13 * Math.sin(0.51 * x + 0.4 * z) * sstep(1, 8, beach)
  const bank =
    sand +
    sstep(10, 22, beach - 4 * sstep(47, 70, z)) * (5 + 5 * noise + 3 * Math.sin(0.135 * z)) +
    11 * sstep(39, 56, x)
  const flat = sstep(6, 3, Math.abs(x - gate.x)) * sstep(45, 41, z) * sstep(10, 15, z)
  const bankTop = lerp(bank, 0.84, flat)
  return Math.max(headland(x, -z), bankTop)
}

export function makeCoast() {
  const rock = new Color(0x635e61),
    turf = new Color(0x778642)
  const sand = new Color(0xf4d4af),
    wet = new Color(0xb79179)
  const ground = createHeightfieldMesh({
    size: 204,
    segs: 160,
    heightAt: height,
    colorAt(x, y, z, up, out) {
      out.copy(wet).lerp(sand, sstep(-0.14, 0.56, y))
      out.lerp(turf, sstep(1.5, 3.1, y))
      out.lerp(rock, 1 - sstep(0.53, 0.88, up))
      out.multiplyScalar(0.84 + 0.26 * vnoise(x * 0.64, z * 0.6, 17))
    },
  })
  ground.name = 'Cape and beach'
  ground.castShadow = true
  const surface = heightfieldSampler(ground.geometry, height)
  return { ground, surface }
}

export function addCliff(scene, material) {
  const face = new GB()
  const line = []
  for (let x = 21; x >= -27; x -= 2) line.push([x, lip(x) + 4.5])
  buildShoreCliff(face, line, {
    top: height,
    water: 0,
    look: {
      step: 0.76,
      rows: 14,
      jag: 1.2,
      bulge: 2,
      lean: 0.075,
      read: 8,
      lip: 6,
      streaks: 0.42,
      pocks: 0.18,
      grain: 0.42,
      tones: [0x4d5262, 0x545862, 0x625e5b, 0x545358, 0x64626a],
      weed: 0x414457,
      seed: SEED,
    },
    skip: (x, z) => cleft.measure(x, -z, reach).outside < 0.2,
  })
  face.mesh(material, scene).name = 'Sea cliff'
}
