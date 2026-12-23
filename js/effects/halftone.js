/* WIQ halftone — a photograph drawn live as maroon dots on a 45° grid (dot area follows darkness).
   new WIQHalftone(canvas, { src, cell, gamma, cutout, bg }) · .show(src) morphs dot by dot, top to bottom ·
   the pointer swells the dots under it like a loupe. Cutout mode draws a cream silhouette with a soft outline. */
(function () {
  var MAROON = [61, 0, 22],
    reduce = matchMedia('(prefers-reduced-motion: reduce)').matches,
    cache = {};
  function grid(src, N, cutout) {
    if (cache[src + N]) return cache[src + N];
    return (cache[src + N] = new Promise(function (res) {
      var img = new Image();
      img.onload = function () {
        var c = document.createElement('canvas');
        c.width = c.height = N;
        var x = c.getContext('2d');
        var s = Math.min(img.width, img.height);
        x.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, N, N);
        var d = x.getImageData(0, 0, N, N).data,
          L = new Float32Array(N * N),
          A = new Float32Array(N * N),
          lo = 1,
          hi = 0,
          i;
        for (i = 0; i < N * N; i++) {
          L[i] = (d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114) / 255;
          A[i] = d[i * 4 + 3] / 255;
          if (A[i] > 0.5) {
            lo = Math.min(lo, L[i]);
            hi = Math.max(hi, L[i]);
          }
        }
        for (i = 0; i < N * N; i++) L[i] = Math.max(0, Math.min(1, (L[i] - lo) / Math.max(0.05, hi - lo)));
        res({ L: L, A: A, N: N });
      };
      img.src = src;
    }));
  }
  function H(cv, o) {
    this.cv = cv;
    this.ctx = cv.getContext('2d');
    this.o = o;
    this.cell = o.cell || 7;
    this.gamma = o.gamma || 1.5;
    this.r0 = null;
    this.r1 = null;
    this.t = 1;
    this.lens = { x: -1e4, y: -1e4, tx: -1e4, ty: -1e4, a: 0, ta: 0 };
    this.vis = false;
    var self = this;
    this.size();
    addEventListener('resize', function () {
      self.size();
      self.rebuild();
    });
    if ('IntersectionObserver' in window)
      new IntersectionObserver(
        function (e) {
          self.vis = e[0].isIntersecting;
          if (self.vis) self.loop();
        },
        { rootMargin: '100px' },
      ).observe(cv);
    else this.vis = true;
    var host = o.hover || cv;
    host.addEventListener('pointermove', function (e) {
      var r = cv.getBoundingClientRect();
      self.lens.tx = (e.clientX - r.left) * self.dpr;
      self.lens.ty = (e.clientY - r.top) * self.dpr;
      self.lens.ta = 1;
      self.loop();
    });
    host.addEventListener('pointerleave', function () {
      self.lens.ta = 0;
      self.loop();
    });
    this.show(o.src, true);
  }
  H.prototype.size = function () {
    var r = this.cv.getBoundingClientRect();
    this.dpr = Math.min(devicePixelRatio || 1, 2);
    this.W = Math.max(1, Math.round(r.width * this.dpr));
    this.cv.width = this.W;
    this.cv.height = this.W;
    var c = this.cell * this.dpr,
      k = c / Math.SQRT2,
      W = this.W,
      pts = [],
      R = Math.ceil(W / k);
    for (var i = -R; i <= R; i++)
      for (var j = -R; j <= R; j++) {
        var x = W / 2 + (i - j) * k,
          y = W / 2 + (i + j) * k;
        if (x < -c || y < -c || x > W + c || y > W + c) continue;
        pts.push(x, y);
      }
    this.P = new Float32Array(pts);
    this.n = pts.length / 2;
    this.c = c;
  };
  H.prototype.radii = function (g) {
    var n = this.n,
      P = this.P,
      W = this.W,
      out = new Float32Array(n),
      m = this.o.cutout ? new Float32Array(n) : null,
      cmax = this.c * 0.5 * 1.06;
    for (var p = 0; p < n; p++) {
      var gx = Math.min(g.N - 1, Math.max(0, Math.floor((P[p * 2] / W) * g.N))),
        gy = Math.min(g.N - 1, Math.max(0, Math.floor((P[p * 2 + 1] / W) * g.N))),
        q = gy * g.N + gx;
      out[p] = this.o.cutout && g.A[q] < 0.5 ? 0 : cmax * Math.sqrt(Math.pow(1 - g.L[q], this.gamma));
      if (m) {
        var a = 0;
        for (var dy = -2; dy <= 2; dy++)
          for (var dx = -2; dx <= 2; dx++) {
            var xx = Math.min(g.N - 1, Math.max(0, gx + dx)),
              yy = Math.min(g.N - 1, Math.max(0, gy + dy));
            a = Math.max(a, g.A[yy * g.N + xx]);
          }
        m[p] = a > 0.5 ? 1 : 0;
      }
    }
    return { r: out, m: m };
  };
  H.prototype.rebuild = function () {
    if (this.g) {
      var R = this.radii(this.g);
      this.r1 = R.r;
      this.m1 = R.m;
      if (!this.r0 || this.r0.length !== this.n) {
        this.r0 = this.r1;
        this.m0 = this.m1;
      }
      this.loop();
    }
  };
  H.prototype.show = function (src, now, gamma) {
    var self = this;
    this.src = src;
    if (gamma) this.gamma = gamma;
    grid(src, this.o.res || 220, this.o.cutout).then(function (g) {
      if (self.src !== src) return;
      self.g = g;
      var R = self.radii(g);
      self.r0 = now || !self.r1 || reduce ? R.r : self.cur();
      self.m0 = self.m1 || R.m;
      self.r1 = R.r;
      self.m1 = R.m;
      self.t0 = performance.now();
      self.t = now || reduce ? 1 : 0;
      self.loop();
    });
  };
  H.prototype.cur = function () {
    var o = new Float32Array(this.n);
    for (var p = 0; p < this.n; p++) o[p] = this.rAt(p);
    return o;
  };
  H.prototype.rAt = function (p) {
    if (this.t >= 1) return this.r1[p];
    var y = this.P[p * 2 + 1] / this.W,
      x = this.P[p * 2] / this.W,
      d = y * 0.62 + x * 0.12 + (((p * 9301 + 49297) % 233280) / 233280) * 0.08;
    var k = Math.max(0, Math.min(1, (this.t * 1.55 - d) / 0.55));
    k = k * k * (3 - 2 * k);
    // fall to nothing, then grow into the new picture
    var a = this.r0[p],
      b = this.r1[p];
    return k < 0.5 ? a * (1 - k * 2) : b * ((k - 0.5) * 2);
  };
  H.prototype.loop = function () {
    if (!this.raf && this.vis) {
      var self = this;
      this.raf = requestAnimationFrame(function (n) {
        self.raf = 0;
        self.frame(n);
      });
    }
  };
  H.prototype.frame = function (now) {
    if (!this.r1) return;
    var more = false;
    if (this.t < 1) {
      this.t = Math.min(1, (now - this.t0) / 1100);
      more = true;
    }
    var L = this.lens;
    L.x += (L.tx - L.x) * 0.18;
    L.y += (L.ty - L.y) * 0.18;
    L.a += (L.ta - L.a) * 0.12;
    if (Math.abs(L.ta - L.a) > 0.01 || Math.abs(L.tx - L.x) > 0.5 || Math.abs(L.ty - L.y) > 0.5) more = true;
    var x = this.ctx,
      W = this.W,
      P = this.P,
      c = this.c,
      s2 = Math.pow(W * 0.16, 2),
      cut = this.o.cutout;
    x.clearRect(0, 0, W, W);
    if (cut) {
      x.fillStyle = '#FCF8EC';
      x.beginPath();
      var m = this.t < 0.5 ? this.m0 : this.m1;
      for (var p = 0; p < this.n; p++)
        if (m && m[p]) {
          x.moveTo(P[p * 2] + c * 0.78, P[p * 2 + 1]);
          x.arc(P[p * 2], P[p * 2 + 1], c * 0.78, 0, 6.2832);
        }
      x.fill();
    }
    x.fillStyle = 'rgb(' + MAROON.join(',') + ')';
    x.beginPath();
    for (var q = 0; q < this.n; q++) {
      var r = this.rAt(q),
        px = P[q * 2],
        py = P[q * 2 + 1];
      if (L.a > 0.01) {
        var dx = px - L.x,
          dy = py - L.y,
          e = Math.exp(-(dx * dx + dy * dy) / s2) * L.a;
        if (e > 0.01) {
          if (!cut || (this.m1 && this.m1[q])) r = Math.min(c * 0.62, r * (1 + e * 0.55) + c * 0.1 * e);
        }
      }
      if (r < 0.35) continue;
      x.moveTo(px + r, py);
      x.arc(px, py, r, 0, 6.2832);
    }
    x.fill();
    if (more) this.loop();
  };
  window.WIQHalftone = H;
})();
