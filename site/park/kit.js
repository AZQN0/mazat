import { paint } from './paint.js'
import * as T from 'three'
export { T }
export const scene = new T.Scene(),
  V = (...v) => new T.Vector3(...v),
  C = (c) => new T.Color(c),
  pi = Math.PI,
  tau = 2 * pi
let seed = 9532
export function rnd(a = 0, b = 1) {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
  return a + ((b - a) * seed) / 4294967296
}
export const pick = (a) => a[Math.floor(rnd(0, a.length))],
  clock = { value: 0 }
const geo = {
  decal: new T.PlaneGeometry(),
  box: new T.BoxGeometry(),
  round: new T.SphereGeometry(1, 12, 8),
  nut: new T.IcosahedronGeometry(1, 0),
  clump: new T.IcosahedronGeometry(1, 1),
  cyl: new T.CylinderGeometry(1, 1, 1, 12),
  stick: new T.CylinderGeometry(1, 1, 1, 5, 1, true),
  tip: new T.ConeGeometry(1, 1, 8),
  twig: new T.CylinderGeometry(0.56, 1, 1, 7),
}
const batches = new Map(),
  yAxis = V(0, 1, 0),
  mat = new T.MeshLambertMaterial({ side: T.DoubleSide })
const farMat = new T.MeshBasicMaterial(),
  triMat = mat.clone()
triMat.vertexColors = true
mat.onBeforeCompile = triMat.onBeforeCompile = paint
const decalMat = new T.MeshLambertMaterial({
  polygonOffset: true,
  polygonOffsetFactor: -1,
  polygonOffsetUnits: -1,
})
decalMat.onBeforeCompile = paint
let obstacle = null,
  decorative = false
export function decorate(draw) {
  const previous = decorative
  decorative = true
  try {
    draw()
  } finally {
    decorative = previous
  }
}
// Local Z faces away from the painted surface, local X follows the stroke.
export function marking(p, w, h, color, normal = [0, 1, 0], along = [1, 0, 0]) {
  const n = V(...normal),
    u = V(...along).normalize(),
    v = V().crossVectors(n, u)
  const q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(u, v, n))
  add('decal', p, [w, h, 1], color, q)
}
export function stripe(a, b, width, color, normal) {
  const direction = V(...b).sub(V(...a))
  marking(
    V(...a)
      .lerp(V(...b), 0.5)
      .toArray(),
    direction.length(),
    width,
    color,
    normal,
    direction.toArray(),
  )
}
export function batchObstacle(b) {
  obstacle = b
}
function add(kind, p, s, color, rot, far = false) {
  let key = (far ? 'sky' : '') + kind + (far ? '' : ':' + Math.floor(p[2] / 32))
  if (decorative) key += ':decor'
  if (obstacle) key += ':gate:' + obstacle.z
  if (!batches.has(key)) batches.set(key, { obstacle, decorative, g: geo[kind], far, items: [] })
  let q = rot?.isQuaternion
    ? rot
    : new T.Quaternion().setFromEuler(new T.Euler(...(rot || [0, 0, 0]), 'YXZ'))
  batches.get(key).items.push([new T.Matrix4().compose(V(...p), q, V(...s)), C(color)])
}
export const box = (p, s, c, r, far) => add('box', p, s, c, r, far)
export const orb = (p, s, c, r, kind = 'round') => add(kind, p, s, c, r)
export const cyl = (p, r, h, c, n = 16, top = 1, far = false) => {
  let key = 'tube' + n + '-' + top
  if (!geo[key]) geo[key] = new T.CylinderGeometry(top, 1, 1, n)
  add(key, p, [r, h, r], c, null, far)
}
export function rod(a, b, r, c, kind = 'stick') {
  let v = V(...b).sub(V(...a)),
    len = v.length()
  if (len > 0.0001)
    add(
      kind,
      V(...a)
        .addScaledVector(v, 0.5)
        .toArray(),
      [r, len, r],
      c,
      new T.Quaternion().setFromUnitVectors(yAxis, v.normalize()),
    )
}
export function line(points, r, c, type) {
  for (let i = 1; i < points.length; i++) rod(points[i - 1], points[i], r, c, type)
}
export const arc = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n, i))
export function loop(p, r, t, c, n = 40) {
  line(
    arc(n, (a) => [p[0] + r * Math.sin(tau * a), p[1], p[2] + r * Math.cos(tau * a)]),
    t,
    c,
  )
}
let points = [],
  cols = []
export function tri(a, b, d, col, c2 = col, c3 = col) {
  points.push(...a, ...b, ...d)
  for (let c of [col, c2, c3]) {
    let k = C(c)
    cols.push(k.r, k.g, k.b)
  }
}
export function quad(a, b, c, d, col, e = col) {
  tri(a, b, c, col, col, e)
  tri(a, c, d, col, e, e)
}
export function strip(n, fn, color) {
  let [a, b] = fn(0)
  for (let i = 1; i <= n; i++) {
    let [c, d] = fn(i / n),
      col = typeof color === 'function' ? color(i) : color
    quad(a, b, d, c, col)
    a = c
    b = d
  }
}
export function path(z) {
  return Math.sin((z - 5) * 0.092) * 3.35 + Math.sin(z * 0.026) * 1.3
}
export const stone = 0xffebc4,
  pearl = 0xfff5d2,
  gold = 0xeaaa45,
  light = 0xffda77,
  ink = 0x164150,
  dark = 0x144449,
  green = 0x14867c,
  blue = 0x329e99
export function finish() {
  for (let { g, items, far, obstacle, decorative } of batches.values()) {
    const obj = new T.InstancedMesh(g, far ? farMat : g === geo.decal ? decalMat : mat, items.length)
    items.forEach(([m, c], i) => {
      obj.setMatrixAt(i, m)
      obj.setColorAt(i, c)
    })
    if (obstacle) {
      const m = obj.material.clone()
      m.onBeforeCompile = paint
      m.side = T.FrontSide
      obj.material = m
      ;(obstacle.materials ??= []).push(m)
    }
    obj.receiveShadow = !far
    obj.castShadow = !far && !decorative && g !== geo.decal
    scene.add(obj)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(cols, 3))
  g.computeVertexNormals()
  let mesh = new T.Mesh(g, triMat)
  mesh.castShadow = mesh.receiveShadow = true
  scene.add(mesh)
  batches.clear()
  points = []
  cols = []
}
export function ambientShade(x, y, z, w, d, alpha = 0.45) {
  if (!ambientShade.tex) {
    const c = document.createElement('canvas')
    c.width = c.height = 128
    let ctx = c.getContext('2d'),
      g = ctx.createRadialGradient(64, 64, 2, 64, 64, 64)
    g.addColorStop(0, '#102531')
    g.addColorStop(0.56, '#10253187')
    g.addColorStop(1, '#10253100')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 128, 128)
    ambientShade.tex = new T.CanvasTexture(c)
  }
  const obj = new T.Mesh(
    new T.PlaneGeometry(w, d),
    new T.MeshBasicMaterial({
      map: ambientShade.tex,
      transparent: true,
      opacity: alpha,
      depthWrite: false,
    }),
  )
  obj.rotation.x = -pi / 2
  obj.position.set(x, y, z)
  scene.add(obj)
}
