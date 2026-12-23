/* WIQ coin geometry, built off the main thread (a module worker) so the opening never stutters.
   Same construction as the coin study (wiq-coin/coin.js): a milled rim, a shallow-dished field,
   the raised WIQ logotype and the star diagram in fine relief. Each part is posted back as plain
   arrays as soon as it is ready. */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.169.0/+esm';
import { SVGLoader } from 'https://cdn.jsdelivr.net/npm/three@0.169.0/examples/jsm/loaders/SVGLoader.js/+esm';
import opentype from 'https://cdn.jsdelivr.net/npm/opentype.js@1.3.4/dist/opentype.module.js';
import {
  mergeVertices,
  mergeGeometries,
  toCreasedNormals,
} from 'https://cdn.jsdelivr.net/npm/three@0.169.0/examples/jsm/utils/BufferGeometryUtils.js/+esm';

/* the WIQ logotype (brand bible master, TM omitted on the coin face) */
const WIQ_D = [
  'M112.955 63.100L161.480 186.067L211.108 54.277L259.082 186.067L309.262 63.100L339.590 63.100L257.428 258.855L209.454 128.444L160.929 258.855L82.627 63.100L112.955 63.100',
  'M362.750 63.100H390.873V246.999H362.750Z',
  'M573.117 202.059C581.939 191.858 589.384 178.348 589.384 155.188C589.384 114.383 561.262 85.709 521.835 85.709C482.408 85.709 454.285 114.383 454.285 155.188C454.285 195.993 482.408 224.667 521.835 224.667C535.620 224.667 545.546 221.634 553.541 217.499L530.479 195.000L565.494 195.000L573.117 202.059M573.392 236.798C559.055 245.897 543.064 250.584 521.835 250.584C466.692 250.584 426.163 209.779 426.163 155.188C426.163 101.149 466.692 59.792 521.835 59.792C576.701 59.792 617.506 101.149 617.506 155.188C617.506 188.825 602.618 209.779 592.140 221.083L621.918 250.584L587.178 250.584L573.392 236.798',
];

/* workers have no DOMParser, so the (absolute M L H V C Q Z) path data is read directly */
function shapePath(d) {
  const sp = new THREE.ShapePath();
  sp.userData = { style: { fillRule: 'nonzero' } };
  const tok = d.match(/[MLHVCQZ]|-?\d*\.?\d+(?:e[-+]?\d+)?/gi);
  let i = 0,
    cmd = '',
    x = 0,
    y = 0,
    sx = 0,
    sy = 0;
  const num = () => parseFloat(tok[i++]);
  while (i < tok.length) {
    if (/[A-Z]/i.test(tok[i])) cmd = tok[i++].toUpperCase();
    if (cmd === 'M') {
      x = num();
      y = num();
      sp.moveTo(x, y);
      sx = x;
      sy = y;
      cmd = 'L';
    } else if (cmd === 'L') {
      x = num();
      y = num();
      sp.lineTo(x, y);
    } else if (cmd === 'H') {
      x = num();
      sp.lineTo(x, y);
    } else if (cmd === 'V') {
      y = num();
      sp.lineTo(x, y);
    } else if (cmd === 'C') {
      const x1 = num(),
        y1 = num(),
        x2 = num(),
        y2 = num();
      x = num();
      y = num();
      sp.bezierCurveTo(x1, y1, x2, y2, x, y);
    } else if (cmd === 'Q') {
      const x1 = num(),
        y1 = num();
      x = num();
      y = num();
      sp.quadraticCurveTo(x1, y1, x, y);
    } else if (cmd === 'Z') {
      if (x !== sx || y !== sy) sp.lineTo(sx, sy);
      sp.currentPath.autoClose = true;
      x = sx;
      y = sy;
      cmd = '';
    } else i++;
  }
  return sp;
}

const R_FIELD = 0.86,
  R_LIP = 0.888,
  Y_LIP = 0.1,
  Y_FIELD = 0.07,
  Y_CENTER = 0.06;
const dish = (r) => Y_CENTER + (Y_FIELD - Y_CENTER) * (r / R_FIELD) ** 2;

