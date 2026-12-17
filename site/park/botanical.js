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
import { bush, flowers, grass } from './garden.js'

function leaf(x, y, z, a, len, height, width, color) {
  const pos = (t, j) => {
    const w = j * width * Math.sin(pi * t) ** 0.8
    return [
      x + len * t * Math.sin(a) + w * Math.cos(a),
      y + t * height + 0.36 * len * Math.sin(t * pi) - Math.abs(w) * 0.38,
      z + len * t * Math.cos(a) - w * Math.sin(a),
    ]
  }
  for (let s of [-1, 1])
    strip(
      6,
      (t) => [pos(t, 0), pos(t, s)],
      (t) => C(color).multiplyScalar((s == 1 ? 1.05 : 0.72) * (0.51 + t * 0.119)),
    )
  line(
    arc(5, (t) => pos(t, 0)),
    0.012,
    0xb5d958,
  )
}
function lily(x, y, z, h, r) {
  let angle = rnd(0, tau)
  const stalk = (t) => [x + Math.sin(t * 2.3) * 0.39 * r, y + t * h, z + Math.cos(t * 3.1) * 0.32 * r]
  line(arc(10, stalk), 0.047 * r, 0x4e9060)
  for (let i = 0; i < 7; i++)
    leaf(
      ...stalk(i * 0.06),
      angle + i * 2.41,
      r * rnd(0.56, 1.14),
      r * rnd(0.25, 0.82),
      0.22 * r,
      pick([0x57bf58, 0x199872, 0x53ac5c]),
    )
  const [X, Y, Z] = stalk(1)
  for (let j = 0; j < 9; j++) {
    let a = (j * tau) / 9,
      scale = r * (j % 2 ? 0.94 : 0.67)
    function face(t, s) {
      let w = scale * s * 0.27 * Math.sin(pi * t) ** 0.67,
        dist = scale * (0.06 + 0.79 * t)
      return [
        X + Math.cos(a) * dist - Math.sin(a) * w,
        Y + scale * (0.51 * t + 0.13 * Math.sin(t * tau)) + (j % 2 ? 0 : 0.17) * r - 0.12 * Math.abs(w),
        Z + Math.sin(a) * dist + Math.cos(a) * w,
      ]
    }
    for (let s of [-1, 1])
      strip(
        9,
        (t) => [face(t, 0), face(t, s)],
        (k) => C(0xff951f).lerp(C(s === 1 ? 0xffface : 0xffe49a), Math.min(1, k / 6)),
      )
    const head = [X + Math.cos(a) * 0.22 * r, Y + r * 0.42, Z + Math.sin(a) * 0.22 * r]
    rod([X, Y, Z], head, 0.012 * r, 0xf19737)
    orb(head, [0.04 * r, 0.077 * r, 0.04 * r], 0xffce38, null, 'nut')
  }
  orb([X, Y + r * 0.29, Z], [r * 0.16, r * 0.32, r * 0.16], 0xffd348, null, 'nut')
}
function conservatory() {
  const x = 0,
    z = -73,
    R = 8.5
  // Woven shell of the glass garden at the north loop.
  const point = (a, t) => [
    x + R * Math.sin(a) * Math.cos(t),
    0.4 + 7.1 * Math.sin(t),
    z + R * Math.cos(a) * Math.cos(t),
  ]
  const glass = []
  cyl([x, 0.14, z], R + 0.31, 0.32, pearl, 68)
  loop([x, 0.38, z], R, 0.113, gold, 72)
  for (let i = 0; i < 24; i++) {
    let a = (i * tau) / 24,
      b = ((i + 1) * tau) / 24
    line(
      arc(25, (t) => point(a, ((i % 12 === 0 ? 0.375 + 0.625 * t : t) * pi) / 2)),
      i % 3 ? 0.06 : 0.148,
      i % 3 ? gold : pearl,
    )
    for (let j = 0; j < 8; j++) {
      if ((i === 23 || i === 0 || i === 11 || i === 12) && j <= 2) continue
      let p = point(a, (j * pi) / 16),
        q = point(a, ((j + 1) * pi) / 16),
        r = point(b, (j * pi) / 16),
        s = point(b, ((j + 1) * pi) / 16)
      glass.push(...p, ...q, ...r, ...r, ...q, ...s)
      rod(p, r, 0.045, pearl)
      if (j < 5) rod(p, s, 0.025, light)
    }
  }
  let geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(glass, 3))
  geometry.computeVertexNormals()
  scene.add(
    new T.Mesh(
      geometry,
      new T.MeshPhongMaterial({
        color: 0x88e4eb,
        shininess: 60,
        specular: 0xfff9c9,
        transparent: true,
        depthWrite: false,
        opacity: 0.32,
        side: T.DoubleSide,
      }),
    ),
  )
  for (let i = 0; i < 10; i++)
    cyl([0, 7.53 + i * 0.19, z], 1.8 - 0.155 * i, 0.2, i % 3 ? green : light, 20, 0.93)
  orb([0, 9.7, z], [0.47, 0.82, 0.47], 0x65efdb, null, 'nut')
  cyl([0, 10.98, z], 0.26, 1.85, gold, 8, 0.03)
  for (let s of [-1, 1]) {
    cyl([4 * s, 0.58, z], 2.62, 0.58, green, 24)
    loop([4 * s, 0.91, z], 2.62, 0.085, gold, 44)
    for (let i = 0; i < 9; i++)
      lily(4 * s + rnd(-1.5, 1.5), 0.86, z + rnd(-1.55, 1.55), rnd(1, 3.7), rnd(0.66, 1.52))
  }
  for (let j = 0; j < 4; j++)
    for (let s of [-1, 1]) box([0, 0.07 * j, z + s * (R + 1.2 - j * 0.34)], [4.3, 0.12, 0.34], pearl)
}
function theatre() {
  // Stepped seating facing the bandstand with a break for the promenade.
  for (let j = 0; j < 5; j++) {
    let r = 8.25 + j * 0.94
    for (let s of [-1, 1]) {
      let pos = (t, d, y) => [
        s * (r + d) * Math.sin(0.24 + t * 1.15),
        y,
        73 + (r + d) * Math.cos(0.24 + t * 1.15),
      ]
      let y = 0.38 + j * 0.34
      strip(40, (t) => [pos(t, 0, y), pos(t, 0.93, y)], j % 2 ? stone : pearl)
      strip(40, (t) => [pos(t, 0, y), pos(t, 0, 0)], 0xc29964)
      strip(40, (t) => [pos(t, 0.93, y), pos(t, 0.93, 0)], stone)
      for (let t of [0, 1]) quad(pos(t, 0, 0), pos(t, 0.93, 0), pos(t, 0.93, y), pos(t, 0, y), stone)
      for (let k = 0; k < 4; k++)
        line(
          arc(32, (t) => pos(t, k * 0.105 + 0.09, y + 0.035)),
          0.064,
          k === 0 ? gold : 0xad6432,
        )
    }
  }
}
function vines(x, y, z, len) {
  for (let j = 0; j < 4; j++) {
    const start = x + rnd(-0.42, 0.42),
      l = len * rnd(0.54, 1.14)
    let pt = (t) => [
      start + 0.105 * Math.sin(t * 7.6),
      y - t * l,
      z + Math.sin(t * 4.16) * 0.18 + j * 0.09,
    ]
    line(arc(9, pt), 0.018, 0x387546)
    for (let i = 0; i < 14; i++) {
      let [X, Y, Z] = pt(i / 14),
        s = (i % 2 ? -1 : 1) * rnd(0.106, 0.24)
      quad(
        [X, Y, Z],
        [X + 0.2 * s, Y - 0.13, Z + 0.073],
        [X + s, Y - 0.21, Z + 0.09],
        [X + s, Y - 0.05, Z - 0.013],
        pick([0x419556, 0x5fbb5e, 0x97cd4c]),
      )
    }
    orb(pt(1), [0.05, 0.112, 0.052], 0xffba5f, null, 'nut')
  }
}
export function details() {
  conservatory()
  theatre()
  for (let z of [-65, -53, -46, -30, -21, -13, 5, 13, 23, 30, 43, 54, 62])
    for (let s of [-1, 1]) {
      if (s === 1 && z > 0 && z < 36) continue
      let x = path(z) + s * 6.88
      for (let j = 0; j < 10; j++) {
        let X = x + rnd(-1.8, 1.8),
          Z = z + rnd(-1.9, 1.9)
        if (j < 3) lily(X, 0.39, Z, rnd(0.9, 2.2), rnd(0.46, 1.05))
        if (j < 6) bush(X, 0.43, Z, rnd(0.48, 1))
        for (let k = 0; k < 4; k++)
          leaf(
            X,
            0.43,
            Z,
            rnd(0, tau),
            rnd(0.55, 1.2),
            rnd(0.25, 1.1),
            0.15,
            pick([0x83bb47, 0x348955, 0x259661]),
          )
      }
      for (let k = 0; k < 16; k++) {
        let X = x - s * rnd(1.25, 2.61),
          Z = z + rnd(-2, 2)
        flowers(X, 0.45, Z, 6)
      }
    }
  for (let [x, z, r, h] of [
    [9, -4.25, 4.34, 4.55],
    [-10, 34.8, 4.26, 4.4],
    [-11, -38, 4.6, 4.15],
    [0, 73, 6.6, 5.3],
  ]) {
    for (let i = 0; i < 12; i += 2)
      vines(x + Math.sin((i * pi) / 6) * r, h, z + Math.cos((i * pi) / 6) * r, rnd(0.69, 1.77))
    for (let r2 of [0.88, 1, 2.7, 2.82]) loop([x, 0.421, z], r2, 0.034, r2 % 1 ? gold : green, 42)
  }
  for (let z of [8, 40, -35]) {
    for (let s of [-1, 1]) vines(path(z) + s * 5.12, 4.5, z - 0.18, 1.37)
  }
  for (let z of [1, 7, 11, 15, 19, 23, 26]) {
    let X = path(z) + 3.48
    lily(X + 0.54, 0.18, z, rnd(0.5, 1.06), rnd(0.35, 0.57))
  }
  // The leaves on the ground echo the pink canopy, including the windward side.
  for (let z of [-22, 13, 54])
    for (let j = 0; j < 110; j++) {
      let Z = z + rnd(-4.5, 4.5),
        x = path(Z) + rnd(-2.78, 1.18),
        d = rnd(0.022, 0.078)
      orb(
        [x, 0.041, Z],
        [0.53 * d, 0.009, d],
        pick([0xee91a3, 0xffb9af, 0xffdaa4]),
        [0, rnd(0, pi), 0],
        'nut',
      )
    }
  petals()
}
function petals() {
  let geom = new T.BufferGeometry(),
    arr = []
  for (let i = 0; i < 1580; i++) arr.push(rnd(-16, 16), rnd(0, 10), rnd(-83, 83))
  geom.setAttribute('position', new T.Float32BufferAttribute(arr, 3))
  let mat = new T.ShaderMaterial({
    uniforms: { time: clock },
    transparent: true,
    depthWrite: false,
    vertexShader: `uniform float time;varying float theta;varying float opacity;
 void main(){vec3 p=position;theta=time*.9+p.x*2.+p.z;
 p.y=mod(p.y-time*(.33+.14*sin(p.z)),10.);
 p.x+=1.8*sin(.52*theta)+.45*sin(theta*1.9);p.z+=.56*sin(theta*.68);
 vec4 view=modelViewMatrix*vec4(p,1.);
 opacity=smoothstep(.12,.7,p.y)*(1.-smoothstep(14.,39.,-view.z));
 gl_Position=projectionMatrix*view;gl_PointSize=clamp(61./-view.z,1.,17.);}`,
    fragmentShader: `varying float theta;varying float opacity;
 void main(){vec2 t=gl_PointCoord-.5;t=mat2(cos(theta),sin(theta),-sin(theta),cos(theta))*t;
 t.y*=1.56+.6*cos(theta*1.3);
 float alpha=1.-smoothstep(.28,.5,length(t));
 gl_FragColor=vec4(1.,.59+.24*sin(theta*2.),.54,alpha*opacity);
 }`,
  })
  scene.add(new T.Points(geom, mat))
}
