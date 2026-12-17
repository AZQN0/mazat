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
} from './kit.js'
let clouds = []
function crown(x, y, z, r, pink = false) {
  let hue = pink
    ? [0xb34779, 0xff7d9c, 0xffc1bf]
    : pick([
        [0x126456, 0x43b652, 0xbce447],
        [0x09605c, 0x1ba976, 0x82df68],
        [0x24694a, 0x77bf3d, 0xe0ee65],
        [0x125451, 0x309957, 0x96cc44],
      ])
  for (let i = 0; i < 15; i++) {
    let a = rnd(0, tau),
      d = Math.sqrt(rnd()) * r * 0.88
    let px = x + d * Math.cos(a),
      pz = z + d * Math.sin(a),
      s = r * rnd(0.38, 0.68),
      py = y + 0.44 * (r - d) + rnd(-0.22, 0.18) * r
    // The solid hearts give each canopy a shadow volume under its painted leaves.
    orb(
      [px, py, pz],
      [s * 0.73, s * 0.54, s * 0.73],
      C(hue[0]).lerp(C(hue[1]), rnd(0.04, 0.4)),
      null,
      'clump',
    )
    for (let j = 0; j < 17; j++) {
      let q = rnd(0, tau),
        dy = rnd(-0.92, 1),
        w = Math.sqrt(1 - dy * dy),
        v = 0.32 + 0.58 * dy + 0.23 * Math.cos(q)
      let base = C(hue[0])
        .lerp(C(hue[1]), T.MathUtils.clamp(v * 1.6, 0, 1))
        .lerp(C(hue[2]), T.MathUtils.clamp((v - 0.47) * 1.85, 0, 1))
      clouds.push([
        px + s * w * Math.cos(q),
        py + s * dy * 0.83,
        pz + s * w * Math.sin(q),
        rnd(1.05, 1.69) * s,
        base,
      ])
    }
  }
}
function tree(x, y, z, h, pink) {
  let base = [x, y, z],
    trunk = [x + rnd(-0.45, 0.45), y + h * 0.41, z + rnd(-0.6, 0.6)],
    wood = 0x734038
  rod(base, trunk, h * 0.053, wood, 'twig')
  for (let i = 0; i < 6; i++) {
    let a = (i * tau) / 6,
      dx = Math.sin(a),
      dz = Math.cos(a)
    rod([x + dx * 0.9, y, z + 0.9 * dz], [x, y + 1.45, z], 0.24, 0x784530, 'twig')
    const q = [trunk[0] + dx * h * 0.17, y + h * rnd(0.54, 0.69), trunk[2] + dz * h * 0.17]
    let p = [x + dx * h * 0.32, y + h * rnd(0.68, 0.96), z + dz * h * 0.32]
    rod(trunk, q, h * 0.029, wood, 'twig')
    rod(q, p, h * 0.0165, wood, 'twig')
    orb(q, [h * 0.0166, h * 0.0166, h * 0.0166], wood, null, 'nut')
    for (let k of [-1, 1])
      rod(q, [p[0] + dz * k * 0.92, p[1] - 0.05, p[2] - dx * k * 0.92], h * 0.009, wood, 'twig')
    crown(...p, h * rnd(0.22, 0.32), pink)
  }
  crown(x, y + h, z, h * 0.33, pink)
  ambientShade(x, y + 0.022, z, h * 0.57, h * 0.57)
}
export function palm(x, y, z, h) {
  let tip = [x + rnd(-0.8, 0.8), y + h, z]
  rod([x, y, z], tip, 0.24, 0x995b39, 'twig')
  for (let j = 0; j < 23; j++) {
    let t = j / 23,
      X = x + (tip[0] - x) * t
    rod([X, y + h * t, z], [X, y + h * t + 0.077, z], 0.256 * (1 - 0.44 * t), 0xae7753)
  }
  for (let j = 0; j < 16; j++) {
    let a = j * 2.4,
      s = Math.sin(a),
      c = Math.cos(a),
      r = rnd(1.5, 3.25),
      height = rnd(-1.5, 2.4)
    let pt = (t, w = 0, down = 0) => [
      tip[0] + r * t * c + w * s,
      tip[1] + 3.7 * t * (1 - t) + t * height - down,
      tip[2] + r * t * s - w * c,
    ]
    let col = pick([0x429657, 0x24946a, 0x65af48, 0xb3cc43, 0x22774e])
    for (let i = 0; i < 13; i++) {
      let t = i / 13,
        b = t + 0.079,
        w = 0.48 * Math.sin(t * pi) ** 0.64
      for (let m of [-1, 1])
        quad(
          pt(t),
          pt(b),
          pt(b + 0.056, m * w * 0.77, w * 0.75),
          pt(t + 0.096, m * w, w * 0.71),
          col,
          C(col).multiplyScalar(0.65),
        )
      rod(pt(t), pt(b), 0.024, 0xbec448)
    }
  }
}
function cards() {
  const tex = document.createElement('canvas')
  tex.width = tex.height = 192
  const ctx = tex.getContext('2d')
  for (let i = 0; i < 101; i++) {
    let a = rnd(0, tau),
      r = Math.sqrt(rnd()) * 79
    ctx.save()
    ctx.translate(96 + Math.cos(a) * r, 96 + Math.sin(a) * r * 0.79)
    ctx.rotate(a + (0.5 - rnd()) * 2)
    ctx.scale(rnd(0.52, 1.28), rnd(0.68, 1.23))
    ctx.fillStyle = pick(['#fff', '#d6d6d6', '#eaeaea', '#aaa', '#ccc'])
    ctx.beginPath()
    ctx.moveTo(-15, 0)
    ctx.quadraticCurveTo(0, -12, 18, 0)
    ctx.quadraticCurveTo(-2, 14, -15, 0)
    ctx.fill()
    ctx.restore()
  }
  let map = new T.CanvasTexture(tex)
  let g = new T.PlaneGeometry(1, 1)
  let m = new T.ShaderMaterial({
    uniforms: { time: clock, map: { value: map } },
    side: T.DoubleSide,
    vertexShader: `uniform float time;varying vec2 v;varying vec3 colorV;varying float depth;
 void main(){
 vec3 center=instanceMatrix[3].xyz;
 colorV=instanceColor;v=uv;
 vec4 p=viewMatrix*vec4(center,1.);
 depth=-p.z;
 p.xy+=position.xy*instanceMatrix[0].x;
 p.x+=.064*sin(time*1.5+center.x+center.z+uv.y*1.9);
 gl_Position=projectionMatrix*p;}`,
    fragmentShader: `uniform sampler2D map;varying vec2 v;varying vec3 colorV;varying float depth;
 void main(){
 vec4 tex=texture2D(map,v);if(tex.a<.46)discard;
 vec3 col=colorV*(.72+.43*tex.r+.32*(v.y-.5));col+=smoothstep(.75,1.,v.y)*vec3(.04,.07,.015);
 gl_FragColor=vec4(mix(col,vec3(.71,.9,1.),1.-exp(-.000048*depth*depth)),1.);gl_FragColor.rgb=sRGBTransferEOTF(gl_FragColor).rgb;
 }`,
  })
  let draw = new T.InstancedMesh(g, m, clouds.length)
  clouds.forEach(([x, y, z, s, c], i) => {
    draw.setMatrixAt(i, new T.Matrix4().makeScale(s, s, s).setPosition(x, y, z))
    draw.setColorAt(i, c.convertLinearToSRGB())
  })
  draw.frustumCulled = false
  scene.add(draw)
}
export function trees() {
  for (let side of [-1, 1])
    for (let z of [-65, -55, -46, -30, -22, -13, 4, 13, 23, 30, 43, 54, 62]) {
      if (side == 1 && z > 0 && z < 36) continue
      let x = path(z) + side * 6.88
      if (z === 23) x -= 0.6
      tree(x, 0.41, z, rnd(5.9, 9.8), z == 13 || z == -22 || z == 54)
    }
  for (let z of [-66, -49, -28, -14, 44, 59])
    for (let side of [-1, 1]) palm(12 * side, 0.4, z, rnd(5, 9))
  for (let z of [-1, 4, 18, 24, 28]) palm(14, 0, z, rnd(5, 9))
  for (let z of [7, 19, 27]) palm(-11, 0.4, z, rnd(6, 10))
  for (let s of [-1, 1]) for (let r of [-1, 1]) tree((r === 1 ? 14.8 : 12) * s, 0, 75 * r, 8, r === 1)
  cards()
}
