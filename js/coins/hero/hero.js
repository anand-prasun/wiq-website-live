/* WIQ front page · one coin hovering in front of a sheet of reeded glass, a maroon light behind it, and a torch.

   The coin comes in from the right, turning on its upright axis like a coin set spinning, slows, and stays in the air in front of the
   wall: it rises and sinks a little, leans a little, and turns slightly toward the light; its shadow on the wall answers every move.
   The torch follows the pointer and lights the coin and the wall alike (with no pointer it rests by the coin and drifts a little).

   Each frame: 1. the coin, on its own small transparent buffer, in linear light
               2. the light behind the glass, with the torch in it and the coin's shadow on it (fluted.js, FIELD)
               3. the glass in front of that, the nav's liquid lenses, and the coin in front of it all (fluted.js, REEDS)        */
import * as THREE from 'three';
import { geometry, heightCanvas, normalMap, sunrayTex, starField } from './parts.js?v=1';
import { FIELD, REEDS, rib, RIB_N } from './fluted.js?v=10';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
  smooth = (t) => {
    t = clamp(t, 0, 1);
    return t * t * (3 - 2 * t);
  },
  nextFrame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
const E = 1.14; /* the coin's buffer reaches this many radii from its centre */
const DIST = 6.4; /* the lens, in coin radii from the coin */
const POSE = [-0.17, -0.36, 0.035],
  REST = [
    -0.86, -0.8,
  ]; /* how the coin leans, turned enough to show its milled edge; where the torch rests, in radii from it */
const BEAM = 2.0,
  LAMP_Z = 1.55,
  LAMP = 6.4; /* the torch: its reach on the coin and its height above it, in radii; its strength */

/* ---------- what the metal sees ---------- */

function pmrem(renderer, build) {
  const s = new THREE.Scene(),
    made = [];
  const sph = (c) => {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(40, 24, 12),
      new THREE.MeshBasicMaterial({ color: c, side: THREE.BackSide }),
    );
    s.add(m);
    made.push(m);
  };
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  {
    const g = cv.getContext('2d'),
      im = g.createImageData(128, 128); /* a soft box: flat in the middle, feathered at its sides */
    for (let y = 0; y < 128; y++)
      for (let x = 0; x < 128; x++) {
        const f = (t) => {
            const q = clamp(Math.min(t, 127 - t) / 26, 0, 1);
            return q * q * (3 - 2 * q);
          },
          v = f(x) * f(y) * 255,
          o = (y * 128 + x) * 4;
        im.data[o] = im.data[o + 1] = im.data[o + 2] = 255;
        im.data[o + 3] = v;
      }
    g.putImageData(im, 0, 0);
  }
  const soft = new THREE.CanvasTexture(cv);
  const box = (w, h, c, p, pos) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(c).multiplyScalar(p),
        map: soft,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    s.add(m);
    made.push(m);
  };
  build(sph, box);
  const pm = new THREE.PMREMGenerator(renderer),
    t = pm.fromScene(s, 0.012).texture;
  pm.dispose();
  made.forEach((m) => {
    m.geometry.dispose();
    m.material.dispose();
  });
  soft.dispose();
  return t;
}
/* the torch as the metal mirrors it: one round head, set a little off the axis, so that even straight on the turned face keeps its
   blades of light and dark; the whole of it is turned to face the coin from wherever the torch is */
const torchEnv = (r) =>
  pmrem(r, (sph, box) => {
    sph(0x000000);
    box(7.5, 7.5, '#fff0e0', 5.4, [3.1, 3.0, 13.4]);
    box(3, 3, '#fffaf2', 9, [3.0, 2.9, 13]);
    box(5, 5, '#fff0e0', 1.5, [-6.5, -5.5, 12.5]);
    box(1.1, 16, '#fff6ea', 4.2, [12.5, 0, 7.5]);
    box(1.1, 16, '#fff2e4', 2.6, [-12.5, 0, 7.5]);
    box(16, 1.0, '#fff8f0', 3.0, [0, 12.5, 7.5]);
  });
