import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { makeWorld } from '../src/world.js'
import { EYE, RADIUS, STEP, throughGate } from '../src/walk.js'
import { gate, landing, stairs } from '../src/coast.js'
import { walkRoute } from '../src/route.js'

const scene = new THREE.Scene()
const { walk } = makeWorld(scene)
const { player: p, input } = walk
scene.updateMatrixWorld(true)
function travel(x, z, right, forward, seconds = 1) {
  walk.reset()
  walk.place(x, z, 0)
  Object.assign(input, { right, forward, run: true })
  for (let i = 0; i < seconds / STEP; i++) {
    walk.update(STEP)
    assert.ok(p.grounded, 'lost contact with the ground')
  }
}

for (const run of [false, true]) {
  test((run ? 'Sprint' : 'Walk') + ' from the beach through both doors, then descend', () => {
    walk.reset()
    const drive = walkRoute(walk, run)
    let result
    while (!result) result = drive()
    assert.equal(result.steps, stairs.length)
    assert.ok(throughGate(p))
    assert.ok(result.maxError < 1e-5)
    assert.ok(result.maxRise < 0.21)
    input.forward = -1
    let descended = 0
    for (let i = 0; i < 15 / STEP && p.z < 44; i++) {
      const prev = p.y
      walk.update(STEP)
      assert.ok(p.grounded)
      if (prev - p.y > 0.15) descended++
    }
    assert.ok(p.z >= 44)
    assert.equal(descended, stairs.length)
  })
}

test('The render mesh is underfoot and the gate tunnel clears the player', () => {
  const ground = scene.getObjectByName('Cape and beach')
  const treads = scene.getObjectByName('Causeway')
  const door = scene.getObjectByName('Sun Gate').parent
  const ray = new THREE.Raycaster()
  walk.reset()
  const drive = walkRoute(walk)
  let tick = 0
  while (!drive()) {
    if (++tick % 6 !== 0) continue
    ray.ray.origin.set(p.x, p.y, p.z)
    ray.ray.direction.set(0, -1, 0)
    ray.far = EYE + 0.02
    const hit = ray.intersectObjects([ground, treads], false)[0]
    assert.ok(hit && Math.abs(hit.distance - EYE) < 1e-4, 'render/collision mismatch at z=' + p.z)
    if (Math.abs(p.z - gate.z) > 3.1) continue
    ray.ray.direction.set(0, 1, 0)
    ray.far = 0.34
    assert.equal(ray.intersectObject(door, true).length, 0)
    for (const sign of [-1, 1]) {
      ray.ray.direction.set(sign, 0, 0)
      ray.far = RADIUS
      assert.equal(ray.intersectObject(door, true).length, 0)
    }
  }
})

test('Open door leaves, piers, infill and both stair rails block a sprint', () => {
  for (const s of [-1, 1]) {
    travel(gate.x, gate.z - 1.2, s, 0)
    assert.ok(Math.abs(p.x - gate.x) < 2 && Math.abs(p.x - gate.x) > 1.88)
    for (const [offset, stop] of [
      [5.4, 2.67],
      [3.22, 0],
    ]) {
      travel(gate.x + offset * s, gate.z + 4.6, 0, 1)
      assert.ok(p.z >= gate.z + stop + RADIUS - 1e-4)
      assert.ok(!throughGate(p))
    }
    travel(gate.x, 28, s, 0)
    assert.ok(Math.abs(p.x - gate.x) <= 3 - RADIUS)
    travel(gate.x + 1.76 * s, gate.z + 4, 0, 1, 1.4)
    assert.ok(throughGate(p))
    travel(gate.x + 5.5 * s, 4, 0, 1)
    assert.ok(p.z < gate.z - 2.5, 'pier is solid from inside')
  }
})

test('Sea, stair sides, and rear parapet cannot be walked through', () => {
  travel(0, 80, 0, 1, 6)
  assert.ok(walk.ground(p.x, p.z) >= -0.301 && p.z > 52)
  travel(gate.x + 5, 29, -1, 0)
  assert.ok(p.x > gate.x + 3.4 && p.y < 4.6)
  travel(gate.x, 2, 0, 1, 3)
  assert.ok(p.z >= landing.rear + 0.7 + RADIUS - 1e-5 && p.z < 0)
})
