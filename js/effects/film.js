/* the film of the life moments: one strip of photographs, sharp in its middle frame. Above and below it the strip melts into
   the paper: the further a point lies from the middle, the softer and the lighter it is, worked out for every pixel, while the
   sides of the pictures stay straight and clean. When the section is reached the strip opens from the middle outwards.
   One quad and one shader (WebGL 2); without it the plain figures of the page show, faded by a mask. (js/sections/main.js drives it) */
(function () {
  window.WIQFilm = function (box) {
    var figs = [].slice.call(box.querySelectorAll('figure')),
      n = figs.length,
      cv = document.createElement('canvas'),
      gl = null;
    try {
      gl = cv.getContext('webgl2', {
        alpha: true,
        premultipliedAlpha: true,
        antialias: false,
        powerPreference: 'low-power',
      });
    } catch (e) {}
    if (!gl) return null;
    /* S size, K device pixels, A B top and foot of the middle frame, P from one frame to the next, W place in the film, N pictures, M the strongest blur, Q how far it has opened, G blur and Z enlargement while it opens */
    var FS =
      '#version 300 es\nprecision highp float; precision highp sampler2DArray; out vec4 o; uniform sampler2DArray T; uniform vec2 S; uniform float K, A, B, P, W, N, M, Q, G, Z;\n' +
      'void main(){ vec2 g = vec2(gl_FragCoord.x, S.y * K - gl_FragCoord.y) / K; float F = B - A, c = (A + B) * .5, d = (g.y - c) / P + W, i = floor(d + .5), l = (d - i) * P, off = i - W, v = clamp(abs(off), 0., 1.);\n' +
      ' float t = g.y < A ? (A - g.y) / A : g.y > B ? (g.y - B) / (S.y - B) : 0.; float b = max(max(v * M * .1, M * pow(t, 1.25)), G);\n' +
      ' float e = .5 / K + b * .8, al = smoothstep(-e, e, F * .5 - abs(l)) * (1. - smoothstep(.02, .97, t)) * smoothstep(0., S.y * .3, Q - abs(g.y - c)); if (al <= .002) { o = vec4(0.); return; }\n' +
      ' float z = 1.05 + .05 * v + Z; vec2 fr = vec2(S.x, F * 1.12), uv = .5 + vec2((g.x / S.x - .5) / z, clamp(l / F, -.5, .5) / (1.12 * z) + .045 * clamp(off, -1., 1.)); float L = mod(i, N), tp = float(textureSize(T, 0).x) / S.x / z, l0 = max(0., log2(tp / K)); vec3 col = vec3(0.);\n' +
      ' if (b < .35) col = textureLod(T, vec3(uv, L), l0).rgb; else { float lb = max(l0, log2(max(1., b * tp * .5))), s = 0.; for (int j = 0; j < 28; j++) { float f = (float(j) + .5) / 28., an = float(j) * 2.39996, w = exp(-2.2 * f); vec2 q = sqrt(f) * b * 1.9 * vec2(cos(an), sin(an)) / fr; vec2 h = uv + q; h = abs(h); h = 1. - abs(1. - h); col += w * textureLod(T, vec3(h, L), lb).rgb; s += w; } col /= s; }\n' +
      ' col = mix(col, vec3(.87, .75, .62), .62 * smoothstep(.04, .8, t));\n' /* it thins through a warm light, so a dark picture does not turn to grey smoke on the paper */ +
      ' o = vec4(col, 1.) * al; }';
    function sh(t, s) {
      var x = gl.createShader(t);
      gl.shaderSource(x, s);
      gl.compileShader(x);
      return x;
    }
    var pr = gl.createProgram();
    gl.attachShader(
      pr,
      sh(
        gl.VERTEX_SHADER,
        '#version 300 es\nvoid main(){ gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }',
      ),
    );
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) {
      console.warn('[film]', gl.getProgramInfoLog(pr));
      return null;
    }
    gl.useProgram(pr);
    var un = {};
    'S K A B P W N M Q G Z T'.split(' ').forEach(function (k) {
      un[k] = gl.getUniformLocation(pr, k);
    });
    var tex = null,
      g = null,
      pos = 0,
      x = 0,
      shape = 0,
      wide = 0;
    cv.className = 'mc-cv';
    cv.setAttribute('aria-hidden', 'true');

    function size() {
      /* the frame in the middle is the one the style sheet gives the figures */
      var w = box.clientWidth,
        h = box.clientHeight;
      if (!w || !h) return;
      var k = Math.min(2, window.devicePixelRatio || 1),
        f = figs[0];
      if (cv.width !== Math.round(w * k) || cv.height !== Math.round(h * k)) {
        cv.width = Math.round(w * k);
        cv.height = Math.round(h * k);
      }
      g = { w: w, h: h, k: k, a: f.offsetTop, f: f.offsetHeight };
      if (api.ready && (Math.abs(Math.log(asp() / shape)) > 0.02 || w * k > wide * 1.15)) load();
      draw();
    }
    function asp() {
      return g.w / (g.f * 1.12);
    }
    function load() {
      /* the photographs, each cut to the shape of the frame by its own object-position */
      shape = asp();
      wide = g.w * g.k;
      var TW = Math.round(Math.min(1500, wide * 1.12)),
        TH = Math.round(TW / shape),
        c = document.createElement('canvas'),
        q = c.getContext('2d'),
        lv = Math.floor(Math.log2(Math.max(TW, TH))) + 1;
      c.width = TW;
      c.height = TH;
      q.imageSmoothingQuality = 'high';
      if (tex) gl.deleteTexture(tex);
      tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex);
      gl.texStorage3D(gl.TEXTURE_2D_ARRAY, lv, gl.RGBA8, TW, TH, n);
      figs.forEach(function (f, i) {
        var m = f.querySelector('img'),
          op = getComputedStyle(m).objectPosition.split(' ').map(parseFloat),
          s = Math.max(TW / m.naturalWidth, TH / m.naturalHeight),
          W = m.naturalWidth * s,
          H = m.naturalHeight * s;
        q.drawImage(m, ((TW - W) * op[0]) / 100, ((TH - H) * op[1]) / 100, W, H);
        gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, TW, TH, 1, gl.RGBA, gl.UNSIGNED_BYTE, c);
      });
      gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
      [
        [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR],
        [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
        [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
        [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      ].forEach(function (p) {
        gl.texParameteri(gl.TEXTURE_2D_ARRAY, p[0], p[1]);
      });
    }
    function sm(a, b, v) {
      v = Math.max(0, Math.min(1, (v - a) / (b - a)));
      return v * v * (3 - 2 * v);
    }
    function draw() {
      if (!api.ready || !g) return;
      gl.viewport(0, 0, cv.width, cv.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (x <= 0) return;
      var e = 1 - Math.pow(1 - x, 3),
        M = Math.max(10, Math.min(30, g.w * 0.07)),
        V = {
          K: g.k,
          A: g.a,
          B: g.a + g.f,
          P: g.f * 1.02564,
          W: ((pos % n) + n) % n,
          N: n,
          M: M,
          Q: x >= 1 ? g.h * 2 : (sm(0, 1, x) * 0.5 + e * 0.5) * g.h * 0.92,
          G: M * 0.62 * (1 - sm(0, 0.72, x)),
          Z: 0.14 * (1 - e),
        };
      for (var k in V) gl.uniform1f(un[k], V[k]);
      gl.uniform2f(un.S, g.w, g.h);
      gl.uniform1i(un.T, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    var api = {
      ready: false,
      dead: false,
      size: size,
      draw: function (p, come) {
        pos = p;
        x = come;
        draw();
      },
      prepare: function (done) {
        if (api.asked) return;
        api.asked = true;
        Promise.all(
          figs.map(function (f) {
            var m = f.querySelector('img');
            m.loading = 'eager';
            return m.decode
              ? m.decode().catch(function () {
                  return new Promise(function (r) {
                    if (m.complete) r();
                    else m.onload = m.onerror = r;
                  });
                })
              : 0;
          }),
        )
          .then(function () {
            size();
            load();
            api.ready = true;
            draw();
            done();
          })
          .catch(function (e) {
            console.warn('[film]', e);
            fail(done);
          });
      },
    };
    function fail(done) {
      box.classList.remove('is-gl');
      cv.remove();
      api.dead = true;
      if (done) done();
    }
    cv.addEventListener('webglcontextlost', function (e) {
      e.preventDefault();
      fail(api.lost);
    });
    box.classList.add('is-gl');
    box.appendChild(cv);
    size();
    if ('ResizeObserver' in window) new ResizeObserver(size).observe(box);
    else addEventListener('resize', size);
    return api;
  };
})();
