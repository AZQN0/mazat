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
  quad,
  clock,
  path,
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
  ambientShade,
} from './kit.js'

function waymark(x, z, yaw, title, number) {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 512
  const g = canvas.getContext('2d')
  const gradient = g.createLinearGradient(0, 0, 1024, 512)
  gradient.addColorStop(0, '#086365')
  gradient.addColorStop(1, '#103746')
  g.fillStyle = gradient
  g.fillRect(0, 0, 1024, 512)
  g.strokeStyle = '#e6bb68'
  g.lineWidth = 10
  g.beginPath()
  g.roundRect(16, 16, 992, 480, 35)
  g.stroke()
  g.fillStyle = '#ffe8a5'
  g.textAlign = 'center'
  g.font = 'bold 44px Georgia'
  g.fillText('C A N O P Y    /    0' + number, 512, 123)
  g.font = '88px Georgia'
  g.fillStyle = '#fffddc'
  g.fillText(title, 512, 281, 934)
  g.fillStyle = '#8bdfc5'
  g.font = 'bold 38px Arial'
  g.fillText('G A R D E N    L O O P', 512, 414)
  for (let s of [-1, 1]) {
    g.beginPath()
    g.moveTo(512 + 448 * s, 397)
    g.lineTo(512 + 313 * s, 397)
    g.moveTo(512 + 411 * s, 359)
    g.lineTo(512 + 450 * s, 397)
    g.lineTo(512 + 411 * s, 435)
    g.stroke()
  }
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 4
  const material = new T.MeshBasicMaterial({ map: texture })
  const p = (u, y, v = 0) => [
    x + Math.cos(yaw) * u + Math.sin(yaw) * v,
    y,
    z - Math.sin(yaw) * u + Math.cos(yaw) * v,
  ]
  box(p(0, 1.45), [2.09, 1.08, 0.12], gold, [0, yaw, 0])
  for (let s of [-1, 1]) {
    let sign = new T.Mesh(new T.PlaneGeometry(2.04, 1.02), material)
    sign.rotation.y = yaw + (s === 1 ? 0 : pi)
    sign.position.set(...p(0, 1.45, s * 0.064))
    scene.add(sign)
    box(p(0.78 * s, 0.54), [0.1, 1.04, 0.11], ink, [0, yaw, 0])
    cyl(p(0.78 * s, 0.2), 0.105, 0.4, green, 8)
    cyl(p(0.78 * s, 0.4), 0.12, 0.07, light, 8)
    cyl(p(0.78 * s, 2.07), 0.07, 0.17, light, 8, 0)
  }
  ambientShade(x, 0.036, z, 2.8, 1.2)
}
function gondola() {
  // Sloped link to the lower street plaza. The cabin follows the same two cables as the carriage.
  const cable = (t) => [22.74 + 8 * t, 4.77 - 32.35 * t, -20 + 55 * t]
  for (let s of [-1, 1]) {
    let points = arc(36, (t) => {
      let p = cable(t)
      p[0] += 0.64 * s
      return p
    })
    line(points, 0.043, ink)
  }
  for (let x of [17.4, 25.1])
    for (let z of [-22, -17]) {
      if (x > 24 && z > -18) continue
      cyl([x, 2.7, z], 0.22, 5.41, dark, 10)
      cyl([x, 5.2, z], 0.4, 0.48, gold, 10, 0.74)
    }
  box([19.16, -0.186, -19.5], [4.31, 0.35, 7], stone)
  box([23.27, -0.186, -22.62], [3.95, 0.35, 0.76], stone)
  box([21, 5.63, -19.5], [8.6, 0.45, 6.59], green)
  box([21, 5.76, -19.5], [8.7, 0.12, 6.68], light)
  box([22.74, 5.21, -20.42], [2.25, 0.52, 1.32], ink)
  for (let s of [-1, 1]) {
    for (let i = 0; i < (s > 0 ? 3 : 5); i++) {
      let x = 18.5 + i * 1.5
      cyl([x, 0.58, -19.5 + s * 3.43], 0.064, 1.2, dark, 8)
    }
    for (let y of [0.4, 1.12])
      rod([17.4, y, -19.5 + s * 3.43], [s > 0 ? 21.25 : 25, y, -19.5 + s * 3.43], 0.054, gold)
  }
  for (let x of [18.4, 20.2]) {
    for (let z of [-21.34, -17.7]) {
      box([x, 0.61, z], [0.12, 1.21, 0.72], ink)
      box([x, 1.18, z], [0.19, 0.16, 0.75], light)
    }
  }
  rod([25, 2.6, -22], [25, 5.34, -16.62], 0.13, gold)
  box([21.25, 4.95, -16.32], [8, 0.23, 0.2], dark)
  for (let i = 0; i < 6; i++)
    orb([18 + i * 1.29, 4.68, -16.32], [0.132, 0.184, 0.132], light, null, 'nut')
  box([30.7, -32.4, 35], [8, 0.48, 8], pearl, null, true)
  for (let s of [-1, 1])
    for (let q of [-1, 1]) box([30.7 + 3 * s, -30.57, 35 + 3 * q], [0.4, 8.6, 0.4], dark, null, true)
  box([30.7, -26.25, 35], [8.3, 0.38, 8.3], green, null, true)
  box([30.7, -26.47, 35], [8.3, 0.094, 8.3], gold, null, true)
  // Glass-sided cabin with crown and copper sill.
  const cabin = new T.Group()
  function part(x, y, z, w, h, d, c) {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshLambertMaterial({ color: c }))
    m.position.set(x, y, z)
    cabin.add(m)
  }
  part(0, -0.01, 0, 1.74, 0.24, 1.17, ink)
  part(0, -0.84, 0, 0.22, 1.68, 0.22, ink)
  part(0, -1.69, 0, 2.4, 0.21, 3.34, gold)
  part(0, -1.85, 0, 2.56, 0.18, 3.48, green)
  part(0, -2.72, 0, 2.28, 1.72, 3.15, 0x77cdda)
  part(0, -3.94, 0, 2.39, 0.76, 3.23, 0xb8442d)
  part(0, -3.51, 0, 2.44, 0.105, 3.28, light)
  part(0, -4.36, 0, 2.21, 0.22, 3.05, ink)
  for (let s of [-1, 1]) for (let k of [-1, 0, 1]) part(s * 1.147, -2.7, k * 1.56, 0.115, 1.73, 0.1, ink)
  scene.add(cabin)
  return (t) => {
    const phase = 0.5 - 0.5 * Math.cos(t * 0.145)
    cabin.position.set(...cable(0.002 + 0.996 * phase))
    cabin.rotation.y = Math.atan2(8, 55)
  }
}

