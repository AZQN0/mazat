import {
  T,
  scene,
  box,
  rod,
  arc,
  line,
  cyl,
  loop,
  orb,
  tri,
  quad,
  strip,
  rnd,
  pick,
  C,
  V,
  pi,
  tau,
  path,
  pearl,
  stone,
  light,
  gold,
  ink,
  green,
  dark,
  blue,
  clock,
  ambientShade,
} from './kit.js'
export const poolWidth = (z) => 5.45 + 1.4 * Math.cos((z - 11) * 0.27)
const tile = [0xe5d5bc, 0xf8e2c6, 0xe3cfb4, 0xeddcbe, 0xf0e1ca, 0xead8c0]
function ribbon(z0, z1, getLeft, getRight, y, col, n = 120) {
  strip(
    n,
    (t) => {
      const z = z0 + (z1 - z0) * t
      return [
        [getLeft(z), y, z],
        [getRight(z), y, z],
      ]
    },
    col,
  )
}
function edge(z0, z1, fn, y, h, w, col, n = 80) {
  const pts = arc(n, (t) => {
    let z = z0 + (z1 - z0) * t
    return [fn(z), y, z]
  })
  for (let i = 1; i <= n; i++) {
    let [x, , z] = pts[i],
      dx = x - pts[i - 1][0],
      dz = z - pts[i - 1][2]
    box([x - dx / 2, y, z - dz / 2], [w, h, Math.hypot(dx, dz) + 0.02], col, [0, Math.atan2(dx, dz), 0])
  }
}
export function deck() {
  // Elevated viaduct and rounded garden perimeter.
  box([0, -1.5, 0], [38, 2.8, 144], 0xdfdbc3)
  for (let s of [-1, 1]) {
    cyl([0, -1.5, s * 72], 19, 2.8, 0xdfdbc3, 80)
    for (let y of [-2.85, -2.45, -0.5])
      box([19.06 * s, y, 0], [0.18, 0.14, 144], y === -0.5 ? gold : dark)
    for (let z = -64; z < 73; z += 16) {
      cyl([s * 11, -18, z], 1.7, 31, 0xb0b7b3, 10, 1.8)
      for (let i of [-1, 1]) rod([s * 11, -11, z], [s * 17, -2.9, z + i * 6], 0.75, 0xede5d0, 'cyl')
    }
  }
  box([0, -0.075, 0], [38, 0.12, 144], 0xd8cbb1)
  for (let s of [-1, 1]) {
    cyl([0, -0.075, s * 72], 19, 0.12, 0xd8cbb1, 80)
    for (let radius of [9, 13, 16.5, 18.5])
      line(
        arc(56, (t) => [radius * Math.cos(pi * t), 0.003, s * (72 + radius * Math.sin(pi * t))]),
        0.032,
        gold,
      )
    // Continuous outside path with rail, stone coping and regular piers.
    for (let x of [14.05, 14.28, 17.65])
      box([s * x, 0.009, 0], [0.092, 0.028, 144], x == 14.05 ? green : gold)
    function rail(a, b, i) {
      for (let y of [0.13, 0.38, 0.93, 1.08])
        rod([a[0], y, a[1]], [b[0], y, b[1]], y === 1.08 ? 0.052 : 0.03, y === 1.08 ? gold : dark)
      cyl([a[0], 0.56, a[1]], 0.065, 1.12, dark, 7)
      if (i % 4 === 0) {
        cyl([a[0], 0.5, a[1]], 0.18, 1, stone, 6)
        cyl([a[0], 1.05, a[1]], 0.2, 0.16, gold, 6)
        orb([a[0], 1.24, a[1]], [0.13, 0.21, 0.13], light, null, 'nut')
      }
    }
    for (let i = 0; i < 72; i++)
      if (s < 0 || i < 25 || i > 27) rail([s * 18.54, 2 * i - 72], [s * 18.54, 2 * i - 70], i)
    let cap = (t) => [18.54 * Math.cos(t * pi), s * (72 + 18.54 * Math.sin(t * pi))]
    for (let i = 0; i < 32; i++) rail(cap(i / 32), cap((i + 1) / 32), i)
  }
  ribbon(
    -72,
    72,
    (z) => path(z) - 3.36,
    (z) => path(z) + 3.36,
    0.002,
    0xc6b89f,
  )
  for (let i = -72; i < 72; i++) {
    for (let j = 0; j < 7; j++) {
      let l = Math.max(-3, j - 3 - (i % 2 ? 0.5 : 0)),
        r = Math.min(3, j - 2 - (i % 2 ? 0.5 : 0))
      if (l === r) continue
      let a = i + 0.009,
        b = i + 0.991
      quad(
        [path(a) + l + 0.01, 0.012, a],
        [path(a) + r - 0.01, 0.012, a],
        [path(b) + r - 0.01, 0.012, b],
        [path(b) + l + 0.01, 0.012, b],
        pick(tile),
      )
    }
  }
  for (let s of [-1, 1]) {
    for (let [a, b, c] of [
      [2.65, 2.73, 0x469c92],
      [2.78, 2.82, gold],
      [3, 3.23, 0x3b8780],
      [3.23, 3.3, light],
    ]) {
      ribbon(
        -72,
        72,
        (z) => path(z) + s * a,
        (z) => path(z) + s * b,
        0.022,
        c,
        180,
      )
    }
    for (let z = -71; z < 72; z += 1)
      box([path(z) + s * 3.12, 0.024, z], [0.123, 0.008, 0.123], light, [0, pi / 4, 0])
  }
  for (let z = -65; z < 71; z += 14) {
    let x = path(z)
    for (let r of [0.57, 0.68, 1.04]) loop([x, 0.024, z], r, 0.018, r === 0.68 ? green : gold, 32)
    for (let i = 0; i < 8; i++) {
      let a = (i * pi) / 4,
        f = (r, d = 0) => [x + r * Math.cos(a + d), 0.028, z + r * Math.sin(a + d)]
      quad(f(0.12), f(0.41, -0.25), f(0.55), f(0.41, 0.25), i % 2 ? gold : green)
      quad(f(0.67), f(0.82, -0.11), f(1), f(0.82, 0.11), 0xca9857)
    }
  }
  for (let [s, from, to] of [
    [-1, -69, -41],
    [1, -68, -43],
    [-1, -34, -7],
    [1, -34, -9],
    [-1, 1, 32],
    [-1, 38, 68],
    [1, 36, 68],
  ]) {
    const inner = (z) => path(z) + s * 3.61,
      outer = (z) => s * 13.45
    ribbon(from, to, inner, outer, 0.39, 0x80ba55)
    for (let fn of [inner, outer]) {
      edge(from, to, fn, 0.16, 0.42, 0.28, 0xe7cf9f, 28)
      edge(from, to, fn, 0.4, 0.088, 0.39, pearl, 28)
      edge(from, to, fn, 0.25, 0.052, 0.32, gold, 28)
    }
    for (let z of [from, to]) {
      let x = (inner(z) + outer(z)) * 0.5
      box([x, 0.2, z], [Math.abs(inner(z) - outer(z)), 0.45, 0.35], stone)
    }
    for (let z = from + 0.5; z < to - 0.3; z += 0.42) {
      let x = inner(z) + s * rnd(0.32, 1)
      bush(x, 0.38, z, rnd(0.28, 0.72))
      if (rnd() < 0.55) bush(outer(z) - s * 0.63, 0.38, z, rnd(0.42, 0.95))
    }
    for (let z = from + 1.9; z < to; z += 4.3) {
      let w = Math.abs(outer(z) - inner(z))
      if (w > 3.3)
        orb(
          [inner(z) + w * s * 0.54, 0.27, z],
          [w * 0.39, 0.51, 1.74],
          pick([0x93c947, 0x76b54a, 0x88c24c]),
          null,
          'clump',
        )
    }
    for (let i = 0; i < 2400; i++) {
      let z = rnd(from + 0.18, to - 0.18),
        x = rnd(inner(z) + s * 0.26, outer(z) - s * 0.26)
      grass(x, 0.39, z, rnd(0.1, 0.42))
    }
    for (let z = from + 0.7; z < to - 0.5; z += 1.21) {
      const x = inner(z) + s * rnd(0.13, 0.32)
      flowers(x, 0.44, z, 12)
      flowers(outer(z) - s * 0.28, 0.43, z, 6)
    }
  }
  fountain()
}
const leaves = [0x287d48, 0x48a64e, 0x8ec943, 0x98d447, 0x5bc15a, 0x318d50]
export function grass(x, y, z, h) {
  let c = pick(leaves)
  for (let a of [rnd(0, 3), rnd(3, 6)]) {
    let dx = Math.cos(a) * h,
      dz = Math.sin(a) * h
    tri(
      [x - 0.12 * dz, y, z + 0.12 * dx],
      [x + 0.12 * dz, y, z - 0.12 * dx],
      [x + dx * 0.54, y + h, z + dz * 0.54],
      0x32814a,
      c,
      0xc1e659,
    )
  }
}
export function bush(x, y, z, r) {
  const c = pick(leaves)
  orb([x, y + r * 0.29, z], [r * 0.91, 0.64 * r, r * 0.9], c, null, 'clump')
  for (let i = 0; i < 24; i++) {
    let a = rnd(0, tau),
      h = rnd(0.5, 1.34) * r,
      dx = Math.cos(a) * r,
      dz = Math.sin(a) * r
    let f = (t, j, k) => [x + dx * t - dz * j, y + h * k, z + dz * t + dx * j]
    quad(
      f(0.15, 0, 0.12),
      f(0.62, -0.21, 0.84),
      f(1.15, 0, 1.05),
      f(0.64, 0.22, 0.77),
      c,
      pick([0xadda48, 0x87d84b, 0x72c94b]),
    )
  }
}
export function flowers(x, y, z, count) {
  let c = pick([0xff7e67, 0xffcc35, 0xfffbda, 0xff9e56, 0xa890ff, 0xff7da9])
  for (let i = 0; i < count; i++) {
    let X = x + rnd(-0.2, 0.2),
      Z = z + rnd(-0.52, 0.52),
      Y = y + rnd(0.23, 0.67)
    let r = rnd(0.048, 0.103)
    tri([X - 0.02, y, Z], [X + 0.02, y, Z], [X, Y, Z], 0x498337)
    orb([X, Y, Z], [r, 0.74 * r, r], c, null, 'nut')
    if (i % 2 === 0) orb([X, Y + r * 0.54, Z], [r * 0.43, r * 0.45, r * 0.43], 0xfff189, null, 'nut')
  }
}
function fountain() {
  const a = -4,
    b = 29.5,
    inside = (z) => path(z) + 3.47,
    outside = (z) => inside(z) + poolWidth(z)
  for (let fn of [inside, outside]) {
    edge(a, b, fn, 0.15, 0.34, 0.34, 0xe4cda1, 60)
    edge(a, b, fn, 0.342, 0.118, 0.48, pearl, 60)
    edge(a, b, fn, 0.198, 0.058, 0.38, blue, 60)
  }
  for (let z of [a, b]) box([inside(z) + poolWidth(z) / 2, 0.195, z], [poolWidth(z), 0.39, 0.46], stone)
  const pos = [],
    uv = []
  for (let i = 0; i < 160; i++) {
    for (let [k, j] of [
      [0, 0],
      [0, 1],
      [1, 1],
      [0, 0],
      [1, 1],
      [1, 0],
    ]) {
      let z = a + ((b - a) * (i + j)) / 160
      pos.push(inside(z) + k * poolWidth(z), 0.235, z)
      uv.push(k, z)
    }
  }
  let g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  const water = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { time: clock },
    vertexShader: `varying vec3 p;varying vec2 v;
 void main(){p=position;v=uv;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying vec3 p;varying vec2 v;uniform float time;
 void main(){
  float a=sin(15.*p.x+time+sin(6.*p.z))+sin(p.z*33.+time*2.+sin(9.*p.x))+sin(p.z*54.-time*2.3+sin(p.x*12.));
  float f=min(v.x,1.-v.x);
  vec3 base=mix(vec3(.37,.94,.87),vec3(.025,.63,.75),smoothstep(.01,.36,f));
  base+=.021*a+pow(1.-normalize(cameraPosition-p).y,4.)*.17;
  float wave=sin(49.*f+time*1.6+.8*a);
  base=mix(base,vec3(.68,.86,.98),1.-exp(-.000052*dot(cameraPosition-p,cameraPosition-p)));gl_FragColor=vec4(mix(base,vec3(.96,1.,1.),max(smoothstep(2.67,2.94,a),smoothstep(.9,.99,wave)*.64*(1.-smoothstep(.04,.13,f)))),1.);gl_FragColor.rgb=sRGBTransferEOTF(gl_FragColor).rgb;
 }`,
  })
  scene.add(new T.Mesh(g, water))
  for (let i = 0; i < 15; i++) {
    let z = -2 + i * 2.08,
      x = outside(z) - 0.79
    let points = arc(24, (t) => [
      x - 2 * t,
      0.22 + Math.sin(pi * t) * (0.6 + 0.66 * Math.sin(i * 0.63) ** 2),
      z,
    ])
    line(points, 0.019, 0xbfffff)
    for (let r of [0.16, 0.29, 0.44]) loop([x - 2, 0.244, z], r, 0.009, 0xdbfffc, 20)
    for (let j = 0; j < 12; j++)
      orb(
        [x - 2 + rnd(-0.2, 0.2), rnd(0.22, 0.38), z + rnd(-0.17, 0.17)],
        [0.035, 0.055, 0.036],
        0xffffff,
        null,
        'nut',
      )
    for (let j = 0; j < 6; j++) {
      let X = inside(z) + rnd(0.35, 1.62),
        Z = z + rnd(-0.62, 0.62)
      cyl([X, 0.251, Z], rnd(0.1, 0.32), 0.02, pick([0x51b37b, 0x87ce56, 0x2e9f72]), 10)
      if (j == 2)
        for (let q = 0; q < 8; q++)
          orb(
            [X + 0.073 * Math.sin(q * 0.785), 0.34, Z + 0.073 * Math.cos(q * 0.785)],
            [0.054, 0.128, 0.054],
            0xffaec3,
            [0.65, q * 0.785, 0],
            'nut',
          )
    }
  }
}
