import * as THREE from 'three'
import { createHash, mulberry32 } from 'roamwright/math/random.js'
import { createTrees } from 'roamwright/geometry/plant-trees.js'
import { createPlantTints } from 'roamwright/geometry/plant-tints.js'
import { partsGeometry } from 'roamwright/geometry/foliage.js'
import { DATE_PALM, palmParts } from 'roamwright/geometry/plant-palm.js'
import { GB, geometryOf } from 'roamwright/geometry/builder.js'
import { C, TRS } from 'roamwright/geometry/primitives.js'
import { leafCardCutout } from 'roamwright/rendering/leaf-card-texture.js'
import { SEED, shore, vnoise } from './coast.js'
import { fronds } from './fronds.js'

const palms = [
  // base, height, tilt, yaw
  [-6.11, 71.6, 9.65, 0.085, 2.95],
  [7.04, 72.3, 9.42, 0.115, 3.3],
  [9.5, 71, 10.45, 0.19, 2.9],
  [15.6, 66.5, 9.3, 0.22, 3.19],
  [22.4, 58, 10.6, 0.28, 3.13],
  [23.6, 57.3, 8, 0.16, 3.46],
  [26.7, 51, 8.6, 0.21, 3.74],
  [34, 43.8, 10.3, 0.2, 3.41],
  [34.7, 38.4, 9.3, 0.26, 3.28],
  [34.8, 29, 7.3, 0.21, 3.65],
  [5.7, 82, 10.65, 0.18, 3.9],
  [-3, 87, 9.4, 0.24, 0.8],
  [-9.6, 82, 7.8, 0.24, 4.9],
  [17, 79, 11.5, 0.2, 1.4],
  [22.8, 70.6, 9.3, 0.35, 3.1],
  [20, 64, 8.25, 0.31, 3.2],
]

// Branching sprays, each blade has a central rib and a shaded root.
function rosette(b, rng, x, y, z, h, n = 14) {
  for (let j = 0; j < n; j++) {
    const angle = j * 2.4 + rng() * 0.32,
      sx = Math.sin(angle),
      cz = Math.cos(angle)
    const length = h * (0.54 + rng() * 0.58),
      spread = 0.23 + ((j % 6) / 6) * 1.24
    const color = C([0x678f2d, 0x8a9f37, 0x426527, 0x95a442, 0x416326][j % 5], 0.09, rng)
    function v(t, edge) {
      const r = length * t * spread,
        width = length * 0.079 * Math.sin(Math.PI * t) * edge
      const lift = length * (t + 0.5 * Math.sin(t * 2.4) * spread - t * t * 0.75 * spread)
      const shade = (0.31 + t * 0.8) * (edge > 0 ? 0.86 : 1)
      b.raw(
        x + sx * r + cz * width,
        y + lift - Math.abs(width) * 0.74,
        z + cz * r - sx * width,
        0.5 * sx,
        0.86,
        0.5 * cz,
        ...color.map((c) => c * shade),
      )
    }
    for (let i = 0; i < 3; i++) {
      const a = i / 3,
        d = (i + 1) / 3
      for (const s of [-1, 1]) {
        if (i > 0) {
          v(a, 0)
          v(a, s)
          v(d, 0)
        }
        if (i < 2) {
          v(a, s)
          v(d, s)
          v(d, 0)
        }
      }
    }
  }
}

