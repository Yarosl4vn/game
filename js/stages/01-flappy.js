/* ============================================================
   УРОВЕНЬ 1 — ФЛАППИ
   Дневное небо, деревянные столбы, бумажный зверёк.
   Набери 15 очков. Врезался — всё сначала.
   ============================================================ */
(function () {
  'use strict';

  var W = 360, H = 640;
  var GROUND_Y = 592;
  var GRAV = 1750;
  var FLAP_V = -505;
  var BIRD_X = 92, BIRD_R = 12;
  var PIPE_W = 64;
  var SPACING = 236;
  var TARGET = window.GAME_CONFIG.flappyTarget;

  Game.register({
    id: 'flappy',
    title: 'Флаппи',
    mount: function (root, scope) {
      var P = Game.PAL;

      var hint = document.createElement('div');
      hint.className = 'flappy-hint';
      hint.innerHTML =
        '<div class="flappy-hint-title">Коснись экрана — зверёк взлетит</div>' +
        '<div class="flappy-hint-sub">Набери <b>' + TARGET + '</b> очков подряд.<br>Врезался — начинай с нуля!</div>';
      root.appendChild(hint);

      var view = Game.createCanvasFit(root, scope, W, H);
      var ctx = view.ctx;
      var parts = new Game.Particles();

      var state = 'ready'; // ready | play | dying | won
      var score = 0;
      var bird = { y: H * 0.42, vy: 0, rot: 0, wing: 0, squash: 0 };
      var pipes = [];
      var time = 0, groundX = 0, flash = 0;
      var shake = 0, hitstop = 0;
      var clouds = [
        { x: 44, y: 92, s: 1, v: 7 },
        { x: 214, y: 170, s: 0.72, v: 5 },
        { x: 300, y: 58, s: 0.56, v: 3.5 }
      ];

      function gapSize() { return Math.max(162, 186 - score * 1.3); }
      function speed() { return Math.min(190, 156 + score * 1.9); }

      function spawnPipe(x) {
        var gap = gapSize();
        var margin = 96;
        var cy = margin + gap / 2 + Math.random() * (GROUND_Y - gap - margin * 2);
        pipes.push({ x: x, cy: cy, gap: gap, scored: false, knock: 0 });
      }

      function resetPipes() {
        score = 0;
        pipes = [];
        spawnPipe(W + 90);
        spawnPipe(W + 90 + SPACING);
      }

      function die(reason) {
        if (state !== 'play') return;
        state = 'dying';
        hitstop = 0.07;
        shake = 9;
        flash = 1;
        bird.vy = Math.min(bird.vy, -220);
        parts.burst(BIRD_X, bird.y, 14, { colors: [P.wood, P.woodLight, P.ivory, P.ivory, P.terra], speed: 210, up: 90, size: 5, life: 0.7 });
        Sound.fail();
        scope.timeout(function () { scope.fail(reason || 'Ты врезался! Всё сначала!'); }, 780);
      }

      function circleRect(cx, cy, r, rx, ry, rw, rh) {
        var nx = Math.max(rx, Math.min(cx, rx + rw));
        var ny = Math.max(ry, Math.min(cy, ry + rh));
        var dx = cx - nx, dy = cy - ny;
        return dx * dx + dy * dy < r * r;
      }

      function tap() {
        Sound.unlock();
        if (state === 'ready') {
          state = 'play';
          resetPipes();
          bird.y = H * 0.42;
          bird.vy = FLAP_V;
          bird.wing = 1;
          bird.squash = 1;
          hint.classList.add('hide');
          Sound.flap();
          parts.burst(BIRD_X - 12, bird.y + 10, 3, { colors: [P.ivory], speed: 70, angle: Math.PI * 0.75, spread: 1.2, size: 4, life: 0.35, grav: 120 });
        } else if (state === 'play') {
          bird.vy = FLAP_V;
          bird.wing = 1;
          bird.squash = 1;
          Sound.flap();
          parts.burst(BIRD_X - 12, bird.y + 10, 2, { colors: [P.ivory], speed: 60, angle: Math.PI * 0.75, spread: 1.2, size: 3.5, life: 0.3, grav: 120 });
        }
      }

      /* ---------- физика: шаг не больше 12 мс, чтобы на 120+ Гц ничего не пролетало ---------- */
      function stepPlay(h) {
        var sp = speed();
        for (var i = 0; i < pipes.length; i++) pipes[i].x -= sp * h;
        var last = pipes[pipes.length - 1];
        if (last && last.x <= W - SPACING) spawnPipe(last.x + SPACING);
        while (pipes.length && pipes[0].x + PIPE_W < -12) pipes.shift();

        bird.vy += GRAV * h;
        bird.y += bird.vy * h;
        var targetRot = Math.max(-0.5, Math.min(1.35, bird.vy / 620));
        bird.rot += (targetRot - bird.rot) * Math.min(1, h * 14);

        for (var j = 0; j < pipes.length; j++) {
          if (!pipes[j].scored && pipes[j].x + PIPE_W < BIRD_X - 2) {
            pipes[j].scored = true;
            pipes[j].knock = 1;
            score++;
            Sound.point();
            parts.burst(BIRD_X + 10, bird.y, 7, { colors: [P.ivory, P.sun, P.paper], speed: 110, up: 60, size: 4, life: 0.5 });
          }
        }

        if (bird.y + BIRD_R >= GROUND_Y) {
          bird.y = GROUND_Y - BIRD_R;
          die('Ты врезался в землю! Всё сначала!');
          return;
        }
        if (bird.y - BIRD_R <= 0) {
          die('Ты врезался в потолок! Всё сначала!');
          return;
        }
        for (var k = 0; k < pipes.length; k++) {
          var p = pipes[k];
          if (p.x > BIRD_X + BIRD_R || p.x + PIPE_W < BIRD_X - BIRD_R) continue;
          var topH = p.cy - p.gap / 2;
          var botY = p.cy + p.gap / 2;
          if (circleRect(BIRD_X, bird.y, BIRD_R, p.x, 0, PIPE_W, topH) ||
              circleRect(BIRD_X, bird.y, BIRD_R, p.x, botY, PIPE_W, GROUND_Y - botY)) {
            p.knock = 1;
            die('Ты врезался в столб! Всё сначала!');
            return;
          }
        }

        if (score >= TARGET) {
          state = 'won';
          shake = 4;
          Sound.win();
          parts.burst(BIRD_X, bird.y, 18, { colors: [P.terra, P.sage, P.sun, P.ivory, P.wood], speed: 220, up: 120, size: 5, life: 0.9 });
          scope.timeout(function () { scope.next(); }, 900);
        }
      }

      function update(dt) {
        if (hitstop > 0) { hitstop -= dt; return; }
        time += dt;
        flash = Math.max(0, flash - dt * 2.8);
        shake = Math.max(0, shake - dt * 26);
        parts.update(dt);

        for (var ci = 0; ci < clouds.length; ci++) {
          clouds[ci].x -= clouds[ci].v * dt;
          if (clouds[ci].x < -90) clouds[ci].x = W + 90;
        }
        for (var pi = 0; pi < pipes.length; pi++) pipes[pi].knock = Math.max(0, pipes[pi].knock - dt * 5);

        if (state === 'ready') {
          bird.y = H * 0.42 + Math.sin(time * 3.2) * 10;
          bird.rot = Math.sin(time * 3.2) * 0.08;
          groundX = (groundX + 40 * dt) % 28;
          return;
        }
        if (state === 'won') {
          groundX = (groundX + 40 * dt) % 28;
          bird.y += (H * 0.34 - bird.y) * Math.min(1, dt * 5);
          bird.rot += (0 - bird.rot) * Math.min(1, dt * 8);
          return;
        }

        var sp = state === 'dying' ? speed() * 0.3 : speed();
        groundX = (groundX + sp * dt) % 28;

        if (state === 'dying') {
          bird.vy += GRAV * dt;
          bird.y += bird.vy * dt;
          bird.rot += (1.45 - bird.rot) * Math.min(1, dt * 6);
          if (bird.y > GROUND_Y - BIRD_R) {
            if (bird.vy > 200) {
              shake = Math.max(shake, 5);
              parts.burst(BIRD_X, GROUND_Y - 4, 8, { colors: [P.woodLight, P.paper3, P.ivory], speed: 150, up: 80, size: 4, life: 0.5 });
            }
            bird.y = GROUND_Y - BIRD_R;
            bird.vy = 0;
          }
          return;
        }

        // играем: дробим шаг
        var steps = Math.max(1, Math.ceil(dt / 0.012));
        var h = dt / steps;
        for (var s = 0; s < steps; s++) {
          if (state !== 'play') break;
          stepPlay(h);
        }
        bird.wing = Math.max(0, bird.wing - dt * 4);
        bird.squash = Math.max(0, bird.squash - dt * 7);
      }

      /* ---------- рисование ---------- */
      function hardRound(x, y, w, h, r, dx, dy) {
        ctx.beginPath();
        r = Math.min(r, w / 2, h / 2);
        ctx.moveTo(x + dx + r, y + dy);
        ctx.arcTo(x + dx + w, y + dy, x + dx + w, y + dy + h, r);
        ctx.arcTo(x + dx + w, y + dy + h, x + dx, y + dy + h, r);
        ctx.arcTo(x + dx, y + dy + h, x + dx, y + dy, r);
        ctx.arcTo(x + dx, y + dy, x + dx + w, y + dy, r);
        ctx.closePath();
      }

      function drawBackground() {
        // небо — ровный светлый цвет
        ctx.fillStyle = '#d9e7e1';
        ctx.fillRect(0, 0, W, H);

        // солнце
        ctx.fillStyle = P.sun;
        ctx.strokeStyle = P.ink;
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(296, 86, 34, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        // облака — бумажные вырезки
        for (var i = 0; i < clouds.length; i++) {
          var c = clouds[i], x = c.x, y = c.y, s = c.s;
          ctx.save();
          ctx.translate(x, y);
          ctx.scale(s, s);
          ctx.beginPath();
          ctx.arc(0, 0, 22, Math.PI * 0.5, Math.PI * 1.5);
          ctx.arc(24, -14, 26, Math.PI * 1.0, Math.PI * 1.9);
          ctx.arc(52, -2, 20, Math.PI * 1.4, Math.PI * 0.5);
          ctx.closePath();
          ctx.fillStyle = '#fbf7ec';
          ctx.fill();
          ctx.strokeStyle = 'rgba(51,41,31,.55)';
          ctx.lineWidth = 3;
          ctx.stroke();
          ctx.restore();
        }

        // дальние холмы
        ctx.fillStyle = '#b7c9a0';
        ctx.beginPath();
        ctx.ellipse(60, GROUND_Y + 46, 170, 128, 0, Math.PI, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = P.ink; ctx.lineWidth = 4; ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(318, GROUND_Y + 56, 150, 112, 0, Math.PI, Math.PI * 2);
        ctx.fill(); ctx.stroke();

        // ближние холмы
        ctx.fillStyle = P.sage;
        ctx.beginPath();
        ctx.ellipse(184, GROUND_Y + 86, 190, 96, 0, Math.PI, Math.PI * 2);
        ctx.fill(); ctx.stroke();
      }

      function drawPost(p) {
        var topH = p.cy - p.gap / 2;
        var botY = p.cy + p.gap / 2;
        var kx = p.knock * 5;

        // жёсткая тень
        ctx.fillStyle = Game.SHADOW;
        ctx.fillRect(p.x + 6 + kx, 0, PIPE_W, topH);
        ctx.fillRect(p.x + 6 + kx, botY, PIPE_W, GROUND_Y - botY);

        // верхний столб
        ctx.fillStyle = P.wood;
        ctx.fillRect(p.x + kx, -4, PIPE_W, topH + 4);
        ctx.strokeStyle = P.ink; ctx.lineWidth = 4;
        ctx.strokeRect(p.x + kx, -4, PIPE_W, topH + 4);
        // прожилки
        ctx.strokeStyle = P.woodDark; ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(p.x + 20 + kx, 0); ctx.lineTo(p.x + 20 + kx, topH - 30);
        ctx.moveTo(p.x + 44 + kx, 0); ctx.lineTo(p.x + 44 + kx, topH - 46);
        ctx.stroke();

        // шапка верхнего столба
        ctx.fillStyle = P.woodLight;
        ctx.fillRect(p.x - 6 + kx, topH - 26, PIPE_W + 12, 26);
        ctx.strokeRect(p.x - 6 + kx, topH - 26, PIPE_W + 12, 26);

        // нижний столб
        ctx.fillStyle = P.wood;
        ctx.fillRect(p.x + kx, botY, PIPE_W, GROUND_Y - botY);
        ctx.strokeRect(p.x + kx, botY, PIPE_W, GROUND_Y - botY);
        ctx.strokeStyle = P.woodDark; ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(p.x + 22 + kx, botY + 40); ctx.lineTo(p.x + 22 + kx, GROUND_Y);
        ctx.moveTo(p.x + 46 + kx, botY + 56); ctx.lineTo(p.x + 46 + kx, GROUND_Y);
        ctx.stroke();

        // шапка нижнего столба
        ctx.fillStyle = P.woodLight;
        ctx.fillRect(p.x - 6 + kx, botY, PIPE_W + 12, 26);
        ctx.strokeRect(p.x - 6 + kx, botY, PIPE_W + 12, 26);
      }

      function drawGround() {
        // трава
        ctx.fillStyle = P.sage;
        ctx.fillRect(0, GROUND_Y, W, 14);
        ctx.strokeStyle = P.ink; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(0, GROUND_Y); ctx.lineTo(W, GROUND_Y); ctx.stroke();
        // травинки
        ctx.fillStyle = P.sageDark;
        for (var gx = -14 + (14 - groundX % 14); gx < W + 14; gx += 14) {
          ctx.beginPath();
          ctx.moveTo(gx, GROUND_Y + 2);
          ctx.lineTo(gx + 5, GROUND_Y + 11);
          ctx.lineTo(gx + 10, GROUND_Y + 2);
          ctx.closePath();
          ctx.fill();
        }
        // земля
        ctx.fillStyle = '#b98a5e';
        ctx.fillRect(0, GROUND_Y + 14, W, H - GROUND_Y);
        ctx.strokeStyle = P.ink; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(0, GROUND_Y + 14); ctx.lineTo(W, GROUND_Y + 14); ctx.stroke();
        ctx.fillStyle = '#a67a50';
        for (var sx = -28 + (28 - groundX); sx < W + 28; sx += 28) {
          ctx.beginPath();
          ctx.moveTo(sx, GROUND_Y + 22);
          ctx.lineTo(sx + 10, GROUND_Y + 22);
          ctx.lineTo(sx + 4, H);
          ctx.lineTo(sx - 6, H);
          ctx.closePath();
          ctx.fill();
        }
      }

      function drawBird() {
        var sx = 1 + bird.squash * 0.14;
        var sy = 1 - bird.squash * 0.16;
        ctx.save();
        ctx.translate(BIRD_X, bird.y);
        ctx.rotate(bird.rot);
        ctx.scale(sx, sy);

        // жёсткая тень
        ctx.fillStyle = Game.SHADOW;
        ctx.beginPath(); ctx.ellipse(5, 6, 17, 14, 0, 0, Math.PI * 2); ctx.fill();

        // тело
        ctx.fillStyle = '#e6b24c';
        ctx.strokeStyle = P.ink;
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.ellipse(0, 0, 17, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // пузо
        ctx.fillStyle = '#f3d79a';
        ctx.beginPath(); ctx.ellipse(-2, 5, 10, 7, 0, 0, Math.PI * 2); ctx.fill();
        // крыло
        var wingA = Math.sin(time * (state === 'play' ? 19 : 11)) * 0.5 + (bird.wing > 0 ? -0.7 : 0);
        ctx.save();
        ctx.translate(-5, 1);
        ctx.rotate(wingA * 0.7);
        ctx.fillStyle = '#d99a3a';
        ctx.beginPath(); ctx.ellipse(-3, 2, 10, 6, 0.15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
        // глаз
        ctx.fillStyle = P.ivory;
        ctx.beginPath(); ctx.arc(7, -5, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = P.ink;
        ctx.beginPath(); ctx.arc(9, -5, 2.6, 0, Math.PI * 2); ctx.fill();
        // клюв
        ctx.fillStyle = P.terra;
        ctx.beginPath(); ctx.moveTo(14, -1); ctx.lineTo(28, 2.5); ctx.lineTo(14, 6.5); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
      }

      function drawScore() {
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        var font = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

        ctx.font = '900 74px ' + font;
        ctx.lineWidth = 10;
        ctx.lineJoin = 'round';
        ctx.strokeStyle = P.paper;
        ctx.fillStyle = P.ink;
        ctx.strokeText(String(score), W / 2, 84);
        ctx.fillText(String(score), W / 2, 84);

        ctx.font = '800 15px ' + font;
        ctx.lineWidth = 6;
        ctx.strokeStyle = P.paper;
        ctx.fillStyle = P.ink;
        var label = 'ЦЕЛЬ: ' + TARGET;
        ctx.strokeText(label, W / 2, 136);
        ctx.fillText(label, W / 2, 136);
        ctx.restore();
      }

      function render() {
        ctx.save();
        if (shake > 0.3) {
          ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
        }
        drawBackground();
        for (var i = 0; i < pipes.length; i++) drawPost(pipes[i]);
        drawGround();
        drawBird();
        parts.draw(ctx);
        if (state !== 'ready') drawScore();
        ctx.restore();

        if (flash > 0) {
          ctx.fillStyle = 'rgba(201,106,74,' + (flash * 0.28) + ')';
          ctx.fillRect(0, 0, W, H);
        }
      }

      /* ---------- ввод ---------- */
      scope.listen(view.canvas, 'pointerdown', function (e) {
        e.preventDefault();
        tap();
      }, { passive: false });

      scope.listen(view.canvas, 'contextmenu', function (e) { e.preventDefault(); });

      scope.listen(window, 'keydown', function (e) {
        if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
          e.preventDefault();
          tap();
        }
      });

      resetPipes();
      scope.expose('flappy', {
        get bird() { return bird; },
        get pipes() { return pipes; },
        get state() { return state; },
        get score() { return score; },
        target: TARGET,
        flap: tap
      });
      scope.raf(function (dt) {
        update(dt);
        render();
      });
    }
  });
})();
