import * as THREE from 'three'
import { mulberry32 } from 'roamwright/math/random.js'
import { createDaylightSky } from 'roamwright/rendering/daylight-sky.js'
import { SEED } from './coast.js'

// Tileable noise atlas. Red is soft turbulence, green is fine surface grain,
// blue holds the mortar joints. The water and cliffs share the same sampler.
function noiseAtlas() {
  const size = 512,
    pixels = new Uint8Array(size * size * 4)
  const rng = mulberry32(SEED)
  const grid = Float32Array.from({ length: size * size }, rng)
  const ease = (t) => t * t * (3 - 2 * t)
  function value(x, y, n) {
    const u = x % n | 0,
      v = y % n | 0,
      fx = ease(x - u),
      fy = ease(y - v)
    const i = v * size,
      j = ((v + 1) % n) * size,
      k = (u + 1) % n
    return (grid[i + u] * (1 - fx) + grid[i + k] * fx) * (1 - fy) + (grid[j + u] * (1 - fx) + grid[j + k] * fx) * fy
  }
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = y * size + x
      let turbulence = 0,
        amp = 0.49
      for (let n = 8; n <= 512; n *= 2) {
        turbulence += amp * value((x * n) / size, (y * n) / size, n)
        amp *= 0.52
      }
      const row = y >> 6,
        dx = (x + row * 64 + Math.floor(grid[5 + row] * 52)) % 128,
        dy = y % 64
      const edge = Math.min(dx, 127 - dx, dy, 63 - dy) + grid[i] * 2 + (turbulence - 0.5) * 6
      const block = grid[((x + row * 64 + Math.floor(grid[5 + row] * 52)) % 512 >> 7) + row * 4]
      pixels[i * 4] = Math.min(255, turbulence * 251)
      pixels[i * 4 + 1] = grid[i] * 255
      pixels[i * 4 + 2] = (edge < 2.1 ? 112 : edge < 4 ? 219 : 186) + block * 34
      pixels[i * 4 + 3] = 255
    }
  const texture = new THREE.DataTexture(pixels, size, size)
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.magFilter = THREE.LinearFilter
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.generateMipmaps = texture.needsUpdate = true
  return texture
}

function surfaceMaterial(atlas, key, mix, side = THREE.FrontSide) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side })
  mat.customProgramCacheKey = () => key
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.surfaceAtlas = { value: atlas }
    shader.vertexShader =
      'varying vec3 coord, faceN;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
      coord=(modelMatrix*vec4(position,1.)).xyz;
      faceN=mat3(modelMatrix)*normal;`,
      )
    shader.fragmentShader =
      'uniform sampler2D surfaceAtlas; varying vec3 coord, faceN;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
      vec3 n=abs(faceN);
      vec2 uv=n.y>.72?coord.xz:vec2(n.x>n.z?coord.z:coord.x,coord.y);
      vec3 grain=texture2D(surfaceAtlas,uv*.245).rgb;
      float wear=texture2D(surfaceAtlas,uv*.058).r;
      ${mix}`,
      )
    if (key === 'basalt' || key === 'beach') {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        roughnessFactor=mix(roughnessFactor,.27,tidalWetness);`,
      )
    }
    if (key === 'basalt')
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
      vec3 dx=dFdx(-vViewPosition), dy=dFdy(-vViewPosition);
      vec3 tx=cross(dy,normal), ty=cross(normal,dx);
      float determinant=dot(dx,tx);
      vec3 gradient=sign(determinant)*(dFdx(relief)*tx + dFdy(relief)*ty);
      normal=normalize(abs(determinant)*normal-.38*gradient);
    `,
      )
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      vec3 toSurface=coord-cameraPosition;
      float air=pow(max(dot(normalize(toSurface),normalize(vec3(.49,.55,-1.))),0.),12.);
      outgoingLight+=vec3(.13,.152,.185)*air*smoothstep(30.,105.,length(toSurface));
      #include <opaque_fragment>`,
    )
  }
  return mat
}

