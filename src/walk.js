import { createSpaces } from 'roamwright/motion/spaces.js'
import { createPlayer } from 'roamwright/motion/player.js'
import { gate, landing, spawn, stairs } from './coast.js'

export const EYE = 1.68,
  RADIUS = 0.34,
  STEP = 1 / 120

export function makeWalk(surface) {
  const spatial = createSpaces(
    {
      id: 'coast',
      ground: surface,
      cx: 11,
      cz: 44,
      bx: 30,
      bz: 48,
      water: true,
      waterLevel: 0,
    },
    { deckCellSize: 2 },
  )
  const { space, decks } = spatial
  const box = (x, z, w, d) => spatial.addBox(space, x, z, w / 2, d / 2)
  const circle = (x, z, r) => spatial.addCircle(space, x, z, r)
  const deck = (z, y, w, d) => decks.push({ x: gate.x, z, y, hx: w / 2, hz: d / 2 + 0.00001, c: 1, s: 0 })
  for (const step of stairs) deck(step.z, step.y, 6.6, step.depth)
  const { front, rear, halfWidth } = landing
  deck((front + rear) / 2, gate.y, 2 * halfWidth, front - rear)
  // This deck has solid sides to sea level. Leave just the stair cutout at its foot.
  for (const s of [-1, 1]) {
    box(gate.x + s * 3.32, (40 + front) / 2, 0.76, 40 - front + 0.32)
    box(gate.x + s * (halfWidth - 0.25), (front + rear) / 2, 0.78, front - rear)
    box(gate.x + s * 5.3, front - 0.25, 4.4, 0.5)
    // Roamwright fort-portal dimensions, plus stone infill and the open door leaves.
    box(gate.x + s * 5.85, gate.z + 0.08, 3.3, 5.18)
    box(gate.x + s * 3.35, gate.z - 1.25, 1.7, 2.5)
    box(gate.x + s * 2.4, gate.z - 1.3, 0.29, 2.42)
  }
  box(gate.x, rear + 0.35, 15, 0.7)
  const controls = createPlayer(spatial, {
    eye: EYE,
    radius: RADIUS,
    walk: 4,
    run: 6.8,
    walkEase: 13,
    groundEase: 120,
    pitchLimit: Math.PI * 0.48,
    restingPitch: spawn.pitch,
    wadingDepth: 0.3,
  })
  function reset() {
    controls.place(spawn.x, spawn.z, spawn.yaw)
    controls.input.right = controls.input.forward = 0
    controls.input.run = false
  }
  reset()
  return { ...controls, reset, circle, box, ground: space.ground }
}

export function throughGate(player) {
  return Math.abs(player.x - gate.x) < 6.64 && player.z < gate.z - 3 && player.y >= gate.y + EYE - 0.01
}
