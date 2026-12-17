export const portrait = { value: 0 }
import { sunDirection, shafts } from './sunlight.js'
import * as T from 'three'

// Low-frequency washes, short streaks and stepped highlights in world space.
export function paint(shader) {
  shader.uniforms.sunDirection = { value: sunDirection }
  shader.vertexShader =
    'varying vec3 at;\n' +
    shader.vertexShader.replace(
      '#include <project_vertex>',
      `
 #include <project_vertex>
 vec4 obj=vec4(transformed,1.);
 #ifdef USE_INSTANCING
   obj=instanceMatrix*obj;
 #endif
 at=(modelMatrix*obj).xyz;`,
    )
  shader.fragmentShader =
    `
 varying vec3 at;
 uniform vec3 sunDirection;
 float dice(vec2 x){vec3 a=fract(x.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
 float brush(vec2 p){
 vec2 q=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(dice(q),dice(q+vec2(1,0)),f.x),mix(dice(q+vec2(0,1)),dice(q+1.),f.x),f.y);}
 ` +
    shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
 vec3 wn=inverseTransformDirection(normal,viewMatrix);
 vec2 pos=at.xz+at.y*vec2(.47,.27);
 float vertical=1.-abs(wn.y);
 pos.y+=at.y*vertical*.46;
 float n=brush(pos*1.6)*.40+brush(pos*vec2(4.0,11.))*.31+brush(pos*vec2(35.,68.))*.16+brush(pos*.46)*.13;
 float facing=dot(wn,sunDirection);
 float bright=smoothstep(.12,.32,facing+.3*(n-.45));
 vec3 albedo=diffuseColor.rgb;
 float plant=step(albedo.r*1.28,albedo.g)*step(albedo.b*1.27,albedo.g);
 float metal=step(.48,albedo.r)*step(albedo.b*2.,albedo.g);
 float wood=step(albedo.g*2.,albedo.r)*step(albedo.b*1.01,albedo.g)*(1.-step(.48,albedo.r));
 float bark=brush(vec2((at.x+at.z)*22.,at.y*.69));
 vec3 eye=normalize(cameraPosition-at);
 float rim=pow(1.-max(dot(eye,wn),0.),3.);
 float shine=pow(max(dot(wn,normalize(eye+sunDirection)),0.),24.);
 outgoingLight=outgoingLight*(.82+.33*n+.021*step(.51,n)+wood*(bark-.55)*.47);
 outgoingLight+=albedo*(.073*bright+vec3(.02,.07,.15)*(1.-bright));
 outgoingLight+=plant*vec3(.063,.093,.008)*smoothstep(.42,.63,n);
 outgoingLight+=vec3(1.,.61,.18)*metal*(.75*shine+.22*rim+.056);
 float sunward=smoothstep(.07,.91,dot(-eye,sunDirection));
 outgoingLight+=vec3(.12,.27,.55)*rim*.12;
 outgoingLight+=vec3(1.,.53,.145)*sunward*rim*(.14+.21*plant);
 outgoingLight+=vec3(.16,.11,.012)*plant*sunward*bright;
 outgoingLight+=vec3(.19,.105,.037)*shine*max(0.,wn.y)*smoothstep(.15,.75,albedo.r);
 outgoingLight+=vec3(.006,.012,.037)*(1.-bright);
 #include <opaque_fragment>`,
    )
}

export const travelDirection = { value: new T.Vector3(0, 0, 1) },
  rush = { value: 0 },
  motionTime = { value: 0 }
