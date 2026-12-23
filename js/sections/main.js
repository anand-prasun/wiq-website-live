/* V6 — sections 03–06 and the founders page: halftone imagery, the row in view, and the section 04 accordion */
(function () {
  var HT = window.WIQHalftone;
  if (!HT) return;
  // 03 · each moment is an object, cut out and printed in maroon dots
  [].forEach.call(document.querySelectorAll('.mo-ht'), function (cv) {
    new HT(cv, {
      src: cv.dataset.src,
      cutout: true,
      cell: Math.max(2.6, Math.min(5.2, cv.getBoundingClientRect().width / 40)),
      gamma: 1.25,
      res: 200,
      hover: cv.closest('.mo-row'),
    });
  });
  // 06 · the king
  var k = document.querySelector('.cl-ht');
  if (k) new HT(k, { src: k.dataset.src, cutout: true, cell: 5, gamma: 1.25, res: 200 });
  // founders · portraits
  [].forEach.call(document.querySelectorAll('.fo-ht'), function (cv) {
    new HT(cv, { src: cv.dataset.src, cutout: true, cell: 5.6, gamma: 1.35, res: 260, hover: cv.closest('.fo-card') });
  });

  // 04 · the coin section: the four steps play in a loop (2 s each, as Romir asked; the hand on the words holds them; quick enough
  // to feel alive), one at a time; a click on a dot goes straight to its step and the loop carries on from there. It waits
  // while the hand rests on the words, while the section is out of view and while the tab is hidden. The dot in play fills as it runs.
  var sec = document.querySelector('.fw6');
  if (!sec) return;
  window.__vf6 = { step: 0 };
  var ts = [].slice.call(sec.querySelectorAll('.fw6-t')),
    ds = [].slice.call(sec.querySelectorAll('.fw6-dot')),
    cur = 0,
    n4 = ts.length;
  var IV = 2000,
    t = 0,
    last = 0,
    inView = false,
    hold = false,
    raf = 0,
    reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function go(k) {
    t = 0;
    ds.forEach(function (d) {
      d.style.setProperty('--pg', 0);
    });
    if (k === cur) return;
    var was = ts[cur];
    ts.forEach(function (el) {
      el.classList.remove('is-out');
    });
    if (!reduce) {
      was.classList.add('is-out');
      setTimeout(function () {
        was.classList.remove('is-out');
      }, 460);
    } /* the last name rolls up out of the line as the next rolls in */
    cur = k;
    sec.setAttribute('data-step', k);
    window.__vf6 = { step: k };
    ts.forEach(function (el, i) {
      el.classList.toggle('is-on', i === k);
    });
    ds.forEach(function (d, i) {
      d.classList.toggle('is-on', i === k);
      d.setAttribute('aria-pressed', i === k ? 'true' : 'false');
    });
  }
  ds.forEach(function (d, i) {
    d.addEventListener('click', function () {
      go(i);
    });
  });
  var list = sec.querySelector('.fw6-list');
  if (list) {
    list.addEventListener('pointerenter', function (e) {
      if (e.pointerType === 'mouse') hold = true;
    });
    list.addEventListener('pointerleave', function () {
      hold = false;
    });
  }
  function tick(now) {
    raf = 0;
    if (!inView || document.hidden) {
      last = 0;
      return;
    }
    var dt = last ? Math.min(100, now - last) : 0;
    last = now;
    if (!hold) t += dt;
    if (t >= IV) go((cur + 1) % n4);
    ds[cur].style.setProperty('--pg', (t / IV).toFixed(4));
    raf = requestAnimationFrame(tick);
  }
  if (!reduce && 'IntersectionObserver' in window) {
    // the section rises in once as it arrives
    sec.classList.add('anim', 'is-run');
    new IntersectionObserver(
      function (e, o) {
        if (e[0].isIntersecting) {
          sec.classList.add('is-in');
          o.disconnect();
        }
      },
      { threshold: 0.2 },
    ).observe(sec);
    new IntersectionObserver(
      function (e) {
        inView = e[0].isIntersecting;
        if (inView && !raf) {
          last = 0;
          raf = requestAnimationFrame(tick);
        }
      },
      { threshold: 0.45 },
    ).observe(sec);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && inView && !raf) {
        last = 0;
        raf = requestAnimationFrame(tick);
      }
    });
  }
})();