/* and a quiet studio round it, enough for the form when the torch is elsewhere */
const studioEnv = (r) =>
  pmrem(r, (sph, box) => {
    sph(new THREE.Color(0.06, 0.026, 0.024));
    box(16, 8, '#fff0e0', 1.5, [-8, 13, 9]);
    box(1.6, 20, '#fff6ea', 2.8, [15, 3, 3]);
    box(20, 2.4, '#ecd3bf', 0.9, [2, -14, 5]);
    box(1.8, 16, '#fff0e0', 1.8, [-16, 0, 1]);
    box(4.2, 7, '#ffeedd', 1.7, [-2.2, 8.6, 12.4]);
    box(3.4, 5, '#ffeada', 0.9, [-9.6, 1.0, 11.6]);
  });

/* ---------- the coin ---------- */

/* struck metal is never dead flat: the tops of the letters and of the rim are given the faintest crown, so light travels over them */
function crown(G) {
  const v = new THREE.Vector3();
  {
    const p = G.wiq.attributes.position,
      n = G.wiq.attributes.normal;
    for (let i = 0; i < p.count; i++)
      if (n.getZ(i) > 0.9995) {
        v.set(p.getX(i) * 0.2, p.getY(i) * 0.6, 1).normalize();
        n.setXYZ(i, v.x, v.y, v.z);
      }
  }
  {
    const p = G.rim.attributes.position,
      n = G.rim.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const nz = n.getZ(i);
      if (Math.abs(nz) < 0.985) continue;
      const x = p.getX(i),
        y = p.getY(i),
        r = Math.hypot(x, y),
        t = clamp((r - 0.944) / 0.052, -1, 1) * 0.17;
      v.set(n.getX(i) + (t * x) / r, n.getY(i) + (t * y) / r, nz).normalize();
      n.setXYZ(i, v.x, v.y, v.z);
    }
  }
}

