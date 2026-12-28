import * as THREE from 'three'
import { GB } from 'roamwright/geometry/builder.js'
import { C, TRS } from 'roamwright/geometry/primitives.js'
import { mulberry32 } from 'roamwright/math/random.js'
import { SEED, fbm, shore, landing } from './coast.js'

// Faceted, jointed volcanic rocks. Flatten a few faces before introducing smaller cracks.
function cragShape(id, detail) {
  const geo = new THREE.IcosahedronGeometry(1, detail)
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i)
    const cut = 1 / Math.max(0.78, Math.abs(x + 0.14 * y), Math.abs(y - 0.22 * z), Math.abs(z + 0.05 * x))
    const breakage = fbm(x * 2.7 + y * 1.2, z * 2.4 - y * 0.31, 3, id)
    // Offset successive beds of rock along the same dipping fracture plane.
    const bed = y + 0.27 * x - 0.11 * z
    const seam = Math.pow(Math.abs(Math.cos(8 * bed + id)), 10)
    const r = (0.415 + 0.138 * breakage - (detail > 2 ? 0.034 * seam : 0)) * cut
    pos.setXYZ(i, x * r - 0.038 * y, y * r, z * r + 0.035 * y)
  }
  geo.computeVertexNormals()
  const normal = geo.attributes.normal
  const radial = new THREE.Vector3()
  const face = new THREE.Vector3()
  for (let i = 0; i < pos.count; i++) {
    radial.fromBufferAttribute(pos, i).normalize()
    face.fromBufferAttribute(normal, i).lerp(radial, 0.38).normalize()
    normal.setXYZ(i, face.x, face.y, face.z)
  }
  return geo
}