function roundedProfile(pts, radii, step = 0.006, arcN = 12) {
  const P = pts.map(([x, y]) => new THREE.Vector2(x, y));
  const out = [P[0].clone()];
  const lineTo = (v) => {
    const a = out[out.length - 1];
    const n = Math.max(1, Math.ceil(a.distanceTo(v) / step));
    for (let k = 1; k <= n; k++) out.push(a.clone().lerp(v, k / n));
  };
  for (let i = 1; i < P.length; i++) {
    const cur = P[i];
    if (i < P.length - 1 && radii[i] > 0) {
      const A = cur.clone().add(P[i - 1].clone().sub(cur).normalize().multiplyScalar(radii[i]));
      const B = cur.clone().add(P[i + 1].clone().sub(cur).normalize().multiplyScalar(radii[i]));
      lineTo(A);
      for (let k = 1; k <= arcN; k++) {
        const t = k / arcN,
          u = 1 - t;
        out.push(
          new THREE.Vector2(
            u * u * A.x + 2 * u * t * cur.x + t * t * B.x,
            u * u * A.y + 2 * u * t * cur.y + t * t * B.y,
          ),
        );
      }
    } else lineTo(cur);
  }
  return out;
}

function rimGeometry() {
  const pts = [
    [R_FIELD, -Y_FIELD],
    [R_LIP, -Y_LIP],
    [1, -Y_LIP],
    [1, Y_LIP],
    [R_LIP, Y_LIP],
    [R_FIELD, Y_FIELD],
  ];
  const rad = [0, 0.008, 0.042, 0.042, 0.008, 0];
  const SEG = 720,
    REEDS = 180,
    DEPTH = 0.0075; /* 4 segments per reed: plenty at landing size */
  let g = new THREE.LatheGeometry(roundedProfile(pts, rad), SEG);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const r = Math.hypot(x, z);
    if (r < 0.9995) continue;
    const ay = Math.abs(y);
    const w = ay < 0.046 ? 1 : ay > 0.058 ? 0 : 1 - (ay - 0.046) / 0.012;
    if (!w) continue;
    const phi = Math.atan2(x, z);
    const c = 0.5 - 0.5 * Math.cos(REEDS * phi);
    const k = (r - DEPTH * Math.pow(c, 0.8) * w) / r;
    p.setX(i, x * k);
    p.setZ(i, z * k);
  }
  g.deleteAttribute('normal');
  g.deleteAttribute('uv');
  g = mergeVertices(g, 1e-5);
  g.computeVertexNormals();
  g.rotateX(Math.PI / 2);
  return g;
}

function fieldGeometry() {
  const g = new THREE.RingGeometry(0, R_FIELD + 0.003, 288, 56);
  const p = g.attributes.position,
    n = g.attributes.normal,
    uv = g.attributes.uv;
  const k = (2 * (Y_FIELD - Y_CENTER)) / (R_FIELD * R_FIELD);
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      r = Math.hypot(x, y);
    p.setZ(i, dish(r));
    v.set(-k * x, -k * y, 1).normalize();
    n.setXYZ(i, v.x, v.y, v.z);
    uv.setXY(i, x * 0.5 + 0.5, y * 0.5 + 0.5);
  }
  return g;
}

function wiqGeometry() {
  const shapes = WIQ_D.flatMap((d) => SVGLoader.createShapes(shapePath(d)));
  let g = new THREE.ExtrudeGeometry(shapes, {
    depth: 9,
    bevelEnabled: true,
    bevelThickness: 6.5,
    bevelSize: 5.5,
    bevelOffset: -5.5,
    bevelSegments: 7,
    curveSegments: 40,
  });
  g.rotateX(Math.PI);
  g.computeBoundingBox();
  const b = g.boundingBox;
  g.translate(-(b.min.x + b.max.x) / 2, -(b.min.y + b.max.y) / 2, -b.min.z);
  const s = 1.14 / (b.max.x - b.min.x);
  g.scale(s, s, s);
  g.translate(0, 0.004, Y_CENTER - 0.006);
  return toCreasedNormals(g, 0.62);
}

/* V5 · the framework words (ASPIRE, ASSESS, ACCORD) struck in raised relief, cut from the Jost outlines and
   bevelled like the WIQ logotype, so they stand off the field in real 3D */
