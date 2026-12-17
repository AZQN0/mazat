import * as T from 'three'

// Share a single sun vector between the sky, shadow map, runner and light shafts.
export const sunPosition = new T.Vector3(37, 47, -77)
export const sunDirection = sunPosition.clone().normalize()

// Integrate visible sky along screen-space rays at quarter resolution. Depth
// occlusion gives individual leaves and gaps between buildings their own beams.
export function shafts(depth, eye) {
  const rt = new T.WebGLRenderTarget(1, 1, { depthBuffer: false })
  const sun = new T.Vector3(),
    screen = new T.Vector3(),
    scene = new T.Scene()
  const material = new T.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: { depth: { value: depth }, sun: { value: sun } },
    vertexShader: `varying vec2 v;void main(){gl_Position=vec4(position.xy,0.,1.);v=uv;}`,
    fragmentShader: `varying vec2 v;uniform vec3 sun;uniform sampler2D depth;
   void main(){
    float sum=0.;
    if(sun.z>0.){
      vec2 delta=sun.xy-v;
      float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
      for(int i=0;i<32;i++){
        float t=(float(i)+jitter)*.029;
        vec2 at=v+delta*t;
        if(any(greaterThan(abs(at-.5),vec2(.5))))break;
        float sky=step(.999998,texture2D(depth,at).r);
        sum+=sky*(1.-.65*t);
      }
      sum*=sun.z*exp(-dot(delta,delta)*2.1)/22.;
    }
    gl_FragColor=vec4(sum,0.,0.,1.);
   }`,
  })
  scene.add(new T.Mesh(new T.PlaneGeometry(2, 2), material))
  return {
    texture: rt.texture,
    render(renderer, camera, size) {
      rt.setSize(Math.max(1, Math.ceil(size.x / 4)), Math.max(1, Math.ceil(size.y / 4)))
      screen.copy(sunDirection).transformDirection(camera.matrixWorldInverse)
      const visibility = T.MathUtils.smoothstep(-screen.z, 0.36, 0.86)
      if (visibility > 0) screen.applyMatrix4(camera.projectionMatrix)
      sun.set(0.5 + 0.5 * screen.x, 0.5 + 0.5 * screen.y, visibility)
      renderer.setRenderTarget(rt)
      renderer.render(scene, eye)
    },
  }
}

// Tiny backlit specks drift through the canopy and fade close to the lens.
export function pollen(scene, clock) {
  const geometry = new T.BufferGeometry()
  const points = []
  for (let i = 1; i <= 1950; i++) {
    points.push(
      (((i * 0.754877666) % 1) - 0.5) * 39,
      0.7 + ((i * 0.56984029) % 1) ** 2 * 9,
      (((i * 0.43849) % 1) - 0.5) * 155,
    )
  }
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { time: clock, sun: { value: sunDirection } },
    vertexShader: `uniform float time;uniform vec3 sun; varying float fade;
   void main(){
    float phase=position.x*6.83+position.z*2.;
    vec3 p=position+vec3(sin(phase+.32*time),.43*sin(phase+.53*time),cos(.28*time+phase));
    vec4 mv=viewMatrix*vec4(p,1.);
    float d=-mv.z;
    fade=smoothstep(1.8,4.,d)*(1.-smoothstep(12.,24.,d));
    fade*=.24+.76*max(0.,dot(normalize(p-cameraPosition),sun));
    fade*=.3+.7*pow(.5+.5*sin(phase+1.85*time),3.);
    gl_PointSize=clamp(62./max(1.,d),2.,16.);
    gl_Position=projectionMatrix*mv;
   }`,
    fragmentShader: `varying float fade;
   void main(){
    float r=length(gl_PointCoord-.5);
    float halo=.22*(1.-smoothstep(.06,.5,r))+.78*(1.-smoothstep(.045,.18,r));
    gl_FragColor=vec4(1.,.74,.31,halo*fade);
   }`,
  })
  scene.add(new T.Points(geometry, material))
}
