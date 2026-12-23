/* a small push, only at the two sections that stand before a green room. The page scrolls freely everywhere; when the hand
   stops while such a section is coming in, or while the green sheet is part of the way up over it, the page glides on the
   last little way: to the section, or to the green room if it was already on its way there. It never holds the scroll: a new
   turn of the wheel takes over at once. On a touch screen the browser's own soft snapping does the same, from marks laid at
   the same places. */
(function () {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var root = document.documentElement,
    L = window.__lenis,
    touch = matchMedia('(pointer: coarse)').matches || !L,
    rises = [].slice.call(document.querySelectorAll('.rise'));
  function off(el) {
    var y = 0;
    while (el) {
      y += el.offsetTop;
      el = el.offsetParent;
    }
    return y;
  }
  /* a: the section fills the window; f: its foot, if it is taller than the window; b: the green room fills the window */
  function pairs(vh) {
    return rises.map(function (r) {
      var a = off(r),
        b = off(r.lastElementChild),
        over = b - a - vh;
      return { a: a, f: over > (touch ? 12 : 40) ? a + over : a, b: b };
    });
  }

  if (touch) {
    var marks = [],
      w0 = 0,
      h0 = 0,
      ruler = document.createElement('i');
    ruler.className = 'sn sn-h';
    document.body.appendChild(ruler);
    var lay = function () {
      var vh = ruler.offsetHeight || innerHeight,
        doc = root.scrollHeight;
      if (root.clientWidth === w0 && doc === h0) return;
      w0 = root.clientWidth;
      h0 = doc;
      marks.forEach(function (m) {
        m.remove();
      });
      marks = [];
      pairs(vh).forEach(function (p) {
        [
          [p.a, 0],
          [p.b, 0],
        ]
          .concat(p.f > p.a ? [[p.b - 1, 1]] : [])
          .forEach(function (s) {
            var m = document.createElement('i');
            m.className = 'sn' + (s[1] ? ' sn-e' : '');
            m.style.top = Math.round(s[0]) + 'px';
            document.body.appendChild(m);
            marks.push(m);
          });
      });
      root.classList.add('push');
    };
    lay();
    addEventListener('load', lay);
    addEventListener('resize', lay);
    if (document.fonts) document.fonts.ready.then(lay);
    if ('ResizeObserver' in window) new ResizeObserver(lay).observe(document.querySelector('main'));
    return;
  }

  var wait = 0,
    dir = 1,
    y0 = scrollY;
  function goal(y) {
    var vh = innerHeight,
      out = null;
    pairs(vh).forEach(function (p) {
      if (y >= p.a - vh * 0.34 && y < p.a) {
        if (dir > 0 || y > p.a - vh * 0.07) out = p.a;
      } /* coming in */
      else if (y > p.f && y < p.b) {
        var u = (y - p.f) / (p.b - p.f);
        out = dir > 0 ? (u > 0.08 ? p.b : p.f) : u < 0.92 ? p.f : p.b;
      } /* the sheet on its way: it goes on the way it was going */
      else if (y >= p.b && y < p.b + vh * 0.16) {
        if (dir < 0 || y < p.b + vh * 0.06) out = p.b;
      }
    });
    return out;
  }
  function push(y) {
    if (root.classList.contains('pop-on')) return;
    var g = goal(y);
    if (g === null || Math.abs(g - y) < 2) return;
    L.scrollTo(g, {
      duration: Math.min(1.3, 0.75 + (Math.abs(g - scrollY) / innerHeight) * 0.6),
      easing: function (t) {
        return 1 - Math.pow(1 - t, 3.4);
      },
    });
  }
  addEventListener(
    'wheel',
    function (e) {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || !e.deltaY) return;
      dir = e.deltaY > 0 ? 1 : -1;
      clearTimeout(wait);
      wait = setTimeout(function () {
        push(L.targetScroll);
      }, 130); /* where the page is about to stop, not where it is: the push is one with the glide */
    },
    { passive: true },
  );
  /* moved some other way (keys, the scroll bar): once it has come to rest */
  addEventListener(
    'scroll',
    function () {
      var y = scrollY;
      if (L.isScrolling === 'smooth') {
        y0 = y;
        return;
      }
      if (Math.abs(y - y0) > 1) dir = y > y0 ? 1 : -1;
      y0 = y;
      clearTimeout(wait);
      wait = setTimeout(function () {
        if (L.isScrolling !== 'smooth') push(scrollY);
      }, 260);
    },
    { passive: true },
  );
  window.__push = {
    pairs: function () {
      return pairs(innerHeight);
    },
    goal: function (y, d) {
      dir = d;
      return goal(y);
    },
  };
})();