export function materials() {
  const atlas = noiseAtlas()
  const detail = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })
  const stone = surfaceMaterial(
    atlas,
    'limestone',
    `
    float grit=texture2D(surfaceAtlas,uv*1.04).g;
    float wash = .45 + .46*wear + .47*grain.r + .16*(grit-.5);
    diffuseColor.rgb *= wash * (.26+.93*grain.b);
    diffuseColor.rgb *= mix(vec3(.73,.72,.70),vec3(1.),smoothstep(0.,12.,coord.y));
  `,
  )
  const rock = surfaceMaterial(
    atlas,
    'basalt',
    `
    vec2 warp=mat2(.87,.44,-.45,.9)*uv+vec2(wear*1.1,grain.r*.24);
    float strata=texture2D(surfaceAtlas,warp*vec2(.074,.45)).r;
    float grit=texture2D(surfaceAtlas,warp*vec2(.81,.24),-.35).r;
    float band=abs(.47-wear+.15*(grain.r-.5));
    float vein=1.-smoothstep(.002,.026,band);
    float crack=1.-smoothstep(.005,.028,abs(.38-grain.r+.16*(strata-.5)));
    float relief=.17*wear+.047*strata+.028*grit-.032*crack;
    float tidalWetness=1.-smoothstep(.24,1.4,coord.y+.62*(wear-.5)+.22*(grit-.5));
    float bedding=coord.y*.85+.24*coord.x-.13*coord.z+wear*.74+.14*strata;
    float ledge=smoothstep(.83,.99,cos(6.28*bedding))*(1.-smoothstep(.08,.48,fwidth(bedding)));
    diffuseColor.rgb*=mix(vec3(1.),vec3(.55,.65,.75),tidalWetness)*(1.-.24*ledge);
    diffuseColor.rgb *= .055+.43*grit+.28*grain.r+.51*wear+.51*strata+.19*vein-.27*crack;
    diffuseColor.rgb *= mix(vec3(.44,.52,.69),vec3(1.),smoothstep(-.1,5.4,coord.y));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.15,.22,.048),smoothstep(.35,.96,faceN.y)*smoothstep(.41,.66,wear)*smoothstep(2.,8.,coord.y));
  `,
  )
  const sand = surfaceMaterial(
    atlas,
    'beach',
    `
    vec2 dune=coord.xz+grain.r*.1;
    float wind=sin(dot(dune,vec2(12.3,22.6))+wear*14.+grain.r);
    float dust=texture2D(surfaceAtlas,uv*.67).g;
    diffuseColor.rgb*=.71+.25*wear+.31*grain.r+.28*(dust-.5)+.048*wind;
    float tidalWetness=1.-smoothstep(.04,.44,coord.y+.13*(wear-.5)+.05*(grain.r-.5));
    diffuseColor.rgb*=mix(vec3(1.),vec3(.55,.61,.69),tidalWetness);
    float grazing=1.-clamp(normalize(cameraPosition-coord).y,0.,1.);
    diffuseColor.rgb+=vec3(.18,.34,.42)*tidalWetness*pow(grazing,4.);
  `,
  )
  return { detail, stone, rock, sand, atlas }
}

export async function daylight(scene, renderer) {
  const texture = await new THREE.TextureLoader().loadAsync('/sky.jpg')
  texture.colorSpace = THREE.SRGBColorSpace
  texture.wrapS = THREE.RepeatWrapping
  const cover = { value: 0 }
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(1, 48, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { sky: { value: texture }, cover },
      vertexShader: `varying vec3 direction;
      void main() {
        direction=position;
        gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;
      }`,
      fragmentShader: `varying vec3 direction;
      uniform sampler2D sky;
      uniform float cover;
      void main(){
        vec3 d=normalize(direction);
        vec2 uv=vec2(atan(d.x,-d.z)/6.283185+.5,asin(d.y)/1.256637);
        vec3 col=texture2D(sky,uv).rgb;
        float halo=pow(max(0.,dot(d,normalize(vec3(.51,.53,-1.)))),10.);
        col+=vec3(.11,.16,.19)*halo;
        col=mix(col,vec3(.061,.162,.375),smoothstep(.89,1.23,d.y));
        vec3 storm=vec3(.095,.145,.216)+.38*dot(col,vec3(.26,.59,.15));
        gl_FragColor=vec4(mix(col,storm,cover),1.);
        #include <colorspace_fragment>
      }`,
    }),
  )
  sky.frustumCulled = false
  sky.renderOrder = 30
  scene.add(sky)
  const lights = createDaylightSky({
    scene,
    renderer,
    sky: false,
    sunPosition: [135, 124, 61],
    sunColor: 0xffe8bd,
    sunIntensity: 4.12,
    hemiIntensity: 1.65,
    skyColor: 0xd5edff,
    groundColor: 0x677ba8,
    shadowRadius: 76,
    shadowFar: 350,
    shadowMapSize: 3072,
    normalBias: 0.041,
    staticShadows: true,
    fogColor: 0xaacae9,
    fogDensity: 0.0048,
  })
  lights.sun.target.position.set(9, 13, 22)
  scene.add(lights.sun.target)
  lights.sun.shadow.bias = -0.00012
  return { ...lights, cover }
}