async function makeCoin(renderer, G, S) {
  const h = heightCanvas(S);
  starField(h.getContext('2d'), S, 'rgb(78,78,78)');
  crown(G);
  await nextFrame();
  const N = normalMap(renderer, h, S, 3, 0.035, 2.75, 0.075);
  await nextFrame();
  const cc = document.createElement('canvas');
  cc.width = cc.height = S / 2;
  {
    const c = cc.getContext('2d');
    c.fillStyle = '#d59c89';
    c.fillRect(0, 0, S, S);
    starField(c, S / 2, 'rgba(255,226,214,.30)');
  }
  const C = new THREE.CanvasTexture(cc);
  C.colorSpace = THREE.SRGBColorSpace;
  C.anisotropy = 8;
  const U = {
      uKeyRot: { value: new THREE.Matrix3() },
      uLamp: { value: new THREE.Vector3(0, 0, 1.5) },
      uBeam: { value: BEAM },
      uRoom: { value: studioEnv(renderer) },
    },
    env = torchEnv(renderer);
  const mk = (o, room = 1) => {
    const m = new THREE.MeshPhysicalMaterial(Object.assign({ metalness: 1, envMap: env, envMapIntensity: 1 }, o));
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, U, { uRoomK: { value: room } });
      sh.vertexShader = sh.vertexShader
        .replace('void main() {', 'varying vec3 vWP;\nvoid main() {')
        .replace(
          '#include <project_vertex>',
          '#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.)).xyz;',
        );
      sh.fragmentShader = sh.fragmentShader
        .replace(
          'void main() {',
          'varying vec3 vWP; uniform vec3 uLamp; uniform float uRoomK, uBeam; uniform sampler2D uRoom;\nvoid main() {',
        )
        .replace(
          '#include <envmap_physical_pars_fragment>',
          'uniform mat3 uKeyRot;\n' +
            THREE.ShaderChunk.envmap_physical_pars_fragment.split('envMapRotation *').join('uKeyRot *'),
        )
        .replace(
          '#include <lights_fragment_maps>',
          `#include <lights_fragment_maps>
        {
          /* a torch: a bright heart and an edge, not a room full of light; and what stands in its way casts a shadow */
          float shd = 1., bd = length(vWP.xy - uLamp.xy) / uBeam, fall = 1.12 * (.52 * exp(-bd * bd / .30) + .48 * (1. - smoothstep(.45, 1., bd)));
          #if NUM_SPOT_LIGHT_SHADOWS > 0
            SpotLightShadow sls = spotLightShadows[0];
            shd = getShadow(spotShadowMap[0], sls.shadowMapSize, sls.shadowIntensity, sls.shadowBias, sls.shadowRadius, vSpotLightCoord[0]);
          #endif
          radiance *= fall * mix(.22, 1., shd);
          vec3 n2 = geometryNormal;
          #ifdef USE_ANISOTROPY
            vec3 bn = cross(material.anisotropyB, geometryViewDir); bn = normalize(cross(bn, material.anisotropyB));
            n2 = normalize(mix(bn, geometryNormal, pow2(pow2(1. - material.anisotropy * (1. - material.roughness)))));
          #endif
          vec3 rr = reflect(-geometryViewDir, n2); rr = normalize(mix(rr, n2, material.roughness * material.roughness));
          radiance += textureCubeUV(uRoom, inverseTransformDirection(rr, viewMatrix), material.roughness).rgb * uRoomK;
        }`,
        );
    };
    return m;
  };
  const field = mk(
    { color: '#ffffff', map: C, roughness: 0.27, normalMap: N, anisotropy: 0.82, anisotropyMap: sunrayTex() },
    2.1,
  );
  field.normalScale.setScalar(1.5);
  const rim = mk({ color: '#dca997', roughness: 0.17 }, 1.8),
    relief = mk({ color: '#f6d8cb', roughness: 0.2 }, 2.1);
  const mesh = (g, m, cast) => {
    const o = new THREE.Mesh(g, m);
    o.receiveShadow = true;
    o.castShadow = !!cast;
    return o;
  };
  /* both sides are struck alike, so the coin reads WIQ on every half turn as it spins in; at rest the far side is not drawn */
  const back = new THREE.Group();
  back.add(mesh(G.field, field), mesh(G.wiq, relief, true));
  back.rotation.y = Math.PI;
  /* for its own small shadows a plain ring stands in for the milled rim */
  const ring = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        [0.888, 0.02],
        [0.888, 0.098],
        [0.99, 0.098],
        [0.99, 0.02],
      ].map((p) => new THREE.Vector2(...p)),
      160,
    ).rotateX(Math.PI / 2),
    new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide }),
  );
  ring.castShadow = true;
  const root = new THREE.Group();
  root.add(mesh(G.rim, rim), mesh(G.field, field), mesh(G.wiq, relief, true), back, ring);
  return { root, back, U };
}

/* ---------- what the two shaders of the wall share ---------- */

const HEAD = /* glsl */ `
precision highp float; precision highp sampler2D;
uniform vec2 uRes; uniform float uDpr, uK, uT, uOn, uExp;
uniform vec3 uL;                 /* the torch, px, z toward the viewer */
uniform vec3 uCoin;              /* the coin: centre and radius, px */
uniform vec4 uShade; uniform float uThin;   /* the coin's shadow on the wall: centre, radius, softness, px; and how narrow it is while the coin turns */
uniform sampler2D tCoin, tBack;
uniform float uLodP, uPitch, uFine, uTorch;   /* uTorch: the torch's reach on the wall, px */
uniform vec4 uQuiet;             /* where the words are: the glass is quieter there */
uniform vec4 uBand; uniform float uBandK, uShK;   /* the band of light: its height at the left and at the coin, where the coin is, its breadth (all of the page's size); its strength; the shadow's */

float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y); }
float fbm(vec2 p){ return .55 * noise(p) + .3 * noise(p * 2.03 + 7.1) + .15 * noise(p * 4.1 + 3.7); }
float gauss(float x){ return exp(-x * x); }
float shade(vec2 p){ float r = clamp((length((p - uShade.xy) * vec2(1. / uThin, 1.02)) - uShade.z + uShade.w) / (2. * uShade.w), 0., 1.); return 1. - r * r * r * (r * (r * 6. - 15.) + 10.); }
/* the coin's buffer is finer than the screen, so it is read at the matching level */
vec4 coinSharp(vec2 p){ vec2 u = (p - uCoin.xy) / (uCoin.z * ${E.toFixed(2)}) * .5 + .5; u.y = 1. - u.y; if (u.x < 0. || u.y < 0. || u.x > 1. || u.y > 1.) return vec4(0.); return textureLod(tCoin, u, uLodP); }
/* the field of light, half the size, with a margin for the strips that look past the edge */
const float MG = 160.;
vec3 back(vec2 p){ return texture(tBack, (p + MG) / (uRes + 2. * MG)).rgb; }
`;

