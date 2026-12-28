import { walkRoute } from './route.js'
import { SEED } from './coast.js'

const WARMUPS = 1,
  RUNS = 3
export const WIDTH = 1600,
  HEIGHT = 900

// Nearest-rank percentiles of the frame intervals, not an average of per-lap percentiles.
export function stats(samples, refreshMs) {
  const sorted = samples.slice().sort((a, b) => a - b)
  const rank = (p) => sorted[Math.ceil(p * sorted.length) - 1]
  const missed = (period) => samples.reduce((n, ms) => n + Math.max(0, Math.round(ms / period) - 1), 0)
  const histogram = {}
  for (const t of samples) histogram[t] = (histogram[t] ?? 0) + 1
  return {
    frames: samples.length,
    p50: rank(0.5),
    p95: rank(0.95),
    p99: rank(0.99),
    max: sorted.at(-1),
    overBudget: samples.filter((t) => t > 16.7).length,
    estimatedMissedRefreshes: missed(refreshMs),
    estimatedMissed60HzSlots: missed(1000 / 60),
    intervalsMs: histogram,
  }
}

export async function benchmark(renderer, walk, weather, loading) {
  const gl = renderer.getContext()
  const debug = gl.getExtension('WEBGL_debug_renderer_info')
  const gpu = gl.getParameter(debug?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER)
  const client = await navigator.userAgentData?.getHighEntropyValues(['fullVersionList'])
  const state = document.querySelector('#state')
  document.querySelector('#hud').hidden = true
  state.classList.add('measuring')
  state.hidden = false
  let hidden = document.hidden
  document.addEventListener('visibilitychange', () => {
    hidden ||= document.hidden
  })
  const laps = [],
    samples = [],
    checks = []
  let lap = 0,
    peakCalls = 0,
    peakTriangles = 0,
    drive,
    tick,
    refreshMs,
    warmup
  function begin() {
    drive = walkRoute(walk)
    walk.reset()
    tick = []
    state.textContent =
      weather.toUpperCase() +
      '   /   ' +
      (lap < WARMUPS ? 'Warm-up' : 'Pass ' + (lap - WARMUPS + 1) + ' of ' + RUNS)
    window.aetheriaProfile = { stage: state.textContent, complete: false }
  }
  function end(check) {
    if (lap < WARMUPS) {
      // Use the median cadence of a whole warm lap to estimate native refresh slots.
      const median = tick.slice().sort((a, b) => a - b)[tick.length >> 1]
      const hz = [60, 75, 90, 100, 120, 144, 165, 180, 240, 360].reduce((best, r) =>
        Math.abs(1000 / r - median) < Math.abs(1000 / best - median) ? r : best,
      )
      refreshMs = 1000 / hz
      warmup = stats(tick, refreshMs)
    } else {
      samples.push(...tick)
      laps.push(stats(tick, refreshMs))
      checks.push(check)
    }
    if (++lap < WARMUPS + RUNS) {
      begin()
      return false
    }
    const total = stats(samples, refreshMs)
    const result = {
      complete: true,
      weather,
      seed: SEED,
      warmups: WARMUPS,
      runs: RUNS,
      gpu,
      ua: navigator.userAgent,
      browser: client?.fullVersionList,
      gl: gl.getParameter(gl.VERSION),
      drawingBuffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
      viewport: [innerWidth, innerHeight],
      pixelRatio: renderer.getPixelRatio(),
      antialias: gl.getContextAttributes().antialias,
      hidden,
      refreshHz: Math.round(1000 / refreshMs),
      measuredAt: new Date().toISOString(),
      loading,
      peakCalls,
      peakTriangles,
      warmup,
      checks,
      laps,
      total,
    }
    window.aetheriaProfile = result
    console.log('Aetheria route results', result)
    state.classList.remove('measuring')
    state.textContent =
      (hidden ? 'Hidden tab, rerun in foreground. ' : '') +
      weather +
      '   /   p95 ' +
      total.p95 +
      ' ms   /   p99 ' +
      total.p99 +
      ' ms   /   ' +
      total.overBudget +
      ' frames over 16.7 ms'
    const download = document.createElement('a')
    download.download = 'aetheria-' + weather + '.json'
    download.href = URL.createObjectURL(new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' }))
    download.textContent = 'Save measurements'
    const play = document.createElement('a')
    play.href = './'
    play.textContent = 'Play'
    state.append(download, play)
    return true
  }
  begin()
  return {
    sample(ms) {
      tick.push(Math.round(ms * 10) / 10)
      if (lap < WARMUPS) return
      peakCalls = Math.max(peakCalls, renderer.info.render.calls)
      peakTriangles = Math.max(peakTriangles, renderer.info.render.triangles)
    },
    step: () => drive(),
    end,
  }
}