/* 02 · life moments: every 2 seconds the next moment comes up. One value, pos (which moment sits in the middle frame; it
   runs on past the last, so the film loops), moves every photograph; the one in the middle is sharp, and as a picture leaves it, up
   or down, it melts into the paper (js/effects/film.js). None of them is there until the section has come in: then the strip opens from the
   middle outwards, and only then do the two seconds of the first moment begin; the coin (js/coins/section-coins.js) follows window.__mom on the
   same clock and the same curve. Resting the hand on a name goes to it and holds it; so does the keyboard; a tap goes to
   it and stays a little longer. It waits while the section is out of view, covered by the next sheet, or the tab is hidden. */
(function () {
  var sec = document.getElementById('moments');
  if (!sec) return;
  var rows = [].slice.call(sec.querySelectorAll('.mc-row')),
    qs = rows.map(function (r) {
      return r.querySelector('.mc-q');
    }),
    phs = [].slice.call(sec.querySelectorAll('.mc-ph')),
    tk = [].slice.call(sec.querySelectorAll('.tl-dot')),
    sb = [].slice.call(sec.querySelectorAll('.mc-sub'));
  var n = rows.length,
    IV = 2000,
    DUR = 900,
    reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cur = 0,
    pos = 0,
    from = 0,
    to = 0,
    t0 = -1,
    t = 0,
    last = 0,
    raf = 0,
    inView = false,
    hold = false;
  window.__mom = { k: 0, dur: DUR };
  var box = sec.querySelector('.mc-film'),
    pair = sec.parentNode,
    COME = 1700,
    come = reduce ? 1 : 0,
    here = reduce,
    film = window.WIQFilm ? window.WIQFilm(box) : null; /* come: how far the pictures have arrived */
  function ease(x) {
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }
  function place() {
    if (film && !film.dead) {
      film.draw(pos, come);
      return;
    }
    phs.forEach(function (p, i) {
      var d = i - pos;
      d -= Math.round(d / n) * n;
      p.style.setProperty('--d', d.toFixed(4));
      p.style.setProperty('--v', Math.min(1, Math.abs(d)).toFixed(3));
      p.style.opacity = Math.min(1, come * 1.4).toFixed(3);
    });
  }
  function bars() {
    tk.forEach(function (el, i) {
      el.firstChild.style.setProperty(
        '--pg',
        i !== cur ? 0 : reduce || hold ? 1 : Math.max(0, Math.min(1, t / IV)).toFixed(4),
      );
    });
  }
  function go(k, extra) {
    t = -(extra || 0);
    if (k !== cur) {
      var d = k - cur;
      d -= Math.round(d / n) * n; /* the short way round */
      from = pos;
      to = Math.round(to) + d;
      t0 = performance.now();
      cur = k;
      window.__mom = { k: k, dur: DUR };
      rows.forEach(function (r, i) {
        r.classList.toggle('is-on', i === k);
        if (i === k) qs[i].setAttribute('aria-current', 'true');
        else qs[i].removeAttribute('aria-current');
      });
      sb.forEach(function (s, i) {
        s.classList.toggle('is-on', i === k);
      });
      tk.forEach(function (d, i) {
        d.classList.toggle('is-on', i === k);
      });
      if (reduce) {
        pos = to;
        t0 = -1;
        place();
      }
    }
    bars();
    wake();
  }
  function wake() {
    if (!raf && !reduce) {
      last = 0;
      raf = requestAnimationFrame(tick);
    }
  }
  function tick(now) {
    raf = 0;
    if (t0 < 0 && (!inView || document.hidden)) return;
    var dt = last ? Math.min(100, now - last) : 0;
    last = now;
    if (t0 >= 0) {
      var u = Math.max(0, Math.min(1, (now - t0) / DUR));
      pos = from + (to - from) * ease(u);
      if (u >= 1) {
        t0 = -1;
        pos = to = cur;
      }
      place();
    }
    if (here && come < 1 && (!film || film.ready || film.dead)) {
      come = Math.min(1, come + dt / COME);
      place();
    }
    if (!hold && here && come >= 1 && (parseFloat(sec.style.getPropertyValue('--fold')) || 0) < 0.9) t += dt;
    if (t >= IV) {
      go((cur + 1) % n);
    }
    bars();
    if (!raf) raf = requestAnimationFrame(tick);
  }
  rows.forEach(function (r, i) {
    r.addEventListener('pointerenter', function (e) {
      if (e.pointerType !== 'mouse') return;
      hold = true;
      go(i);
    });
    r.addEventListener('pointerleave', function (e) {
      if (e.pointerType !== 'mouse') return;
      hold = false;
      t = 0;
    });
    qs[i].addEventListener('focus', function () {
      if (qs[i].matches(':focus-visible')) {
        hold = true;
        go(i);
      }
    });
    qs[i].addEventListener('blur', function () {
      hold = false;
    });
    qs[i].addEventListener('click', function (e) {
      if (e.detail) qs[i].blur();
      go(i, 2500);
    });
  });
  tk.forEach(function (d, i) {
    d.addEventListener('click', function () {
      hold = false;
      go(i);
    });
  });
  place();
  bars();
  if (film) {
    film.lost = function () {
      place();
    };
    var ask = function () {
      film.prepare(function () {
        place();
        wake();
      });
    };
    if ('IntersectionObserver' in window)
      new IntersectionObserver(
        function (e, o) {
          if (e[0].isIntersecting) {
            ask();
            o.disconnect();
          }
        },
        { rootMargin: '150% 0px' },
      ).observe(sec);
    else ask();
  }
  /* landed: the section fills the window; gone: it has left it, or the next one has come up over it. Coming back plays it again */
  function look() {
    var top = pair.getBoundingClientRect().top / innerHeight,
      fold = parseFloat(sec.style.getPropertyValue('--fold')) || 0;
    if (!here && top < 0.22 && fold < 0.2) {
      here = true;
      wake();
    } else if (here && (top > 0.7 || fold > 0.92)) {
      here = false;
      come = 0;
      if (cur) go(0);
      pos = from = to = 0;
      t0 = -1;
      t = 0;
      place();
      bars();
    }
  }
  if (!reduce) {
    addEventListener('scroll', look, { passive: true });
    look();
  }
  if (!reduce && 'IntersectionObserver' in window) {
    new IntersectionObserver(
      function (e) {
        inView = e[0].isIntersecting;
        if (inView) wake();
      },
      { threshold: 0.4 },
    ).observe(sec);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && inView) wake();
    });
  }
})();

