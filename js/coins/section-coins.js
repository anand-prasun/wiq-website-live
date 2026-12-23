/* WIQ V6 · section 04 coin — the V5 framework coin (js/coins.js frameCoin), lifted out with everything it needs:
   the rose-gold struck coin in the viewfinder, a word engraved across its face. It now carries four words
   (Aspire, Assess, Accord, Review) and turns to the step chosen in section 04 (window.__vf6 = { step }). */

import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.169.0/+esm';

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const FINISHES = {
  maroon: {
    metal: '#5c0e24',
    relief: '#86203d',
    field: 0.66,
    relief_r: 0.27,
    rim: 0.36,
    exposure: 1.45,
    key: '#fff0e0',
    accent: '#f2c2b0',
    accentPower: 2.8,
    bgOut: '#050102',
  },
  beige: {
    metal: '#e0d3bb',
    relief: '#f0e8d6',
    field: 0.6,
    relief_r: 0.28,
    rim: 0.34,
    exposure: 1.1,
    key: '#fffaf3',
    accent: '#f6e9d2',
    accentPower: 1.3,
    bgOut: '#040302',
  },
  rosegold: {
    metal: '#d9a492',
    relief: '#f4d6c9',
    field: 0.33,
    relief_r: 0.22,
    rim: 0.3,
    exposure: 1.2,
    key: '#f3f5fb',
    accent: '#ffc4b0',
    accentPower: 2.2,
    bgOut: '#0a0607',
  },
  /* V5 · from the coin study board: Copper Rose (deep copper, a pale rose catch on the rim) and Sage (dark green,
     a mint catch on the rim) */
  copperRose: {
    metal: '#d08c74',
    relief: '#f2bca8',
    field: 0.34,
    relief_r: 0.2,
    rim: 0.24,
    exposure: 1.25,
    key: '#fff3ec',
    accent: '#f6cdbd',
    accentPower: 2.0,
    bgOut: '#6a4034',
  },
  sage: {
    metal: '#7ea58f',
    relief: '#b9d3c2',
    field: 0.3,
    relief_r: 0.2,
    rim: 0.24,
    exposure: 1.4,
    key: '#f4fff8',
    accent: '#cfe8d9',
    accentPower: 2.2,
    bgOut: '#0a110d',
  },
  /* V5 · the second landing's coin after Romir's render: a warm brushed copper, a little deeper and more orange than rose-gold */
  copperRef: {
    metal: '#dcb7a2',
    relief: '#efcbb2',
    field: 0.4,
    relief_r: 0.22,
    rim: 0.26,
    exposure: 1.25,
    key: '#fff1e2',
    accent: '#f6d2ba',
    accentPower: 2.0,
    bgOut: '#58443a',
  },
  /* V5 · a maroon-toned metal: deep wine with a rose catch of light */
  maroonMetal: {
    metal: '#5a1426',
    relief: '#a8606f',
    field: 0.34,
    relief_r: 0.2,
    rim: 0.26,
    exposure: 1.3,
    key: '#fff0ee',
    accent: '#f0b8c2',
    accentPower: 2.4,
    bgOut: '#0a0204',
  },
  paleGold: {
    metal: '#ddd3ba',
    relief: '#f3ecdb',
    field: 0.24,
    relief_r: 0.16,
    rim: 0.2,
    exposure: 1.6,
    key: '#fff6ea',
    accent: '#f4e6d0',
    accentPower: 2.0,
    bgOut: '#0a0806',
  },
  champagne: {
    metal: '#d8c3a0',
    relief: '#f2e6cf',
    field: 0.3,
    relief_r: 0.2,
    rim: 0.24,
    exposure: 1.3,
    key: '#fff6e8',
    accent: '#f1dfbd',
    accentPower: 2.2,
    bgOut: '#0b0904',
  },
  iceSilver: {
    metal: '#e4eaf3',
    relief: '#8ea2c8',
    field: 0.3,
    relief_r: 0.22,
    rim: 0.2,
    exposure: 1.2,
    key: '#f8fbff',
    accent: '#d6e0f2',
    accentPower: 1.8,
    bgOut: '#98a4bb',
  },
  green: {
    metal: '#1f5c47',
    relief: '#33876a',
    field: 0.66,
    relief_r: 0.27,
    rim: 0.36,
    exposure: 1.35,
    key: '#f4fff9',
    accent: '#9de8c6',
    accentPower: 3.0,
    bgOut: '#010504',
  },
};

function geometry() {
  return new Promise((resolve, reject) => {
    const w = new Worker(new URL('./section-coins-geometry.js?v=4', import.meta.url), { type: 'module' });
    let core = false,
      allOk = null;
    const G = {};
    Object.defineProperty(G, '__all', {
      value: new Promise((r) => {
        allOk = r;
      }),
      enumerable: false,
    });
    w.onmessage = (e) => {
      if (e.data.error) {
        w.terminate();
        if (!core) reject(new Error(e.data.error));
        allOk(G);
        return;
      }
      if (e.data.done) {
        w.terminate();
        allOk(G);
        return;
      }
      const d = e.data.geo,
        g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(d.position, 3));
      if (d.normal) g.setAttribute('normal', new THREE.BufferAttribute(d.normal, 3));
      if (d.uv) g.setAttribute('uv', new THREE.BufferAttribute(d.uv, 2));
      if (d.index) g.setIndex(new THREE.BufferAttribute(d.index, 1));
      g.computeBoundingSphere();
      G[e.data.name] = g;
      if (!core && G.rim && G.field && G.wiq && G.star) {
        core = true;
        resolve(G);
      }
    };
    w.onerror = (e) => {
      w.terminate();
      if (!core) reject(new Error('geometry worker: ' + (e.message || 'failed')));
      allOk(G);
    };
    w.postMessage('build');
  });
}

