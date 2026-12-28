import { createUnitShapes } from 'roamwright/geometry/primitives.js'
import { mulberry32 } from 'roamwright/math/random.js'
import { SEED, fbm, makeCoast, addCliff } from './coast.js'
import { buildCastle } from './castle.js'
import { buildGate } from './gate.js'
import { addRocks } from './rocks.js'
import { addPlants } from './plants.js'
import { makeWalk } from './walk.js'
import { materials } from './light.js'
import { addSea, addFalls } from './sea.js'
import { addFliers } from './sky-life.js'

// The browser and the collision tests build the same seeded world, including props.
export function makeWorld(scene) {
  const mats = materials()
  const { ground, surface } = makeCoast()
  const walk = makeWalk(surface)
  const U = createUnitShapes(fbm, { stoneSeed: SEED })
  ground.material.dispose()
  ground.material = mats.sand
  scene.add(ground)
  addCliff(scene, mats.rock)
  const shelves = addRocks(scene, mats.rock, U, walk, surface)
  addPlants(scene, walk, surface, mats, shelves)
  buildCastle(scene, U, mats)
  buildGate(scene, U, mats)
  const water = addSea(scene, surface, mats.atlas)
  const falls = addFalls(scene, mats.atlas, mulberry32(SEED))
  const flight = addFliers(scene, U)
  return {
    walk,
    animate(t) {
      water(t)
      falls(t)
      flight(t)
    },
  }
}