/* ---------- the entry ---------- */

const ENTRY = 3.0; /* seconds */
/* t from 0 to 1: how far it still has to come (1 to 0), how far it still has to turn (radians; it goes a few degrees past and comes back),
   and a last small nod as it is set down */
function entry(t) {
  if (t >= 1) return { far: 0, turn: 0, nod: 0 };
  const m = Math.min(1, t / 0.8),
    far = Math.pow(1 - m, 3.4),
    q = t - 1,
    s = 1 + 1.55 * q * q * q + 0.55 * q * q;
  const w = Math.max(0, t - 0.6) * ENTRY;
  return {
    far,
    turn: -4 * Math.PI * (1 - s),
    nod: 0.085 * Math.sin(w * 6.4) * Math.exp(-w * 3.1) * (1 - clamp((t - 0.9) / 0.1, 0, 1)),
  };
}

/* ---------- the page ---------- */

export async function hero(o) {
  const sec = document.querySelector(o.section),
    cv = sec.querySelector(o.canvas),
    get = (s) => s && sec.querySelector(s),
    nav = get(o.nav),
    words = get(o.words),
    title = get(o.title),
    edge = get(o.edge),
    pills = o.pills ? [...sec.querySelectorAll(o.pills)] : [];
  /* o.place(w, h) → { R, cx, cy }: the coin alone in a room without words or nav (the pop-up's thank you); o.wait(): nothing plays while it says so */
  const phone = () =>
    matchMedia(
      '(max-width: 560px), (max-width: 860px) and (min-height: 501px), (max-width: 1100px) and (orientation: portrait)',
    ).matches;

  const renderer = new THREE.WebGLRenderer({
    canvas: cv,
    antialias: false,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(0x000000, 0);
  const G = await geometry(),
    small = innerWidth < 760 || !!o.place,
    coin = await makeCoin(renderer, G, small ? 1024 : 2048);

  const scene = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(THREE.MathUtils.radToDeg(2 * Math.atan(E / DIST)), 1, 1, 20);
  cam.position.z = DIST;
  scene.add(coin.root);
  /* the torch itself, for the brushed sweep and the shadows of the letters; three small ones beside it stretch its glint */
  const lamp = new THREE.SpotLight(0xfff5ea, LAMP, 0, Math.atan((BEAM * 1.1) / LAMP_Z), 1, 2);
  lamp.castShadow = true;
  lamp.shadow.mapSize.setScalar(small ? 512 : 1024);
  lamp.shadow.bias = -0.0012;
  lamp.shadow.normalBias = 0.006;
  lamp.shadow.radius = 3.5;
  lamp.shadow.camera.near = 0.3;
  lamp.shadow.camera.far = 12;
  const OFF = [
      [-0.34, 0.22],
      [0.3, 0.34],
      [0.12, -0.38],
    ],
    side = OFF.map(() => new THREE.PointLight(0xfff2e6, 1, 0, 2));
  scene.add(lamp, lamp.target, ...side);

  const half = {
    type: THREE.HalfFloatType,
    depthBuffer: false,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
  };
  const rt = new THREE.WebGLRenderTarget(4, 4, {
    samples: 4,
    type: THREE.HalfFloatType,
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
    magFilter: THREE.LinearFilter,
  });
  const wallRT = new THREE.WebGLRenderTarget(4, 4, half);
  const ribTex = new THREE.DataTexture(new Float32Array(RIB_N * 4), RIB_N, 1, THREE.RGBAFormat, THREE.FloatType);
  ribTex.wrapS = THREE.RepeatWrapping;
  ribTex.minFilter = ribTex.magFilter = renderer.extensions.has('OES_texture_float_linear')
    ? THREE.LinearFilter
    : THREE.NearestFilter;
  const U = {},
    u = (n, v) => {
      U[n] = { value: v };
    };
  u('uRes', new THREE.Vector2());
  u('uDpr', 1);
  u('uK', 1);
  u('uT', 0);
  u('uOn', 0);
  u('uExp', 1);
  u('uL', new THREE.Vector3());
  u('uCoin', new THREE.Vector3(0, 0, 1));
  u('uShade', new THREE.Vector4(0, 0, 1, 1));
  u('uThin', 1);
  u('tCoin', rt.texture);
  u('tBack', wallRT.texture);
  u('tRib', ribTex);
  u('uLodP', 0);
  u('uPitch', 27);
  u('uFine', 1);
  u('uTorch', 1);
  u('uDeep', 1);
  u('uPhase', 0);
  u('uQuiet', new THREE.Vector4(0, 0, 1, 1));
  u('uBand', new THREE.Vector4(0.8, 0.5, 0.8, 1));
  u('uBandK', 1);
  u('uCoin0', new THREE.Vector3(0, 0, 1));
  u('uShK', 0.8);
  u('uPill', [new THREE.Vector4(), new THREE.Vector4()]);
  u('uLens', 0);
  u('uBN', new THREE.Vector2(4, 4));
  const pass = (fragmentShader) => {
    const m = new THREE.Mesh(
        new THREE.PlaneGeometry(2, 2),
        new THREE.ShaderMaterial({
          glslVersion: THREE.GLSL3,
          uniforms: U,
          vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }',
          fragmentShader,
          depthTest: false,
          depthWrite: false,
          blending: THREE.NoBlending,
        }),
      ),
      sc = new THREE.Scene();
    m.frustumCulled = false;
    sc.add(m);
    return sc;
  };
  const wallPass = pass(FIELD(HEAD)),
    page = pass(REEDS(HEAD)),
    flat = new THREE.Camera();

  /* where everything stands: see the desktop case in layout(); on a phone the coin takes the space between the bar and the words */
  let W = 1,
    H = 1,
    R = 1,
    cx = 0,
    cy = 0,
    cap = 2,
    boxes = [];
  const lens = pills.map((el) => ({ el, s: 1, to: 1, x: 0, y: 0, w: 0, h: 0 }));
  function layout() {
    W = sec.clientWidth;
    H = sec.clientHeight;
    if (!W || !H) return;
    const pr = Math.min(devicePixelRatio || 1, cap),
      s = sec.getBoundingClientRect(),
      right = edge ? edge.getBoundingClientRect().right - s.left : W,
      ph = phone() || !!o.place;
    if (o.place) ({ R, cx, cy } = o.place(W, H));
    else if (ph) {
      const t = nav.offsetTop + nav.offsetHeight,
        room = Math.max(120, words.offsetTop - t);
      R = Math.min(W * 0.34, H * 0.2, room * 0.47) * 0.8;
      cx = W * 0.5;
      cy = t + clamp(room * 0.44, R, room - R);
    } else {
      /* from the top of the headline's capitals to the foot of the button: the coin takes that height and that middle line; across, it stands
         halfway between the end of the headline and the right margin */
      const y0 = words.offsetTop - words.offsetHeight / 2,
        top = y0 + title.offsetTop + parseFloat(getComputedStyle(title).fontSize) * 0.19,
        foot = y0 + words.offsetHeight,
        end = words.offsetLeft + words.offsetWidth,
        R0 = Math.min((2 * right - W) * 0.1645, H * 0.25) * 0.8;
      R = Math.min(clamp((foot - top) * 0.513, R0 * 0.92, R0 * 1.12), (right - end) * 0.46);
      cx = (end + right) / 2;
      cy = Math.max(R + 96, (top + foot) / 2);
    }
    renderer.setPixelRatio(pr);
    renderer.setSize(W, H, false);
    const px = Math.min(2048, Math.round(2 * R * E * Math.max(2, pr * 1.2)));
    if (rt.width !== px) rt.setSize(px, px);
    const bw = Math.ceil((W + 320) / 2),
      bh = Math.ceil((H + 320) / 2);
    if (wallRT.width !== bw || wallRT.height !== bh) wallRT.setSize(bw, bh);
    U.uBN.value.set(bw, bh);
    U.uRes.value.set(W, H);
    U.uDpr.value = pr;
    U.uK.value = Math.max(W / 1440, H / 900, 0.62);
    U.uLodP.value = Math.max(0, Math.log2(px / (2 * R * E * pr)) - 0.15);
    /* the strips keep the page's own measure: a whole number of them between the two margins, so a joint falls exactly on each */
    const lead = words ? words.getBoundingClientRect().left - s.left : 0,
      run = right - lead,
      pitch = run / Math.round(run / (o.place ? 20 : ph ? 14.5 : clamp(W * 0.0159, 20.4, 25.5)));
    U.uPitch.value = pitch;
    U.uPhase.value = lead;
    U.uDeep.value = 3.1 * pitch;
    ribTex.image.data.set(rib(pitch, 1.1 / pr));
    ribTex.needsUpdate = true;
    U.uTorch.value = ph ? W * 0.46 : Math.min(W, 1900) * 0.185;
    U.uBand.value.set(ph ? 0.62 : 0.84, ph ? cy / H + 0.02 : cy / H - 0.02, ph ? 0.72 : cx / W, ph ? 0.74 : 1);
    U.uBandK.value = 1;
    U.uCoin0.value.set(cx, cy, R);
    if (!words) U.uQuiet.value.set(-9e3, -9e3, 60, 60);
    else {
      const t = words.getBoundingClientRect();
      U.uQuiet.value.set(
        t.left - s.left + t.width / 2,
        t.top - s.top + t.height / 2,
        Math.max(60, t.width * 0.62),
        Math.max(60, t.height * 0.72),
      );
    }
    /* the nav's lenses: where they stand without their entry or their hover, both of which are added below */
    for (const l of lens) {
      let x = 0,
        y = 0;
      for (let n = l.el; n && n !== sec; n = n.offsetParent) {
        x += n.offsetLeft;
        y += n.offsetTop;
      }
      Object.assign(l, { x, y, w: l.el.offsetWidth, h: l.el.offsetHeight });
    }
  }
  new ResizeObserver(layout).observe(sec);
  layout();
  if (document.fonts) document.fonts.ready.then(layout);
  setTimeout(layout, 2600);

  /* the torch: where the pointer is; with no pointer, it rests by the coin and drifts a little */
  const L = { x: cx - R * 2.6, y: cy - R * 0.6, tx: 0, ty: 0, on: false, hold: null };
  const rest = (t) => {
    const d = reduce ? 0 : 1;
    return [
      cx + R * (REST[0] + d * 0.2 * Math.sin(t * 0.42)),
      cy + R * (REST[1] + d * 0.13 * Math.sin(t * 0.31 + 1.2)),
    ];
  };
  if (reduce) [L.x, L.y] = rest(0);
  const move = (e) => {
      const b = cv.getBoundingClientRect();
      L.tx = e.clientX - b.left;
      L.ty = e.clientY - b.top;
      L.on = true;
    },
    off = () => {
      L.on = false;
    };
  for (const n of ['pointermove', 'pointerdown']) sec.addEventListener(n, move, { passive: true });
  for (const n of ['pointerleave', 'pointercancel']) sec.addEventListener(n, off, { passive: true });
  sec.addEventListener(
    'pointerup',
    (e) => {
      if (e.pointerType !== 'mouse') off();
    },
    { passive: true },
  );
  addEventListener('blur', off);
  /* a pill that is a button swells a little under the hand and gives when pressed; its lens in the canvas moves with it */
  for (const l of lens)
    if (l.el.matches('a')) {
      const to = (v) => () => {
        l.to = v;
      };
      l.el.addEventListener('pointerenter', (e) => {
        if (e.pointerType === 'mouse') l.to = 1.05;
      });
      l.el.addEventListener('pointerleave', to(1));
      l.el.addEventListener('pointerdown', to(0.98));
      l.el.addEventListener('pointerup', (e) => {
        l.to = e.pointerType === 'mouse' ? 1.05 : 1;
      });
    }
  let seen = true;
  new IntersectionObserver((e) => {
    seen = e[0].isIntersecting;
  }).observe(sec);

  const v = new THREE.Vector3(),
    Z = new THREE.Vector3(0, 0, 1),
    qt = new THREE.Quaternion(),
    m4 = new THREE.Matrix4();
  let last = performance.now(),
    slow = 0,
    n = 0,
    clock = -1,
    held = null,
    held2 = 1.1; /* clock: seconds since the page was uncovered; -1 while the opening still covers it */
  try {
    await renderer.compileAsync(scene, cam);
  } catch (e) {
    /* the first frame compiles */
  }

  function draw(now, dt) {
    const t = now / 1000,
      since = Math.max(0, clock);
    const e = reduce ? entry(1) : entry(held != null ? held : clamp(since / ENTRY, 0, 1)),
      moving = e.far > 0 || e.turn !== 0 || e.nod !== 0;
    /* a slower screen gets fewer pixels, never a slower light */
    if (since > ENTRY + 0.5 && n < 400) {
      n++;
      if (dt > 0.024) slow++;
      if (n % 60 === 0) {
        if (slow > 24 && cap > 1) {
          cap = Math.max(1, cap - 0.35);
          layout();
        }
        slow = 0;
      }
    }
    const to = L.hold || (L.on ? [L.tx, L.ty] : rest(t)),
      k = L.hold || (reduce && !L.on) ? 1 : 1 - Math.exp(-dt / (L.on ? 0.13 : since < 3 ? 0.75 : 0.9));
    if (clock >= 0) {
      L.x += (to[0] - L.x) * k;
      L.y += (to[1] - L.y) * k;
    }
    const on = reduce || L.hold ? 1 : clamp(since / 1.5, 0, 1);
    U.uOn.value = on * on * (3 - 2 * on);
    U.uT.value = L.hold ? 10 : t % 1000;
    U.uL.value.set(L.x, L.y, LAMP_Z * R);

    /* the coin now: it comes in from beyond the right edge, nearer to us and a little high, and goes back to its place; there it stays in
       the air. up: how high it is on its slow rise and fall, -1 to 1. It also turns a little toward the light, as if to look at it */
    const air = reduce ? 0 : smooth((since - ENTRY * 0.62) / 2.2),
      a = ((L.hold ? held2 : since) * 2 * Math.PI) / 6.4,
      up = air * Math.sin(a);
    const lx = clamp((L.x - cx) / (W * 0.55), -1, 1),
      ly = clamp((L.y - cy) / (H * 0.55), -1, 1),
      face = reduce ? 0 : smooth((since - ENTRY * 0.7) / 1.4);
    const r = R * (1 + 0.2 * e.far + 0.012 * up),
      x = cx + (W - cx + R * 1.35) * e.far + R * 0.012 * air * Math.sin(a * 0.5 + 1),
      y = cy - R * 0.3 * e.far - R * 0.055 * up;
    U.uCoin.value.set(x, y, r);
    coin.back.visible = moving;
    coin.root.rotation.set(
      POSE[0] + e.nod + 0.04 * air * Math.sin(a + 1.1) + 0.1 * ly * face,
      POSE[1] + e.turn + 0.075 * air * Math.sin(a * 0.5 + 0.4) + 0.17 * lx * face,
      POSE[2] + e.nod * 0.5 + e.far * 0.22 + 0.014 * air * Math.sin(a * 0.75 + 2),
    );

    v.set((L.x - x) / r, -(L.y - y) / r, LAMP_Z);
    coin.U.uLamp.value.copy(v);
    lamp.position.copy(v);
    lamp.target.position.set(v.x, v.y, 0); /* the torch points straight at the wall */
    const reach = Math.hypot(v.x, v.y),
      near = clamp(1.6 - Math.max(0, reach - 0.8) / BEAM, 0, 1);
    side.forEach((s, i) => {
      s.position.set(v.x + OFF[i][0], v.y + OFF[i][1], v.z - 0.05);
      s.intensity = LAMP * 0.16 * near;
    });
    qt.setFromUnitVectors(v.clone().normalize(), Z);
    m4.makeRotationFromQuaternion(qt);
    coin.U.uKeyRot.value.setFromMatrix4(m4);
    /* the wall is far behind the coin, so its shadow hangs well clear of it, down and away from the light; as the coin rises the shadow drops
       further from it and softens, and gathers again as it sinks: that is what puts it in the air */
    const ox = clamp(-(L.x - x) * 0.22, -0.4 * R, 0.4 * R),
      oy = clamp(-(L.y - y) * 0.17, -0.26 * R, 0.26 * R),
      lift = 1 + 1.6 * e.far + 0.13 * up;
    U.uShade.value.set(
      x + 0.3 * R * lift + ox,
      y + 0.66 * R * lift + oy,
      R * 0.84,
      R * 0.44 * (1 + 0.5 * e.far + 0.14 * up),
    );
    U.uShK.value = 0.8 - 0.05 * up;
    U.uThin.value = moving ? Math.max(0.34, Math.abs(Math.cos(POSE[1] + e.turn))) / Math.cos(POSE[1]) : 1;

    /* the nav's glass comes up with its words, and swells with its button */
    const rise = reduce ? 1 : smooth((since - 0.1) / 1.1);
    U.uLens.value = rise;
    lens.forEach((l, i) => {
      const s = reduce ? 1 : l.s + (l.to - l.s) * (1 - Math.exp(-dt / 0.085));
      if (Math.abs(s - l.s) > 1e-5) {
        l.s = Math.abs(s - l.to) < 0.0004 ? l.to : s;
        l.el.style.scale = l.s;
      }
      U.uPill.value[i].set(l.x + l.w / 2, l.y + l.h / 2, (l.w / 2) * l.s, (l.h / 2) * l.s);
    });

    renderer.setRenderTarget(rt);
    renderer.clear();
    renderer.render(scene, cam);
    renderer.setRenderTarget(wallRT);
    renderer.render(wallPass, flat);
    renderer.setRenderTarget(null);
    renderer.render(page, flat);
    /* the hairline on each pill is brighter on the side the torch is on */
    for (const l of lens) {
      l.el.style.setProperty('--gx', (L.x - l.x).toFixed(0) + 'px');
      l.el.style.setProperty('--gy', (L.y - l.y).toFixed(0) + 'px');
    }
  }
  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden || !seen || (o.wait ? o.wait() : document.documentElement.classList.contains('pop-on'))) {
      last = now;
      return;
    } /* also held still behind the call form */
    const dt = Math.min(0.1, Math.max(0, now - last) / 1000);
    last = now;
    if (clock >= 0) clock += dt;
    else if (!document.documentElement.classList.contains('intro-on'))
      clock = 0; /* nothing starts until the opening has cleared */
    draw(now, dt);
  }
  requestAnimationFrame(frame);
  /* for checking by hand: hold the torch at a point, hold the entry at a moment (0 to 1), play it again */
  const by = {
    at(x, y) {
      L.hold = x == null ? null : [x, y];
    },
    entry(t) {
      held = t;
    },
    air(t) {
      held2 = t;
    },
    replay() {
      held = null;
      clock = 0;
    },
    get p() {
      return [L.x, L.y];
    },
    get cap() {
      return cap;
    },
    get clock() {
      return clock;
    },
    coin: () => [cx, cy, R],
    now: () => U.uCoin.value.toArray(),
  };
  if (!o.place) window.__lamp = by;
  return by;
}
