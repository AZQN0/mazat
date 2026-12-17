import { sunPosition, sunDirection, pollen } from './sunlight.js'
import { T, V, C, pi, tau, rnd, pick, scene, box, cyl, clock } from './kit.js'

export function atmosphere() {
  scene.fog = new T.FogExp2(0xc8ccfa, 0.0062)
  const sun = new T.DirectionalLight(0xffd594, 3.72)
  sun.position.copy(sunPosition)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -74, right: 74, top: 72, bottom: -72, near: 1, far: 211 })
  sun.shadow.camera.updateProjectionMatrix()
  const mapSize = matchMedia("(pointer:coarse)").matches ? 1024 : 2048
  sun.shadow.mapSize.set(mapSize, mapSize)
  sun.shadow.normalBias = 0.012
  sun.shadow.bias = -0.00049
  const bounce = new T.DirectionalLight(0xa6dfff, 0.55)
  bounce.position.set(-42, 26, 21)
  scene.add(sun, bounce, new T.HemisphereLight(0xabbfff, 0xffa6b0, 1.32))
  const sky = new T.Mesh(
    new T.SphereGeometry(500, 48, 32),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { time: clock, sun: { value: sunDirection } },
      vertexShader: `varying vec3 dir;
  void main(){dir=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
      fragmentShader: `varying vec3 dir;
  uniform float time;uniform vec3 sun;
  float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  float noise(vec2 p){vec2 i=floor(p),t=fract(p);t=t*t*(3.-2.*t);
  return mix(mix(hash(i),hash(i+vec2(1,0)),t.x),mix(hash(i+vec2(0,1)),hash(i+1.),t.x),t.y);}
  float field(vec2 p){float f=.0,a=.55;for(int i=0;i<5;i++){f+=noise(p)*a;p=mat2(1.7,1.2,-1.2,1.7)*p;a*=.48;}return f;}
  void main(){
   vec3 d=normalize(dir);float h=max(d.y,0.);
   vec3 col=mix(vec3(1.,.785,.674),vec3(.265,.66,.96),smoothstep(.02,.42,h));
   col=mix(col,vec3(.15,.235,.66),smoothstep(.32,1.,h));
   vec2 p=d.xz/(h+.035)*1.9+vec2(8.5+time*.006,2.7);
   float n=field(p);float edge=field(p+vec2(-.09,.16));
   vec3 cloud=mix(vec3(1.,.946,.804),vec3(.737,.72,.92),smoothstep(.48,.69,edge));
   col=mix(col,cloud,smoothstep(.55,.597,n)*smoothstep(.02,.16,h));
   float s=max(dot(d,sun),0.);
   col+=vec3(1.,.586,.245)*(.40*pow(s,8.)+.75*pow(s,105.))+vec3(1.,.97,.78)*smoothstep(.9991,.9994,s);
   gl_FragColor=vec4(col,1.);gl_FragColor.rgb=sRGBTransferEOTF(gl_FragColor).rgb;
  }`,
    }),
  )
  sky.frustumCulled = false
  sky.renderOrder = -5
  scene.add(sky)
  pollen(scene, clock)
  city()
}
function city() {
  const glass = new T.ShaderMaterial({
    vertexShader: `varying vec3 vP,vN,vC;
  void main(){vec4 p=instanceMatrix*vec4(position,1.);vP=p.xyz;vC=instanceColor;vN=normal;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader: `varying vec3 vP,vN,vC;
  void main(){
   float dist=distance(cameraPosition,vP);
   vec2 uv=vec2(vP.x+vP.z,vP.y)/vec2(1.8,3.3);
   vec2 cell=fract(uv);
   float variation=fract(sin(dot(floor(uv),vec2(11.353,74.72)))*1268.2);
   float shine=.5+.5*sin(vP.x*.13+vP.z*.14+vP.y*.056);
   vec3 base=mix(vC,vec3(.63,.85,1.),.17+.25*shine+.09*variation);
   base*=.88+.14*vN.z-.12*vN.x;
   float frame=step(.93,cell.x)+step(.88,cell.y)*.68+step(.97,fract(uv.x/5.));
   base+=vec3(.14,.13,.108)*min(1.4,frame);
   vec3 view=normalize(cameraPosition-vP);
   float reflected=pow(max(0.,dot(reflect(-view,vN),normalize(vec3(.41,.49,-.82)))),18.);
   base*=vec3(.95,.87,.975);
   base+=vec3(1.,.66,.31)*(.72*reflected+.24*pow(shine,6.)+.14*max(0.,-vN.z));
   base=mix(base,vec3(.87,.807,.941),1.-exp(-dist*dist*.000067));
   base=mix(base,vec3(1.,.795,.737),.49*(1.-smoothstep(-30.,24.,vP.y)));
   gl_FragColor=vec4(base,1.);gl_FragColor.rgb=sRGBTransferEOTF(gl_FragColor).rgb;
  }`,
  })
  let buildings = []
  function tower(x, z, w, d, h) {
    const c = pick([0x649eae, 0x89b7ce, 0x6487b0, 0x528eae, 0x466882, 0x82a4c4])
    buildings.push([x, z, w, d, h, c])
    box([x, h, z], [w + 0.6, 1, d + 0.6], 0xd5e6eb, null, true)
    box([x, h + 1, z], [w * 0.72, 2.6, d * 0.78], 0x89b2cf, null, true)
    for (let i = 0; i < 4; i++)
      box(
        [x + ((i & 1) - 0.5) * w, h / 2 - 22, z + ((i >> 1) - 0.5) * d],
        [0.55, h + 44, 0.55],
        0xb7cedb,
        null,
        true,
      )
    if (rnd() < 0.42)
      for (let i = 1; i < 4; i++)
        box([x, h - i * 10, z], [w + 0.65, 0.7, d + 0.65], 0xb6d1df, null, true)
    if (rnd() < 0.29) cyl([x, h + 6, z], 0.14, 12, 0x849db2, 6, 0.2, true)
  }
  for (let side of [-1, 1]) {
    for (let z = -143; z < 135; z += rnd(17, 28))
      tower(side * rnd(44, 66), z, rnd(11, 19), rnd(12, 17), rnd(8, 57))
    for (let z = -135; z < 145; z += 19) tower(side * rnd(74, 96), z, rnd(16, 24), 16, rnd(30, 84))
    for (let x = -61; x < 64; x += 17) tower(x, side * rnd(104, 129), 15, 16, rnd(17, 62))
  }
  tower(-32, -63, 14, 16, 31)
  tower(30, -70, 13, 15, 22)
  for (let s of [-1, 1])
    for (let i = 0; i < 3; i++) tower(s * (22 + i * 2), s * 86 + i * 5, 8, 7, 20 + 6 * i)
  // Rounded crown and silver vertical fins on the tallest skyline landmark.
  cyl([31, -30, -48], 9.3, 12, 0x4679a8, 44, 1, true)
  for (let i = 0; i < 16; i++) {
    const r = 9.3 - i * 0.14 - i * i * 0.006
    cyl([31, -22 + i * 6, -48], r, 6.1, 0x4679a8, 44, 0.98, true)
    cyl([31, -19 + i * 6, -48], r, 0.32, 0xb2d1dc, 44, 0.98, true)
  }
  for (let i = 0; i < 40; i++) {
    const a = (i * tau) / 40
    for (let j = 0; j < 16; j++) {
      let r = 9.25 - j * 0.14 - j * j * 0.006
      box(
        [31 + r * Math.cos(a), -22 + j * 6, -48 + r * Math.sin(a)],
        [0.183, 6.1, 0.183],
        0xb9d9e5,
        [((0.15 + j * 0.012) * -Math.sin(a)) / 6, 0, ((0.15 + j * 0.012) * Math.cos(a)) / 6],
        true,
      )
    }
  }
  for (let i = 0; i < 8; i++) cyl([31, 71 + i * 0.68, -48], 5.98 - i * 0.07, 0.48, 0xe1f2f6, 44, 1, true)
  let b = new T.InstancedMesh(new T.BoxGeometry(), glass, buildings.length)
  buildings.forEach(([x, z, w, d, h, c], i) => {
    b.setMatrixAt(i, new T.Matrix4().makeScale(w, h + 46, d).setPosition(x, (h - 46) / 2, z))
    b.setColorAt(i, C(c).convertLinearToSRGB())
  })
  scene.add(b)
  box([0, -35, 0], [450, 1, 450], 0x516f8b, null, true)
  for (let s of [-1, 1]) {
    for (let x of [19.4, 22.6, 26, 29.4, 32.6])
      for (let z = -115; z <= 115; z += 5)
        box([x * s, -34.39, z], [0.14, 0.05, 2.6], 0xffe4b7, null, true)
    for (let x of [17, 34]) {
      box([s * x, -34.48, 0], [3, 0.25, 186], 0xcacaca, null, true)
      for (let z = -90; z < 91; z += 6) {
        box([s * x, -32.56, z], [0.4, 3.3, 0.4], 0x477175, null, true)
        box([s * x, -30.84, z], [2.9, 2.9, 3.1], 0x287461, null, true)
      }
    }
    for (let i = 0; i < 48; i++) {
      let z = i * 4 - 96,
        x = s * (20.9 + ((i * 13) % 4) * 3.24)
      box(
        [x, -33.85, z],
        [1.71, 1.1, 3.72],
        [0xfbe6a8, 0x55748a, 0xe7e4df, 0x317692, 0xb5683d][i % 5],
        null,
        true,
      )
      box([x, -33.25, z], [1.52, 0.54, 1.97], 0x467792, null, true)
    }
  }
  for (let i = 0; i < 8; i++) {
    box([0, -34.3, (i - 4) * 22], [68, 0.12, 7.5], 0x687f91, null, true)
    for (let j = 0; j < 8; j++)
      box([j * 1.3 + 20, -34.15, (i - 4) * 22 + 4.3], [0.73, 0.05, 2.4], 0xe4d8c1, null, true)
  }
}