/* WIQ V6 · the four questions of the last section, and the call form.
   The questions stand in a list and come forward one by one, as the five moments do in section 03, beside one photograph. The button
   beneath them opens the call form; once a request is sent, the same pop-up says thank you: the photograph gives way to the front
   page's coin (js/coins/hero/hero.js) and the form to two lines.

   SEND: where a finished request goes. With no url it opens the visitor's own mail app with everything filled in, addressed to `mail`;
   put the address of a form service or your own server in `url` and it is posted there as JSON instead, without a mail app.
   NOTE before going live: the thank you says the mail has been received. With no url that is only true once the visitor has
   pressed Send in their own mail app, which this page cannot see; with a url it is said only after the server has answered. */
(function () {
  var SEND = { url: '', mail: 'office@wiq.co.in', subject: 'Request a conversation' };
  var root = document.documentElement,
    reduce = matchMedia('(prefers-reduced-motion: reduce)').matches,
    fine = matchMedia('(pointer: fine)').matches;

  /* the members' login has no address yet: put it in the button's href in index.html. Until then a click stays where it is */
  var log = document.querySelector('.hx-top[href="#login"]');
  if (log)
    log.addEventListener('click', function (e) {
      e.preventDefault();
    });

  /* ---------- the four questions: one every IV milliseconds. Resting the hand on a question goes to it and holds it there, and so does the keyboard; a tap
     or a dot goes to it. They wait while the section is out of view, while the call form is open and while the tab is hidden */
  var sec = document.getElementById('move'),
    ask = sec && sec.querySelector('.mv-ask'),
    open = function () {};
  if (ask) {
    var qs = [].slice.call(ask.querySelectorAll('.mv-q')),
      bs = qs.map(function (q) {
        return q.firstElementChild;
      }),
      pics = [].slice.call(sec.querySelectorAll('.mv-art img')),
      dots = [].slice.call(ask.querySelectorAll('.tl-dot'));
    var IV = 2000,
      cur = 0,
      n = qs.length,
      t = 0,
      last = 0,
      raf = 0,
      inView = false,
      hold = false;
    var bars = function () {
      dots.forEach(function (b, i) {
        b.firstChild.style.setProperty(
          '--pg',
          i !== cur ? 0 : reduce || hold ? 1 : Math.max(0, Math.min(1, t / IV)).toFixed(4),
        );
      });
    };
    var show = function (k, extra) {
      t = -(extra || 0);
      if (k !== cur) {
        cur = k;
        qs.forEach(function (q, i) {
          q.classList.toggle('is-on', i === k);
          if (i === k) bs[i].setAttribute('aria-current', 'true');
          else bs[i].removeAttribute('aria-current');
        });
        dots.forEach(function (b, i) {
          b.classList.toggle('is-on', i === k);
        });
      }
      bars();
    };
    var tick = function (now) {
        raf = 0;
        if (!inView || document.hidden) return;
        var dt = last ? Math.min(100, now - last) : 0;
        last = now;
        if (!hold && !root.classList.contains('pop-on')) t += dt;
        if (t >= IV) show((cur + 1) % n);
        else bars();
        raf = requestAnimationFrame(tick);
      },
      wake = function () {
        if (!raf && inView && !reduce) {
          last = 0;
          raf = requestAnimationFrame(tick);
        }
      };
    bs.forEach(function (b, i) {
      b.addEventListener('pointerenter', function (e) {
        if (e.pointerType !== 'mouse') return;
        hold = true;
        show(i);
      });
      b.addEventListener('pointerleave', function (e) {
        if (e.pointerType !== 'mouse') return;
        hold = false;
        t = 0;
      });
      b.addEventListener('focus', function () {
        if (b.matches(':focus-visible')) {
          hold = true;
          show(i);
        }
      });
      b.addEventListener('blur', function () {
        hold = false;
      });
      b.addEventListener('click', function (e) {
        if (e.detail) {
          b.blur();
          hold = false;
        }
        show(i, 2000);
      });
    });
    dots.forEach(function (b, i) {
      b.addEventListener('click', function () {
        hold = false;
        show(i);
      });
    });
    ask.querySelector('.mv-go').addEventListener('click', function () {
      open();
    });
    bars();
    if (!reduce && 'IntersectionObserver' in window) {
      new IntersectionObserver(
        function (e) {
          inView = e[0].isIntersecting;
          wake();
        },
        { threshold: 0.4 },
      ).observe(ask);
      document.addEventListener('visibilitychange', wake);
    }
    /* the photograph is fetched as the section comes near, so it does not arrive late */
    if ('IntersectionObserver' in window)
      new IntersectionObserver(
        function (e, o) {
          if (e[0].isIntersecting) {
            o.disconnect();
            pics.forEach(function (p) {
              p.loading = 'eager';
              if (p.decode) p.decode().catch(function () {});
            });
          }
        },
        { rootMargin: '900px 0px' },
      ).observe(sec);
    window.__ask = {
      get s() {
        return { q: cur + 1, t: t, hold: hold };
      },
    };
  }

  /* ---------- the call form */
  var pop = document.getElementById('call');
  if (!pop || !pop.showModal) return;
  var form = pop.querySelector('form'),
    sel = form.elements.wealth,
    back = null,
    thanks = pop.querySelector('.pop-thanks'),
    stage = pop.querySelector('.pop-coin'),
    made = false;
  open = function () {
    if (pop.open) return;
    back = document.activeElement;
    root.classList.add('pop-on');
    if (window.__lenis) window.__lenis.stop();
    pop.classList.remove('is-out');
    pop.showModal();
    pop.scrollTop = 0;
    if (fine) form.elements.name.focus({ preventScroll: true });
    setTimeout(ready, reduce ? 0 : 800);
  };
  function shut() {
    if (!pop.open || pop.classList.contains('is-out')) return;
    pop.classList.add('is-out');
    setTimeout(
      function () {
        pop.classList.remove('is-out', 'is-done');
        thanks.hidden = true;
        pop.close();
        root.classList.remove('pop-on');
        if (window.__lenis) window.__lenis.start();
        if (back && back.focus) back.focus({ preventScroll: true });
      },
      reduce ? 0 : 270,
    );
  }
  /* the coin is made ready behind the photograph once the form has settled, so it is there the moment it is wanted; it does not play until then */
  function ready() {
    if (made || !pop.open) return;
    made = true;
    import('../coins/hero/hero.js?v=11')
      .then(function (m) {
        return m.hero({
          section: '.pop-coin',
          canvas: 'canvas',
          place: function (w, h) {
            return { R: Math.min(w * 0.3, h * 0.3), cx: w * 0.5, cy: h * 0.485 };
          },
          wait: function () {
            return !pop.classList.contains('is-done');
          },
        });
      })
      .then(function (c) {
        window.__popCoin = c;
      })
      .catch(function (e) {
        stage.classList.add('is-still');
        if (window.console) console.warn('[coin]', e);
      });
  }
  pop.querySelector('.pop-x').addEventListener('click', shut);
  pop.querySelector('.pop-back').addEventListener('click', shut);
  pop.addEventListener('cancel', function (e) {
    e.preventDefault();
    shut();
  });
  var down = null;
  pop.addEventListener('pointerdown', function (e) {
    down = e.target;
  });
  pop.addEventListener('click', function (e) {
    if (e.target === pop && down === pop) shut();
  }); /* a click beside the card, not a drag that ends there */
  sel.addEventListener('change', function () {
    sel.classList.toggle('is-set', !!sel.value);
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var d = {
      name: form.elements.name.value.trim(),
      mobile: form.elements.mobile.value.trim(),
      wealth: sel.value,
      consent: true,
    };
    if (SEND.url) {
      fetch(SEND.url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) })
        .then(function (r) {
          if (r.ok) done();
          else mail(d);
        })
        .catch(function () {
          mail(d);
        });
      return;
    }
    mail(d);
  });
  function mail(d) {
    var L = ['Name: ' + d.name, 'Mobile: ' + d.mobile];
    if (d.wealth) L.push('Investable wealth: ' + d.wealth);
    L.push('Agreed to be contacted by phone: yes');
    var url =
      'mailto:' +
      SEND.mail +
      '?subject=' +
      encodeURIComponent(SEND.subject) +
      '&body=' +
      encodeURIComponent(L.join('\r\n'));
    if (window.__mailto) window.__mailto(url);
    else location.href = url; /* __mailto: for checking by hand */
    setTimeout(done, 350); /* the mail app comes up over the page; the thank you is there behind it */
  }
  function done() {
    form.reset();
    sel.classList.remove('is-set');
    ready();
    if (window.__popCoin) window.__popCoin.replay();
    thanks.hidden = false;
    void thanks.offsetWidth;
    pop.classList.add('is-done');
    pop.scrollTop = 0;
    thanks.querySelector('h2').focus({ preventScroll: true });
  }
})();
