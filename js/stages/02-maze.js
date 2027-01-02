/* ============================================================
   УРОВЕНЬ 2 — ЛАБИРИНТ
   Дойди до деревянной двери в правом верхнем углу и не дай
   человечку себя поймать. Поймал — всё сначала.
   ============================================================ */
(function () {
  'use strict';

  var W = 420, H = 640;
  var COLS = 9, ROWS = 12, CELL = 42;
  var OX = (W - COLS * CELL) / 2;   // 21
  var OY = (H - ROWS * CELL) / 2;   // 68
  var PLAYER_SPEED = 4.6;           // клеток в секунду
  var HUMAN_SPEED = 2.45;
  var HUMAN_DELAY = 1.3;

  var DIR_U = { x: 0, y: -1 }, DIR_R = { x: 1, y: 0 }, DIR_D = { x: 0, y: 1 }, DIR_L = { x: -1, y: 0 };
  var DIRS = [DIR_U, DIR_R, DIR_D, DIR_L];
  // биты стен: 1-верх, 2-право, 4-низ, 8-лево
  function bitOf(d) { return d.y === -1 ? 1 : d.x === 1 ? 2 : d.y === 1 ? 4 : 8; }
  function dirOfBit(b) { return b === 1 ? DIR_U : b === 2 ? DIR_R : b === 4 ? DIR_D : DIR_L; }
  function oppBit(b) { return b === 1 ? 4 : b === 2 ? 8 : b === 4 ? 1 : 2; }

  /* ---------- генерация лабиринта (recursive backtracker + петли) ---------- */
  function genMaze() {
    var n = COLS * ROWS;
    var walls = new Uint8Array(n);
    var vis = new Uint8Array(n);
    for (var i = 0; i < n; i++) walls[i] = 15;

    var stack = [0];
    vis[0] = 1;
    while (stack.length) {
      var cur = stack[stack.length - 1];
      var cx = cur % COLS, cy = (cur / COLS) | 0;
      var opts = [];
      for (var d = 0; d < 4; d++) {
        var dir = DIRS[d];
        var nx = cx + dir.x, ny = cy + dir.y;
        if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
        var ni = ny * COLS + nx;
        if (vis[ni]) continue;
        opts.push({ ni: ni, bit: bitOf(dir) });
      }
      if (!opts.length) { stack.pop(); continue; }
      var o = opts[Math.floor(Math.random() * opts.length)];
      walls[cur] &= ~o.bit;
      walls[o.ni] &= ~oppBit(o.bit);
      vis[o.ni] = 1;
      stack.push(o.ni);
    }

    // убираем часть тупиков, чтобы появились петли
    for (var y = 0; y < ROWS; y++) {
      for (var x = 0; x < COLS; x++) {
        var idx = y * COLS + x;
        var w = walls[idx];
        var closed = [1, 2, 4, 8].filter(function (b) { return (w & b) !== 0; });
        if (closed.length >= 3 && Math.random() < 0.85) {
          var cand = [];
          for (var k = 0; k < closed.length; k++) {
            var dd = dirOfBit(closed[k]);
            var ax = x + dd.x, ay = y + dd.y;
            if (ax < 0 || ay < 0 || ax >= COLS || ay >= ROWS) continue;
            cand.push(closed[k]);
          }
          if (cand.length) {
            var b = cand[Math.floor(Math.random() * cand.length)];
            var dir2 = dirOfBit(b);
            walls[idx] &= ~b;
            walls[(y + dir2.y) * COLS + (x + dir2.x)] &= ~oppBit(b);
          }
        }
      }
    }
    return walls;
  }

  Game.register({
    id: 'maze',
    title: 'Лабиринт',
    mount: function (root, scope) {
      var P = Game.PAL;

      var hint = document.createElement('div');
      hint.className = 'maze-hint';
      hint.innerHTML = 'Веди пальцем по экрану. Дойди до <b>двери</b> справа сверху.<br>Человечек не должен тебя коснуться!';
      root.appendChild(hint);

      var view = Game.createCanvasFit(root, scope, W, H);
      var ctx = view.ctx;
      var parts = new Game.Particles();

      var walls = genMaze();
      var state = 'play'; // play | won | lost
      var time = 0;
      var hitstop = 0, shake = 0;

      var startCell = { cx: 0, cy: ROWS - 1 };
      var exitCell = { cx: COLS - 1, cy: 0 };

      var player = { cx: startCell.cx, cy: startCell.cy, dir: null, moving: false, progress: 0, px: 0, py: 0, speed: 0 };
      var lastDir = null, lastDirTime = -10;

      function cellCenter(cx, cy) {
        return { x: OX + (cx + 0.5) * CELL, y: OY + (cy + 0.5) * CELL };
      }
      var pc = cellCenter(player.cx, player.cy); player.px = pc.x; player.py = pc.y;

      function canGo(cx, cy, dx, dy) {
        if (cx < 0 || cy < 0 || cx >= COLS || cy >= ROWS) return false;
        var nx = cx + dx, ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) return false;
        return (walls[cy * COLS + cx] & bitOf({ x: dx, y: dy })) === 0;
      }

      /* расстояния по коридорам от клетки (в шагах) */
      function distancesFrom(sx, sy) {
        var dist = new Int16Array(COLS * ROWS);
        dist.fill(-1);
        var start = sy * COLS + sx;
        dist[start] = 0;
        var q = [start], h = 0;
        while (h < q.length) {
          var cur = q[h++];
          var x = cur % COLS, y = (cur / COLS) | 0;
          for (var i = 0; i < 4; i++) {
            var d = DIRS[i];
            if (!canGo(x, y, d.x, d.y)) continue;
            var ni = (y + d.y) * COLS + (x + d.x);
            if (dist[ni] !== -1) continue;
            dist[ni] = dist[cur] + 1;
            q.push(ni);
          }
        }
        return dist;
      }

      /* человечек стартует далеко от игрока и не прямо у выхода */
      function pickHumanStart() {
        var dStart = distancesFrom(startCell.cx, startCell.cy);
        var dExit = distancesFrom(exitCell.cx, exitCell.cy);
        var exitIdx = exitCell.cy * COLS + exitCell.cx;
        var startIdx = startCell.cy * COLS + startCell.cx;
        var best = -1, bestScore = -1;
        for (var k = 0; k < dStart.length; k++) {
          if (k === exitIdx || k === startIdx) continue;
          if (dStart[k] < 8 || dExit[k] < 3) continue;
          var score = dStart[k] - Math.abs(dExit[k] - 5) * 0.5 + Math.random() * 1.5;
          if (score > bestScore) { bestScore = score; best = k; }
        }
        if (best === -1) {
          for (var k2 = 0; k2 < dStart.length; k2++) {
            if (dStart[k2] > bestScore) { bestScore = dStart[k2]; best = k2; }
          }
        }
        return { cx: best % COLS, cy: (best / COLS) | 0 };
      }

      var humanStart = pickHumanStart();
      var human = { cx: humanStart.cx, cy: humanStart.cy, dir: null, moving: false, progress: 0, px: 0, py: 0 };
      var hc = cellCenter(human.cx, human.cy); human.px = hc.x; human.py = hc.y;

      function stepEntity(e, dt, speed, wantDir, onArrive) {
        var budget = speed * dt;
        var guard = 0;
        while (budget > 1e-6 && guard++ < 8) {
          if (!e.moving) {
            var d = wantDir;
            if (!d || !canGo(e.cx, e.cy, d.x, d.y)) d = e.dir;
            if (!d || !canGo(e.cx, e.cy, d.x, d.y)) { e.dir = null; break; }
            e.dir = d;
            e.moving = true;
            e.progress = 0;
          }
          var left = 1 - e.progress;
          var step = Math.min(budget, left);
          e.progress += step;
          budget -= step;
          if (e.progress >= 1 - 1e-9) {
            e.cx += e.dir.x;
            e.cy += e.dir.y;
            e.moving = false;
            e.progress = 0;
            if (onArrive && onArrive(e)) { budget = 0; break; }
          }
        }
        var fx = e.cx, fy = e.cy;
        if (e.moving) { fx += e.dir.x * e.progress; fy += e.dir.y * e.progress; }
        e.px = OX + (fx + 0.5) * CELL;
        e.py = OY + (fy + 0.5) * CELL;
      }

      /* ---------- BFS: направление первого шага ---------- */
      function bfsDir(fromCx, fromCy, toCx, toCy) {
        if (fromCx === toCx && fromCy === toCy) return null;
        var start = fromCy * COLS + fromCx;
        var target = toCy * COLS + toCx;
        var prev = new Int16Array(COLS * ROWS);
        prev.fill(-1);
        prev[start] = start;
        var q = [start];
        var head = 0;
        while (head < q.length) {
          var cur = q[head++];
          if (cur === target) break;
          var x = cur % COLS, y = (cur / COLS) | 0;
          for (var i = 0; i < 4; i++) {
            var d = DIRS[i];
            if (!canGo(x, y, d.x, d.y)) continue;
            var ni = (y + d.y) * COLS + (x + d.x);
            if (prev[ni] !== -1) continue;
            prev[ni] = cur;
            q.push(ni);
          }
        }
        if (prev[target] === -1) return null;
        var c = target;
        while (prev[c] !== start) c = prev[c];
        var nx = c % COLS, ny = (c / COLS) | 0;
        var dx = nx - fromCx, dy = ny - fromCy;
        return dx === 0 ? (dy < 0 ? DIR_U : DIR_D) : (dx > 0 ? DIR_R : DIR_L);
      }

      /* ---------- статичный фон лабиринта (светлая бумага + шалфейные стены) ---------- */
      var mazeCanvas = (function () {
        var c = document.createElement('canvas');
        c.width = W * 2; c.height = H * 2;
        var g = c.getContext('2d');
        g.scale(2, 2);

        g.fillStyle = P.paper;
        g.fillRect(0, 0, W, H);

        // пол
        g.fillStyle = '#f8f2e2';
        g.fillRect(OX, OY, COLS * CELL, ROWS * CELL);

        // лёгкая клетчатая разметка пола (низкий контраст)
        g.strokeStyle = 'rgba(51,41,31,.05)';
        g.lineWidth = 1;
        for (var gx = 1; gx < COLS; gx++) { g.beginPath(); g.moveTo(OX + gx * CELL, OY); g.lineTo(OX + gx * CELL, OY + ROWS * CELL); g.stroke(); }
        for (var gy = 1; gy < ROWS; gy++) { g.beginPath(); g.moveTo(OX, OY + gy * CELL); g.lineTo(OX + COLS * CELL, OY + gy * CELL); g.stroke(); }

        // стены: тёмный контур + шалфейная середина
        function strokeWalls(width, color) {
          g.strokeStyle = color;
          g.lineWidth = width;
          g.lineCap = 'round';
          g.lineJoin = 'round';
          for (var y = 0; y < ROWS; y++) {
            for (var x = 0; x < COLS; x++) {
              var w = walls[y * COLS + x];
              var x0 = OX + x * CELL, y0 = OY + y * CELL;
              var x1 = x0 + CELL, y1 = y0 + CELL;
              g.beginPath();
              if (w & 1) { g.moveTo(x0, y0); g.lineTo(x1, y0); }
              if (w & 2) { g.moveTo(x1, y0); g.lineTo(x1, y1); }
              if (w & 4) { g.moveTo(x0, y1); g.lineTo(x1, y1); }
              if (w & 8) { g.moveTo(x0, y0); g.lineTo(x0, y1); }
              g.stroke();
            }
          }
        }
        strokeWalls(13, P.ink);
        strokeWalls(6, P.sage);
        return c;
      })();

      /* ---------- ввод: джойстик + клавиатура ---------- */
      var joy = { active: false, id: null, ox: 0, oy: 0, vx: 0, vy: 0 };
      var keyStack = [];

      function dirFromVec(vx, vy) {
        if (Math.abs(vx) < 0.28 && Math.abs(vy) < 0.28) return null;
        if (Math.abs(vx) >= Math.abs(vy)) return vx > 0 ? DIR_R : DIR_L;
        return vy > 0 ? DIR_D : DIR_U;
      }

      function currentWant() {
        if (joy.active) {
          var d = dirFromVec(joy.vx, joy.vy);
          if (d) return d;
        }
        if (keyStack.length) return keyStack[keyStack.length - 1];
        return null;
      }

      var keyMap = {
        ArrowUp: DIR_U, KeyW: DIR_U,
        ArrowDown: DIR_D, KeyS: DIR_D,
        ArrowLeft: DIR_L, KeyA: DIR_L,
        ArrowRight: DIR_R, KeyD: DIR_R
      };

      scope.listen(window, 'keydown', function (e) {
        var d = keyMap[e.code];
        if (!d) return;
        e.preventDefault();
        for (var i = 0; i < keyStack.length; i++) {
          if (keyStack[i] === d) { keyStack.splice(i, 1); break; }
        }
        keyStack.push(d);
        Sound.unlock();
      });

      scope.listen(window, 'keyup', function (e) {
        var d = keyMap[e.code];
        if (!d) return;
        for (var i = 0; i < keyStack.length; i++) {
          if (keyStack[i] === d) { keyStack.splice(i, 1); break; }
        }
      });

      scope.listen(view.canvas, 'pointerdown', function (e) {
        e.preventDefault();
        Sound.unlock();
        if (state !== 'play') return;
        if (joy.active) return;
        var p = view.toWorld(e.clientX, e.clientY);
        joy.active = true;
        joy.id = e.pointerId;
        joy.ox = p.x; joy.oy = p.y; joy.vx = 0; joy.vy = 0;
        try { view.canvas.setPointerCapture(e.pointerId); } catch (err) {}
      }, { passive: false });

      scope.listen(view.canvas, 'pointermove', function (e) {
        if (!joy.active || e.pointerId !== joy.id) return;
        e.preventDefault();
        var p = view.toWorld(e.clientX, e.clientY);
        var dx = p.x - joy.ox, dy = p.y - joy.oy;
        var len = Math.sqrt(dx * dx + dy * dy);
        var max = 44;
        if (len > max) { dx = dx / len * max; dy = dy / len * max; }
        joy.vx = dx / max;
        joy.vy = dy / max;
      }, { passive: false });

      function endJoy(e) {
        if (!joy.active || (e && e.pointerId !== joy.id)) return;
        joy.active = false;
        joy.id = null;
        joy.vx = 0; joy.vy = 0;
      }
      scope.listen(view.canvas, 'pointerup', endJoy);
      scope.listen(view.canvas, 'pointercancel', endJoy);
      scope.listen(view.canvas, 'contextmenu', function (e) { e.preventDefault(); });

      /* ---------- обновление ---------- */
      function update(dt) {
        if (hitstop > 0) { hitstop -= dt; return; }
        time += dt;
        shake = Math.max(0, shake - dt * 32);
        parts.update(dt);
        if (state !== 'play') return;

        // игрок: разгон и торможение вместо мгновенной скорости
        var want = currentWant();
        if (want) { lastDir = want; lastDirTime = time; }
        var targetSpeed = want ? PLAYER_SPEED : 0;
        player.speed += (targetSpeed - player.speed) * Math.min(1, dt * 15);
        if (!want && player.speed < 0.08) player.speed = 0;

        // буфер поворота: нажатие чуть раньше перекрёстка не теряется
        var buffered = (time - lastDirTime) < 0.16 ? lastDir : null;
        var useDir = want || buffered;

        var reachedExit = false;
        if (player.speed > 0.02) {
          stepEntity(player, dt, player.speed, useDir, function (e) {
            Sound.step();
            parts.burst(e.px, e.py + 8, 2, { colors: [P.stone, P.paper3], speed: 40, up: 20, size: 3, life: 0.3, grav: 160 });
            if (e.cx === exitCell.cx && e.cy === exitCell.cy) { reachedExit = true; return true; }
            return false;
          });
        }

        if (reachedExit) {
          state = 'won';
          Sound.win();
          shake = 4;
          parts.burst(player.px, player.py, 16, { colors: [P.sage, P.sun, P.terra, P.ivory], speed: 200, up: 90, size: 5, life: 0.8 });
          scope.timeout(function () { scope.next(); }, 700);
          return;
        }

        // человечек
        if (time > HUMAN_DELAY) {
          var hcx = human.cx + (human.moving ? human.dir.x : 0);
          var hcy = human.cy + (human.moving ? human.dir.y : 0);
          var pcx = player.cx + (player.moving ? player.dir.x : 0);
          var pcy = player.cy + (player.moving ? player.dir.y : 0);
          var dir = bfsDir(hcx, hcy, pcx, pcy);
          stepEntity(human, dt, HUMAN_SPEED, dir, function (e) {
            var ddx = e.px - player.px, ddy = e.py - player.py;
            if (ddx * ddx + ddy * ddy < (CELL * 5) * (CELL * 5)) Sound.step();
            return false;
          });
        }

        // поймал?
        var dx = player.px - human.px, dy = player.py - human.py;
        if (dx * dx + dy * dy < (CELL * 0.56) * (CELL * 0.56)) {
          state = 'lost';
          hitstop = 0.09;
          shake = 12;
          parts.burst(player.px, player.py, 18, { colors: [P.terra, P.ink, P.wood, P.ivory], speed: 230, up: 90, size: 5, life: 0.8 });
          Sound.wrong();
          scope.timeout(function () { scope.fail('Человечек тебя поймал! Всё сначала!'); }, 160);
        }
      }

      /* ---------- рисование ---------- */
      function drawPlayer(x, y) {
        // тень
        ctx.fillStyle = Game.SHADOW;
        ctx.beginPath(); ctx.ellipse(x + 3, y + 5, 10, 9, 0, 0, Math.PI * 2); ctx.fill();
        // деревянная фишка
        ctx.fillStyle = P.wood;
        ctx.strokeStyle = P.ink;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(x, y, 9.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = P.woodLight;
        ctx.beginPath(); ctx.arc(x, y, 4.2, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = P.ink;
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      function drawHuman(x, y) {
        var s = Math.sin(time * 13);
        ctx.save();
        // тень
        ctx.fillStyle = Game.SHADOW;
        ctx.beginPath(); ctx.ellipse(x + 3, y + 14, 10, 4, 0, 0, Math.PI * 2); ctx.fill();

        ctx.lineCap = 'round';
        // ноги
        ctx.strokeStyle = P.ink;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(x, y + 4); ctx.lineTo(x - 4 - s * 2.4, y + 13);
        ctx.moveTo(x, y + 4); ctx.lineTo(x + 4 + s * 2.4, y + 13);
        ctx.stroke();
        // туловище
        ctx.fillStyle = P.terra;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.rect(x - 5, y - 4, 10, 10);
        ctx.fill(); ctx.stroke();
        // руки
        ctx.beginPath();
        ctx.moveTo(x - 5, y - 1); ctx.lineTo(x - 11, y + 3 + s * 3);
        ctx.moveTo(x + 5, y - 1); ctx.lineTo(x + 11, y + 3 - s * 3);
        ctx.stroke();
        // голова
        ctx.fillStyle = P.ivory;
        ctx.beginPath(); ctx.arc(x, y - 10, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // глаза
        ctx.fillStyle = P.ink;
        ctx.beginPath();
        ctx.arc(x - 2.6, y - 11, 1.5, 0, Math.PI * 2);
        ctx.arc(x + 2.6, y - 11, 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      function drawExit() {
        var ex = OX + exitCell.cx * CELL, ey = OY + exitCell.cy * CELL;
        // тень
        ctx.fillStyle = Game.SHADOW;
        ctx.fillRect(ex + 11, ey + 10, CELL - 16, CELL - 12);
        // дверь
        ctx.fillStyle = P.wood;
        ctx.strokeStyle = P.ink;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(ex + 8, ey + CELL - 5);
        ctx.lineTo(ex + 8, ey + 14);
        ctx.quadraticCurveTo(ex + CELL / 2, ey + 2, ex + CELL - 8, ey + 14);
        ctx.lineTo(ex + CELL - 8, ey + CELL - 5);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        // ручка
        ctx.fillStyle = P.sun;
        ctx.beginPath(); ctx.arc(ex + CELL - 14, ey + CELL / 2 + 2, 3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }

      function drawJoystick() {
        if (!joy.active) return;
        ctx.strokeStyle = 'rgba(51,41,31,.35)';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(joy.ox, joy.oy, 46, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = 'rgba(51,41,31,.28)';
        ctx.beginPath();
        ctx.arc(joy.ox + joy.vx * 46, joy.oy + joy.vy * 46, 17, 0, Math.PI * 2);
        ctx.fill();
      }

      // цикл: 5 с светло, затем 4 с темно с маленьким фонариком
      function drawDark() {
        if (state !== 'play') return;
        var t = time % 9;
        var flicker = (t > 4.4 && t < 5 && Math.floor(t * 14) % 2 === 0);
        if (t < 5 && !flicker) return;
        var x = player.px, y = player.py, r = 62 + Math.sin(time * 9) * 3;
        var g = ctx.createRadialGradient(x, y, r * 0.45, x, y, r);
        g.addColorStop(0, 'rgba(12,9,6,0)');
        g.addColorStop(1, 'rgba(12,9,6,.98)');
        ctx.fillStyle = g;
        ctx.fillRect(-20, -20, W + 40, H + 40);
      }

      function render() {
        ctx.save();
        if (shake > 0.3) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
        ctx.drawImage(mazeCanvas, 0, 0, W, H);
        drawExit();
        if (state !== 'won') drawHuman(human.px, human.py);
        drawPlayer(player.px, player.py);
        parts.draw(ctx);
        drawDark();
        drawJoystick();
        ctx.restore();
      }

      scope.expose('maze', {
        get player() { return player; },
        get human() { return human; },
        get walls() { return walls; },
        get state() { return state; },
        get time() { return time; },
        cols: COLS, rows: ROWS, cell: CELL, ox: OX, oy: OY
      });

      scope.raf(function (dt) {
        update(dt);
        render();
      });
    }
  });
})();