function jets() {
  let points = [],
    sizes = []
  for (let i = 0; i < 15; i++)
    for (let j = 0; j < 34; j++) {
      let z = -2 + i * 2.08,
        x = path(z) + 3.47 + 5.45 + 1.4 * Math.cos((z - 11) * 0.27) - 0.79
      points.push(x, 0.6 + 0.66 * Math.sin(i * 0.63) ** 2, z)
      sizes.push(j / 34 + i * 0.17)
    }
  let geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('offset', new T.Float32BufferAttribute(sizes, 1))
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { time: clock },
    vertexShader: `attribute float offset;uniform float time;
 void main(){float f=fract(time*.85+offset);vec3 p=position;p.x-=f*2.;p.y=.22+sin(f*3.1415926)*p.y;
 vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp((51.+16.*sin(offset*68.))/-v.z,1.,18.);}`,
    fragmentShader: `void main(){gl_FragColor=vec4(.52,.94,1.,1.-smoothstep(.1,.5,length(gl_PointCoord-.5)));}`,
  })
  scene.add(new T.Points(geo, mat))
}
export function fixtures() {
  waymark(-2.38, 10.85, 0.39, 'Lotus Walk', 1)
  waymark(3.65, -42.1, -0.15, 'Glass Garden', 2)
  waymark(-5.61, 69.4, pi - 0.29, 'Sun Terrace', 3)
  waymark(12.98, -12.45, -0.38, 'Cloud Line', 4)
  jets()
  return gondola()
}