const WORD_FONT = 'https://cdn.jsdelivr.net/npm/@fontsource/jost@5.0.8/files/jost-latin-500-normal.woff';
async function wordGeometries(words) {
  const font = opentype.parse(await (await fetch(WORD_FONT)).arrayBuffer());
  const size = 160,
    track = 0.07 * size,
    out = {};
  for (const w of words) {
    const shapes = [];
    let x = 0;
    for (const gl of font.stringToGlyphs(w)) {
      const d = gl.getPath(x, 0, size).toPathData(3);
      if (d) shapes.push(...SVGLoader.createShapes(shapePath(d)));
      x += (gl.advanceWidth / font.unitsPerEm) * size + track;
    }
    let g = new THREE.ExtrudeGeometry(shapes, {
      depth: 7,
      bevelEnabled: true,
      bevelThickness: 5,
      bevelSize: 3.4,
      bevelOffset: -3.4,
      bevelSegments: 6,
      curveSegments: 24,
    });
    g.rotateX(Math.PI);
    g.computeBoundingBox();
    const b = g.boundingBox;
    g.translate(-(b.min.x + b.max.x) / 2, -(b.min.y + b.max.y) / 2, -b.min.z);
    const s = 1.12 / (b.max.x - b.min.x);
    g.scale(s, s, s);
    g.translate(0, 0, Y_CENTER - 0.006);
    out[w] = toCreasedNormals(g, 0.62);
  }
  return out;
}

function starGeometry() {
  const s = 0.6 / 170,
    W = 7.5 * s;
  const ring = (R, w) => {
    const sh = new THREE.Shape();
    sh.absarc(0, 0, R + w / 2, 0, Math.PI * 2, false);
    const h = new THREE.Path();
    h.absarc(0, 0, R - w / 2, 0, Math.PI * 2, true);
    sh.holes.push(h);
    return sh;
  };
  const poly = (R, a0) =>
    [0, 1, 2].map((i) => {
      const a = a0 + (i * Math.PI * 2) / 3;
      return new THREE.Vector2(Math.cos(a) * R, Math.sin(a) * R);
    });
  const tri = (a0) => {
    const Rv = 170 * s;
    const sh = new THREE.Shape(poly(Rv + W, a0));
    sh.holes.push(new THREE.Path(poly(Rv - W, a0).reverse()));
    return sh;
  };
  const dot = (x, y, r) => {
    const sh = new THREE.Shape();
    sh.absarc(x, y, r, 0, Math.PI * 2, false);
    return sh;
  };
  const lines = [ring(170 * s, W), ring(40 * s, W * 0.85), ring(24 * s, W * 0.8), tri(Math.PI / 2), tri(-Math.PI / 2)];
  const nodes = [dot(0, 0, 10 * s)];
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 3;
    nodes.push(dot(Math.cos(a) * 170 * s, Math.sin(a) * 170 * s, 13.5 * s));
    const b = (i * Math.PI) / 3;
    nodes.push(dot(Math.cos(b) * 98.15 * s, Math.sin(b) * 98.15 * s, 9.5 * s));
  }
  const ex = (shapes, depth, bt, bs) =>
    toCreasedNormals(
      new THREE.ExtrudeGeometry(shapes, {
        depth,
        bevelEnabled: true,
        bevelThickness: bt,
        bevelSize: bs,
        bevelOffset: -bs,
        bevelSegments: 5,
        curveSegments: 72,
      }),
      0.62,
    );
  const g = mergeGeometries([ex(lines, 0.008, 0.0045, 0.0042), ex(nodes, 0.016, 0.007, 0.007)]);
  g.translate(0, 0, Y_CENTER - 0.002);
  return g;
}

/* ---------- the coin band's glyphs (from V4): simple struck emblems built from rectangles, rings and polygons ---------- */
const exG = (shapes, depth, bt, bs, curve = 48) =>
  toCreasedNormals(
    new THREE.ExtrudeGeometry(shapes, {
      depth,
      bevelEnabled: true,
      bevelThickness: bt,
      bevelSize: bs,
      bevelOffset: -bs,
      bevelSegments: 5,
      curveSegments: curve,
    }),
    0.62,
  );