export function addRocks(scene, material, U, walk, surface) {
  const rng = mulberry32(SEED + 20)
  const chunks = [1, 2, 3].map(id => cragShape(id, 2))
  const cliffs = [1, 2, 3].map(id => cragShape(id, 6))
  const b = new GB(),
    grit = new GB(),
    shelves = []
  const tones = [0x56576a, 0x5d5b62, 0x68656c, 0x767073, 0x535968, 0x746966]
  function crag(x, y, z, w, h, d, tilt = 0) {
    const col = tones[Math.floor(rng() * tones.length)]
    const shape = (h >= 6 ? cliffs : chunks)[Math.floor(rng() * 3)],
      tone = C(col, 0.09, rng)
    const placement = TRS(x, y, z, w, h, d, rng() * 3, 0.16 * (rng() - 0.5), tilt)
    // Keep separate bounds during planting, then render a single static batch.
    const shelf = new THREE.Mesh(shape, material)
    shelf.matrixWorld.copy(placement)
    shelves.push(shelf)
    b.add(shape, tone, placement)
  }
  // Break the sea wall into offset buttresses. The two high blocks bridge the lower cascade.
  const crags = [
    [-28, 1, 3, 8, 6, 8],
    [-24, 3, 8, 8, 9, 8],
    [-23, 8, 5, 7, 14, 9],
    [-21, 13, 4, 7, 18, 7],
    [-19, 9, 10, 6, 19, 6],
    [-18, 14, 9, 6.3, 22, 6, -0.12],
    [-17, 4, 13, 3.5, 12, 4],
    [-14, 1, 15, 6, 7, 7],
    [-10, 6, 13, 6, 15, 6, -0.19],
    [-8, 14, 11, 6.4, 22, 5, -0.08],
    [-5, 9, 13, 8, 16, 8],
    [-2, 18, 12, 8, 16, 7, 0.23],
    [1, 7, 15, 9, 16, 11],
    [3, 15, 13, 10, 13, 9, -0.14],
    [5, 4, 18, 6, 13, 9, 0.13],
    [7, 11, 14, 4, 13, 6],
    [8, 3, 16, 5, 10, 7, -0.17],
    [9.5, 7, 15.9, 4.2, 8, 5.8, -0.33],
    [11.1, 10.5, 16.2, 4.4, 4.1, 5.5, -0.25],
    [14.6, 10.7, 16.8, 4.8, 4.6, 5, 0.35],
    [16.7, 7.1, 16, 4.4, 7, 5.1, 0.18],
    [18.2, 4, 16.3, 6.8, 13, 7, 0.2],
    [18, 13, 9, 6.5, 23, 8, 0.13],
    [20.6, 5, 14, 5.3, 11, 6],
    [21.5, 3.3, 19, 5, 8, 7],
    [21.7, 2.6, 23.5, 5, 6.9, 5],
    [22.6, 2, 27.5, 3.1, 5, 6],
    [23.7, 1, 32, 2.2, 3.5, 6],
    [23, 1, 35, 2.8, 2.7, 4],
    [36.9, 6, 11, 6.6, 16, 9],
    [39.6, 6, 21, 8, 15, 14],
    [44, 7, 32, 13, 14, 15],
  ]
  for (const data of crags) crag(...data)
  for (let i = 0; i < 115; i++) {
    const x = -33 + rng() * 53
    if (x > 10 && x < 16) continue
    const z = 17.2 + 0.13 * x + 2 * Math.sin(x * 0.38) + rng() * 4
    const w = 0.42 + rng() ** 2 * 3.5
    crag(x, 0.1, z, w, w * (0.62 + rng() * 0.59), w * 0.95, rng() * 0.68 - 0.34)
  }
  // A low breakwater at the base of the staircase. It also closes the narrow gap at the water.
  walk.box(22, (landing.front + 36.7) / 2, 4.95, 36.7 - landing.front)
  walk.box(38.5, 13, 6, 32)
  walk.circle(23.1, 35, 1.45)
  for (let i = 0; i < 36; i++) {
    const z = 16 + rng() * 21,
      w = 0.75 + rng() * 2.17
    crag(23.1 - rng() * 1.35, 0.3, z, w, w * 1.06, w * 1.35)
  }
  const beachRocks = [
    [-8.4, 69.2, 3.9, 2.2],
    [-6.15, 70.6, 3.05, 1.53],
    [-5.14, 71.6, 1.38, 0.8],
    [-6.9, 72.5, 2, 0.98],
    [8.1, 71.6, 2.7, 1.8],
    [8.6, 69.5, 1.96, 1.4],
    [12.8, 68, 2.74, 1.79],
    [17.9, 62.3, 2.3, 1.35],
    [24.8, 55, 3.4, 1.8],
    [30.5, 47, 2.35, 1.6],
    [34.6, 40.2, 3.4, 3.1],
    [35.1, 33, 4.6, 4.6],
    [36.8, 27, 4.5, 6.5],
    [36, 19, 6.8, 10.6],
  ]
  for (const [x, z, w, h] of beachRocks) {
    crag(x, surface(x, z) + h * 0.1, z, w, h, w * 0.88, rng() * 0.45)
    walk.circle(x, z, w * 0.515)
    for (let i = 0; i < 12; i++) {
      const a = rng() * 6.28,
        r = w * (0.48 + rng() * 0.3)
      const dx = x + r * Math.sin(a),
        dz = z + r * Math.cos(a)
      const scale = 0.12 + rng() ** 2 * 0.55
      grit.add(U.rock, C(0x725c56, 0.34, rng), TRS(dx, surface(dx, dz), dz, scale, scale * 0.7, scale * 0.82, a))
    }
  }
  // Shell fragments and dark stones collect along the old high-water mark.
  const shell = new THREE.IcosahedronGeometry(0.47, 0)
  for (let i = 0; i < 950; i++) {
    const z = 40 + rng() * 48,
      x = shore(z) + rng() ** 1.8 * 15
    const s = 0.03 + rng() ** 6 * 0.21
    grit.add(
      shell,
      C(i % 3 ? 0x967460 : 0xf3dfbd, 0.32, rng),
      TRS(x, surface(x, z), z, s, s * 0.56, s * 0.82, rng() * 6),
    )
  }
  const reef = b.mesh(material, scene)
  reef.name = 'Reef and crags'
  grit.mesh(material, scene).name = 'Shingle'
  return shelves
}
