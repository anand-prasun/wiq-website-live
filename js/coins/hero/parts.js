/* the front page coin's parts: the struck model (built in a worker, geo.js), the face's height and normal maps, the net of
   brand stars, and the lathe brushing. */
import * as THREE from 'three';

function geometry() {
  return new Promise((resolve, reject) => {
    const w = new Worker(new URL('./geo.js?v=1', import.meta.url), { type: 'module' }),
      G = {};
    w.onmessage = (e) => {
      if (e.data.error) {
        w.terminate();
        reject(new Error(e.data.error));
        return;
      }
      if (e.data.done) {
        w.terminate();
        resolve(G);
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
    };
    w.onerror = (e) => {
      w.terminate();
      reject(new Error('geometry worker: ' + (e.message || 'failed')));
    };
    w.postMessage('build');
  });
}

/* the face as a height field: two engraved rings and a row of beads inside the rim */
function heightCanvas(S) {
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d'),
    C = S / 2,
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
      y = C + Math.sin(a) * rb,
      grd = g.createRadialGradient(x, y, 0, x, y, br);
    grd.addColorStop(0, 'rgb(250,250,250)');
    grd.addColorStop(0.65, 'rgb(205,205,205)');
    grd.addColorStop(1, 'rgb(128,128,128)');
    g.fillStyle = grd;
    g.beginPath();
    g.arc(x, y, br, 0, Math.PI * 2);
    g.fill();
  }
  return c;
}

function normalMap(renderer, cv, S, seed, grain = 0.2, k = 2.75, turn = 0) {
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
      uR: { value: turn },
    },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform sampler2D uH; uniform float uT, uK, uG, uN, uS, uR; varying vec2 vUv;
      float hash(vec2 p){ vec3 q = fract(vec3(p.xyx + uS) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float grain(vec2 uv){
        vec2 p = uv * uN - .5, i = floor(p), f = fract(p);
        return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y);
      }
      /* the marks a lathe leaves: fine rings of uneven depth, a little broken along their length */
      float line(float x, float s){ float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(hash(vec2(i, s)), hash(vec2(i + 1., s)), f); }
      float turned(vec2 uv){ vec2 q = uv * 2. - 1.; float r = length(q); return line(r * 330., 3.) * .5 + line(r * 170., 7.) * .32 + line(r * 61., 11.) * .18; }
      float H(vec2 uv){ return mix(texture2D(uH, uv).r, grain(uv), uG) + (uR > 0. ? uR * (turned(uv) - .5) : 0.); }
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

function sunrayTex() {
  /* tangential brushing for the lacquered fields */
  const N = 1024,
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
/* the brand star as one engraved net: every point meets its neighbours', and only whole stars are cut, so nothing breaks at the ring */
function starField(g, S, stroke, across = 9, R = 0.69, lw = 0.003) {
  const C = S / 2,
    U = C,
    TW = 35.14,
    TH = 40.58,
    k = (2 * R * U) / (across * TW),
    cw = TW * k,
    ch = TH * k * 0.75,
    half = 0.5 * TH * k;
  g.save();
  g.strokeStyle = stroke;
  g.lineWidth = lw * U;
  g.lineJoin = 'round';
  const n = Math.ceil(across / 2) + 1;
  for (let j = -n; j <= n; j++)
    for (let i = -n; i <= n; i++) {
      const cx = (i + (j & 1 ? 0.5 : 0)) * cw,
        cy = j * ch;
      if (Math.hypot(cx, cy) + half * 0.86 > R * U) continue;
      g.beginPath();
      STAR_P.forEach(([x, y], q) => {
        const px = C + cx + (x - TW / 2) * k,
          py = C + cy + (y - TH / 2) * k;
        if (q) g.lineTo(px, py);
        else g.moveTo(px, py);
      });
      g.closePath();
      g.stroke();
      g.beginPath();
      g.arc(C + cx, C + cy, 0.085 * cw, 0, Math.PI * 2);
      g.stroke();
    }
  g.restore();
}

export { geometry, heightCanvas, normalMap, sunrayTex, starField };