function heightCanvas(text, S) {
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  const C = S / 2,
    U = C;
  g.fillStyle = 'rgb(128,128,128)';
  g.fillRect(0, 0, S, S);
  g.strokeStyle = 'rgb(46,46,46)';
  g.lineWidth = 0.0045 * U;
  for (const r of [0.703, 0.792]) {
    g.beginPath();
    g.arc(C, C, r * U, 0, Math.PI * 2);
    g.stroke();
  }
  const nb = 150,
    rb = 0.826 * U,
    br = 0.0082 * U;
  for (let i = 0; i < nb; i++) {
    const a = (i / nb) * Math.PI * 2,
      x = C + Math.cos(a) * rb,
      y = C + Math.sin(a) * rb;
    const grd = g.createRadialGradient(x, y, 0, x, y, br);
    grd.addColorStop(0, 'rgb(250,250,250)');
    grd.addColorStop(0.65, 'rgb(205,205,205)');
    grd.addColorStop(1, 'rgb(128,128,128)');
    g.fillStyle = grd;
    g.beginPath();
    g.arc(x, y, br, 0, Math.PI * 2);
    g.fill();
  }
  const R = 0.722 * U;
  let size = 0.05 * U;
  const tokens = [...text];
  const measure = () => {
    g.font = `500 ${size}px Jost, "Source Sans 3", sans-serif`;
    return tokens.map((t) => (t === '*' ? size * 0.55 : t === ' ' ? size * 0.32 : g.measureText(t).width));
  };
  let widths = measure();
  let gap = (Math.PI * 2 * R - widths.reduce((a, b) => a + b, 0)) / tokens.length;
  while (gap < size * 0.12 && size > 5) {
    size *= 0.96;
    widths = measure();
    gap = (Math.PI * 2 * R - widths.reduce((a, b) => a + b, 0)) / tokens.length;
  }
  g.fillStyle = 'rgb(18,18,18)';
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  const firstWord = text.split(' ')[0].length;
  let lead = 0;
  for (let i = 0; i < firstWord; i++) lead += widths[i] + gap;
  let th = -(lead - gap) / 2 / R;
  const cap = size * 0.7;
  tokens.forEach((t, i) => {
    const w = widths[i],
      mid = th + w / 2 / R;
    g.save();
    g.translate(C, C);
    g.rotate(mid);
    if (t === '*') {
      const d = size * 0.17,
        cy = -R - cap / 2;
      g.beginPath();
      g.moveTo(0, cy - d * 1.5);
      g.lineTo(d, cy);
      g.lineTo(0, cy + d * 1.5);
      g.lineTo(-d, cy);
      g.closePath();
      g.fill();
    } else if (t !== ' ') g.fillText(t, 0, -R);
    g.restore();
    th += (w + gap) / R;
  });
  return c;
}

