import * as THREE from 'three'
import { createSimpleWater } from 'roamwright/rendering/water-simple.js'

export function addSea(scene, surface, atlas) {
  const sea = createSimpleWater({
    width: 300,
    depth: 300,
    segs: 124,
    level: 0,
    opacity: 0.92,
    depthAt: (x, z) => (Math.abs(x) > 95 || Math.abs(z) > 96 ? 6 : Math.max(0, -surface(x, z))),
    shallowColor: 0x32d8bb,
    deepColor: 0x005592,
    shallowDepth: 0.45,
    deepDepth: 4.75,
    glintColor: [0.019, 0.055, 0.072],
  })
  // Stretch only the outermost strip out to the horizon, preserving bay detail.
  const position = sea.mesh.geometry.attributes.position
  for (let i = 0; i < position.count; i++) {
    if (Math.abs(position.getX(i)) > 149) position.setX(i, position.getX(i) * 8)
    if (Math.abs(position.getZ(i)) > 149) position.setZ(i, position.getZ(i) * 8)
  }
  const original = sea.material.onBeforeCompile
  sea.material.fog = false
  sea.material.customProgramCacheKey = () => 'cleft-surf'
  sea.material.onBeforeCompile = (shader) => {
    original(shader)
    shader.uniforms.atlas = { value: atlas }
    shader.fragmentShader =
      'uniform sampler2D atlas;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      float t=uWaterTime;
      float dist=length(vViewPosition);
      // Bias the mip so the glancing view doesn't erase the cross-wave detail.
      vec2 little=wp*vec2(.087,.21);
      float n1=texture2D(atlas,little+vec2(-.022,.061)*t,-1.85).r;
      float n2=texture2D(atlas,little.yx*1.31-vec2(.036,.021)*t,-1.65).r;
      float ripple=n1+n2-1.02;
      float flicker=smoothstep(.13,.4,ripple);
      vec2 ray=normalize(wp-cameraPosition.xz);
      vec2 planeUV=vec2(dot(wp,vec2(.86,.52)),dot(wp,vec2(-.52,.86)));
      float grains=texture2D(atlas,planeUV*vec2(1.2,.39)+t*.13,-2.1).r;
      vec3 skyCol=mix(vec3(.22,.62,.89),vec3(.91,.97,1.),flicker);
      float rim=pow(1.-clamp(cameraPosition.y/dist,0.,1.),4.);
      float lookAhead=max(wp.y-16.,0.)/max(.01,-ray.y);
      float landX=wp.x+lookAhead*ray.x+11.*ripple;
      float reflected=1.-smoothstep(23.,37.,abs(landX-3.));
      reflected*=smoothstep(-.08,.22,-ray.y)*smoothstep(.035,.28,dist/(1.+lookAhead));
      skyCol=mix(skyCol,vec3(.016,.096,.158),reflected);
      outgoingLight*=vec3(.8,.89,.95)*(.92+ripple*.58);
      outgoingLight=mix(outgoingLight,skyCol,clamp(rim*(.43+ripple*1.32),0.,.85));
      float chop=grains+.65*ripple;
      outgoingLight+=vec3(.88,.93,.97)*smoothstep(.69,1.02,chop)*.89;
      outgoingLight=mix(outgoingLight,vec3(.068,.314,.54),smoothstep(80.,490.,dist));
      float k=max(wp.y-24.,0.);
      float line=(22.4-.012*k*k+.48*sin(wp.y*.22)-wp.x-5.*smoothstep(47.,70.,wp.y))*inversesqrt(1.+.000576*k*k);
      float wash=texture2D(atlas,wp*.54+vec2(-.014,-.096)*t,-2.).r;
      float crest=line+.26*sin(.74*wp.y+t*.8)+.51*(n1-.5)+.27*(n2-.5);
      float wave=sin(crest*2.42+t*1.58);
      float bubbles=smoothstep(.52,.83,wash*.68+.44*grains+.26*wave);
      float foam=1.-smoothstep(-.25,.98,crest);
      float lace=smoothstep(.24,.66,wash+.32*(grains-.5));
      foam*=.51+.55*lace;
      foam+=smoothstep(.68,1.,wave)*(.21+.53*lace)+bubbles*.84;
      foam+=.28*smoothstep(.58,.81,wash+.21*n2)*(1.-smoothstep(.1,2.7,line));
      foam*=1.-smoothstep(1.3,6.,line);
      float ring=min(length(wp-vec2(12.5,15.7)),length(wp-vec2(-14.7,16.8)));
      float spray=1.-smoothstep(1.,6.4,ring+3.*ripple);
      foam+=spray*(.61+.57*grains);
      outgoingLight=mix(outgoingLight,vec3(.91,1.02,1.02),clamp(foam,0.,1.));
      diffuseColor.a=mix(.56,.99,clamp(smoothstep(.01,2.,line)+.52*foam,0.,1.));
      #include <opaque_fragment>`,
      )
  }
  sea.mesh.name = 'Cleft shallows'
  scene.add(sea.mesh)
  return sea.update
}

