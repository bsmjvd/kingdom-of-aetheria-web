import * as THREE from 'three'
import { GB } from 'roamwright/geometry/builder.js'
import { C, stick, TRS } from 'roamwright/geometry/primitives.js'
import { mulberry32 } from 'roamwright/math/random.js'
import { SEED } from './coast.js'

// Copper sails and needle beaks, seen banking against the white cloud bank.
function glider(U, material) {
  const body = new GB()
  const ink = C(0x262136),
    leather = C(0x533341),
    copper = C(0xe4713a)
  const tail = [
    [-4.45, 0.48, 0.24],
    [-3.64, 0.63, 0.32],
    [-2.72, 0.48, 0.38],
    [-1.73, 0.12, 0.22],
    [-0.63, 0, 0],
  ]
  for (let i = 1; i < tail.length; i++) stick(body, tail[i - 1], tail[i], 0.03 + 0.016 * i, ink)
  body.add(U.sph, ink, TRS(0.19, 0, 0, 2.34, 0.5, 0.64))
  stick(body, [0.58, 0.04, 0], [2.47, 0.11, 0], 0.16, leather)
  stick(body, [1.07, 0.15, 0], [2.09, 0.45, 0], 0.11, ink)
  body.add(U.sph, leather, TRS(2.56, 0.11, 0, 0.54, 0.22, 0.22))
  stick(body, [2.6, 0.12, 0], [3.34, 0.04, 0], 0.08, copper)
  const mesh = body.mesh(material, null, false)
  const wings = []
  for (const s of [-1, 1]) {
    const b = new GB()
    const stations = [
      [0, -1.23, 1.04, 0],
      [0.38, -0.78, 0.86, 0.06],
      [0.9, -0.52, 0.8, 0.18],
      [1.42, -0.7, 0.95, 0.28],
      [2.12, -1.35, 1.26, 0.32],
      [2.64, -0.89, 1.37, 0.26],
      [3.54, 0.22, 1.87, 0.09],
      [4.52, 1.21, 2.61, -0.07],
      [5.54, 3.36, 3.41, -0.16],
    ]
    const start = (i, u) => {
      const [z, back, front, y] = stations[i]
      return [back + (front - back) * u, y + 0.17 * Math.sin(Math.PI * u), z * s]
    }
    function v(i, u) {
      const glow = Math.min(1, (i / 6) ** 1.36) * (0.68 + 0.32 * u)
      const tint = ink.map((c, k) => c + (copper[k] - c) * glow)
      b.raw(...start(i, u), 0, 1, 0, ...tint)
    }
    for (let i = 1; i < stations.length; i++) {
      for (let j = 0; j < 3; j++) {
        const a = j / 3,
          c = (j + 1) / 3
        v(i - 1, a)
        v(i, a)
        v(i, c)
        v(i, c)
        v(i - 1, c)
        v(i - 1, a)
      }
      stick(b, start(i - 1, 1), start(i, 1), 0.069, ink)
      stick(b, start(i - 1, 0), start(i, 0), 0.024, leather)
    }
    for (const k of [1, 3, 4, 7]) stick(b, start(4, 0.94), start(k, 0.03), 0.017, leather)
    wings.push(b.mesh(material, mesh, false))
  }
  return { mesh, wings }
}

export function addFliers(scene, U) {
  const basic = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, vertexColors: true })
  const creatures = [
    [-17.45, 28.36, 34, 1.39, 1.17],
    [24.9, 26.6, 22, 0.85, 1.03],
    [-48, 15, -3, 0.87, 0.75],
  ].map(([x, y, z, k, bank]) => {
    const bird = glider(U, basic)
    bird.mesh.scale.setScalar(k)
    scene.add(bird.mesh)
    return { ...bird, x, y, z, bank }
  })
  const rng = mulberry32(SEED + 78),
    flock = new GB()
  for (let i = 0; i < 25; i++) {
    const x = i < 9 ? -32 + rng() * 13 : -80 + rng() * 39
    const y = i < 9 ? 34 + rng() * 5 : 3 + rng() * 5
    const z = -8 - rng() * 23,
      size = 0.38 + rng() * 0.46
    for (const s of [-1, 1]) {
      for (const [u, v, d] of [
        [0, 0, 0],
        [0.44, 0.44, -0.14],
        [1, 0.4, 0],
        [0, 0, 0.18],
        [0, 0, 0],
        [1, 0.4, 0],
      ])
        flock.raw(x + s * size * u, y + size * v, z + d, 0, 1, 0, 1.4, 1.46, 1.58)
    }
  }
  const gulls = flock.mesh(basic, scene, false)
  return (time) => {
    for (let i = 0; i < creatures.length; i++) {
      const { mesh, wings, x, y, z, bank } = creatures[i]
      const t = time * (0.14 + i * 0.02) + i
      mesh.position.set(x + 3.1 * Math.sin(t), y + 0.68 * Math.sin(t * 2), z + 1.9 * Math.cos(t))
      mesh.rotation.set(bank + 0.18 * Math.sin(t), -0.59 + 0.2 * Math.sin(t), -0.055 + 0.04 * Math.cos(t), 'YXZ')
      wings[0].rotation.x = 0.16 * Math.sin(t * 7)
      wings[1].rotation.x = -wings[0].rotation.x
    }
    gulls.position.x = 5 * Math.sin(0.2 * time)
    gulls.position.y = 0.85 * Math.cos(0.34 * time)
  }
}
