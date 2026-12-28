// Offline cloud bake. Angles span the horizon, looking north in the middle.
// Only sky scattering and clouds are baked. All of the coast is world geometry.
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads'
import { writeFileSync } from 'node:fs'
import { mulberry32 } from 'roamwright/math/random.js'

const width = Number(process.argv[2] || 6144),
  height = (width / 5) | 0
if (isMainThread) {
  const image = new SharedArrayBuffer(width * height * 3)
  const jobs = Array.from(
    { length: 6 },
    (_, task) =>
      new Promise((done, fail) => {
        new Worker(new URL(import.meta.url), { workerData: { image, task }, argv: [String(width)] })
          .on('message', done)
          .on('error', fail)
      }),
  )
  await Promise.all(jobs)
  writeFileSync(
    '.local/sky.ppm',
    Buffer.concat([Buffer.from('P6\n' + width + ' ' + height + '\n255\n'), Buffer.from(image)]),
  )
} else {
  const random = mulberry32(94661)
  const grid = Float32Array.from({ length: 128 ** 3 }, () => random() - 0.5)
  const result = new Uint8ClampedArray(workerData.image)
  const mix = (a, b, t) => a + (b - a) * t
  const sat = (t) => Math.max(0, Math.min(1, t))
  const smooth = (t) => t * t * (3 - 2 * t)
  function n(x, y, z) {
    const i = Math.floor(x),
      j = Math.floor(y),
      k = Math.floor(z)
    const u = smooth(x - i),
      v = smooth(y - j),
      w = smooth(z - k)
    const x0 = i & 127,
      x1 = (i + 1) & 127,
      y0 = (j & 127) << 7,
      y1 = ((j + 1) & 127) << 7
    const z0 = (k & 127) << 14,
      z1 = ((k + 1) & 127) << 14
    return mix(
      mix(mix(grid[z0 + y0 + x0], grid[z0 + y0 + x1], u), mix(grid[z0 + y1 + x0], grid[z0 + y1 + x1], u), v),
      mix(mix(grid[z1 + y0 + x0], grid[z1 + y0 + x1], u), mix(grid[z1 + y1 + x0], grid[z1 + y1 + x1], u), v),
      w,
    )
  }
  function detail(x, y, z) {
    return (
      n(x, y, z) +
      0.49 * n(y * 2.1, z * 2.1, x * 2.1) +
      0.24 * n(z * 4.4, x * 4.4, y * 4.4) +
      0.115 * n(x * 9, y * 9, z * 9) +
      0.056 * n(y * 18.8, z * 18.8, x * 18.8) +
      0.029 * n(z * 38, x * 38, y * 38)
    )
  }
  const billow = (x, c, r) => Math.exp(-(((x - c) / r) ** 2))
  // Distant stratus at sea level and taller sunlit cloud banks behind the headland.
  function profile(x) {
    return (
      0.03 +
      0.403 * billow(x, -0.525, 0.17) +
      0.128 * billow(x, -0.326, 0.114) +
      0.31 * billow(x, 0.006, 0.133) +
      0.565 * billow(x, 0.21, 0.177) +
      0.37 * billow(x, 0.456, 0.163) +
      0.5 * billow(x, 0.78, 0.175) +
      0.35 * billow(x, -1.37, 0.42) +
      0.35 * billow(x, -2.27, 0.35) +
      0.36 * billow(x, 1.85, 0.4) +
      0.28 * billow(x, 2.61, 0.24) +
      0.1 * n(Math.cos(x) * 14, Math.sin(x) * 14, 43)
    )
  }
  function density(x, y, z, h) {
    const roof = (y - h * 0.48 - 0.064) / (h * 0.54 + 0.012)
    let d = (1 - roof * roof - (z * z) / (0.027 + 0.024 * h)) * 0.095
    if (d < -0.165) return 0
    d += 0.18 * detail(x * 11 + 44, y * 11, z * 11) + 0.097 * n(x * 5 + 7, y * 6, z * 5)
    return sat(d * 34) * sat((y - 0.035) * 26)
  }
  for (let i = workerData.task; i < width; i += 6) {
    const x = ((i + 0.5) / width - 0.5) * 2 * Math.PI
    const seam = smooth(sat((Math.PI - Math.abs(x)) / 0.28))
    const h = profile(x),
      h1 = profile(x + 0.016),
      h2 = profile(x + 0.038),
      h3 = profile(x + 0.081)
    for (let j = 0; j < height; j++) {
      const y = (1 - (j + 0.5) / height) * Math.PI * 0.4
      const halo = Math.exp(-(((x - 0.4) ** 2 + (y - 0.63) ** 2) * 2.8))
      const air = 1 - Math.exp(-y * 3.86)
      const streak = sat((detail(Math.cos(x) * 7, Math.sin(x) * 7, y * 57 + Math.sin(x * 7) * 1.6) - 0.3) * 0.52)
      let r = 193 - air * 169 + halo * 62 + streak * 112,
        g = 223 - air * 121 + halo * 62 + streak * 87,
        b = 232 - air * 50 + halo * 52 + streak * 56
      let opacity = 0,
        strength = 0,
        edge = 0
      if (y < h * 1.75 + 0.23 && seam > 0) {
        for (let z = -0.31 + random() * 0.004; z < 0.32; z += 0.006) {
          const a = density(x, y, z, h)
          if (!a) continue
          const shadow =
            0.25 * density(x + 0.005, y + 0.009, z + 0.005, h) +
            0.42 * density(x + 0.016, y + 0.028, z + 0.015, h1) +
            0.68 * density(x + 0.038, y + 0.067, z + 0.037, h2) +
            0.9 * density(x + 0.081, y + 0.145, z + 0.078, h3)
          const w = a * 0.38 * (1 - opacity) * seam
          strength +=
            w * (0.96 * Math.exp(-2.02 * shadow) + 0.183 * sat(y / 0.6) + 0.065 + 0.11 * n(x * 16, y * 16, z * 16))
          edge += w * sat((0.26 - shadow) * 4)
          opacity += w
          if (opacity > 0.995) break
        }
      }
      const haze = 0.85 * Math.exp(-y * 7)
      const silver = halo * edge * 65
      r = r * (1 - opacity) + mix(102, 200, haze) * opacity + 172 * strength * (1 - haze) + silver
      g = g * (1 - opacity) + mix(145, 214, haze) * opacity + 117 * strength * (1 - haze) + silver * 0.91
      b = b * (1 - opacity) + mix(194, 233, haze) * opacity + 62 * strength * (1 - haze) + silver * 0.72
      const low = 0.044 + seam * (detail(x * 31, y * 52, 27) * 0.045 + 0.026 * n(x * 10, 4, 17))
      const layer = sat((low - Math.abs(y - 0.079)) * 64)
      const rimLight = 42 * Math.exp(-Math.abs(low - y + 0.079) * 130)
      r = mix(r, 165 + rimLight, layer * 0.83)
      g = mix(g, 194 + rimLight * 0.81, layer * 0.83)
      b = mix(b, 221 + rimLight * 0.5, layer * 0.83)
      const k = (j * width + i) * 3,
        grain = (random() - 0.5) * 2
      result[k] = r + grain
      result[k + 1] = g + grain
      result[k + 2] = b + grain
    }
  }
  parentPort.postMessage('done')
}
