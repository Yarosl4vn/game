/* ============================================================
   УРОВЕНЬ 4 — СТАКАНЧИКИ И ШАРИК
   Деревянный стол, глиняные стаканчики, деревянный шарик.
   5 уровней: 3, 4, 5, 6, 7 стаканчиков. Тасовка всё быстрее.
   ============================================================ */
(function () {
  'use strict';

  var W = 420, H = 640, BASE_Y = 440, CUP_H = 92;
  var LEVELS = [
    { cups: 3, swaps: 5, dur: 430 },
    { cups: 4, swaps: 7, dur: 385 },
    { cups: 5, swaps: 9, dur: 340 },
    { cups: 6, swaps: 11, dur: 295 },
    { cups: 7, swaps: 13, dur: 250 }
  ];

  Game.register({
    id: 'cups',
    title: 'Стаканчики',
    mount: function (root, scope) {
      var P = Game.PAL;

      var hint = document.createElement('div');
      hint.className = 'cups-hint';
      root.appendChild(hint);

      var view = Game.createCanvasFit(root, scope, W, H);
      var ctx = view.ctx;
      var parts = new Game.Particles();

      var level = 0;
      var cups = [];
      var ballCup = null;
      var decoyCup = null;
      var birdT = 0, eleT = 2;
      var gift = document.createElement('button');
      gift.type = 'button';
      gift.className = 'cups-gift';
      gift.innerHTML =
        '<svg class="gift-ico" viewBox="0 0 24 24" width="21" height="21" aria-hidden="true">' +
          '<rect x="3.5" y="10" width="17" height="10.5" fill="#c96a4a" stroke="#33291f" stroke-width="2"/>' +
          '<rect x="2" y="6.5" width="20" height="5" fill="#f3ecdc" stroke="#33291f" stroke-width="2"/>' +
          '<path d="M12 6.5 V20.5" fill="none" stroke="#33291f" stroke-width="2"/>' +
          '<path d="M12 6.5 C10 1.5 4.5 2 5.5 6.5 M12 6.5 C14 1.5 19.5 2 18.5 6.5" fill="none" stroke="#33291f" stroke-width="2" stroke-linecap="round"/>' +
        '</svg>' +
        '<span>Получить подарок</span>';
      root.appendChild(gift);
      scope.listen(gift, 'click', function () { Sound.click(); scope.fail('Подарок был ловушкой! Всё сначала!'); });
      var spacing = 70;
      var state = 'boot'; // reveal | shuffle | choose | result
      var showBall = false;
      var result = null;
      var time = 0;
      var hitstop = 0, shake = 0;

      function setHint(html) { hint.innerHTML = html; }

      function layout(n) {
        spacing = Math.min(76, (W - 28) / n);
        var startX = W / 2 - spacing * (n - 1) / 2;
        cups = [];
        for (var i = 0; i < n; i++) cups.push({ x: startX + i * spacing, lift: 0, w: spacing * 0.84, land: 0 });
      }
      function ballR() { return Math.max(8, Math.min(14, spacing * 0.19)); }

      function tween(ms, fn, ease) {
        ease = ease || Game.easeInOut;
        return new Promise(function (res) {
          var start = Game.now();
          var id = 0;
          var done = false;
          function step() {
            if (done) return;
            var p = Math.min(1, (Game.now() - start) / ms);
            fn(ease(p));
            if (p < 1) id = requestAnimationFrame(step);
            else { done = true; res(); }
          }
          id = requestAnimationFrame(step);
          scope.onCleanup(function () { done = true; cancelAnimationFrame(id); });
        });
      }
      function wait(ms) { return new Promise(function (res) { scope.timeout(res, ms); }); }

      function liftAll(to) {
        return tween(240, function (p) {
          for (var i = 0; i < cups.length; i++) cups[i].lift = to * p;
        });
      }

      async function startLevel() {
        result = null;
        showBall = false;
        hitstop = 0; shake = 0;
        hint.classList.remove('good', 'bad');
        setHint('<b>Уровень ' + (level + 1) + ' из ' + LEVELS.length + '</b> · стаканчиков: ' + LEVELS[level].cups);
        layout(LEVELS[level].cups);
        ballCup = cups[Game.randInt(0, cups.length - 1)];
        decoyCup = Game.pick(cups.filter(function (c) { return c !== ballCup; }));
        state = 'reveal';
        setHint('<b>Уровень ' + (level + 1) + ' из ' + LEVELS.length + '</b> · следи за жёлтым, а не за разноцветным');
        await wait(420);
        showBall = true;
        Sound.swoosh();
        await liftAll(86);
        await wait(1150);
        await tween(220, function (p) {
          for (var i = 0; i < cups.length; i++) cups[i].lift = 86 * (1 - p);
        });
        for (var i = 0; i < cups.length; i++) cups[i].land = 1;
        Sound.click();
        parts.burst(ballCup.x, BASE_Y, 4, { colors: [P.paper3, P.stone], speed: 50, up: 20, size: 3, life: 0.3, grav: 200 });
        await wait(200);
        showBall = false;
        await shuffle();
        setHint('<b>Где шарик?</b> Нажми на стаканчик');
        state = 'choose';
      }

      async function shuffle() {
        state = 'shuffle';
        setHint('Тасуем…');
        var n = cups.length;
        var cfg = LEVELS[level];
        var prevA = -1, prevB = -1;

        for (var s = 0; s < cfg.swaps; s++) {
          var a = 0, b = 0, guard = 0;
          do {
            a = Game.randInt(0, n - 1);
            b = Game.randInt(0, n - 1);
            guard++;
          } while (guard < 40 && (a === b || Math.abs(a - b) > 2 || (a === prevA && b === prevB) || (a === prevB && b === prevA)));
          prevA = a; prevB = b;

          var ca = cups[a], cb = cups[b];
          var ax = ca.x, bx = cb.x;
          Sound.swoosh();
          var high = s % 3 === 2 ? 170 : 98;

          await tween(cfg.dur, (function (ca, cb, ax, bx) {
            return function (p) {
              ca.x = ax + (bx - ax) * p;
              cb.x = bx + (ax - bx) * p;
              ca.lift = Math.sin(Math.PI * p) * 44;
              cb.lift = Math.sin(Math.PI * p) * high;
            };
          })(ca, cb, ax, bx));

          ca.land = 1; cb.land = 1;
          Sound.click();
          cups[a] = cb;
          cups[b] = ca;

          // на середине тасовки все стаканчики взлетают волной
          if (s === Math.floor(cfg.swaps / 2)) {
            Sound.swoosh();
            await tween(1100, function (p) {
              for (var i = 0; i < cups.length; i++) cups[i].lift = Math.sin(Math.PI * p) * (100 + 60 * Math.sin(p * 12 + i * 1.4));
            }, function (p) { return p; });
          }
        }
      }

      async function resolvePick(picked) {
        if (state !== 'choose') return;
        state = 'result';
        var win = picked === ballCup;
        for (var k = 0; k < cups.length; k++) cups[k].lift = 0;
        result = { win: win, picked: picked };
        showBall = true;
        Sound.click();

        await tween(270, function (q) {
          for (var i = 0; i < cups.length; i++) cups[i].lift = 82 * q;
        });

        if (win) {
          Sound.correct();
          shake = 3;
          parts.burst(picked.x, BASE_Y - CUP_H - 90, 14, { colors: [P.sage, P.sun, P.terra, P.ivory], speed: 170, up: 70, size: 4.5, life: 0.7 });
          setHint('<b>Есть!</b> Шарик был здесь');
          hint.classList.add('good');
          await wait(950);
          if (level < LEVELS.length - 1) {
            level++;
            startLevel();
          } else {
            Sound.win();
            scope.next();
          }
        } else {
          Sound.wrong();
          hitstop = 0.07;
          shake = 9;
          parts.burst(picked.x, BASE_Y - CUP_H - 40, 16, { colors: [P.terra, P.terraDark, P.ink, P.woodLight], speed: 210, up: 80, size: 5, life: 0.7 });
          setHint(picked === decoyCup ? '<b>Обманка!</b> Это разноцветный шарик' : '<b>Мимо!</b> Шарик был в другом стаканчике');
          hint.classList.add('bad');
          await wait(1250);
          scope.fail('Шарик был не тут! Всё сначала!');
        }
      }

      /* ---------- ввод ---------- */
      scope.listen(view.canvas, 'pointerdown', function (e) {
        e.preventDefault();
        Sound.unlock();
        if (state !== 'choose') return;
        var p = view.toWorld(e.clientX, e.clientY);
        if (p.y < 150 || p.y > H - 40) return;

        var picked = null, best = Infinity;
        for (var i = 0; i < cups.length; i++) {
          var d = Math.abs(cups[i].x - p.x);
          if (d < best) { best = d; picked = cups[i]; }
        }
        if (!picked || best > spacing * 0.62) return;
        resolvePick(picked);
      }, { passive: false });

      scope.listen(view.canvas, 'contextmenu', function (e) { e.preventDefault(); });

      /* ---------- рисование ---------- */
      function drawBackground() {
        ctx.fillStyle = P.paper;
        ctx.fillRect(0, 0, W, H);

        // стол
        ctx.fillStyle = P.woodLight;
        ctx.fillRect(10, 296, W - 20, 236);
        ctx.strokeStyle = P.ink; ctx.lineWidth = 4;
        ctx.strokeRect(10, 296, W - 20, 236);
        ctx.strokeStyle = P.wood; ctx.lineWidth = 3;
        for (var x = 72; x < W - 24; x += 62) {
          ctx.beginPath(); ctx.moveTo(x, 300); ctx.lineTo(x, 528); ctx.stroke();
        }
        // кромка стола
        ctx.fillStyle = P.wood;
        ctx.fillRect(10, 532, W - 20, 32);
        ctx.strokeRect(10, 532, W - 20, 32);
        // ножки
        ctx.fillStyle = P.woodDark;
        ctx.fillRect(44, 564, 26, 64); ctx.strokeRect(44, 564, 26, 64);
        ctx.fillRect(W - 70, 564, 26, 64); ctx.strokeRect(W - 70, 564, 26, 64);
      }

      function drawBall(x, y) {
        var r = ballR();
        ctx.fillStyle = Game.SHADOW;
        ctx.beginPath(); ctx.ellipse(x + 3, BASE_Y + 5, r * 0.9, r * 0.32, 0, 0, Math.PI * 2); ctx.fill();

        ctx.fillStyle = '#e3b566';
        ctx.strokeStyle = P.ink;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = P.ivory;
        ctx.beginPath(); ctx.arc(x - r * 0.32, y - r * 0.34, r * 0.22, 0, Math.PI * 2); ctx.fill();
      }

      function oval(x, y, rx, ry, fill) {
        ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
        ctx.fillStyle = fill; ctx.fill();
        ctx.strokeStyle = P.ink; ctx.lineWidth = 3; ctx.stroke();
      }
      function drawDecoy(x, y) {
        var r = ballR(), colors = ['#e4574c', '#f2b134', '#5aa469', '#4c8bd6', '#9b6bd0'];
        for (var i = 0; i < 5; i++) {
          ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r, i * 1.2566, (i + 1) * 1.2566);
          ctx.fillStyle = colors[i]; ctx.fill();
        }
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.strokeStyle = P.ink; ctx.lineWidth = 3; ctx.stroke();
      }
      function drawElephant() {
        var x = W + 90 - (eleT * 55) % (W + 220), y = 238 + Math.sin(eleT * 7) * 3;
        var grey = '#a9a8b4', step = Math.sin(eleT * 7) * 5;
        for (var i = 0; i < 4; i++) oval(x - 32 + i * 22, y + 40 + (i % 2 ? step : -step) / 2, 9, 20, grey);
        oval(x + 5, y, 55, 40, grey);
        oval(x - 48, y - 12, 30, 28, grey);
        oval(x - 30, y - 12, 15, 24, '#c7a9b0');
        ctx.beginPath(); ctx.moveTo(x - 70, y - 4); ctx.quadraticCurveTo(x - 98, y + 30, x - 82 + step, y + 44);
        ctx.strokeStyle = P.ink; ctx.lineCap = 'round'; ctx.lineWidth = 15; ctx.stroke();
        ctx.strokeStyle = grey; ctx.lineWidth = 9; ctx.stroke();
        oval(x - 58, y - 20, 3, 4, P.ink);
      }
      function drawBalloons() {
        for (var i = 0; i < 3; i++) {
          var x = 60 + i * 150 + Math.sin(time + i * 2) * 20, y = 320 - (time * (30 + i * 9) + i * 130) % 380;
          ctx.beginPath(); ctx.moveTo(x, y + 20); ctx.quadraticCurveTo(x + 8, y + 35, x, y + 50);
          ctx.strokeStyle = P.ink; ctx.lineWidth = 1.5; ctx.stroke();
          oval(x, y, 16, 20, [P.terra, P.sage, P.sun][i]);
        }
      }
      function drawBird() {
        var t = (birdT % 4.5) / 1.8;
        if (t > 1) return;
        var x = -40 + t * (W + 80), y = 315 + Math.sin(t * 9) * 35, flap = Math.sin(birdT * 20) * 18;
        oval(x, y, 22, 14, '#4c8bd6');
        oval(x + 20, y - 9, 11, 11, '#4c8bd6');
        oval(x + 24, y - 12, 2, 2, P.ink);
        ctx.beginPath(); ctx.moveTo(x + 30, y - 11); ctx.lineTo(x + 45, y - 6); ctx.lineTo(x + 30, y - 3); ctx.closePath();
        ctx.fillStyle = P.sun; ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x - 10, y); ctx.lineTo(x - 6, y - 8 - flap); ctx.lineTo(x + 12, y); ctx.closePath();
        ctx.fillStyle = '#7fb0e8'; ctx.fill(); ctx.stroke();
      }

      function drawCup(c) {
        var w = c.w, h = CUP_H;
        var bottom = BASE_Y - c.lift;
        var top = bottom - h;
        var topW = w * 0.72;

        // тень на столе
        var sh = 1 - Math.min(0.65, c.lift / 150);
        ctx.fillStyle = 'rgba(51,41,31,' + (0.22 * sh) + ')';
        ctx.beginPath();
        ctx.ellipse(c.x + 4, BASE_Y + 6, w * 0.5 * sh + 3, 7 * sh + 1, 0, 0, Math.PI * 2);
        ctx.fill();

        // корпус
        ctx.beginPath();
        ctx.moveTo(c.x - topW / 2 + 10, top);
        ctx.lineTo(c.x + topW / 2 - 10, top);
        ctx.quadraticCurveTo(c.x + topW / 2, top, c.x + topW / 2, top + 10);
        ctx.lineTo(c.x + w / 2 - 2, bottom - 10);
        ctx.quadraticCurveTo(c.x + w / 2, bottom, c.x + w / 2 - 10, bottom);
        ctx.lineTo(c.x - w / 2 + 10, bottom);
        ctx.quadraticCurveTo(c.x - w / 2, bottom, c.x - w / 2 + 2, bottom - 10);
        ctx.lineTo(c.x - topW / 2, top + 10);
        ctx.quadraticCurveTo(c.x - topW / 2, top, c.x - topW / 2 + 10, top);
        ctx.closePath();
        ctx.fillStyle = P.terra;
        ctx.fill();
        ctx.strokeStyle = P.ink;
        ctx.lineWidth = 4;
        ctx.stroke();

        // блик
        ctx.fillStyle = '#d98a6a';
        ctx.beginPath();
        ctx.moveTo(c.x - topW / 2 + 12, top + 14);
        ctx.lineTo(c.x - topW / 2 + 21, top + 14);
        ctx.lineTo(c.x - w / 2 + 21, bottom - 20);
        ctx.lineTo(c.x - w / 2 + 12, bottom - 20);
        ctx.closePath();
        ctx.fill();

        // ободок
        ctx.fillStyle = P.terraDark;
        ctx.fillRect(c.x - w / 2 + 5, bottom - 11, w - 10, 7);

        // дно сверху
        ctx.fillStyle = '#d98a6a';
        ctx.beginPath(); ctx.ellipse(c.x, top + 2, topW / 2 - 10, 4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = P.ink; ctx.lineWidth = 2; ctx.stroke();
      }

      function drawMark(x, y, ok) {
        ctx.save();
        ctx.strokeStyle = ok ? P.sageDark : P.terraDark;
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        if (ok) {
          ctx.beginPath();
          ctx.moveTo(x - 12, y); ctx.lineTo(x - 3, y + 10); ctx.lineTo(x + 14, y - 12);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.moveTo(x - 11, y - 11); ctx.lineTo(x + 11, y + 11);
          ctx.moveTo(x + 11, y - 11); ctx.lineTo(x - 11, y + 11);
          ctx.stroke();
        }
        ctx.restore();
      }

      function drawResultMarks() {
        if (!result) return;
        var c = result.picked;
        var top = BASE_Y - c.lift - CUP_H;
        drawMark(c.x, top - 20, result.win);
        if (!result.win && ballCup) drawMark(ballCup.x, BASE_Y - ballCup.lift - CUP_H - 20, true);
      }

      function render() {
        ctx.save();
        if (shake > 0.3) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);

        drawBackground();

        drawElephant();
        drawBalloons();
        if (showBall && ballCup) {
          drawBall(ballCup.x, BASE_Y - ballR() - 3);
          drawDecoy(decoyCup.x, BASE_Y - ballR() - 3);
        }

        var order = cups.slice().sort(function (a, b) { return a.lift - b.lift; });
        for (var i = 0; i < order.length; i++) drawCup(order[i]);

        drawResultMarks();
        if (state === 'shuffle' || state === 'choose') drawBird();
        parts.draw(ctx);
        ctx.restore();
      }

      scope.raf(function (dt) {
        if (hitstop > 0) { hitstop -= dt; return; }
        time += dt;
        shake = Math.max(0, shake - dt * 30);
        for (var i = 0; i < cups.length; i++) cups[i].land = Math.max(0, cups[i].land - dt * 4);
        parts.update(dt);
        birdT += dt; eleT += dt;
        if (state === 'choose') for (var j = 0; j < cups.length; j++) cups[j].lift = 8 + 8 * Math.sin(time * 3 + j * 1.3);
        gift.hidden = !(state === 'shuffle' || state === 'choose');
        render();
      });

      scope.expose('cups', {
        get cups() { return cups; },
        get ball() { return ballCup; },
        get state() { return state; },
        get level() { return level; }
      });

      startLevel();
    }
  });
})();