// One depth-aware composite pass for contact shading, highlights and color.
export function composite(renderer, camera, scene) {
  const rt = new T.WebGLRenderTarget(1, 1, {
    samples: matchMedia('(pointer:coarse)').matches ? 0 : 4,
    depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
  })
  const stage = new T.Scene(),
    eye = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const size = new T.Vector2()
  const beams = shafts(rt.depthTexture, eye)
  const filter = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      rush,
      motionTime,
      travelDirection,
      portrait,
      image: { value: rt.texture },
      beams: { value: beams.texture },
      depth: { value: rt.depthTexture },
      resolution: { value: size },
      nearZ: { value: camera.near },
      farZ: { value: camera.far },
    },
    vertexShader: `varying vec2 v;void main(){gl_Position=vec4(position.xy,0.,1.);v=uv;}`,
    fragmentShader: `
  uniform sampler2D image,depth,beams;
  uniform vec2 resolution;
  uniform float nearZ,farZ,rush,motionTime,portrait;
  uniform vec3 travelDirection;
  float noise1(float n){return fract(sin(n*12.719)*43758.54);}
  varying vec2 v;
  float z(vec2 p){float d=texture2D(depth,p).r;return nearZ*farZ/(farZ-d*(farZ-nearZ));}
  void main(){
    vec2 px=1./resolution;
    float center=z(v);
    vec3 base=texture2D(image,v).rgb;
    if(portrait>0. && center>3.){
      float radius=portrait*smoothstep(3.,9.,center)*resolution.y*.008;
      vec2 d=vec2(1.,0.);
      vec3 sum=base;
      float weight=1.;
      for(int i=1;i<=20;i++){
        vec2 uv=v+px*d*radius*sqrt(float(i)/20.);
        float w=smoothstep(2.7,3.4,z(uv));
        sum+=texture2D(image,uv).rgb*w;
        weight+=w;
        d=mat2(-.737,.676,-.676,-.737)*d;
      }
      base=sum/weight;
    }
    vec2 ray=v-vec2(.5,.54);
    // A translating lens expands the background in forward travel, contracts
    // it in reverse and sweeps it sideways when strafing.
    vec2 side=-travelDirection.xy*vec2(.60*resolution.y/resolution.x,.44);
    float forward=travelDirection.z;
    vec2 flow=ray*forward+side;
    float periphery=smoothstep(.245,.64,length(ray));
    if(rush>.01&&periphery>.001){
      vec3 streak=base;
      for(int i=1;i<8;i++)streak+=texture2D(image,v-flow*(.0115*float(i)*rush*periphery)).rgb;
      base=mix(base,streak/8.,.86*periphery*rush);
    }
    vec3 glow=vec3(0.);
    float contact=0.;
    vec2 dir=vec2(.77,.63);
    float scale=clamp(resolution.y*0.18/center,2.,34.);
    for(int i=0;i<12;i++){
      float stepSize=(float(i)+1.)/12.;
      vec2 sampleUv=v+dir*px*scale*stepSize;
      float delta=center-z(sampleUv);
      contact+=smoothstep(.005,.055,delta)*(1.-smoothstep(.09,.52,delta));
      vec3 local=texture2D(image,v+dir*px*resolution.y*.033*stepSize).rgb;
      glow+=local*smoothstep(.62,.99,dot(local,vec3(.32,.51,.17)));
      dir=mat2(-.737,.676,-.676,-.737)*dir;
    }
    base*=1.-contact*.038*(1.-smoothstep(13.,40.,center));
    base+=glow/12.*vec3(.265,.167,.086);
    float light=texture2D(beams,v).r;
    base+=vec3(1.,.61,.26)*light*(.085+.25*smoothstep(2.,18.,center))*(1.-.65*smoothstep(.45,1.,base.r));
    vec2 shade=v-.5;
    base*=1.045-.295*dot(shade,shade);
    base=pow(base,vec3(.98,1.01,1.03));
    base=mix(vec3(dot(base,vec3(.3,.59,.11))),base,1.075);
    base+=vec3(.011,.008,.02)*(1.-smoothstep(.0,.26,base.g));
    if(rush>.01){
      float sideWeight=1.-smoothstep(.18,.66,abs(forward));
      float strength=clamp(length(flow)*2.9,0.,1.);
      // Perspective rays use the focus of expansion. Near a side view
      // that point is at infinity, so transition to parallel bands.
      vec2 focus=flow*sign(forward+.00001)/max(.36,abs(forward));
      float a=(atan(focus.y,focus.x+.00001)+3.14159265)*38.197;
      float id=floor(a);
      float random=noise1(id);
      float travel=fract(sign(forward)*motionTime*(1.65+random*1.42)+noise1(id+100.));
      float r=length(focus);
      float u=abs(fract(a)-.5);
      float taper=1.-smoothstep(.0,.12,abs(r-.18-travel*1.11));
      float radial=(1.-smoothstep(.002,.026+.069*random*taper,u))*taper*step(.39,random);
      vec2 tangent=normalize(side+vec2(.00001));
      vec2 across=vec2(-tangent.y,tangent.x);
      float lane=dot(ray,across)*100.;
      float seed=noise1(floor(lane));
      float pos=fract(dot(ray,tangent)*1.24-motionTime*(1.6+.8*seed)+seed);
      float edge=1.-smoothstep(.0,.17,abs(pos-.5));
      float strip=(1.-smoothstep(.006,.098*edge+.012,abs(fract(lane)-.5)))*edge*step(.39,seed);
      float line=mix(radial,strip,sideWeight)*strength;
      base*=1.-.26*periphery*rush;
      base+=vec3(.65,.88,1.)*rush*line*periphery*.69;
    }
    gl_FragColor=vec4(base,1.);
    #include <colorspace_fragment>
  }`,
  })
  stage.add(new T.Mesh(new T.PlaneGeometry(2, 2), filter))
  return () => {
    renderer.getDrawingBufferSize(size)
    if (size.x !== rt.width || size.y !== rt.height) rt.setSize(size.x, size.y)
    renderer.setRenderTarget(rt)
    renderer.render(scene, camera)
    beams.render(renderer, camera, size)
    renderer.setRenderTarget(null)
    renderer.render(stage, eye)
  }
}