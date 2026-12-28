import * as THREE from 'three'
import { createRainStreaks } from 'roamwright/rendering/rain-streaks.js'
import { mulberry32 } from 'roamwright/math/random.js'
import { SEED, gate } from './coast.js'

export function makeWeather(scene, lights, mode) {
  const wind = new THREE.Vector3(2.05, -0.63, 0),
    drift = new THREE.Vector2()
  const rain = createRainStreaks({
    windUniforms: { uWind: { value: wind }, uWindDrift: { value: drift } },
    capacity: 5400,
    random: mulberry32(SEED),
    opacity: 0.35,
    box: [25, 17, 25],
  })
  // Suppress drops inside the roofed passage. Keep exterior rain visible from the tunnel.
  rain.mesh.material.vertexShader = rain.mesh.material.vertexShader.replace(
    'vUv = position.xy',
    `
    if (abs(wp.x-${gate.x.toFixed(1)})<4.25 && abs(wp.z-${gate.z.toFixed(1)})<2.6 && wp.y<16.2) vA=0.;
    vUv = position.xy`,
  )
  rain.mesh.renderOrder = 4
  rain.mesh.name = 'Shower'
  rain.color.setRGB(0.84, 0.93, 0.99)
  scene.add(rain.mesh)
  const button = document.querySelector('#weather')
  let wet = mode === 'rain'
  const { sun, hemi, fog, cover } = lights
  const key = sun.intensity,
    fill = hemi.intensity,
    density = fog.density
  function apply() {
    button.setAttribute('aria-pressed', String(wet))
    button.querySelector('span').textContent = wet ? 'Rain' : 'Clear'
    button.title = wet ? 'Clear the sky (R)' : 'Start rain (R)'
    sun.intensity = wet ? key * 0.34 : key
    hemi.intensity = wet ? fill * 0.9 : fill
    fog.density = wet ? 0.0076 : density
    fog.color.setHex(wet ? 0x87a2b7 : 0xaacae9)
    cover.value = Number(wet)
    rain.mesh.visible = wet
  }
  function toggle() {
    wet = !wet
    apply()
  }
  if (!mode) {
    button.onclick = toggle
    window.addEventListener('keydown', (e) => {
      if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && e.code === 'KeyR') toggle()
    })
  }
  apply()
  return (eye, time) => {
    if (!wet) return
    drift.set(wind.x * time, wind.y * time)
    rain.update(eye, time, 0.92)
  }
}