export function addPlants(scene, walk, surface, materials, shelves) {
  const rng = mulberry32(SEED + 90)
  const ray = new THREE.Raycaster()
  ray.ray.direction.set(0, -1, 0)
  // Snap to the actual irregular shelf once, before batching the trees.
  function root(x, z) {
    ray.ray.origin.set(x, 40, z)
    return Math.max(surface(x, z), ray.intersectObjects(shelves, false)[0]?.point.y ?? -10)
  }
  const hash = createHash(SEED)
  const trees = createTrees({ seed: SEED, hash, ...createPlantTints({ hash, vnoise }) })
  const greenery = leafCardCutout(new THREE.MeshLambertMaterial({ vertexColors: true }))
  greenery.color.setRGB(2.28, 2.51, 1.1)
  greenery.shadowSide = THREE.FrontSide
  const depth = leafCardCutout(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }))
  const stands = [[], [], [], []]
  function grove(x, y, z, size, width = 1, kind = 0) {
    const variant = Math.floor(rng() * 2) + kind * 2
    stands[variant].push(TRS(x, y, z, size * width, size, size * width, rng() * 6.28).clone())
  }

  // Elevated shelves on the hand-placed buttresses, not a second terrain sampler.
  const ledges = [
    [-23, 5, 8, 0.69],
    [-18, 22.8, 9, 0.5],
    [-17.2, 5, 13.5, 0.44],
    [-9, 11, 15, 0.77],
    [-7, 23, 10, 0.43],
    [-2.7, 23.3, 13, 0.62],
    [3.7, 17, 14, 0.55],
    [2, 12.1, 14, 0.57],
    [-3, 10, 17, 0.79],
    [-4, 4, 19, 1.18],
    [-8, 1, 18, 0.63],
    [-20, 2, 14, 0.45],
    [3.7, 8.5, 18, 0.67],
    [7.3, 11.5, 15, 0.38],
    [7.4, 5, 17, 0.44],
    [16.4, 10, 16, 0.8],
    [16.8, 19.6, 10.2, 0.71],
    [18.2, 6.5, 17, 0.75],
    [21, 7, 17, 0.74],
    [21, 4.8, 22, 0.64],
    [21, 3.8, 25.3, 0.76],
    [23.1, 1.8, 30, 0.42],
    [39.7, 9, 10, 0.81],
    [39, 9.5, 19, 0.99],
    [37, 6, 25, 1.14],
    [36, 4, 27, 0.95],
  ]
  for (const [x, , z, s] of ledges) {
    const size = x > 20 && x < 36 ? s * 0.67 : s
    const y = root(x, z)
    if (y > 0.35) grove(x, y - 0.79 * size, z, size, 1.12)
    for (let i = 0; i < 8; i++) {
      const u = x + (rng() - 0.5) * size * 7,
        v = z + (rng() - 0.5) * size * 4
      const h = root(u, v)
      if (h > 0.38 && (u < 22 || u > 35)) grove(u, h - 0.46 * size, v, size * (0.35 + 0.37 * rng()), 1.38, 1)
    }
  }
  for (let i = 0; i < 38; i++) {
    const x = -22 + rng() * 41,
      z = 3 + rng() * 5
    if (Math.abs(x - 12) < 3.5 || Math.abs(x + 14) < 2.4 || surface(x, z) < 20) continue
    grove(x, surface(x, z) - 1, z, 0.38 + 0.45 * rng(), 1, 1)
  }
  for (let i = 0; i < 73; i++) {
    const z = -8 + rng() * 95
    const x = z < 49 ? (z < 19 ? 43 : 39) + rng() * 10 : Math.max(16, shore(z) + 22) + rng() * 13
    const y = surface(x, z)
    if (y < 0.4) continue
    const s = 0.64 + rng() * 0.91
    grove(x, y - 1, z, s, 0.98, i % 2)
    walk.circle(x, z, 0.35 * s)
  }
  for (const [i, transforms] of stands.entries()) {
    const geo = partsGeometry((i > 1 ? trees.broadleaf : trees.acacia)(i % 2).far)
    const mesh = new THREE.InstancedMesh(geo, greenery, transforms.length)
    transforms.forEach((m, k) => mesh.setMatrixAt(k, m))
    mesh.castShadow = mesh.receiveShadow = true
    mesh.customDepthMaterial = depth
    mesh.name = i > 1 ? 'Laurel' : 'Umbrella tree'
    scene.add(mesh)
  }
  const groundCover = new GB(),
    canopy = new GB()
  const bark = new THREE.CylinderGeometry(0.111, 0.167, 1, 12, 1, true).translate(0, 0.5, 0)
  for (const [x, z, h, lean, yaw] of palms) {
    const y = surface(x, z)
    const form = { ...DATE_PALM, height: h, lean, rings: 84, ringTaper: 0.00135, trunkRadius: 0.36, fronds: 0 }
    const palm = new THREE.Mesh(geometryOf(palmParts(rng, { form, pinnate: true })), materials.detail)
    palm.position.set(x, y - 0.24, z)
    palm.rotation.y = yaw
    palm.castShadow = palm.receiveShadow = true
    palm.name = 'Date palm'
    scene.add(palm)
    groundCover.add(
      bark,
      C(0x584332),
      TRS(x, y - 0.24, z, 1, Math.hypot(h, Math.sin(lean) * h), 1, yaw, 0, -Math.atan(Math.sin(lean))),
    )
    fronds(
      canopy,
      rng,
      [x + Math.sin(lean) * Math.cos(yaw) * h, y + h - 0.24, z - Math.sin(lean) * Math.sin(yaw) * h],
      z > 61,
    )
    walk.circle(x, z, 0.38)
    for (let j = 0; j < 7; j++) {
      const u = x + rng() * 2.42 - 1.21,
        v = z + rng() * 2.42 - 1.21
      rosette(groundCover, rng, u, surface(u, v) - 0.11, v, (0.4 + rng() * 1.48) * (z > 70 ? 0.68 : 1))
    }
  }
  for (let j = 0; j < 185; j++) {
    const z = 19 + rng() * 65
    const x = (z < 52 ? 33.4 : shore(z) + 15.8) + rng() * 5
    if ((z < 55 && x < 32) || (z > 62 && x < 8)) continue
    rosette(groundCover, rng, x, surface(x, z) - 0.1, z, 0.45 + rng() * 1.84, 10)
  }
  for (const [x, , z, s] of ledges)
    for (let j = 0; j < 5; j++) {
      const u = x + rng() * s,
        v = z + rng() * 0.8
      const y = root(u, v)
      if (y > 0.2) rosette(groundCover, rng, u, y - 0.14, v, s * 1.5)
    }
  groundCover.mesh(materials.detail, scene).name = 'Ground cover'
  canopy.mesh(materials.detail, scene).name = 'Fronds'
}
