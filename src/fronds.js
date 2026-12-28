import { C } from 'roamwright/geometry/primitives.js'

// The close palms use finer, individual leaflets on Roamwright's ringed trunks.
export function fronds(b, rng, top, detailed) {
  const pairs = detailed ? 36 : 20
  for (let j = 0; j < 21; j++) {
    const angle = j * 2.4 + rng() * 0.24,
      cos = Math.cos(angle),
      sin = Math.sin(angle)
    const tier = j % 4,
      elevation = 1.32 - tier * 0.49 + 0.18 * (rng() - 0.5)
    const bend = 1.54 + 0.45 * rng(),
      len = 3.41 + rng() * 0.98
    const leaf = C([0x89a538, 0x76922d, 0x496528, j % 3 ? 0x5c732e : 0x90603a][tier], 0.17, rng)
    // Integrate the droop as a circular arc. Each station carries two swept blades.
    const station = (t, side = 0, width = 0) => {
      const a = elevation - bend * t
      const r = (len * (Math.sin(elevation) - Math.sin(a))) / bend + width * 0.36
      const y = (len * (Math.cos(a) - Math.cos(elevation))) / bend - width * 0.76
      return [top[0] + cos * r - side * sin * width, top[1] + y, top[2] + sin * r + side * cos * width]
    }
    function v(p, k) {
      b.raw(...p, -cos * 0.4, 0.92, -sin * 0.4, leaf[0] * k, leaf[1] * k, leaf[2] * k)
    }
    for (let i = 0; i < pairs; i++) {
      const t = i / pairs,
        next = (i + 1) / pairs
      const w = 0.67 * Math.pow(Math.sin(0.16 + 2.97 * t), 0.63) * (0.9 + 0.2 * rng())
      const shade = 0.6 + 0.4 * t
      const a = station(t),
        d = station(next)
      for (const side of [-1, 1]) {
        const q = shade * (0.68 + 0.52 * rng())
        const tip = station(next + 0.055 + rng() * 0.034, side, w)
        const midA = station(t + 0.043, side, w * 0.54),
          midB = station(next + 0.043, side, w * 0.51)
        v(a, shade)
        v(d, shade)
        v(midA, q)
        v(midA, q)
        v(d, shade)
        v(midB, q)
        v(midA, q)
        v(midB, q)
        v(tip, q * 1.32)
      }
    }
  }
}
