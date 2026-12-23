/* The front page's coin, built off the main thread (a module worker) so the opening never stutters: a milled rim, a
   shallow-dished field and the raised WIQ logotype. Each part is posted back as plain arrays as soon as it is ready. */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.169.0/+esm';
import { SVGLoader } from 'https://cdn.jsdelivr.net/npm/three@0.169.0/examples/jsm/loaders/SVGLoader.js/+esm';
import {
  mergeVertices,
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
    bevelSegments: 8,
    curveSegments: 64,
  });
  g.rotateX(Math.PI);
  g.computeBoundingBox();
  const b = g.boundingBox;
  g.translate(-(b.min.x + b.max.x) / 2, -(b.min.y + b.max.y) / 2, -b.min.z);
  const s = 1.14 / (b.max.x - b.min.x);
  g = toCreasedNormals(g, 0.62);
  g.scale(s, s, s);
  g.translate(0, 0.004, Y_CENTER - 0.006);
  /* the letters' flat tops are truly flat: without this their normals lean into the bevels and the long triangles show as facets */
  const pos = g.attributes.position,
    nor = g.attributes.normal,
    A = new THREE.Vector3(),
    B = new THREE.Vector3(),
    C = new THREE.Vector3();
  for (let i = 0; i < pos.count; i += 3) {
    A.fromBufferAttribute(pos, i);
    B.fromBufferAttribute(pos, i + 1).sub(A);
    C.fromBufferAttribute(pos, i + 2).sub(A);
    B.cross(C).normalize();
    if (Math.abs(B.z) > 0.9995) for (let k = 0; k < 3; k++) nor.setXYZ(i + k, 0, 0, Math.sign(B.z));
  }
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
    send('rim', rimGeometry());
    self.postMessage({ done: true });
  } catch (e) {
    self.postMessage({ error: String((e && e.message) || e) });
  }
};
