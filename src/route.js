import { sstep } from 'roamwright/math/scalar.js'
import { gate, spawn } from './coast.js'
import { EYE, STEP, throughGate } from './walk.js'

// Feed ordinary forward input into the live walker. No position or height keyframes.
export function walkRoute(walk, run = false) {
  const p = walk.player
  let elapsed = 0,
    steps = 0,
    maxRise = 0,
    maxError = 0
  return function drive() {
    const ahead = Math.max(0, p.z - 2.5 - 43)
    const targetX = gate.x - ahead * 0.71 - 0.0013 * ahead * ahead - 4 * sstep(6, 24, ahead)
    const heading = -Math.atan2(targetX - p.x, 2.5)
    p.yaw += (heading - p.yaw) * 0.07
    p.pitch =
      spawn.pitch + (0.06 - spawn.pitch) * sstep(0, 2, elapsed) + 0.235 * sstep(58, 42, p.z) * sstep(12, 23, p.z)
    walk.input.forward = 1
    walk.input.run = run
    const y = p.y
    walk.update(STEP)
    elapsed += STEP
    const rise = p.y - y
    const error = Math.abs(p.y - EYE - walk.ground(p.x, p.z))
    maxError = Math.max(maxError, error)
    maxRise = Math.max(maxRise, rise)
    if (rise > 0.15 && p.z <= 40 && p.z > 16) steps++
    if (!Number.isFinite(error) || !p.grounded || error > 0.001 || Math.abs(rise) > 0.25 || elapsed > 35)
      throw new Error('Walk failed at ' + JSON.stringify({ x: p.x, y: p.y, z: p.z, error, elapsed, steps }))
    if (p.z <= 2) {
      if (!throughGate(p) || Math.abs(p.x - gate.x) > 0.2) throw new Error('Missed gate')
      walk.input.forward = 0
      return { seconds: elapsed, x: p.x, y: p.y, z: p.z, steps, maxError, maxRise }
    }
  }
}
