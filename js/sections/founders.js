/* Founders row. One value, pos (a founder index that can sit between two founders, and runs on past either end: the
   row loops), drives everything: the size of each photograph, how far its words are shown, and where each card sits.
   pos follows its target on a soft spring, so a click, a key, a sideways scroll and a drag all move the same way. */
(function () {
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  [].forEach.call(document.querySelectorAll('.fdr'), function (sec) {
    var stage = sec.querySelector('.fdr-stage'),
      items = [].slice.call(sec.querySelectorAll('.fdr-item')),
      n = items.length;
    var parts = items.map(function (it) {
      return {
        it: it,
        card: it.querySelector('.fdr-card'),
        photo: it.querySelector('.fdr-photo'),
        cap: it.querySelector('.fdr-cap'),
        info: it.querySelector('.fdr-info'),
      };
    });
    var M = {},
      pos = 0,
      target = 0,
      vel = 0,
      raf = 0,
      shown = -1,
      last = 0,
      LEFT = 3; /* how many founders wait at the left of the one in focus */
    function px(v) {
      var d = document.createElement('div');
      d.style.cssText = 'position:absolute;visibility:hidden;width:' + v;
      sec.appendChild(d);
      var w = d.getBoundingClientRect().width;
      d.remove();
      return w;
    }
    var wide = function () {
      return !matchMedia(
        '(max-width: 560px), (max-width: 860px) and (min-height: 501px), (max-width: 1100px) and (orientation: portrait)',
      ).matches;
    };
    function measure() {
      M.ow = px('var(--ow)');
      M.w = px('var(--w)');
      M.gap = px('var(--gap)');
      M.pad = px('var(--pad)') * 2 + 2;
      M.anchor = parseFloat(getComputedStyle(sec).getPropertyValue('--anchor')) || 0.5;
      M.left = matchMedia(
        '(max-width: 560px), (max-width: 860px) and (min-height: 501px), (max-width: 1100px) and (orientation: portrait)',
      ).matches
        ? 2.45
        : LEFT + 0.45;
      /* on a wide window the row at rest is exactly as wide as the page: the gaps take up what is left, and where the open card stands follows from that */
      M.at = null;
      if (wide()) {
        var g = px('var(--gut)'),
          room = stage.clientWidth - 2 * g + 2,
          cards = M.ow + (n - 1) * M.w + n * M.pad;
        M.gap = Math.max(8, (room - cards) / (n - 1));
        M.at = g + LEFT * (M.w + M.pad + M.gap) + (M.ow + M.pad) / 2;
      }
    }
    var sm = function (x) {
      x = Math.max(0, Math.min(1, x));
      return x * x * (3 - 2 * x);
    };
    function draw() {
      var list = parts
        .map(function (p, i) {
          var d = i - pos;
          d -= Math.floor((d + M.left) / n) * n;
          return { p: p, i: i, d: d };
        })
        .sort(function (a, b) {
          return a.d - b.d;
        });
      var x = 0;
      list.forEach(function (q) {
        q.o = 1 - sm(Math.abs(q.d));
        q.w = M.w + (M.ow - M.w) * q.o;
        q.cw = q.w + M.pad;
        q.c = x + q.cw / 2;
        x += q.cw + M.gap;
      });
      var a = null,
        b = null;
      list.forEach(function (q) {
        if (q.d <= 0) a = q;
        else if (!b) b = q;
      });
      var c0 = !a ? b.c : !b ? a.c : a.c + (b.c - a.c) * ((0 - a.d) / (b.d - a.d)),
        shift = (M.at == null ? stage.clientWidth * M.anchor : M.at) - c0;
      list.forEach(function (q) {
        var p = q.p,
          h = (q.w * 4) / 3,
          edge = Math.min(sm((q.d + M.left) / 0.45), sm((n - M.left - q.d) / 0.45));
        p.card.style.setProperty('--o', q.o.toFixed(3));
        p.photo.style.width = q.w.toFixed(1) + 'px';
        p.photo.style.height = h.toFixed(1) + 'px';
        p.it.style.transform =
          'translate3d(' + (q.c - q.cw / 2 + shift).toFixed(1) + 'px,' + (-(h + M.pad) / 2).toFixed(1) + 'px,0)';
        p.it.style.opacity = edge.toFixed(3);
        p.it.style.zIndex = q.o > 0.5 ? 2 : 1;
        p.info.style.opacity = sm((q.o - 0.6) / 0.4).toFixed(3);
        p.info.style.transform = 'translateY(' + ((1 - sm((q.o - 0.45) / 0.55)) * 14).toFixed(1) + 'px)';
        p.cap.style.opacity = (1 - sm(q.o * 2.4)).toFixed(3);
      });
      var k = ((Math.round(pos) % n) + n) % n;
      if (k !== shown) {
        shown = k;
        items.forEach(function (it, i) {
          it.classList.toggle('is-on', i === k);
        });
      }
    }
    function tick(now) {
      var dt = Math.min(0.05, (now - (last || now)) / 1000);
      last = now;
      if (!drag.on) {
        if (reduce) {
          pos = target;
          vel = 0;
        } else {
          var w = 6.5;
          vel += (w * w * (target - pos) - 2 * w * vel) * dt;
          pos += vel * dt;
        }
      }
      draw();
      if (drag.on || Math.abs(target - pos) > 0.0008 || Math.abs(vel) > 0.0008) raf = requestAnimationFrame(tick);
      else {
        pos = target;
        vel = 0;
        draw();
        raf = 0;
        last = 0;
      }
    }
    function kick() {
      if (!raf) raf = requestAnimationFrame(tick);
    }
    function go(k) {
      target = k;
      kick();
    }
    var drag = { on: false },
      unit = function () {
        return M.w + M.pad + M.gap;
      };
    stage.addEventListener('pointerdown', function (e) {
      drag = {
        on: false,
        down: true,
        x0: e.clientX,
        p0: pos,
        lx: e.clientX,
        lt: performance.now(),
        v: 0,
        moved: false,
      };
    });
    stage.addEventListener('pointermove', function (e) {
      if (!drag.down) return;
      var dx = e.clientX - drag.x0;
      if (!drag.moved && Math.abs(dx) > 6) {
        drag.moved = true;
        drag.on = true;
        stage.classList.add('is-drag');
        stage.setPointerCapture && stage.setPointerCapture(e.pointerId);
        vel = 0;
        kick();
      }
      if (drag.on) {
        var now = performance.now();
        drag.v = (e.clientX - drag.lx) / Math.max(8, now - drag.lt);
        drag.lx = e.clientX;
        drag.lt = now;
        pos = drag.p0 - dx / unit();
        target = pos;
      }
    });
    function up() {
      if (!drag.down) return;
      var was = drag.on;
      drag.down = false;
      drag.on = false;
      stage.classList.remove('is-drag');
      if (was) {
        go(Math.round(pos - drag.v * 0.9));
        drag.justMoved = true;
        setTimeout(function () {
          drag.justMoved = false;
        }, 0);
      }
    }
    stage.addEventListener('pointerup', up);
    stage.addEventListener('pointercancel', up);
    stage.addEventListener('lostpointercapture', up);
    items.forEach(function (it, i) {
      it.addEventListener('click', function () {
        if (drag.justMoved) return;
        var d = i - Math.round(target);
        d -= Math.floor((d + M.left) / n) * n;
        go(Math.round(target) + d);
      });
    });
    var settle;
    stage.addEventListener(
      'wheel',
      function (e) {
        var d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.shiftKey ? e.deltaY : 0;
        if (!d) return;
        e.preventDefault();
        target += d / (unit() * 1.6);
        kick();
        clearTimeout(settle);
        settle = setTimeout(function () {
          go(Math.round(target));
        }, 140);
      },
      { passive: false },
    );
    stage.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        go(Math.round(target) + 1);
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        go(Math.round(target) - 1);
      }
    });
    addEventListener('resize', function () {
      measure();
      draw();
    });
    measure();
    draw();
  });
})();