/* the rising sheet (as in V5): in each .rise pair the first section holds at the bottom of the window (sticky; --stick
   lets a section taller than the window scroll to its end first) while the dark room after it comes up over it. --up
   runs 0 to 1 from the moment the sheet's top edge enters at the bottom of the window until it reaches the top; the
   page beneath dims and settles back by the same measure (--fold). */
(function () {
  var rises = [].slice.call(document.querySelectorAll('.rise'));
  if (!rises.length) return;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches,
    tick = 0;
  function measure() {
    rises.forEach(function (r) {
      var u = r.firstElementChild;
      u.style.setProperty('--stick', Math.min(0, innerHeight - u.offsetHeight) + 'px');
    });
  }
  function set() {
    tick = 0;
    var vh = innerHeight;
    rises.forEach(function (r) {
      var u = r.firstElementChild,
        s = r.lastElementChild,
        p = Math.max(0, Math.min(1, (vh - s.getBoundingClientRect().top) / vh));
      p = p * p * (3 - 2 * p); /* eased at both ends: it lifts gently and lands softly */
      if (r.__up !== p) {
        r.__up = p;
        s.style.setProperty('--up', p.toFixed(4));
        s.style.setProperty('--sh', (Math.min(1, p * 10) * (1 - p)).toFixed(4));
        u.style.setProperty('--fold', p.toFixed(4));
      }
    });
  }
  function ask() {
    if (!tick) tick = requestAnimationFrame(set);
  }
  measure();
  addEventListener('resize', function () {
    measure();
    ask();
  });
  addEventListener('load', measure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  if ('ResizeObserver' in window) {
    var ro = new ResizeObserver(measure);
    rises.forEach(function (r) {
      ro.observe(r.firstElementChild);
    });
  }
  if (reduce) return;
  addEventListener('scroll', ask, { passive: true });
  set();
})();

/* arriving: headings, lines, rows and cards rise a little into place, once, as each comes into view. One measure for the
   whole page (20px, .9s); rows follow one another by 70ms. The front page and the coin section have their own. */
(function () {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  var groups = [
    '.mv-art',
    '.mv-ask',
    '.ft-main > *',
    '.ft-row',
    '.ft-base > *',
  ]; /* the text itself arrives word by word (below) */
  var io = new IntersectionObserver(
    function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('rv-in');
          io.unobserve(e.target);
        }
      });
    },
    { threshold: 0.12 } /* what stands at the very foot of the window comes in too */,
  );
  groups.forEach(function (sel) {
    [].forEach.call(document.querySelectorAll(sel), function (el, i) {
      el.classList.add('rv');
      el.style.setProperty('--rd', Math.min(i, 6) * 0.07 + 's');
      io.observe(el);
    });
  });
  [].forEach.call(document.querySelectorAll('.fdr-stage'), function (st) {
    st.classList.add('rv', 'rv-o');
    st.style.setProperty('--rd', '.15s');
    io.observe(st);
  });
})();

/* the words arrive one by one: each headline, line and row is split into words (the markup and spaces are kept, so it
   reads the same to a screen reader) and they come in in order as it enters the window: a headline at an easy pace,
   running text quickly. */
