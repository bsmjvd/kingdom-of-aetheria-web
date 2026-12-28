import { throughGate } from './walk.js'

export function bindInputs(canvas, walk) {
  const held = new Set(),
    { input } = walk
  const arrival = document.querySelector('#arrival')
  let arrived = false,
    drag = null,
    timer
  const start = () => document.body.classList.add('playing')
  function release() {
    held.clear()
    drag = null
    input.right = input.forward = 0
    input.run = false
  }
  function reset() {
    release()
    walk.reset()
    arrived = false
    arrival.classList.remove('show')
    document.body.classList.remove('playing')
  }
  function fullscreen() {
    if (document.fullscreenElement) document.exitFullscreen()
    else document.documentElement.requestFullscreen?.().catch(() => {})
  }
  document.querySelector('#reset').onclick = reset
  document.querySelector('#screen').onclick = fullscreen
  window.addEventListener('blur', release)
  window.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    const k = event.code
    if ((k === 'Escape' || event.key === 'Escape') && document.pointerLockElement === canvas)
      document.exitPointerLock()
    if (k === 'Home') reset()
    if (k === 'KeyF' && !event.repeat) fullscreen()
    if (k.startsWith('Arrow') || ['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(k)) {
      event.preventDefault()
      start()
    }
    held.add(k)
  })
  window.addEventListener('keyup', (e) => held.delete(e.code))
  canvas.onpointerdown = (e) => {
    if (document.pointerLockElement || e.button !== 0) return
    canvas.setPointerCapture(e.pointerId)
    drag = { x: e.clientX, y: e.clientY, distance: 0 }
  }
  canvas.onpointermove = (e) => {
    if (!drag || document.pointerLockElement) return
    const x = e.clientX - drag.x,
      y = e.clientY - drag.y
    drag.distance += Math.abs(x) + Math.abs(y)
    drag.x = e.clientX
    drag.y = e.clientY
    walk.look(x, y, 0.003)
  }
  canvas.onpointerup = (e) => {
    if (drag && drag.distance < 4 && e.pointerType === 'mouse') canvas.requestPointerLock?.()?.catch(() => {}) // Drag and arrows also work in sandboxed previews.
    drag = null
  }
  canvas.onpointercancel = () => {
    drag = null
  }
  document.addEventListener('mousemove', (e) => {
    if (document.pointerLockElement === canvas) walk.look(e.movementX, e.movementY, 0.0021)
  })
  document.addEventListener('pointerlockchange', () => {
    if (!document.pointerLockElement) release()
  })
  const key = (k) => Number(held.has(k))
  return (dt) => {
    input.forward = key('KeyW') - key('KeyS')
    input.right = key('KeyD') - key('KeyA')
    input.run = held.has('ShiftLeft') || held.has('ShiftRight')
    walk.look(key('ArrowRight') - key('ArrowLeft'), key('ArrowDown') - key('ArrowUp'), dt * 1.45)
    walk.update(dt)
    if (!arrived && throughGate(walk.player)) {
      arrived = true
      arrival.classList.add('show')
      clearTimeout(timer)
      timer = setTimeout(() => arrival.classList.remove('show'), 3200)
    }
  }
}