function fallRibbon(path, width, rng) {
  const curve = new THREE.CatmullRomCurve3(path.map((p) => new THREE.Vector3(...p)))
  const geo = new THREE.PlaneGeometry(width, 1, 24, 28)
  const pos = geo.attributes.position,
    uv = geo.attributes.uv
  const crinkle = Array.from({ length: 25 }, () => rng() - 0.5)
  for (let i = 0; i < pos.count; i++) {
    const u = uv.getX(i),
      t = 1 - uv.getY(i),
      p = curve.getPoint(t)
    pos.setXYZ(
      i,
      p.x + (u - 0.5) * width * (1 + 0.23 * t + Math.sin(12 * t) * 0.07),
      p.y,
      p.z + Math.sin(15 * u + 5 * t) * 0.085 + crinkle[i % 25] * 0.25 - 1.3 * (u - 0.5) ** 2,
    )
  }
  return geo
}

export function addFalls(scene, atlas, rng) {
  const clock = { value: 0 }
  const mist = new THREE.ShaderMaterial({
    uniforms: { atlas: { value: atlas }, t: clock },
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec2 v;
      void main(){
        v=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `uniform sampler2D atlas; uniform float t; varying vec2 v;
      void main(){
        float height=1.-v.y;
        float y=sqrt(height+.05)-.264*t;
        float jet=texture2D(atlas,vec2(v.x*8.3,y*1.53),-1.).r;
        float froth=texture2D(atlas,vec2(v.x*2.,y*5.)).r;
        float streak=texture2D(atlas,vec2(v.x*1.58+y*.028+.094*froth,y*.24),-1.).r;
        float a=smoothstep(.32,.86,jet*.65+streak+.13*froth);
        a*=smoothstep(.01,.21,min(v.x,1.-v.x)+.15*(jet-.5));
        float light=clamp((streak-.45)*.92+(jet-.48)*.74+(froth-.5)*.27+pow(height,7.)*.54+pow(v.y,9.)*.72,0.,1.);
        vec3 col=mix(vec3(.07,.28,.54),vec3(.88,1.,1.05),light);
        col*=.55+.49*smoothstep(.1,.86,v.x);
        gl_FragColor=vec4(col,a);
        #include <colorspace_fragment>
      }`,
  })
  const flows = [
    [
      [12.7, 25.15, 1.4],
      [12.5, 25.5, 5.2],
      [11.3, 22.4, 9.5],
      [11, 18.5, 11.2],
      [13.1, 14, 13.5],
      [12.6, -1, 15.1],
    ],
    [
      [-13.8, 25.3, 1],
      [-14, 24.5, 10.8],
      [-14.15, 22, 13],
      [-14.7, -1, 17.2],
    ],
  ]
  for (const [index, path] of flows.entries()) {
    for (let i = 0; i < 2; i++) {
      const geo = fallRibbon(path, (index ? 3.4 : 5.7) * (1 + i * 0.16), rng)
      const curtain = new THREE.Mesh(geo, mist)
      curtain.position.z = -i * 0.54
      curtain.renderOrder = 2
      scene.add(curtain)
    }
  }
  // A single soft point batch for spray. No particle objects or per-frame allocations.
  const sprayGeometry = new THREE.BufferGeometry()
  const seeds = Float32Array.from({ length: 160 * 3 }, rng)
  sprayGeometry.setAttribute('position', new THREE.BufferAttribute(seeds, 3))
  const billows = new THREE.Points(
    sprayGeometry,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { t: clock },
      vertexShader: `uniform float t;
      varying float opacity;
      void main(){
        float phase=fract(position.z+t*.24);
        vec3 base = position.x>.5 ? vec3(12.5,.12,16.4):vec3(-14.63,.08,17.7);
        vec2 axis=vec2(sin(40.*position.x),cos(40.*position.x));
        vec3 p=base+vec3(axis.x,.57*phase,axis.y)*(position.y*3.+phase*1.7);
        vec4 view=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*view;
        gl_PointSize=clamp(2900.*(.5+phase)/(-view.z),1.,210.);
        opacity=.16*sin(phase*3.14159);
      }`,
      fragmentShader: `varying float opacity;
      void main(){
        float a=(1.-smoothstep(.07,.5,length(gl_PointCoord-.5)))*opacity;
        gl_FragColor=vec4(.68,.91,1.,a);
        #include <colorspace_fragment>
      }`,
    }),
  )
  billows.frustumCulled = false
  billows.renderOrder = 3
  scene.add(billows)
  return (time) => {
    clock.value = time
  }
}