(function () {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  function split(el, ws, wd) {
    var i = 0;
    (function walk(node) {
      [].slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var parts = n.textContent.split(/(\s+)/),
            frag = document.createDocumentFragment();
          parts.forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) {
              frag.appendChild(document.createTextNode(' '));
              return;
            }
            var s = document.createElement('span');
            s.className = 'w';
            s.style.setProperty('--i', i++);
            s.textContent = p;
            frag.appendChild(s);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
      });
    })(el);
    el.classList.add('wr');
    el.style.setProperty('--ws', ws + 'ms');
    el.style.setProperty('--wd', (wd || 0) + 'ms');
    return i;
  }
  var io = new IntersectionObserver(
    function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('wr-in');
          io.unobserve(e.target);
        }
      });
    },
    { threshold: 0.2 },
  );
  var one = function (sel, ws, wd) {
    [].forEach.call(document.querySelectorAll(sel), function (el) {
      split(el, ws, wd);
      io.observe(el);
    });
  };
  one('.mc .t-h2', 62);
  one('.mc .t-lead', 16);
  [].forEach.call(document.querySelectorAll('.mc-t'), function (el, i) {
    split(el, 46, 120 + i * 70);
    io.observe(el);
  });
  [].forEach.call(document.querySelectorAll('.mv-t'), function (el, i) {
    split(el, 22, 260 + i * 90);
    io.observe(el);
  });
  one('.fw6 .t-h2', 62);
  one('.fw6 .t-lead', 16, 380);
  one('.fdr-head .t-h2', 62);
  [].forEach.call(document.querySelectorAll('.fdr-head .t-lead'), function (el, k) {
    split(el, 16, 260 + k * 200);
    io.observe(el);
  });
  one('.mv-title', 90);
  one('.mv-sm', 14, 520);
})();

/* the opening: once the mark is drawn and inked, it travels to its place in the nav (measured, so it lands exactly on
   the nav's own mark) while the paper it was drawn on dissolves into the page; then the page's own mark takes over */
(function () {
  var root = document.documentElement,
    intro = document.getElementById('intro');
  if (!intro) return;
  if (!root.classList.contains('intro-on')) {
    intro.remove();
    return;
  }
  var mark = intro.querySelector('.intro-mark'),
    ink = intro.querySelector('.if'),
    logo = document.querySelector('.hx-mark'),
    done = false;
  function finish() {
    if (done) return;
    done = true;
    var a = ink.getBoundingClientRect(),
      m = mark.getBoundingClientRect(),
      b = logo ? logo.getBoundingClientRect() : null;
    root.classList.add('intro-go');
    root.classList.remove('intro-on');
    window.dispatchEvent(
      new Event('wiq:hero'),
    ); /* the coin starts to spin in as the page clears (js/coins/hero/hero.js watches the class) */
    if (b && a.width) {
      var k = b.width / a.width; /* scale about the svg's corner, then move the ink onto the nav mark */
      mark.style.transform =
        'translate(' +
        (b.left - m.left - (a.left - m.left) * k) +
        'px,' +
        (b.top - m.top - (a.top - m.top) * k) +
        'px) scale(' +
        k +
        ')';
    }
    setTimeout(function () {
      root.classList.remove('intro-go');
      intro.remove();
    }, 1000);
  }
  var t = setTimeout(finish, 2250);
  intro.addEventListener('click', function () {
    clearTimeout(t);
    finish();
  });
})();

/* smooth scrolling: the wheel and trackpad glide (Lenis, as in V5); the page's own scroll still drives every effect */
(function () {
  if (
    !window.Lenis ||
    matchMedia('(prefers-reduced-motion: reduce)').matches ||
    matchMedia('(pointer: coarse)').matches
  )
    return;
  var lenis = new Lenis({
    duration: 1.15,
    easing: function (t) {
      return Math.min(1, 1.001 - Math.pow(2, -10 * t));
    },
    smoothWheel: true,
  });
  window.__lenis = lenis;
  (function raf(t) {
    lenis.raf(t);
    requestAnimationFrame(raf);
  })(performance.now());
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a || a.getAttribute('href').length < 2) return;
    var t = document.querySelector(a.getAttribute('href'));
    if (!t) return;
    e.preventDefault();
    lenis.scrollTo(t, { offset: 0 });
  });
  if (document.documentElement.classList.contains('intro-on')) {
    lenis.stop();
    var w = setInterval(function () {
      if (!document.documentElement.classList.contains('intro-on')) {
        lenis.start();
        clearInterval(w);
      }
    }, 200);
  }
})();
