/* The front page's wall, in two real layers: one soft field of maroon light, and in front of it a sheet of reeded glass.
   FIELD  the light: a long band that rises from the words to the coin, crisp on its lower edge and slow to fade above it, running from a
          near-black wine through deep maroon to a dusty rose, which only the torch reaches; the torch is one more light in the same field
   REEDS  the glass: flat strips, each showing its own stretched, turned-over slice of the field, so the light shears from strip to strip;
          between them a hair of shadow and, beside it, a hair of light. The coin's shadow falls on its
          face, so it keeps its round shape and is only nicked by the strips. The nav's pills are thick liquid lenses lying on that glass */

export const FIELD = (HEAD) =>
  HEAD +
  /* glsl */ `
layout(location = 0) out vec4 o; uniform vec2 uBN; uniform vec3 uCoin0;
/* the one palette, in sRGB, blended with soft weights so no step in it can be seen: near-black wine, wine, deep maroon, maroon, rose, pale rose */
vec3 ramp(float v){
  const float S = .135; float w; vec3 c = vec3(0.); float n = 0.;
  w = exp(-pow((v - .00) / S, 2.)); c += w * vec3(.070, .004, .014); n += w;
  w = exp(-pow((v - .22) / S, 2.)); c += w * vec3(.112, .010, .026); n += w;
  w = exp(-pow((v - .46) / S, 2.)); c += w * vec3(.208, .022, .056); n += w;
  w = exp(-pow((v - .70) / S, 2.)); c += w * vec3(.312, .056, .102); n += w;
  w = exp(-pow((v - .95) / S, 2.)); c += w * vec3(.505, .165, .212); n += w;
  w = exp(-pow((v - 1.25) / S, 2.)); c += w * vec3(.735, .390, .395); n += w;
  return pow(c / n, vec3(2.2));
}
void main(){
  vec2 p = gl_FragCoord.xy / uBN * (uRes + 2. * MG) - MG, q = p / uRes; float t = uT;
  /* the band: an S from the lower left to the coin; it breathes, and its brightest part travels slowly along it */
  float m = smoothstep(uBand.z - .52, uBand.z + .34, q.x), yc = mix(uBand.x, uBand.y, m) + .022 * sin(q.x * 5.2 + t * .21) + .012 * sin(q.x * 9. - t * .16);
  float s = q.y - yc, up = uBand.w * (.40 + .10 * sin(q.x * 3.1 + 1.3)), dn = uBand.w * (.185 + .035 * sin(q.x * 4.3 - .6 + t * .13));
  float band = s < 0. ? exp(-pow(-s / up, 1.7)) : exp(-pow(s / dn, 2.1));
  float xb = uBand.z - .115 + .055 * sin(t * .17), run = .60 + .40 * exp(-pow((q.x - xb) / .25, 2.));
  float base = .27 - .17 * smoothstep(.0, .55, s) - .10 * smoothstep(.50, 1.05, q.x) * smoothstep(.45, .0, q.y);
  vec2 w = (p - uCoin0.xy - uCoin0.z * vec2(.62, 1.10)) / (uCoin0.z * vec2(2.1, 1.60)); float lift = .46 * exp(-dot(w, w)) * (1. - .85 * band * run);      /* some of it spills down the wall under the coin, so the coin's shadow has light to stand in */
  float v = base + (.615 - base) * band * run * uBandK + lift;
  /* the torch: a small heart, a body, and a long breath of light round it; it only adds light to the field, so it is cut by the glass exactly as the band is, and it leans the same way */
  vec2 d = (p - uL.xy) / uTorch; d.y += .46 * d.x; float r2 = dot(d, d * vec2(.92, .86)), T = .46 * exp(-7.5 * r2) + .36 * exp(-2.1 * r2) + .18 * exp(-.62 * r2);
  T *= mix(.50, 1., smoothstep(.55, 1.30, length((p - uQuiet.xy) / uQuiet.zw)));   /* never bright enough to trouble the words */
  v += T * mix(.74, .60, smoothstep(.2, .9, v));
  vec3 col = ramp(min(v, 1.27)) * smoothstep(-.35, .12, v);
  o = vec4(col, T);
}`;

/* one strip in cross-section, worked out once; every pixel of the glass only looks itself up here:
   how far along the field it looks, -1 to 1 · how much light comes through · the hair of light beside the joint */
