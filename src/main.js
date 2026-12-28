import * as THREE from 'three'
import { makeWorld } from './world.js'
import { STEP } from './walk.js'
import { daylight } from './light.js'
import { bindInputs } from './input.js'
import { makeWeather } from './weather.js'
import './style.css'

const state = document.querySelector('#state')
const canvas = document.querySelector('canvas')
async function start() {
  const context = canvas.getContext('webgl2', {
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })
  if (!context) throw new Error('WebGL 2 is required. Enable hardware acceleration and reload.')
  const renderer = new THREE.WebGLRenderer({ canvas, context })
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(50, 1, 0.065, 1900)
  camera.rotation.order = 'YXZ'
  const lights = daylight(scene, renderer)
  const { walk, animate } = makeWorld(scene)
  const params = new URLSearchParams(location.search)
  const mode = ['clear', 'rain'].includes(params.get('profile')) ? params.get('profile') : null
  const weather = makeWeather(scene, await lights, mode)
  const profiling = !!mode
  const profiler = profiling ? await import('./profile.js') : null

  function resize() {
    const width = profiling ? profiler.WIDTH : innerWidth,
      height = profiling ? profiler.HEIGHT : innerHeight
    renderer.setPixelRatio(profiling ? 1 : Math.min(1.5, window.devicePixelRatio))
    renderer.setSize(width, height, false)
    if (profiling) canvas.classList.add('fixed')
    camera.aspect = width / height
    camera.fov =
      2 *
      THREE.MathUtils.radToDeg(
        Math.atan(Math.tan(THREE.MathUtils.degToRad(25)) * Math.max(1, 1.45 / camera.aspect)),
      )
    camera.updateProjectionMatrix()
  }
  window.addEventListener('resize', resize)
  resize()
  if (import.meta.env.DEV && !profiling) {
    const at = Number(params.get('tour'))
    if (at > 0) {
      const { walkRoute } = await import('./route.js')
      const drive = walkRoute(walk)
      for (let t = 0; t < at; t += STEP) if (drive()) break
      walk.input.forward = walk.player.vx = walk.player.vz = 0
      document.body.classList.add('playing')
    }
  }
  walk.applyCamera(camera)
  await renderer.compileAsync(scene, camera)
  // The first draw uploads geometry and textures and builds the static shadow map.
  // Wait for it once, without blocking the main thread or stalling later frames.
  const submitted = performance.now()
  animate(0)
  weather(camera.position, 0)
  renderer.render(scene, camera)
  const fence = context.fenceSync(context.SYNC_GPU_COMMANDS_COMPLETE, 0)
  if (fence) {
    context.flush()
    while (context.clientWaitSync(fence, 0, 0) === context.TIMEOUT_EXPIRED) {
      await new Promise(requestAnimationFrame)
    }
    context.deleteSync(fence)
  }
  const ready = performance.now()
  const loading = { navigationToReadyMs: Math.round(ready), firstDrawMs: Math.round(ready - submitted) }
  state.hidden = true
  const profile = profiling ? await profiler.benchmark(renderer, walk, mode, loading) : null
  const input = profiling ? profile.step : bindInputs(canvas, walk)
  let last = 0,
    elapsed = 0,
    carry = 0,
    eye = walk.player.y
  function frame(now) {
    if (last && profile) profile.sample(now - last)
    const dt = last ? Math.min(0.1, (now - last) * 0.001) : 0
    last = now
    elapsed += dt
    carry += dt
    while (carry >= STEP) {
      const finish = input(STEP)
      carry -= STEP
      if (finish) {
        if (profile.end(finish)) return
        last = elapsed = carry = 0
        eye = walk.player.y
        break
      }
    }
    walk.applyCamera(camera)
    // Only smooth the view. Physical feet stay exactly on each tread.
    eye = Math.abs(eye - walk.player.y) > 1 ? walk.player.y : THREE.MathUtils.damp(eye, walk.player.y, 22, dt)
    camera.position.y = eye
    animate(elapsed)
    weather(camera.position, elapsed)
    renderer.render(scene, camera)
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}
start().catch((err) => {
  state.hidden = false
  state.textContent = err.message
  console.error(err)
})
