/* 02 · the five pieces: the section is held in the window while the page is scrolled through it, and the distance scrolled
   chooses the step. Nothing here plays by itself: the dot in use fills with the scroll, and at its end the next piece comes
   into focus. A dot takes the page to its own step. Each note comes up at a new place in the paper above the pieces, and its
   arrow is drawn from the top of the piece to the note, measured from where both really stand, so they meet at every size. (css/sections/chess.css) */
(function () {
  var sec = document.getElementById('game');
  if (!sec) return;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches,
    all = function (s) {
      return [].slice.call(sec.querySelectorAll(s));
    };
  var pin = sec.querySelector('.cm-pin'),
    box = sec.querySelector('.cm-in'),
    row = sec.querySelector('.cm-row'),
    copy = sec.querySelector('.cm-copy');
  var words = all('.cm-c'),
    dots = all('.tl-dot'),
    notes = all('.cm-note'),
    arrows = all('.cm-arrow g'),
    pcs = all('.cm-pc');
  var ROW = [
    4, 1, 2, 0, 3,
  ]; /* the piece each step is about, counted from the left of the row: king, knight, bishop, rook, queen */
  var PAN = [0.68, 0.43, 0.56, 0.36, 0.66]; /* on a phone: how far across the window that piece stands */
  var N = ROW.length,
    cur = -1,
    jump = -1,
    asked = 0;

  /* the words of each step, split so they can arrive in order */
  words.forEach(function (c) {
    [
      ['.t-h2', 70, 0],
      ['.t-lead', 14, 140],
    ].forEach(function (g) {
      var el = c.querySelector(g[0]),
        i = 0;
      el.style.setProperty('--ws', g[1] + 'ms');
      el.style.setProperty('--wd', g[2] + 'ms');
      (function walk(n) {
        [].slice.call(n.childNodes).forEach(function (x) {
          if (x.nodeType === 3) {
            var f = document.createDocumentFragment();
            x.textContent.split(/(\s+)/).forEach(function (w) {
              if (!w) return;
              if (/^\s+$/.test(w)) {
                f.appendChild(document.createTextNode(' '));
                return;
              }
              var s = document.createElement('span');
              s.className = 'cw';
              s.style.setProperty('--i', i++);
              s.textContent = w;
              f.appendChild(s);
            });
            n.replaceChild(f, x);
          } else if (x.nodeType === 1) walk(x);
        });
      })(el);
    });
  });
  /* the pen: longer lines take a little longer to write, each starts just before the last one ends */
  notes.forEach(function (n) {
    var t = 620;
    [].forEach.call(n.children, function (s) {
      var d = 190 + s.textContent.length * 11;
      s.style.setProperty('--wd', d + 'ms');
      s.style.setProperty('--wt', Math.round(t) + 'ms');
      t += d * 0.74;
    });
  });

  /* the notes live in the open paper above the pieces, right of the headline (on a phone: between the dots and the pieces).
     Every time a note comes up it takes a new place there: left of its piece, right of it or over it, higher or lower,
     but never over a piece or the words. The seeds are kept, so a change of window size does not move it about. */
  var seeds = notes.map(seed);
  function seed() {
    return [Math.random(), Math.random(), Math.random(), Math.random()];
  }
  function room() {
    var q = row.offsetWidth / 1248,
      stack = getComputedStyle(sec).getPropertyValue('--stack').trim() === '1',
      x0 = row.offsetLeft,
      y0 = row.offsetTop,
      end = copy.offsetTop + copy.offsetHeight,
      W = sec.clientWidth;
    var o = {
      q: q,
      stack: stack,
      x0: x0,
      y0: y0,
      W: W,
      left: box.getBoundingClientRect().left - sec.getBoundingClientRect().left,
    };
    if (stack) {
      o.l = 0;
      o.r = box.offsetWidth;
      o.t = end + 8;
      o.near = 40;
    } else {
      o.r = x0 + 1248 * q;
      o.near = 62 * q;
      if (copy.offsetWidth + 44 <= x0 + 680 * q) {
        o.l = Math.max(x0 + 500 * q, copy.offsetWidth + 44);
        o.t = 0;
      } /* beside the headline */
      else {
        o.l = Math.max(x0 + 430 * q, dots[0].offsetWidth * N + 60);
        o.t = copy.offsetTop + dots[0].parentNode.offsetTop + 6;
      } /* a low, wide window: under the line */
    }
    return o;
  }
  function put(i, o) {
    var q = o.q,
      n = notes[i],
      p = pcs[ROW[i]],
      s = seeds[i],
      w = n.offsetWidth,
      h = n.offsetHeight,
      end = n.lastElementChild,
      pan = 0,
      cx = o.x0 + p.dataset.cx * q,
      top = o.y0 + p.dataset.top * q,
      L = Math.max(8, 11 * q);
    if (o.stack) {
      pan = Math.round(PAN[i] * o.W - o.left - cx);
      cx += pan;
      n.__pan = pan;
    }
    /* the sides that have room, one of them by chance; then a place along it, and a height */
    var ways = [
      [Math.max(o.l, cx - 230 * q - w), cx - o.near - w],
      [Math.max(o.l, cx + o.near), Math.min(o.r - w, cx + 230 * q)],
      [Math.max(o.l, cx - w * 0.75), Math.min(o.r - w, cx - w * 0.25)],
    ].filter(function (v) {
      return v[1] >= v[0];
    });
    var way = ways.length
        ? ways[Math.floor(s[0] * ways.length)]
        : [Math.max(o.l, Math.min(o.r - w, cx - w / 2)), Math.max(o.l, Math.min(o.r - w, cx - w / 2))],
      x = way[0] + (way[1] - way[0]) * s[1];
    var over = x < cx + 20 && x + w > cx - 20,
      low = top - (over ? 62 : 40) * Math.max(o.stack ? 0.62 : 0.5, q);
    pcs.forEach(function (c, k) {
      var l = o.x0 + pan + (+c.dataset.cx - 62) * q,
        t = o.y0 + c.dataset.top * q;
      if (k !== ROW[i] && l < x + w && l + 124 * q > x) low = Math.min(low, t - 24 * q);
    });
    var y1 = low - h,
      y0 = Math.max(o.t, y1 - (o.stack ? 400 : 130 * q)),
      y = Math.max(o.t, y1 - Math.max(0, y1 - y0) * s[2] * (o.stack ? 0.8 : 1));
    x = Math.round(x);
    y = Math.round(y);
    n.style.left = x + 'px';
    n.style.top = y + 'px';
    /* the arrow: from the top of the piece to the nearer end of the last line, or up to its underside */
    var lw = end.offsetWidth,
      ex = cx,
      ey = top - 8 * Math.max(0.8, q),
      sx,
      sy = y + end.offsetTop + end.offsetHeight * 0.6,
      lift = 16 * Math.max(0.7, q),
      d,
      a,
      c1x,
      c1y;
    var gap = o.stack ? 64 : 34;
    if (ex - (x + lw + 14) > gap || x - 14 - ex > gap) {
      var right = x > ex;
      sx = right ? x - 14 : x + lw + 14;
      ex += (right ? 6 : -6) * q;
      c1x = sx + (ex - sx) * 0.62;
      c1y = sy - lift;
      d =
        'M' +
        ex +
        ' ' +
        ey +
        ' C' +
        (ex + (right ? 3 : -3)) +
        ' ' +
        (sy + (ey - sy) * 0.38) +
        ' ' +
        c1x +
        ' ' +
        c1y +
        ' ' +
        sx +
        ' ' +
        sy;
      a = Math.atan2(sy - c1y, sx - c1x);
    } else {
      sx = Math.max(x + 22, Math.min(x + lw - 22, ex + (s[3] < 0.5 ? -1 : 1) * (14 + 22 * s[3])));
      sy = y + h + 7;
      var side = sx >= ex ? 1 : -1;
      c1x = sx + 3 * side;
      c1y = sy + (ey - sy) * 0.5;
      d =
        'M' +
        ex +
        ' ' +
        ey +
        ' C' +
        (ex - 5 * side) +
        ' ' +
        (ey - (ey - sy) * 0.45) +
        ' ' +
        c1x +
        ' ' +
        c1y +
        ' ' +
        sx +
        ' ' +
        sy;
      a = Math.atan2(sy - c1y, sx - c1x);
    }
    arrows[i].children[0].setAttribute('d', d);
    arrows[i].children[1].setAttribute(
      'd',
      'M' +
        (sx - L * Math.cos(a - 0.5)) +
        ' ' +
        (sy - L * Math.sin(a - 0.5)) +
        ' L' +
        sx +
        ' ' +
        sy +
        ' L' +
        (sx - L * Math.cos(a + 0.55)) +
        ' ' +
        (sy - L * Math.sin(a + 0.55)),
    );
  }
  function place() {
    var o = room();
    notes.forEach(function (n, i) {
      put(i, o);
    });
    row.style.setProperty('--pan', (o.stack ? notes[Math.max(0, cur)].__pan : 0) + 'px');
  }

  function show(i) {
    if (i === cur) return;
    if (cur >= 0) {
      seeds[i] = seed();
      put(i, room());
    }
    cur = i;
    [words, notes, arrows, dots].forEach(function (g) {
      g.forEach(function (el, k) {
        el.classList.toggle('is-on', k === i);
      });
    });
    dots.forEach(function (d, k) {
      d.setAttribute('aria-pressed', k === i ? 'true' : 'false');
      if (k !== i) d.firstChild.style.setProperty('--pg', 0);
    });
    pcs.forEach(function (p, k) {
      p.classList.toggle('is-on', k === ROW[i]);
      p.style.setProperty('--d', Math.abs(k - ROW[i]));
    });
    if (notes[i].__pan !== undefined) row.style.setProperty('--pan', notes[i].__pan + 'px');
  }

  /* the distance scrolled, in steps: 0 as the section fills the window, 5 as it lets go */
  function far() {
    var r = sec.getBoundingClientRect(),
      run = r.height - pin.offsetHeight;
    return Math.max(0, Math.min(N, (-r.top / run) * N));
  }
  function read() {
    asked = 0;
    var f = far(),
      i = Math.min(N - 1, Math.floor(f));
    if (jump >= 0) {
      if (i === jump) jump = -1;
      else i = jump;
    } else if (cur >= 0 && i < cur && f > cur - 0.05)
      i = cur; /* a hand resting on the edge of a step does not make it flicker */
    show(i);
    dots[i].firstChild.style.setProperty('--pg', Math.max(0, Math.min(1, f - i)).toFixed(4));
  }
  function ask() {
    if (!asked) asked = requestAnimationFrame(read);
  }

  dots.forEach(function (d, i) {
    d.addEventListener('click', function () {
      var run = sec.offsetHeight - pin.offsetHeight,
        y = Math.round(sec.getBoundingClientRect().top + scrollY + (run * (i + 0.12)) / N);
      jump = i; /* straight to that step: the ones passed on the way are not shown */
      if (window.__lenis) window.__lenis.scrollTo(y, { duration: 1.1 });
      else window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
      ask();
    });
  });
  ['wheel', 'touchstart', 'keydown'].forEach(function (e) {
    addEventListener(
      e,
      function () {
        jump = -1;
      },
      { passive: true },
    );
  });

  show(0);
  place();
  read();
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', function () {
    place();
    ask();
  });
  if (document.fonts) {
    (document.fonts.load ? document.fonts.load('500 27px Caveat') : Promise.resolve())
      .then(function () {
        return document.fonts.ready;
      })
      .then(place, place);
  }
  addEventListener('load', place);
  function begin() {
    sec.classList.add('cm-go', 'cm-set-in');
    setTimeout(function () {
      sec.classList.remove('cm-set-in');
    }, 1300);
  }
  if (reduce || !('IntersectionObserver' in window)) sec.classList.add('cm-go');
  else
    new IntersectionObserver(
      function (e, o) {
        if (e[0].isIntersecting) {
          begin();
          o.disconnect();
        }
      },
      { threshold: 0.4 },
    ).observe(pin);
  window.__game = {
    get s() {
      return { cur: cur, far: far(), jump: jump };
    },
    place: place,
    deal: function (i) {
      seeds[i] = seed();
      put(i, room());
    },
    room: room,
  };
})();
