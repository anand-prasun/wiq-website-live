/* V6 · the fluted glass wall (V5's framework glass, js/v3.js introGlass): soft light moving behind reeded glass, drawn by
   one shared WebGL canvas and copied into each room: How we work and Your move, both green. Each is a still picture, drawn
   as it nears the window, again when its size changes, and for a moment while a step changes colour. Without WebGL the
   plain gradients in css/v6.css stay. */
(function () {
  var rooms = [
    {
      sel: '.fw6',
      tone: function () {
        return 'green';
      },
    },
    {
      sel: '.mv',
      tone: function () {
        return 'green';
      },
    },
  ]
    .map(function (r) {
      r.el = document.querySelector(r.sel);
      return r;
    })
    .filter(function (r) {
      return r.el;
    });
  if (!rooms.length) return;
  var KEYS = ['ink', 'main', 'main2', 'deep', 'hi', 'pale', 'lift'],
    TONES = {
      wine: {
        ink: [0.08, 0.0, 0.03],
        main: [0.29, 0.02, 0.1],
        main2: [0.42, 0.08, 0.16],
        deep: [0.16, 0.01, 0.055],
        hi: [0.78, 0.55, 0.52],
        pale: [0.9, 0.78, 0.76],
        lift: [0.36, 0.06, 0.13],
      },
      green: {
        ink: [0.02, 0.1, 0.078],
        main: [0.06, 0.21, 0.165],
        main2: [0.12, 0.34, 0.26],
        deep: [0.02, 0.1, 0.08],
        hi: [0.52, 0.72, 0.6],
        pale: [0.8, 0.92, 0.85],
        lift: [0.1, 0.26, 0.2],
      },
      blue: {
        ink: [0.015, 0.03, 0.07],
        main: [0.085, 0.15, 0.3],
        main2: [0.16, 0.27, 0.5],
        deep: [0.03, 0.06, 0.14],
        hi: [0.56, 0.68, 0.88],
        pale: [0.8, 0.87, 0.96],
        lift: [0.12, 0.2, 0.4],
      },
    };
  var src = document.createElement('canvas'),
    gl = src.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: true });
  if (!gl) return;
  var FS = [
    'precision highp float;',
    'uniform vec2 uRes;uniform float uT,uRibs;uniform vec3 c_ink,c_main,c_main2,c_deep,c_hi,c_pale,c_lift;',
    'float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}',
    'float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}',
    'float fbm(vec2 p){float v=.5*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p;return (v+.25*noise(p))*1.25;}',
    'vec3 liquid(vec2 p){float t=uT*.05;p.y-=uT*.035;p*=.5;',
    '  vec2 q=vec2(fbm(p*1.15+vec2(0.,t)),fbm(p*1.15+vec2(5.2,1.3)-t*.8));',
    '  vec2 r=vec2(fbm(p*1.15+1.1*q+vec2(1.7,9.2)+t*1.2),fbm(p*1.15+1.1*q+vec2(8.3,2.8)-t));',
    '  float f=clamp((fbm(p*1.2+.9*r)-.5)*1.55+.56,0.,1.);',
    '  vec3 c=mix(c_ink,c_main,smoothstep(.16,.46,f));c=mix(c,c_main2,smoothstep(.44,.68,f)*.85);',
    '  c=mix(c,c_deep,smoothstep(.4,.95,length(q-.5)*1.6)*(1.-smoothstep(.5,.75,f))*.6);',
    '  c=mix(c,c_hi*.9,smoothstep(.6,.9,f)*.465);return c+c_pale*smoothstep(.86,1.,f)*.2;}',
    'void main(){vec2 uv=gl_FragCoord.xy/uRes;float a=uRes.x/uRes.y;',
    '  float x=uv.x*uRibs,i=floor(x),f=fract(x),rw=1./uRibs,nx=f*2.-1.,rpx=uRes.x/uRibs,fp=f*rpx;',
    '  vec2 s=vec2(uv.x-nx*(.6+.4*nx*nx)*rw*.24+rw*.05*sin(i*1.93+.7),uv.y),p=vec2((s.x-.5)*a,s.y-.5)*1.25;',
    '  vec3 col=liquid(p)*.36+(liquid(p+vec2(.16,.05))+liquid(p+vec2(-.05,.16))+liquid(p+vec2(-.16,-.05))+liquid(p+vec2(.05,-.16)))*.16;',
    '  float up=uv.y,rise=smoothstep(-.12,1.02,up)*(1.-.45*pow(abs(uv.x-.5)*2.,2.));',
    '  col=col*mix(.34,1.18,rise)+c_lift*.18*smoothstep(.4,1.,up);col=mix(col,c_pale*(.45+.55*rise),.045);',
    '  col*=.8+.24*smoothstep(-1.,.7,nx);col+=c_pale*exp(-pow((nx-.48)/.1,2.))*.07*(.5+.5*up);',
    '  col*=1.-.55*smoothstep(rpx-2.6,rpx,fp);col+=c_pale*.08*(1.-smoothstep(0.,1.4,fp));',
    '  col+=(hash(vec2(floor(gl_FragCoord.x*.5),i))-.5)*.014;col+=c_pale*exp(-pow((uv.x+up*.5-1.08)/.22,2.))*.035;',
    '  vec2 qq=uv-.5;col*=1.-.48*dot(qq*vec2(1.,1.2),qq*vec2(1.,1.2));',
    '  col+=(hash(gl_FragCoord.xy)-.5)*.02;gl_FragColor=vec4(col,1.);}',
  ].join('\n');
  function sh(t, s) {
    var o = gl.createShader(t);
    gl.shaderSource(o, s);
    gl.compileShader(o);
    return o;
  }
  var pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) {
    if (window.console) console.warn('[glass]', gl.getProgramInfoLog(pr));
    return;
  }
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  var loc = gl.getAttribLocation(pr, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  var U = {};
  ['uRes', 'uT', 'uRibs']
    .concat(
      KEYS.map(function (k) {
        return 'c_' + k;
      }),
    )
    .forEach(function (n) {
      U[n] = gl.getUniformLocation(pr, n);
    });

  function draw(r) {
    var bw = r.cv.clientWidth,
      bh = r.cv.clientHeight;
    if (!bw || !bh) return;
    var d = Math.min(window.devicePixelRatio || 1, 1.5),
      w = Math.round(bw * d),
      h = Math.round(bh * d);
    if (src.width !== w || src.height !== h) {
      src.width = w;
      src.height = h;
      gl.viewport(0, 0, w, h);
    }
    gl.uniform2f(U.uRes, w, h);
    gl.uniform1f(U.uT, 22.4);
    gl.uniform1f(U.uRibs, Math.max(14, Math.round(bw / 17)));
    KEYS.forEach(function (k) {
      gl.uniform3fv(U['c_' + k], r.now[k]);
    });
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (r.cv.width !== w || r.cv.height !== h) {
      r.cv.width = w;
      r.cv.height = h;
    }
    r.cx.drawImage(src, 0, 0);
  }
  function mix(A, B, u) {
    var o = {};
    KEYS.forEach(function (k) {
      o[k] = A[k].map(function (v, i) {
        return v + (B[k][i] - v) * u;
      });
    });
    return o;
  }
  function turn(r) {
    /* the light changes colour behind the glass, in step with the rest of the card (--tc) */
    var to = TONES[r.tone(r.el)];
    if (r.to === to) return;
    r.to = to;
    if (!r.on || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      r.now = to;
      if (r.on) draw(r);
      return;
    }
    var from = r.now,
      t0 = performance.now(),
      id = (r.id = (r.id || 0) + 1);
    (function step(n) {
      if (id !== r.id) return;
      var u = Math.max(0, Math.min(1, (n - t0) / 520));
      r.now = u < 1 ? mix(from, to, u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2) : to;
      draw(r);
      if (u < 1) requestAnimationFrame(step);
    })(t0);
  }
  rooms.forEach(function (r) {
    r.cv = document.createElement('canvas');
    r.cv.className = 'glass';
    r.cv.setAttribute('aria-hidden', 'true');
    r.cx = r.cv.getContext('2d', { alpha: false });
    r.to = r.now = TONES[r.tone(r.el)];
    r.el.insertBefore(r.cv, r.el.firstChild);
    function show() {
      if (r.on) return;
      r.on = true;
      draw(r);
      r.el.classList.add('has-glass');
      if ('ResizeObserver' in window) {
        var w = 0,
          h = 0;
        new ResizeObserver(function () {
          if (r.cv.clientWidth !== w || r.cv.clientHeight !== h) {
            w = r.cv.clientWidth;
            h = r.cv.clientHeight;
            draw(r);
          }
        }).observe(r.cv);
      }
    }
    if ('IntersectionObserver' in window)
      new IntersectionObserver(
        function (e, o) {
          if (e[0].isIntersecting) {
            o.disconnect();
            show();
          }
        },
        { rootMargin: '1200px 0px' },
      ).observe(r.el);
    else show();
    if (r.sel === '.fw6' && 'MutationObserver' in window)
      new MutationObserver(function () {
        turn(r);
      }).observe(r.el, { attributes: true, attributeFilter: ['data-step'] });
  });
})();