/* height → tangent-space normal map on the GPU, with the study's sandblast grain mixed in */
function normalMap(renderer, cv, S, seed, grain = 0.2, k = 2.75) {
  const src = new THREE.CanvasTexture(cv);
  src.colorSpace = THREE.NoColorSpace;
  src.generateMipmaps = false;
  src.minFilter = THREE.LinearFilter;
  src.magFilter = THREE.LinearFilter;
  const rt = new THREE.WebGLRenderTarget(S, S, {
    depthBuffer: false,
    generateMipmaps: true,
    colorSpace: THREE.NoColorSpace,
    minFilter: THREE.LinearMipmapLinearFilter,
    magFilter: THREE.LinearFilter,
  });
  rt.texture.anisotropy = 8;
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uH: { value: src },
      uT: { value: 1 / S },
      uK: { value: k },
      uG: { value: grain },
      uN: { value: 819.2 },
      uS: { value: seed * 57.31 },
    },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform sampler2D uH; uniform float uT, uK, uG, uN, uS; varying vec2 vUv;
      float hash(vec2 p){ vec3 q = fract(vec3(p.xyx + uS) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float grain(vec2 uv){
        vec2 p = uv * uN - .5, i = floor(p), f = fract(p);
        return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y);
      }
      float H(vec2 uv){ return mix(texture2D(uH, uv).r, grain(uv), uG); }
      void main(){
        float nx = -(H(vUv + vec2(uT, 0.)) - H(vUv - vec2(uT, 0.))) * uK;
        float ny = -(H(vUv + vec2(0., uT)) - H(vUv - vec2(0., uT))) * uK;
        gl_FragColor = vec4(normalize(vec3(nx, ny, 1.)) * .5 + .5, 1.);
      }`,
    depthTest: false,
    depthWrite: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  quad.frustumCulled = false;
  const sc = new THREE.Scene();
  sc.add(quad);
  const prev = renderer.getRenderTarget();
  renderer.setRenderTarget(rt);
  renderer.render(sc, new THREE.Camera());
  renderer.setRenderTarget(prev);
  src.dispose();
  mat.dispose();
  quad.geometry.dispose();
  return rt.texture;
}

function roomEnv(renderer) {
  const scene = new THREE.Scene();
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 256;
  const g = c.getContext('2d'),
    sky = g.createLinearGradient(0, 0, 0, 256);
  sky.addColorStop(0, '#cfb49c');
  sky.addColorStop(0.3, '#8e725e');
  sky.addColorStop(0.5, '#4a3426');
  sky.addColorStop(0.62, '#2a1a10');
  sky.addColorStop(1, '#140a05');
  g.fillStyle = sky;
  g.fillRect(0, 0, 16, 256);
  const st = new THREE.CanvasTexture(c);
  st.colorSpace = THREE.SRGBColorSpace;
  scene.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(40, 32, 16),
      new THREE.MeshBasicMaterial({ map: st, side: THREE.BackSide }),
    ),
  );
  const r = document.createElement('canvas');
  r.width = r.height = 128;
  const rg = r.getContext('2d'),
    gr = rg.createRadialGradient(64, 64, 4, 64, 64, 64);
  gr.addColorStop(0, '#fff');
  gr.addColorStop(0.5, 'rgba(255,255,255,.7)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  rg.fillStyle = gr;
  rg.fillRect(0, 0, 128, 128);
  const soft = new THREE.CanvasTexture(r);
  const panel = (w, h, color, power, pos) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(color).multiplyScalar(power),
        map: soft,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    scene.add(m);
  };
  panel(18, 12, '#ffe8cc', 3.2, [-12, 16, -14]); /* the sun through the leaves */
  panel(8, 6, '#fff3e4', 6.0, [-7, 12, -9]);
  panel(16, 10, '#f4dcc4', 0.45, [6, 8, 16]); /* fill from the lens side */
  panel(1.2, 26, '#fff6ec', 5.0, [14, 6, -4]); /* thin strips for crisp edges */
  panel(26, 1.0, '#fff6ec', 3.5, [0, 18, 8]);
  panel(10, 3, '#ffeedd', 4.0, [9, 14, -6]); /* a second, higher window: the bright streak across the brushed face */
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(scene, 0.02).texture;
  pm.dispose();
  scene.traverse((o) => {
    if (o.isMesh) {
      o.geometry.dispose();
      o.material.dispose();
    }
  });
  st.dispose();
  soft.dispose();
  return tex;
}
function buildEnv(renderer, f) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(f.bgOut).multiplyScalar(0.6);
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(128, 128, 10, 128, 128, 128);
  r.addColorStop(0, '#fff');
  r.addColorStop(0.45, 'rgba(255,255,255,.75)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 256, 256);
  const grad = new THREE.CanvasTexture(c);
  grad.colorSpace = THREE.NoColorSpace;
  const panel = (w, h, color, power, pos) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(color).multiplyScalar(power),
        map: grad,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    scene.add(m);
  };
  panel(26, 18, f.key, 0.2, [0, 0, 11]);
  panel(10, 9, f.key, 5.0, [4.2, 2.4, 8.5]);
  panel(3.2, 12, f.accent, f.accentPower, [-5.4, 0.4, 7.5]);
  panel(12, 4, f.key, 1.1, [0, 7.5, 4]);
  panel(1.1, 1.1, '#ffffff', 40, [2.6, 3.4, 8.8]);
  panel(4, 9, f.accent, f.accentPower * 0.6, [-7.5, 0, -1]);
  panel(9, 3, f.key, 2.2, [7.5, 1, 0]);
  panel(12, 4, f.accent, 0.35, [0, -7, 3]);
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(scene, 0.03).texture;
  pm.dispose();
  scene.traverse((o) => {
    if (o.isMesh) {
      o.geometry.dispose();
      o.material.dispose();
    }
  });
  grad.dispose();
  return tex;
}

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const nextFrame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
/* heavy steps never land on the door animation: once the opening starts to part, wait for it to finish */
async function calm() {
  await nextFrame();
  while (window.__wiqDoors && document.getElementById('intro')) await new Promise((r) => setTimeout(r, 120));
}

const LEGEND = {
  obverse: 'WIQCAPITAL * WHERE INTELLIGENCE MEETS CAPITAL * ',
  reverse: 'ASPIRE * ASSESS * ACCORD * WHERE CAPITAL MEETS INTELLIGENCE * ',
};

let SUNRAY = null; /* shared brushing map for brushed faces */
/* one coin: root (place + size) → tilt (pitch, roll) → spin (round and round) → face (twist) */
function makeCoin(pl, G, faceTex, env) {
  const f = FINISHES[pl.key];
  /* each coin is lit for its own resting angle: its studio turns with it, so the key light still finds the face */
  const mats = [];
  const mk = (o) => {
    const m = new THREE.MeshPhysicalMaterial(
      Object.assign({ metalness: 1, envMap: env, envMapIntensity: f.exposure, clearcoat: 0 }, o),
    );
    m.envMapRotation.set(pl.envX || 0, pl.envY || 0, 0);
    mats.push(m);
    return m;
  };
  const brush = pl.brushed ? { anisotropy: 0.6, anisotropyMap: SUNRAY || (SUNRAY = sunrayTex()) } : {};
  const field = mk(Object.assign({ color: f.metal, roughness: f.field, normalMap: faceTex.obverse }, brush));
  const fieldBack = mk(Object.assign({ color: f.metal, roughness: f.field, normalMap: faceTex.reverse }, brush));
  field.normalScale.setScalar(1.15);
  fieldBack.normalScale.setScalar(1.15);
  const rim = mk({ color: f.metal, roughness: f.rim });
  const relief = mk({ color: f.relief, roughness: f.relief_r });
  const root = new THREE.Group(),
    tilt = new THREE.Group(),
    spin = new THREE.Group(),
    face = new THREE.Group();
  root.add(tilt);
  tilt.add(spin);
  spin.add(face);
  const mRim = new THREE.Mesh(G.rim, rim),
    mField = new THREE.Mesh(G.field, field),
    mWiq = new THREE.Mesh(G.wiq, relief);
  const back = new THREE.Group();
  back.rotation.y = Math.PI;
  const mBack = new THREE.Mesh(G.field, fieldBack),
    mStar = new THREE.Mesh(G.star, relief);
  back.add(mBack, mStar);
  face.add(mRim, mField, mWiq, back);
  [mRim, mField, mBack].forEach((m) => {
    m.castShadow = true;
  });
  face.rotation.z = pl.twist || 0;
  return { pl, root, tilt, spin, face, mats };
}

const FOV = 18,
  D = 14,
  tanH = Math.tan((FOV * Math.PI) / 360),
  ZP = -0.5;
function studio(scene) {
  const sun = new THREE.DirectionalLight(0xfff6ea, 1.45);
  sun.position.set(3, 4.5, 5);
  scene.add(sun);
  const shade = new THREE.DirectionalLight(0xffffff, 0);
  shade.position.copy(new THREE.Vector3(-0.15, 0.3, 1).normalize()).multiplyScalar(9);
  shade.castShadow = true;
  shade.shadow.mapSize.set(512, 512); /* soft shadows need few texels; keeps the blur cheap on phones */
  shade.shadow.radius = 8;
  shade.shadow.blurSamples = 16;
  shade.shadow.bias = -0.0005;
  shade.shadow.camera.near = 1;
  shade.shadow.camera.far = 22;
  scene.add(shade);
  scene.add(shade.target);
  const catcher = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShadowMaterial({ color: new THREE.Color('#2a0010'), opacity: 0.2, depthTest: false, depthWrite: false }),
  );
  catcher.position.z = ZP;
  catcher.receiveShadow = true;
  catcher.renderOrder = -1;
  scene.add(catcher);
  return {
    fit(aspect) {
      const hw = (D - ZP) * tanH * 2,
        ww = hw * aspect;
      catcher.scale.set(ww * 1.3, hw * 1.3, 1);
      const sc = shade.shadow.camera,
        ext = Math.max(ww, hw) * 0.75;
      sc.left = -ext;
      sc.right = ext;
      sc.top = ext;
      sc.bottom = -ext;
      sc.updateProjectionMatrix();
    },
  };
}
function makeRenderer(cv) {
  const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
  r.setClearColor(0x000000, 0);
  r.toneMapping = THREE.NeutralToneMapping;
  r.toneMappingExposure = 1;
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.VSMShadowMap;
  return r;
}

const GLOSS = {
  /* the coin study's lacquered (gloss) finishes */
  maroon: { metal: '#680f28', relief: '#7a1430', rough: 0.36, reliefRough: 0.2, cc: 1, ccRough: 0.06, exposure: 1.4 },
  green: { metal: '#205f4a', relief: '#277057', rough: 0.34, reliefRough: 0.2, cc: 1, ccRough: 0.06, exposure: 1.35 },
};
function sunrayTex() {
  /* tangential brushing for the lacquered fields */
  const N = 256,
    out = new Uint8Array(N * N * 4);
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const x = ((i + 0.5) / N) * 2 - 1,
        y = ((j + 0.5) / N) * 2 - 1,
        r = Math.hypot(x, y) || 1,
        o = (j * N + i) * 4;
      out[o] = ((-y / r) * 0.5 + 0.5) * 255;
      out[o + 1] = ((x / r) * 0.5 + 0.5) * 255;
      out[o + 2] = 255;
      out[o + 3] = 255;
    }
  const t = new THREE.DataTexture(out, N, N, THREE.RGBAFormat);
  t.colorSpace = THREE.NoColorSpace;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.needsUpdate = true;
  return t;
}
function glossMats(g, env, face, sunray, envY) {
  const mk = (o) => {
    const m = new THREE.MeshPhysicalMaterial(
      Object.assign({ metalness: 1, envMap: env, envMapIntensity: g.exposure }, o),
    );
    m.envMapRotation.set(0, envY || 0, 0);
    return m;
  };
  const field = (tex) => {
    const m = mk({
      color: g.metal,
      roughness: g.rough,
      normalMap: tex,
      clearcoat: g.cc,
      clearcoatRoughness: g.ccRough,
      clearcoatNormalMap: tex,
      anisotropy: 0.55,
      anisotropyMap: sunray,
    });
    m.clearcoatNormalScale.set(0.7, 0.7);
    return m;
  };
  return {
    field: field(face.obverse),
    fieldBack: field(face.reverse),
    rim: mk({ color: g.metal, roughness: g.rough * 0.7, clearcoat: g.cc, clearcoatRoughness: g.ccRough }),
    relief: mk({ color: g.relief, roughness: g.reliefRough, clearcoat: g.cc, clearcoatRoughness: g.ccRough * 0.7 }),
  };
}
function coinGroup(G, M) {
  const g = new THREE.Group();
  const back = new THREE.Group();
  back.rotation.y = Math.PI;
  const parts = [new THREE.Mesh(G.rim, M.rim), new THREE.Mesh(G.field, M.field), new THREE.Mesh(G.wiq, M.relief)];
  const bparts = [new THREE.Mesh(G.field, M.fieldBack), new THREE.Mesh(G.star, M.relief)];
  back.add(...bparts);
  g.add(...parts, back);
  [parts[0], parts[1], bparts[0]].forEach((m) => {
    m.castShadow = true;
  });
  return g;
}

const STAR_P = [
  [23.43, 10.15],
  [35.14, 10.14],
  [29.28, 20.29],
  [35.14, 30.43],
  [23.43, 30.43],
  [17.57, 40.58],
  [11.72, 30.43],
  [0, 30.43],
  [5.86, 20.29],
  [0, 10.14],
  [11.72, 10.15],
  [17.57, 0],
];
function drawStars(g, S, stroke, glow, across = 9) {
  const C = S / 2,
    U = C,
    R = 0.685 * U;
  const TW = 35.14,
    TH = 40.58,
    k = (2 * R) / (across * TW),
    cw = TW * k,
    ch = TH * k;
  g.save();
  g.beginPath();
  g.arc(C, C, R, 0, Math.PI * 2);
  g.clip();
  g.strokeStyle = stroke;
  g.lineWidth = 0.0052 * U;
  g.lineJoin = 'round';
  if (glow) {
    g.shadowColor = glow;
    g.shadowBlur = 0.004 * U;
  }
  const n = Math.ceil(across / 2) + 1;
  for (let j = -n; j <= n; j++)
    for (let i = -n; i <= n; i++) {
      const cx = C + i * cw,
        cy = C + j * ch;
      if (Math.hypot(cx - C, cy - C) > R + cw) continue;
      g.beginPath();
      STAR_P.forEach(([x, y], q) => {
        const px = cx + (x - TW / 2) * k * 0.9,
          py = cy + (y - TH / 2) * k * 0.9;
        if (q) g.lineTo(px, py);
        else g.moveTo(px, py);
      });
      g.closePath();
      g.stroke();
      g.beginPath();
      g.arc(cx, cy, 0.075 * cw, 0, Math.PI * 2);
      g.stroke();
    }
  g.restore();
}

function wordFont(g, word, U) {
  let size = 0.42 * U;
  const font = () => `500 ${size}px Jost, "Source Sans 3", sans-serif`;
  g.font = font();
  while (g.measureText(word).width > 1.06 * U && size > 8) {
    size *= 0.97;
    g.font = font();
  }
  g.textAlign = 'center';
  g.textBaseline = 'middle';
}
function wordHeight(word, S) {
  const c = heightCanvas('', S),
    g = c.getContext('2d'),
    C = S / 2,
    U = C;
  drawStars(g, S, 'rgb(152,152,152)', null, 6); /* the brand stars over the whole inner field, barely struck */
  wordFont(g, word, U);
  /* letters cut into the face, a soft bevel down into each stroke */
  g.fillStyle = 'rgb(70,70,70)';
  g.shadowColor = 'rgb(70,70,70)';
  g.shadowBlur = 0.016 * U;
  g.fillText(word, C, C + 0.02 * U);
  g.shadowBlur = 0;
  g.fillStyle = 'rgb(28,28,28)';
  g.fillText(word, C, C + 0.02 * U);
  return c;
}
/* the colour of the face: the rose-gold field, the letters in the paler polished relief metal */
function wordColor(word, S, f) {
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d'),
    C = S / 2,
    U = C;
  g.fillStyle = f.metal;
  g.fillRect(0, 0, S, S);
  drawStars(g, S, 'rgba(255,238,228,.3)', null, 6); /* faint, behind the word */
  wordFont(g, word, U);
  g.fillStyle = '#a8695c';
  g.fillText(word, C, C + 0.02 * U);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/* V6 · section 03 — line icons struck into the coin face the same way as the words (24-unit drawings, round strokes) */
const ICONS = {
  career:
    'M3 8.5h18v10.5H3z M8 8.5V6a1.6 1.6 0 0 1 1.6-1.6h4.8A1.6 1.6 0 0 1 16 6v2.5 M3 13.2h18 M10.8 12.4h2.4v2.2h-2.4z',
  education:
    'M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0 M3 12h18 M12 3c2.6 2.6 3.8 5.6 3.8 9s-1.2 6.4-3.8 9 M12 3c-2.6 2.6-3.8 5.6-3.8 9s1.2 6.4 3.8 9 M4.6 7.5h14.8 M4.6 16.5h14.8',
  expansion: 'M3.5 20h17 M6.5 20v-4.5 M11 20v-7.5 M15.5 20v-10 M4.5 11.5L9.5 7l3 2.5 6.8-5.8 M15.6 3.7h3.9v3.9',
  nextchapter:
    'M12 6.6C10 5 7 4.6 3.4 5.1v13c3.6-.5 6.6-.1 8.6 1.5c2-1.6 5-2 8.6-1.5v-13C17 4.6 14 5 12 6.6z M12 6.6v13',
  family:
    'M4.8 7.6a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0 -4.4 0 M14.8 7.6a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0 -4.4 0 M10.3 12.6a1.7 1.7 0 1 0 3.4 0a1.7 1.7 0 1 0 -3.4 0 M3.5 19.5v-3.6a3.5 3.5 0 0 1 7 0v3.6 M13.5 19.5v-3.6a3.5 3.5 0 0 1 7 0v3.6 M9.6 19.5v-1.9a2.4 2.4 0 0 1 4.8 0v1.9',
};
function drawIcon(g, key, U, C, width, size = 0.92) {
  const p = new Path2D(ICONS[key]),
    sz = size * U,
    s = sz / 24;
  g.save();
  g.translate(C - sz / 2, C - sz / 2 + 0.01 * U);
  g.scale(s, s);
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.lineWidth = width;
  g.stroke(p);
  g.restore();
}
/* small: for a coin a finger's width across: the icon larger and bolder, the stars left out */
function iconHeight(key, S, small) {
  const c = heightCanvas('', S),
    g = c.getContext('2d'),
    C = S / 2,
    U = C;
  if (small) {
    g.fillStyle = 'rgb(128,128,128)';
    g.beginPath();
    g.arc(C, C, 0.9 * U, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = 'rgb(28,28,28)';
    g.shadowColor = 'rgb(70,70,70)';
    g.shadowBlur = 0.02 * U;
    drawIcon(g, key, U, C, 1.7, 1.08);
    return c;
  }
  drawStars(g, S, 'rgb(152,152,152)', null, 6);
  g.strokeStyle = 'rgb(70,70,70)';
  g.shadowColor = 'rgb(70,70,70)';
  g.shadowBlur = 0.016 * U;
  drawIcon(g, key, U, C, 1.55);
  g.shadowBlur = 0;
  g.strokeStyle = 'rgb(28,28,28)';
  drawIcon(g, key, U, C, 1.25);
  return c;
}
function iconColor(key, S, f, small) {
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d'),
    C = S / 2,
    U = C;
  g.fillStyle = f.metal;
  g.fillRect(0, 0, S, S);
  if (small) {
    g.strokeStyle = '#6d3226';
    drawIcon(g, key, U, C, 1.7, 1.08);
  } else {
    drawStars(g, S, 'rgba(255,238,228,.3)', null, 6);
    g.strokeStyle = '#a8695c';
    drawIcon(g, key, U, C, 1.35);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

const VF6_WORDS = ['Aspire', 'Assess', 'Accord', 'Review'];
async function frameCoin(sec, cv, G, opt) {
  opt = opt || {};
  const FACES = opt.faces || VF6_WORDS.map((w) => ({ word: w })),
    getStep = opt.step || (() => (window.__vf6 || { step: 0 }).step);
  const renderer = makeRenderer(cv);
  renderer.shadowMap.autoUpdate = true;
  let PR = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(PR);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 60);
  camera.position.set(0, 0, D);
  const rig = studio(scene);
  await calm();
  const S = 1024;
  const GA = await G.__all; /* the raised words come from the worker after the core parts */
  const solid = false; /* V5: the words are engraved into the face, not raised */
  const words = [],
    cols = [];
  if (!solid)
    for (const fc of FACES) {
      /* each face: a word or an icon, engraved */
      words.push(
        normalMap(
          renderer,
          fc.icon ? iconHeight(fc.icon, S) : wordHeight(fc.word.toUpperCase(), S),
          S,
          words.length + 4,
          0.12,
        ),
      );
      cols.push(
        fc.icon ? iconColor(fc.icon, S, FINISHES.rosegold) : wordColor(fc.word.toUpperCase(), S, FINISHES.rosegold),
      );
      await calm();
    }
  const plain = solid ? normalMap(renderer, heightCanvas('', S), S, 4, 0.2) : null;
  const env = buildEnv(renderer, FINISHES.rosegold);
  const coin = makeCoin(
    { key: 'rosegold', twist: 0, envY: -0.35, brushed: true },
    G,
    solid ? { obverse: plain, reverse: plain } : { obverse: words[0], reverse: words[1] },
    env,
  );
  /* no logotype or star here: the word is the face */
  coin.face.children[2].visible = false;
  coin.face.children[3].children[1].visible = false;
  const front = coin.mats[0],
    back = coin.mats[1],
    relief = coin.mats[3];
  let reliefs = null;
  if (solid) {
    /* each word struck in real relief: Aspire and Accord on the front (one shown at a time), Assess on the back */
    /* the letters in a pale polished metal over a deeper field, so each word reads clearly */
    const lit = relief.clone();
    lit.color.set('#fff0ea');
    lit.roughness = 0.1;
    lit.envMapIntensity = 1.7;
    for (const m of [front, back]) {
      m.color.set('#bd7f68');
      m.roughness = 0.3;
    }
    const mk = (g) => {
      const m = new THREE.Mesh(g, lit);
      m.castShadow = true;
      return m;
    };
    reliefs = [mk(GA.w_aspire), mk(GA.w_assess), mk(GA.w_accord)];
    coin.face.add(reliefs[0], reliefs[2]);
    coin.face.children[3].add(reliefs[1]);
    reliefs[2].visible = false;
  } else {
    for (const [m, i] of [
      [front, 0],
      [back, 1],
    ]) {
      m.color.set('#ffffff');
      m.map = cols[i];
      m.normalScale.setScalar(2.6);
      m.needsUpdate = true;
    }
  }
  scene.add(coin.root);

  let W = 1,
    H = 1,
    k = 1,
    base = 1;
  function resize() {
    W = Math.max(1, cv.clientWidth);
    H = Math.max(1, cv.clientHeight);
    PR = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(PR);
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    rig.fit(camera.aspect);
    k = (2 * D * tanH) / H;
    base = Math.min(W, H) * 0.31 * k;
  }
  new ResizeObserver(resize).observe(cv);
  resize();

  /* each change of step is one calm half-turn (1.7 s, eased in and out): the new word is put on the face that is
     turned away, and the coin turns it into view. No spring, no overshoot, no extra spin under the hand. */
  let vis = false,
    t0 = -1,
    yaw = 0,
    from = 0,
    to = 0,
    tw = -1,
    turn = 0,
    lastStp = 0,
    px = 0,
    py = 0,
    tpx = 0,
    tpy = 0;
  const TURN = 0.7; /* quick, as asked: one half-turn in under a second */
  new IntersectionObserver(
    ([e]) => {
      vis = e.isIntersecting;
    },
    { rootMargin: '200px 0px' },
  ).observe(sec);
  sec.addEventListener(
    'pointermove',
    (e) => {
      const r = cv.getBoundingClientRect();
      tpx = clamp(((e.clientX - r.left) / r.width - 0.5) * 2, -1.5, 1.5);
      tpy = clamp(((e.clientY - r.top) / r.height - 0.5) * 2, -1.5, 1.5);
    },
    { passive: true },
  );
  sec.addEventListener('pointerleave', () => {
    tpx = 0;
    tpy = 0;
  });
  try {
    if (renderer.compileAsync) await renderer.compileAsync(scene, camera);
    else renderer.compile(scene, camera);
  } catch (e) {
    /* first draw compiles */
  }

  const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const setFace = (m, i) => {
    m.normalMap = words[i];
    m.map = cols[i];
    m.needsUpdate = true;
  };
  setFace(front, 0);
  let last = performance.now();
  (function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!vis || document.hidden) return;
    if (t0 < 0) t0 = now;
    const t = (now - t0) / 1000;
    const stp = clamp(getStep() | 0, 0, FACES.length - 1);
    if (stp !== lastStp) {
      lastStp = stp;
      turn += 1;
      setFace(turn % 2 === 0 ? front : back, stp); /* the face now turned away gets the new word */
      from = yaw;
      to = turn * Math.PI;
      tw = now;
    }
    if (tw >= 0) {
      const u = reduce ? 1 : clamp((now - tw) / (TURN * 1000), 0, 1);
      yaw = from + (to - from) * ease(u);
      if (u >= 1) tw = -1;
    }
    px += (tpx - px) * (1 - Math.exp(-dt * 2.2));
    py += (tpy - py) * (1 - Math.exp(-dt * 2.2));
    const intro = reduce ? 1 : 1 - Math.pow(1 - clamp(t / 1.6, 0, 1), 3);
    coin.tilt.rotation.set(
      0.05 + (reduce ? 0 : 0.025 * Math.sin(t * 0.45) + py * 0.06),
      0,
      reduce ? 0 : 0.01 * Math.sin(t * 0.3),
    );
    coin.spin.rotation.y = yaw + (reduce ? 0 : 0.05 * Math.sin(t * 0.35) + px * 0.1) + (1 - intro) * -1.0;
    coin.root.position.set(0, reduce || opt.still ? 0 : Math.sin(t * 0.6) * 3 * k, 0);
    coin.root.scale.setScalar(base * (0.88 + 0.12 * intro));
    renderer.render(scene, camera);
  })(performance.now());
  window[opt.handle || '__frameCoin6'] = {
    coin,
    get yaw() {
      return yaw;
    },
  };
}

/* boot: one geometry build shared by both coins; each mounts as its section comes near */
let geoP = null;
const geoOnce = async () => {
  if (!geoP)
    geoP = (async () => {
      const geo = geometry();
      try {
        await Promise.race([document.fonts.load('500 60px Jost'), new Promise((r) => setTimeout(r, 2500))]);
      } catch (er) {}
      return geo;
    })();
  return geoP;
};
function mount(secId, cvId, opt, cls) {
  const sec = document.getElementById(secId),
    cv = document.getElementById(cvId);
  if (!sec || !cv) return;
  let on = false;
  new IntersectionObserver(
    async ([e], o) => {
      if (!e.isIntersecting || on) return;
      on = true;
      o.disconnect();
      try {
        await frameCoin(sec, cv, await geoOnce(), opt);
        document.documentElement.classList.add(cls);
      } catch (err) {
        console.warn('[coin6]', secId, err);
        cv.style.display = 'none';
      }
    },
    { rootMargin: '900px 0px' },
  ).observe(sec);
}
mount('how', 'frameCv', {}, 'coin3d');

/* =========================================================
   V6 · section 02 — life moments (Romir's frame, Dec 2026): one small rose-gold coin at the left of the list, beside the
   moment in play. When the next one comes up (window.__mom, js/sections/main.js) it rolls along the list to it, over its own top
   edge in the direction it travels, and lands showing that moment's icon.
   ========================================================= */
async function momentCoin(sec, cv) {
  const rows = [...sec.querySelectorAll('.mc-q')];
  const G = await geoOnce();
  const renderer = makeRenderer(cv);
  renderer.shadowMap.enabled = false;
  const scene = new THREE.Scene(),
    camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -4000, 4000);
  camera.position.set(0, 0, 2000);
  const sun = new THREE.DirectionalLight(0xfff6ea, 1.45);
  sun.position.set(3, 4.5, 5);
  scene.add(sun);
  const env = buildEnv(renderer, FINISHES.rosegold);
  const sc = document.createElement('canvas');
  sc.width = sc.height = 128;
  {
    const g = sc.getContext('2d'),
      r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(60,34,18,.6)');
    r.addColorStop(0.55, 'rgba(60,34,18,.24)');
    r.addColorStop(1, 'rgba(60,34,18,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
  }
  const shTex = new THREE.CanvasTexture(sc);
  shTex.colorSpace = THREE.SRGBColorSpace;
  const KEYS = ['career', 'education', 'expansion', 'nextchapter', 'family'],
    S = 512,
    nm = [],
    col = [];
  for (let i = 0; i < KEYS.length; i++) {
    nm.push(normalMap(renderer, iconHeight(KEYS[i], S, true), S, i + 4, 0.06));
    col.push(iconColor(KEYS[i], S, FINISHES.rosegold, true));
    await calm();
  }
  const coin = makeCoin(
    { key: 'rosegold', twist: 0, envY: -0.35, brushed: true },
    G,
    { obverse: nm[0], reverse: nm[1] },
    env,
  );
  coin.face.children[2].visible = false;
  coin.face.children[3].children[1].visible = false; /* no logotype or star: the icon is the face */
  coin.face.children[3].rotation.set(
    0,
    Math.PI,
    Math.PI,
  ); /* it turns over its top edge, so the back is struck the other way up */
  const face = coin.mats.slice(0, 2);
  face.forEach((m, i) => {
    m.color.set('#ffffff');
    m.map = col[i];
    m.normalScale.setScalar(2.2);
    m.needsUpdate = true;
  });
  const sh = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false, opacity: 0 }),
  );
  sh.renderOrder = -1;
  scene.add(sh, coin.root);
  let W = 1,
    H = 1,
    R = 1,
    ys = [];
  function layout() {
    W = Math.max(1, cv.clientWidth);
    H = Math.max(1, cv.clientHeight);
    R = (W - 48) / 2; /* the canvas keeps 24px of room each side */
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2) * 1.25);
    renderer.setSize(W, H, false);
    camera.left = -W / 2;
    camera.right = W / 2;
    camera.top = H / 2;
    camera.bottom = -H / 2;
    camera.updateProjectionMatrix();
    const off = cv.offsetTop;
    ys = rows.map((q) => {
      const li = q.parentElement;
      let y = 0;
      for (let e = li; e && e !== cv.offsetParent; e = e.offsetParent) y += e.offsetTop;
      return H / 2 - (y - off + li.offsetHeight / 2);
    });
    snap = true;
  }
  let snap = true,
    vis = false,
    t0 = -1,
    last = performance.now(),
    k = (window.__mom || { k: 0 }).k,
    turn = 0,
    a0 = 0,
    a1 = 0,
    ang = 0,
    y0 = 0,
    y1 = 0,
    y = 0,
    tw = -1,
    dur = 850;
  face[0].normalMap = nm[k];
  face[0].map = col[k];
  new ResizeObserver(layout).observe(cv);
  layout();
  if (document.fonts) document.fonts.ready.then(layout);
  new IntersectionObserver(
    ([e]) => {
      vis = e.isIntersecting;
    },
    { threshold: 0.05 },
  ).observe(sec);
  try {
    if (renderer.compileAsync) await renderer.compileAsync(scene, camera);
  } catch (e) {
    /* first draw compiles */
  }
  const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  (function frame(now) {
    requestAnimationFrame(frame);
    if (!vis || document.hidden) return;
    if (t0 < 0) t0 = now;
    const t = (now - t0) / 1000;
    const m = window.__mom || { k: 0, dur: 850 };
    if (m.k !== k) {
      const dir = ys[m.k] < ys[k] ? 1 : -1;
      k = m.k;
      turn += 1;
      dur = m.dur;
      const f = face[turn % 2];
      f.normalMap = nm[k];
      f.map = col[k];
      a0 = ang;
      a1 = a1 + dir * Math.PI;
      y0 = y;
      y1 = ys[k];
      tw = now;
    }
    let lift = 0;
    if (tw >= 0) {
      const u = reduce ? 1 : clamp((now - tw) / dur, 0, 1),
        e = ease(u);
      ang = a0 + (a1 - a0) * e;
      y = y0 + (y1 - y0) * e;
      lift = Math.sin(Math.PI * e);
      if (u >= 1) tw = -1;
    } else if (snap) {
      y = y1 = ys[k];
      snap = false;
    }
    const intro = reduce ? 1 : 1 - Math.pow(1 - clamp((t - 0.35) / 1.1, 0, 1), 3),
      s = R * (0.6 + 0.4 * intro) * (1 + 0.1 * lift);
    coin.root.visible = intro > 0.001;
    coin.root.position.set(0, y, 0);
    coin.root.scale.setScalar(s);
    coin.tilt.rotation.set(
      0.05 + (reduce ? 0 : 0.03 * Math.sin(t * 0.5)),
      reduce ? 0 : 0.08 * Math.sin(t * 0.4) - (1 - intro) * 1.4,
      0,
    );
    coin.spin.rotation.x = ang;
    sh.position.set(R * (0.08 + 0.1 * lift), y - R * (0.18 + 0.3 * lift), -1500);
    sh.scale.set(R * (2.5 + 0.5 * lift), R * (2.35 + 0.5 * lift), 1);
    sh.material.opacity = 0.62 * intro * (1 - 0.35 * lift);
    renderer.render(scene, camera);
  })(performance.now());
  window.__momentCoin = {
    coin,
    get k() {
      return k;
    },
    get y() {
      return y;
    },
    get ang() {
      return ang;
    },
  };
}

(function mountCoin() {
  const sec = document.getElementById('moments'),
    cv = document.getElementById('momentCv');
  if (!sec || !cv) return;
  let on = false;
  new IntersectionObserver(
    async ([e], o) => {
      if (!e.isIntersecting || on) return;
      on = true;
      o.disconnect();
      try {
        await momentCoin(sec, cv);
        document.documentElement.classList.add('mcoin3d');
      } catch (err) {
        console.warn('[coin6 moments]', err);
        cv.style.display = 'none';
      }
    },
    { rootMargin: '900px 0px' },
  ).observe(sec);
})();

/* for the front page (js/hero-roll.js): the same coin, finish and studio */
export { buildEnv, FINISHES, wordHeight, wordColor, normalMap, iconHeight, iconColor };
