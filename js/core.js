/* ============================================================
   ЯДРО: уровни, пауза, сброс «в самое начало», таймеры, частицы.
   ============================================================ */
window.Game = (function () {
  'use strict';

  var stages = [];
  var currentIndex = -1;
  var scope = null;
  var transitioning = false;
  var started = false;

  /* ---------- палитра: бумага, дерево, шалфей, терракота ---------- */
  var PAL = {
    ink: '#33291f',
    paper: '#f3ecdc',
    paper2: '#e6dcc6',
    paper3: '#d8ccb2',
    wood: '#a9744a',
    woodDark: '#7c5233',
    woodLight: '#c9986b',
    sage: '#8fae74',
    sageDark: '#6b8a56',
    terra: '#c96a4a',
    terraDark: '#9c4a30',
    stone: '#bdb6a6',
    stoneDark: '#98917e',
    sky: '#d6e6e2',
    sun: '#e9c76b',
    ivory: '#f8f2e2'
  };
  var SHADOW = 'rgba(51,41,31,.22)';

  function $(id) { return document.getElementById(id); }

  /* ---------- утилиты ---------- */
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function randInt(a, b) { return Math.floor(a + Math.random() * (b - a + 1)); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function easeInOut(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }

  /* ============================================================
     ВРЕМЯ С ПАУЗОЙ
     ============================================================ */
  var paused = false;
  var pausedAt = 0;
  var pausedTotal = 0;

  function now() { return (paused ? pausedAt : performance.now()) - pausedTotal; }
  function isPaused() { return paused; }

  /* таймеры уровней: живут в игровом времени и замирают на паузе */
  var timers = [];

  function later(fn, ms) {
    var t = { fn: fn, due: now() + ms, every: 0, dead: false };
    timers.push(t);
    return t;
  }
  function laterEvery(fn, ms) {
    var t = { fn: fn, due: now() + ms, every: ms, dead: false };
    timers.push(t);
    return t;
  }

  setInterval(function () {
    if (paused) return;
    var t0 = now();
    for (var i = 0; i < timers.length; i++) {
      var t = timers[i];
      if (t.dead) continue;
      if (t0 >= t.due) {
        if (t.every) t.due = t0 + t.every;
        else t.dead = true;
        try { t.fn(); } catch (e) { console.error(e); }
      }
    }
    if (timers.length > 40) {
      timers = timers.filter(function (x) { return !x.dead; });
    }
  }, 25);

  /* ============================================================
     ЧАСТИЦЫ (щепки, пыль, крошки — цвет материала)
     ============================================================ */
  function Particles() { this.list = []; }
  Particles.prototype.burst = function (x, y, n, o) {
    o = o || {};
    var spread = o.spread == null ? Math.PI * 2 : o.spread;
    var base = o.angle == null ? 0 : o.angle;
    for (var i = 0; i < n; i++) {
      var a = base + (Math.random() - 0.5) * spread;
      var sp = (o.speed == null ? 130 : o.speed) * (0.45 + Math.random() * 0.8);
      var life = (o.life == null ? 0.55 : o.life) * (0.65 + Math.random() * 0.7);
      this.list.push({
        x: x + (Math.random() - 0.5) * (o.jitter || 0),
        y: y + (Math.random() - 0.5) * (o.jitter || 0),
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - (o.up || 0),
        life: life, max: life,
        size: (o.size == null ? 4 : o.size) * (0.6 + Math.random() * 0.9),
        color: o.colors ? o.colors[i % o.colors.length] : (o.color || PAL.ink),
        rot: Math.random() * 6.28,
        vr: (Math.random() - 0.5) * 14,
        grav: o.grav == null ? 620 : o.grav
      });
    }
    if (this.list.length > 240) this.list.splice(0, this.list.length - 240);
  };
  Particles.prototype.update = function (dt) {
    var l = this.list;
    for (var i = l.length - 1; i >= 0; i--) {
      var p = l[i];
      p.life -= dt;
      if (p.life <= 0) { l.splice(i, 1); continue; }
      p.vy += p.grav * dt;
      p.vx *= (1 - 1.6 * dt);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
    }
  };
  Particles.prototype.draw = function (ctx) {
    var l = this.list;
    for (var i = 0; i < l.length; i++) {
      var p = l[i];
      var a = Math.min(1, p.life / (p.max * 0.45));
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.62);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  };

  /* ---------- щепки для DOM-уровней ---------- */
  function domBurst(container, x, y, colors, n) {
    n = n || 10;
    for (var i = 0; i < n; i++) {
      var el = document.createElement('i');
      el.className = 'p-bit';
      var a = Math.random() * Math.PI * 2;
      var d = 28 + Math.random() * 74;
      el.style.left = x + 'px';
      el.style.top = y + 'px';
      el.style.background = colors[i % colors.length];
      el.style.setProperty('--dx', (Math.cos(a) * d).toFixed(0) + 'px');
      el.style.setProperty('--dy', (Math.sin(a) * d - 34).toFixed(0) + 'px');
      el.style.setProperty('--rot', (Math.random() * 360 - 180).toFixed(0) + 'deg');
      container.appendChild(el);
      (function (node) {
        setTimeout(function () { if (node.parentNode) node.parentNode.removeChild(node); }, 720);
      })(el);
    }
  }

  /* ============================================================
     ОБЛАСТЬ ЖИЗНИ УРОВНЯ
     ============================================================ */
  function createScope(root) {
    var cleanups = [];

    var s = {
      root: root,
      listen: function (target, type, fn, opts) {
        var wrapped = function (e) { if (paused) return; fn(e); };
        target.addEventListener(type, wrapped, opts);
        cleanups.push(function () { target.removeEventListener(type, wrapped, opts); });
      },
      timeout: function (fn, ms) {
        var t = { fn: fn, due: now() + ms, every: 0, dead: false };
        timers.push(t);
        cleanups.push(function () { t.dead = true; });
        return t;
      },
      interval: function (fn, ms) {
        var t = { fn: fn, due: now() + ms, every: ms, dead: false };
        timers.push(t);
        cleanups.push(function () { t.dead = true; });
        return t;
      },
      raf: function (fn) {
        var id = 0, last = 0, alive = true;
        var step = function (t) {
          if (!alive) return;
          if (paused) { last = 0; id = requestAnimationFrame(step); return; }
          if (!last) last = t;
          var dt = Math.min((t - last) / 1000, 0.05);
          last = t;
          try { fn(dt, t); } catch (e) { console.error(e); alive = false; return; }
          id = requestAnimationFrame(step);
        };
        id = requestAnimationFrame(step);
        cleanups.push(function () { alive = false; cancelAnimationFrame(id); });
      },
      onCleanup: function (fn) { cleanups.push(fn); },
      /* отладочный доступ к внутренностям уровня (для автотестов) */
      expose: function (name, obj) {
        window.__dbg = window.__dbg || {};
        window.__dbg[name] = obj;
        cleanups.push(function () {
          if (window.__dbg && window.__dbg[name] === obj) delete window.__dbg[name];
        });
      },
      dispose: function () {
        var list = cleanups.splice(0);
        for (var i = list.length - 1; i >= 0; i--) { try { list[i](); } catch (e) {} }
      },
      fail: function (msg) { Game.fail(msg); },
      next: function () { Game.next(); },
      win: function () { Game.next(); }
    };
    return s;
  }

  /* ---------- canvas с мировыми координатами и вписыванием в экран ---------- */
  function createCanvasFit(root, scopeRef, worldW, worldH, className) {
    var canvas = document.createElement('canvas');
    canvas.className = 'game-canvas' + (className ? ' ' + className : '');
    root.appendChild(canvas);
    var ctx = canvas.getContext('2d');

    function resize() {
      var rw = root.clientWidth || worldW;
      var rh = root.clientHeight || worldH;
      var s = Math.min(rw / worldW, rh / worldH);
      var cssW = Math.max(1, Math.floor(worldW * s));
      var cssH = Math.max(1, Math.floor(worldH * s));
      canvas.style.width = cssW + 'px';
      canvas.style.height = cssH + 'px';
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      ctx.setTransform(canvas.width / worldW, 0, 0, canvas.height / worldH, 0, 0);
    }

    resize();

    var ro = null;
    if (window.ResizeObserver && scopeRef) {
      ro = new ResizeObserver(function () { resize(); });
      ro.observe(root);
    }
    function onWinResize() { resize(); }
    window.addEventListener('resize', onWinResize);
    window.addEventListener('orientationchange', onWinResize);
    if (scopeRef) {
      scopeRef.onCleanup(function () {
        if (ro) ro.disconnect();
        window.removeEventListener('resize', onWinResize);
        window.removeEventListener('orientationchange', onWinResize);
      });
    }

    return {
      canvas: canvas,
      ctx: ctx,
      resize: resize,
      toWorld: function (clientX, clientY) {
        var r = canvas.getBoundingClientRect();
        return {
          x: (clientX - r.left) / r.width * worldW,
          y: (clientY - r.top) / r.height * worldH
        };
      }
    };
  }

  /* ---------- HUD ---------- */
  function renderHud() {
    var st = stages[currentIndex];
    if (!st) return;
    $('hud-step').textContent = 'Уровень ' + (currentIndex + 1) + ' из ' + stages.length;
    $('hud-title').textContent = st.title;
    $('hud').style.setProperty('--p', (currentIndex + 1) / stages.length);
  }

  /* ---------- переходы ---------- */
  function teardown() {
    if (scope) {
      try { scope.dispose(); } catch (e) {}
      scope = null;
    }
  }

  function mountStage(i) {
    teardown();
    currentIndex = clamp(i, 0, stages.length - 1);
    var root = $('stage');
    root.innerHTML = '';
    root.className = 'stage stage-' + stages[currentIndex].id;
    scope = createScope(root);
    renderHud();
    window.scrollTo(0, 0);
    try {
      stages[currentIndex].mount(root, scope);
    } catch (err) {
      console.error('Ошибка запуска уровня', currentIndex + 1, err);
    }
  }

  function showOverlay(msg) {
    $('overlay-msg').textContent = msg || 'Ты провалился. Возврат к самому началу.';
    $('overlay').classList.add('show');
  }

  function hideOverlay() {
    $('overlay').classList.remove('show');
  }

  var failTimer = null;

  function goTo(i) {
    if (paused) setPaused(false);
    if (failTimer) failTimer.dead = true;
    hideOverlay();
    transitioning = false;
    $('app').classList.remove('shake');
    Sound.stopLaugh();
    mountStage(i);
  }

  function next() {
    if (transitioning) return;
    if (currentIndex >= stages.length - 1) return;
    mountStage(currentIndex + 1);
  }

  /* ПРОВАЛ: любой проигрыш возвращает на уровень 1 (Flappy Bird) */
  function fail(msg) {
    if (transitioning) return;
    transitioning = true;
    teardown();
    Sound.stopLaugh();
    showOverlay(msg);
    Sound.fail();

    var app = $('app');
    app.classList.remove('shake');
    void app.offsetWidth;
    app.classList.add('shake');

    failTimer = later(function () {
      hideOverlay();
      app.classList.remove('shake');
      transitioning = false;
      mountStage(0);
    }, 1400);
  }

  /* ---------- пауза ---------- */
  function setPaused(p) {
    if (paused === p) return;
    if (p && (!started || transitioning)) return;
    paused = p;
    if (p) {
      pausedAt = performance.now();
    } else {
      pausedTotal += performance.now() - pausedAt;
    }
    if (window.Sound) Sound.setPaused(p);
    $('app').classList.toggle('paused', p);
    document.dispatchEvent(new Event('game:pause'));
    var ps = $('pause-screen');
    if (ps) ps.classList.toggle('show', p);
    if (p) {
      var st = stages[currentIndex];
      var sub = $('pause-sub');
      if (sub && st) sub.textContent = 'Уровень ' + (currentIndex + 1) + ' из ' + stages.length + ' · ' + st.title;
    }
  }

  function togglePause() {
    if (!started || transitioning) return;
    setPaused(!paused);
  }

  /* ---------- защита от выхода со страницы ----------
     ушёл в другую вкладку или приложение (калькулятор, заметки, чат) —
     вернулся, а игра начинается заново */
  var leftPage = false;
  document.addEventListener('visibilitychange', function () {
    if (!started || transitioning) return;
    if (document.hidden) {
      if (!paused) leftPage = true;
    } else if (leftPage) {
      leftPage = false;
      if (paused) setPaused(false);
      fail('Ты выходил со страницы. Не-не-не, начинай заново!');
    }
  });

  function register(stage) { stages.push(stage); }

  function startGame() {
    started = true;
    var ss = $('start-screen');
    if (ss) ss.classList.remove('show');
    goTo(0);
  }

  return {
    register: register,
    goTo: goTo,
    next: next,
    fail: fail,
    resetToStart: function () { goTo(0); },
    startGame: startGame,
    setPaused: setPaused,
    togglePause: togglePause,
    isPaused: isPaused,
    now: now,
    createCanvasFit: createCanvasFit,
    clamp: clamp,
    rand: rand,
    randInt: randInt,
    pick: pick,
    lerp: lerp,
    easeInOut: easeInOut,
    easeOut: easeOut,
    shuffle: shuffle,
    Particles: Particles,
    domBurst: domBurst,
    PAL: PAL,
    SHADOW: SHADOW,
    get index() { return currentIndex; },
    get count() { return stages.length; }
  };
})();