const V2 = (x, y) => new THREE.Vector2(x, y);
const rect = (cx, cy, w, h, rot = 0) => {
  const c = Math.cos(rot),
    s = Math.sin(rot);
  return new THREE.Shape(
    [
      [-w / 2, -h / 2],
      [w / 2, -h / 2],
      [w / 2, h / 2],
      [-w / 2, h / 2],
    ].map(([x, y]) => V2(cx + x * c - y * s, cy + x * s + y * c)),
  );
};
const disc = (cx, cy, r) => {
  const sh = new THREE.Shape();
  sh.absarc(cx, cy, r, 0, Math.PI * 2, false);
  return sh;
};
const annulus = (cx, cy, r, w, ry) => {
  const k = (ry || r) / r;
  const sh = new THREE.Shape(),
    h = new THREE.Path();
  sh.absellipse(cx, cy, r + w / 2, (r + w / 2) * k, 0, Math.PI * 2, false);
  h.absellipse(cx, cy, r - w / 2, (r - w / 2) * k, 0, Math.PI * 2, true);
  sh.holes.push(h);
  return sh;
};
const polygon = (pts, hole) => {
  const sh = new THREE.Shape(pts.map(([x, y]) => V2(x, y)));
  if (hole) sh.holes.push(new THREE.Path(hole.map(([x, y]) => V2(x, y)).reverse()));
  return sh;
};
const stroke = (pts, w) => {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i],
      [x1, y1] = pts[i + 1],
      L = Math.hypot(x1 - x0, y1 - y0);
    out.push(rect((x0 + x1) / 2, (y0 + y1) / 2, L, w, Math.atan2(y1 - y0, x1 - x0)));
  }
  for (let i = 1; i < pts.length - 1; i++) out.push(disc(pts[i][0], pts[i][1], w / 2));
  return out;
};
const GLYPHS = {
  equity: () => [
    ...stroke(
      [
        [-0.46, -0.26],
        [-0.17, 0.02],
        [0.03, -0.13],
        [0.36, 0.2],
      ],
      0.075,
    ),
    polygon([
      [0.25, 0.27],
      [0.47, 0.32],
      [0.42, 0.1],
    ]),
  ],
  fixed: () => [
    rect(0, 0.24, 0.62, 0.1),
    rect(0, 0.04, 0.78, 0.1),
    rect(0, -0.16, 0.94, 0.1),
    rect(0, -0.33, 1.02, 0.04),
  ],
  gold: () => {
    const ingot = (cx, cy) =>
      polygon([
        [cx - 0.24, cy - 0.12],
        [cx + 0.24, cy - 0.12],
        [cx + 0.17, cy + 0.12],
        [cx - 0.17, cy + 0.12],
      ]);
    return [ingot(-0.255, -0.17), ingot(0.255, -0.17), ingot(0, 0.12)];
  },
  estate: () => [
    polygon(
      [
        [-0.4, -0.36],
        [0.4, -0.36],
        [0.4, 0.06],
        [0, 0.4],
        [-0.4, 0.06],
      ],
      [
        [-0.09, -0.36],
        [0.09, -0.36],
        [0.09, -0.08],
        [-0.09, -0.08],
      ],
    ),
    rect(0.25, 0.25, 0.09, 0.2),
  ],
  global: () => [annulus(0, 0, 0.4, 0.07), annulus(0, 0, 0.17, 0.06, 0.4), rect(0, 0, 0.82, 0.06)],
  private: () => [
    polygon(
      [
        [-0.42, 0.14],
        [-0.22, 0.34],
        [0.22, 0.34],
        [0.42, 0.14],
        [0, -0.38],
      ],
      [
        [-0.32, 0.12],
        [-0.17, 0.27],
        [0.17, 0.27],
        [0.32, 0.12],
        [0, -0.26],
      ],
    ),
    rect(0, 0.13, 0.72, 0.05),
    ...stroke(
      [
        [-0.1, 0.3],
        [0, 0.13],
        [0.1, 0.3],
      ],
      0.045,
    ),
  ],
};
function glyphGeometry(key) {
  const g = exG(GLYPHS[key](), 0.012, 0.006, 0.0055);
  g.translate(0, 0, Y_CENTER - 0.002);
  return g;
}

function send(name, g) {
  const geo = {},
    transfer = [];
  for (const k of ['position', 'normal', 'uv']) {
    const a = g.getAttribute(k);
    if (!a) continue;
    const arr = new Float32Array(a.array);
    geo[k] = arr;
    transfer.push(arr.buffer);
  }
  if (g.index) {
    const src = g.index.array,
      arr = src instanceof Uint32Array ? new Uint32Array(src) : new Uint16Array(src);
    geo.index = arr;
    transfer.push(arr.buffer);
  }
  self.postMessage({ name, geo }, transfer);
}

self.onmessage = async () => {
  try {
    send('field', fieldGeometry());
    send('wiq', wiqGeometry());
    send('star', starGeometry());
    send('rim', rimGeometry());
    for (const k of Object.keys(GLYPHS)) send('g_' + k, glyphGeometry(k));
    try {
      const W = await wordGeometries(['ASPIRE', 'ASSESS', 'ACCORD']);
      for (const k of Object.keys(W)) send('w_' + k.toLowerCase(), W[k]);
    } catch (e) {
      /* the framework coin falls back to its engraved faces */
    }
    self.postMessage({ done: true });
  } catch (e) {
    self.postMessage({ error: String((e && e.message) || e) });
  }
};