export const RIB_N = 1024;
export function rib(pitch, px) {
  /* px: one sample's width; each entry is averaged over it, so every strip is drawn alike wherever it falls on the screen's grid */
  const out = new Float32Array(RIB_N * 4),
    g = (x) => Math.exp(-x * x),
    ss = (a, b, x) => {
      const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };
  const at = (f) => {
    const u = f * 2 - 1,
      e = Math.min(f, 1 - f) * pitch; /* e: px from the joint */
    return [
      -(u * 0.86 + 0.14 * u * u * u),
      (1.055 - 0.115 * f) * (1 - 0.2 * ss(1 - 2.8 / pitch, 1, f)) * (1 - 0.84 * g(e / 0.66)),
      g((f * pitch - 1.75) / 0.62),
    ];
  };
  for (let i = 0; i < RIB_N; i++) {
    const f = (i + 0.5) / RIB_N,
      v = [0, 0, 0];
    for (let k = -6; k <= 6; k++) {
      let q = f + ((k / 12) * px) / pitch;
      q -= Math.floor(q);
      const w = at(q);
      for (let j = 0; j < 3; j++) v[j] += w[j] / 13;
    }
    out.set(v, i * 4);
  }
  return out;
}

export const REEDS = (HEAD) =>
  HEAD +
  /* glsl */ `
layout(location = 0) out vec4 o; uniform float uDeep, uPhase, uLens; uniform sampler2D tRib; uniform vec4 uPill[2];   /* a pill: centre, half its width, half its height */
void main(){
  vec2 s = vec2(gl_FragCoord.x, uRes.y * uDpr - gl_FragCoord.y) / uDpr, p = s; float wet = 0., lip = 0.;
  /* liquid glass: a thick lens with a rolled edge. It magnifies what is under it, pulls it in hard where the rim rolls over, so the strips bow round its ends, and is never quite flat, like something poured */
  for (int i = 0; i < 2; i++) {
    vec4 b = uPill[i]; if (b.z < 1.) continue;
    vec2 q = s - b.xy, k = vec2(sign(q.x) * max(abs(q.x) - b.z + b.w, 0.), q.y); float l = length(k), e = clamp((b.w - l) / b.w, 0., 1.), in_ = clamp((b.w - l) * uDpr + .5, 0., 1.);
    if (in_ <= 0.) continue;
    float roll = pow(1. - e, 2.4);
    vec2 rip = vec2(noise(q * .050 + 17.3 + float(i) * 9.), noise(q * .050 + 41.7)) - .5;
    vec2 to = -q * vec2(.24, .10) - k / max(l, .001) * roll * b.w * .40 + rip * vec2(4., 18.);
    p += to * uLens * in_; wet = in_ * uLens; lip = roll * in_ * uLens;
  }
  float x0 = (p.x - uPhase) / uPitch, id = floor(x0), f = x0 - id, rnd = hash(vec2(id, 4.7)) - .5;
  vec4 r = texture(tRib, vec2(f, .5));
  float mid = mix((id + .5) * uPitch + uPhase + rnd * 5., p.x, wet * .55), at = r.x * uDeep * (1. - .55 * wet);
  /* thick glass spreads the colours a little: the light's edges run a touch warmer on one side of a strip than on the other */
  vec4 g = texture(tBack, (vec2(mid + at, p.y) + MG) / (uRes + 2. * MG));
  vec3 bk = vec3(back(vec2(mid + at * .93, p.y)).r, g.g, back(vec2(mid + at * 1.07, p.y)).b);
  float thr = 1. - .45 * wet;
  vec3 col = bk * mix(r.y, 1., wet * .55) + r.z * thr * (bk * .30 + vec3(.0052, .0008, .0015) + vec3(.090, .034, .034) * g.a * g.a);
  col *= 1. - uShK * shade(vec2(mix(p.x, mid + at, .30), p.y));
  /* the lens itself: a breath of light in the body, more where its edge rolls over */
  col = mix(col, col * .94 + vec3(.0120, .0040, .0050), wet) + vec3(.046, .020, .020) * lip * (.35 + .65 * smoothstep(.0, .5, bk.r + g.a * .5));

  vec4 c = coinSharp(s); col = col * (1. - c.a) + c.rgb;
  col *= uExp * uOn;
  float pk = max(col.r, max(col.g, col.b)), st = .62;
  if (pk > st) { float dd = 1. - st, np = 1. - dd * dd / (pk + dd - st); col *= np / pk; col = mix(vec3(np), col, 1. / (.12 * (pk - np) + 1.)); }
  col = mix(col * 12.92, 1.055 * pow(max(col, vec3(1e-5)), vec3(1. / 2.4)) - .055, step(.0031308, col));
  col += (hash(gl_FragCoord.xy + fract(uT) * 91.) - .5) / 150.;      /* a very fine grain, as on film: it keeps the long gradient from ever showing a step */
  o = vec4(col, 1.);
}`;
