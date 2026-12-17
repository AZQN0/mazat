import {
  T,
  scene,
  V,
  C,
  pi,
  tau,
  rod,
  arc,
  line,
  orb,
  rnd,
  pick,
  quad,
  tri,
  clock,
  path,
  ambientShade,
  cyl,
  box,
  strip,
  loop,
  pearl,
  stone,
  gold,
  light,
  ink,
  dark,
  green,
  blue,
} from './kit.js'
import { bush, flowers } from './garden.js'
const jade = 0x147d76,
  roof = 0x1c9186,
  brass = 0xcf8837,
  wood = 0x994d2a,
  glass = 0x60e5db
function pillar(x, z, h, width = 0.27) {
  let seg = (y, r, H, c, b = 1) => cyl([x, y, z], width * r, H, c, 10, b)
  seg(h * 0.5, 1, h, pearl, 0.73)
  for (let [y, r, H, c, b] of [
    [0.12, 1.76, 0.24, dark],
    [0.265, 1.54, 0.08, light],
    [0.63, 1.33, 0.68, green, 0.8],
    [1, 1.18, 0.1, gold],
    [1.1, 1.04, 0.06, dark],
    [h - 0.83, 0.91, 0.09, gold],
    [h - 0.47, 0.86, 0.61, jade, 1.67],
    [h - 0.13, 1.55, 0.12, light],
    [h, 1.76, 0.18, ink],
  ])
    seg(y, r, H, c, b)
  for (let i = 0; i < 5; i++) {
    let a = (i * tau) / 5
    rod(
      [x + width * Math.sin(a), 1.06, z + width * Math.cos(a)],
      [x + 0.81 * width * Math.sin(a), h - 0.8, z + 0.81 * width * Math.cos(a)],
      0.025,
      brass,
    )
  }
  ambientShade(x, 0.034, z, 2, 2)
}
function pendant(x, y, z, r) {
  cyl([x, y, z], r, 1.58 * r, 0xfff1a6, 6, 0.74)
  for (let s of [-1, 1]) {
    cyl([x, y + s * r * 0.84, z], r * 1.11, r * 0.31, ink, 6)
    cyl([x, y + s * r, z], r * 1.1, 0.13 * r, light, 6)
  }
  for (let i = 0; i < 6; i++) {
    let a = (i * pi) / 3
    rod(
      [x + r * Math.sin(a), y - r, z + r * Math.cos(a)],
      [x + r * 0.8 * Math.sin(a), y + r, z + r * 0.8 * Math.cos(a)],
      0.016,
      gold,
    )
  }
  orb([x, y - r * 1.36, z], [r * 0.43, r * 0.69, r * 0.43], glass, null, 'nut')
}
function spire(x, h, z, r) {
  for (let i = 0; i < 4; i++)
    cyl([x, h + r * i * 0.4, z], r * (1 - 0.13 * i), r * 0.41, i % 2 ? light : dark, 10, 0.83)
  orb([x, h + 2.1 * r, z], [r * 0.64, r, r * 0.64], glass, null, 'nut')
  cyl([x, h + 4 * r, z], r * 0.39, r * 3.4, light, 9, 0)
}
function arch(z, scale = 1) {
  let x = path(z),
    w = 3.97 * scale,
    H = 4.04 * scale
  for (let s of [-1, 1]) {
    pillar(x + s * w, z, H, 0.32 * scale)
    const f = (t, k, o) => [
      x + s * w * (1 - t ** 1.45) * k,
      H + scale * (2.02 * Math.sin(t * 1.16) + 1.32 * t ** 7),
      z + o,
    ]
    strip(32, (t) => [f(t, 1, 0.235), f(t, 0.86, 0.235)], jade)
    strip(32, (t) => [f(t, 1, -0.235), f(t, 0.86, -0.235)], ink)
    for (let k of [0.86, 1]) {
      strip(32, (t) => [f(t, k, -0.235), f(t, k, 0.235)], pearl)
      for (let dz of [-0.24, 0.24])
        line(
          arc(24, (t) => f(t, k, dz)),
          0.06,
          light,
        )
    }
    line(
      arc(22, (t) => [x + s * (w - 0.17 - 1.2 * t * t), H - 1.24 + 2.09 * t, z]),
      0.093,
      dark,
    )
    for (let k of [-1, 1]) {
      let b = arc(18, (t) => [
        x + s * (w + 0.16 + 1.86 * t),
        H - 0.19 + 1.28 * t * t + k * 0.43 * Math.sin(pi * t),
        z,
      ])
      line(b, 0.049, light)
      if (k == 1)
        strip(
          18,
          (t) => [
            b[Math.round(t * 18)],
            [x + s * (w + 0.16 + 1.86 * t), H - 0.19 + 1.28 * t * t - 0.43 * Math.sin(pi * t), z],
          ],
          blue,
        )
    }
    let a = x + s * (w - 0.92)
    rod([a, H + 0.35, z], [a, H - 0.91, z], 0.023, gold)
    pendant(a, H - 1.05, z, 0.217 * scale)
    // Petal-shaped windows inside the arch.
    for (let dz of [-0.06, 0.06])
      line(
        arc(20, (t) => [x + s * 1.51 * Math.sin(pi * t) ** 1.44, H + 2.54 - 2.6 * t, z + dz]),
        0.044,
        gold,
      )
  }
  let top = H + scale * 3.08
  spire(x, top, z, 0.29 * scale)
  orb([x, H + 1.18, z], [0.47, 1.01, 0.37], glass, null, 'nut')
  for (let d of [-1, 1]) {
    for (let k of [-1, 1])
      for (let j = 0; j < 4; j++) {
        let u = x + k * (0.62 + j * 0.169),
          Y = H + 0.96 - j * 0.23
        line(
          [
            [u, Y, z],
            [u, Y - 0.49, z],
          ],
          0.016,
          brass,
        )
        orb([u, Y - 0.54, z], [0.067, 0.152, 0.067], j % 2 ? light : glass, null, 'nut')
      }
    quad(
      [x, H + 1.95, z + d * 0.364],
      [x + 0.26, H + 1.17, z + d * 0.376],
      [x, H + 0.62, z + d * 0.364],
      [x - 0.26, H + 1.17, z + d * 0.376],
      0xafffe9,
      0x0fa995,
    )
  }
  for (let s of [-1, 1])
    line(
      [
        [x, H + 2.31, z + 0.25],
        [x + s * 0.62, H + 1.18, z + 0.25],
        [x, H + 0.07, z + 0.25],
      ],
      0.067,
      light,
    )
}
function pavilion(x, z, r, h) {
  const n = 12,
    pt = (a, w, y) => [x + Math.sin(a) * w, y, z + Math.cos(a) * w]
  for (let i = 0; i < 3; i++)
    cyl([x, i * 0.135 + 0.064, z], r * (1.12 - i * 0.054), 0.135, i == 1 ? gold : pearl, 48)
  for (let i = 0; i < n; i++) {
    let a = ((i + 0.5) * tau) / n,
      [X, , Z] = pt(a, 0.78 * r, 0)
    if (i % 3 !== 1) pillar(X, Z, h, 0.26)
    function point(u, t) {
      let rad = r * (1.08 - 0.98 * t ** 0.84 + 0.052 * Math.sin(t * tau))
      let y = h + r * (0.04 + 0.92 * t ** 1.84 + 0.091 * Math.cos(u * tau) * (1 - t) ** 5)
      return pt(a + (tau * u) / n, rad, y)
    }
    for (let j = 0; j < 6; j++) {
      let u = j / 6
      strip(
        18,
        (t) => [point(u, t), point(u + 1 / 6, t)],
        (k) => [0x259992, 0x16857f, 0x0e706e, 0x19857d, 0x279d91, 0x3fb395][j],
      )
      for (let m = 0; m < 7; m++) {
        let f = (v) => point(u + v / 6, 0.035 + m * 0.098 + 0.029 * Math.sin(v * pi))
        line(arc(3, f), 0.021, 0x57b9a1)
      }
    }
    line(
      arc(24, (t) => point(0, t)),
      0.079,
      light,
    )
    line(
      arc(14, (u) => point(u, 0)),
      0.105,
      light,
    )
    for (let j = 0; j < 2; j++)
      line(
        arc(10, (u) => {
          let p = point(u, 0)
          p[1] -= 0.13 + j * 0.12
          return p
        }),
        0.095,
        j ? gold : ink,
      )
    let b = point(0, 0)
    spire(b[0], b[1], b[2], 0.132)
    if (i % 2 === 0) pendant(b[0], b[1] - 0.58, b[2], 0.245)
  }
  cyl([x, h - 0.15, z], r * 0.86, 0.26, dark, 36)
  loop([x, h - 0.28, z], r * 0.77, 0.09, light, 48)
  spire(x, h + r * 0.93, z, 0.56)
  ambientShade(x, 0.414, z, r * 2, r * 2, 0.7)
}
function seat(x, z) {
  for (let k = -2; k <= 2; k++)
    box([x + k * 0.118, 0.5, z], [0.106, 0.076, 2.54], k % 2 ? 0xbd683d : 0xda9150)
  for (let y of [0.73, 0.9, 1.07]) box([x - 0.26, y, z], [0.071, 0.146, 2.5], 0xba673c)
  for (let s of [-1, 1]) {
    let Z = z + s * 0.94
    box([x, 0.24, Z], [0.44, 0.49, 0.1], dark)
    box([x - 0.28, 0.74, Z], [0.084, 0.8, 0.09], ink)
    box([x, 0.72, Z], [0.61, 0.054, 0.093], gold)
    box([x + 0.245, 0.6, Z], [0.047, 0.25, 0.08], dark)
  }
  ambientShade(x, 0.033, z, 1.52, 3.5, 0.52)
}
function lamp(x, z, s) {
  cyl([x, 1.52, z], 0.084, 3.04, ink, 9, 0.72)
  for (let [y, r, h, c] of [
    [0.21, 0.2, 0.42, green],
    [0.45, 0.21, 0.08, gold],
    [0.55, 0.135, 0.15, ink],
    [2.35, 0.112, 0.12, light],
    [3, 0.13, 0.13, light],
  ])
    cyl([x, y, z], r, h, c, 8)
  spire(x, 3.03, z, 0.109)
  line(
    arc(13, (t) => [x + s * 0.69 * t, 2.42 + 0.67 * Math.sin(t * 2.08), z]),
    0.044,
    gold,
  )
  rod([x + s * 0.69, 3.02, z], [x + s * 0.69, 2.8, z], 0.035, ink)
  pendant(x + s * 0.68, 2.72, z, 0.216)
}
function banner(x, z, s) {
  const X = x + s * 0.61
  cyl([x, 2.1, z], 0.057, 4.2, ink, 9)
  rod([x, 3.84, z], [x + 1.27 * s, 3.84, z], 0.047, gold)
  spire(x, 4.07, z, 0.1)
  function pos(u, v, off = 0) {
    return [X + u, 3.78 - v + (Math.abs(u) * 0.7 * v) / 2, z + Math.sin(3 * v) * 0.067 + off]
  }
  for (let k = 0; k < 12; k++) {
    const a = (1.97 * k) / 12,
      b = (1.97 * (k + 1)) / 12
    quad(pos(-0.49, a), pos(0.49, a), pos(0.49, b), pos(-0.49, b), k == 11 || k === 0 ? light : 0x0e8e85)
  }
  for (let d of [-1, 1]) {
    for (let m of [-1, 1])
      line(
        arc(12, (t) => pos(m * 0.328 * Math.sin(pi * t) ** 1.22, 0.34 + t * 1.24, d * 0.043)),
        0.019,
        light,
      )
    for (let j = -1; j <= 1; j++) {
      let end = pos(0.22 * j, 0.73 + Math.abs(j) * 0.17, d * 0.062)
      quad(
        pos(0, 1.28, d * 0.062),
        pos(0.14 * j - 0.08, 0.99, d * 0.062),
        end,
        pos(0.14 * j + 0.08, 0.99, d * 0.062),
        pearl,
      )
    }
  }
}
export function architecture() {
  for (let z of [8, -35, 40]) arch(z)
  pavilion(0, 73, 6.6, 5.3)
  pavilion(-10, 34.8, 4.26, 4.4)
  pavilion(9, -4.25, 4.34, 4.55)
  pavilion(-11, -38, 4.6, 4.15)
  for (let z of [-63, -50, -28, -16, 3, 15, 26, 45, 61]) {
    let x = path(z)
    seat(x - 2.04, z)
    lamp(x - 2.87, z + 1.9, 1)
    if (z < 0 || z > 32) lamp(x + 2.86, z - 2, -1)
  }
  for (let s of [-1, 1]) {
    for (let z of [-50, -28, -3, 29, 52]) banner(path(z) + s * 3.01, z, -s)
    for (let z = -66; z < 72; z += 11) lamp(17.86 * s, z, -s)
  }
  for (let z = -1; z < 30; z += 5) {
    let x = path(z) + 3.5 + 5.46 + 1.4 * Math.cos((z - 11) * 0.27) + 0.9
    cyl([x, 0.31, z], 0.83, 0.79, 0x23988c, 12, 1.25)
    for (let y of [0.09, 0.59, 0.73]) loop([x, y, z], 0.84 + 0.26 * y, 0.07, light, 12)
    bush(x, 0.78, z, 0.84)
    flowers(x, 0.94, z, 18)
  }
}
