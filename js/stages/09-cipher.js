/* ============================================================
   УРОВЕНЬ 9 — ПОДАРОК И «ЗАБРАТЬ ПОДАРОК»
   Записка носится по экрану всё быстрее, крутится и через 5 секунд
   взрывается. Кнопка «Забрать подарок» стоит ровно по центру.
   Нажал кнопку — открывается сайт, а игра перекидывает в начало.
   ============================================================ */
(function () {
  'use strict';

  var TEXT = 'Собрание гигантских настенных клопов, убийц, людоеды, каннибалы';
  var BOOM_AFTER = 5; // через сколько секунд записка взрывается

  Game.register({
    id: 'cipher',
    title: 'Подарок',
    mount: function (root, scope) {
      root.innerHTML =
        '<div class="cipher-wrap" id="cipher-wrap">' +
          '<div class="cipher-text" id="cipher-text">' + TEXT + '</div>' +
          '<div class="cipher-center">' +
            '<div class="cipher-label">Ты дошёл до конца — забирай подарок!</div>' +
            '<button class="gift-btn" id="gift-btn" type="button">Забрать подарок</button>' +
            '<div class="cipher-note" id="cipher-note">Нажми — и подарок твой</div>' +
          '</div>' +
        '</div>';

      var wrap = root.querySelector('#cipher-wrap');
      var el = root.querySelector('#cipher-text');
      var btn = root.querySelector('#gift-btn');
      var note = root.querySelector('#cipher-note');
      var P = Game.PAL;

      var x = 0, y = 0, vx = 1, vy = 1;
      var speed = 240;
      var rot = 0, rotDir = 1;
      var boundsW = 0, boundsH = 0, elW = 0, elH = 0;
      var turnTimer = 0.6;
      var started = false;
      var boomIn = BOOM_AFTER;
      var blown = false;

      function apply() {
        el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) rotate(' + rot.toFixed(1) + 'deg)';
      }

      function measure() {
        var r = wrap.getBoundingClientRect();
        boundsW = r.width;
        boundsH = r.height;
        elW = el.offsetWidth;
        elH = el.offsetHeight;
        // запас по краям, чтобы крутящаяся записка не улетала за экран
        var padX = Math.min(26, elW * 0.12);
        var padY = Math.min(26, elH * 0.2);
        var maxX = Math.max(0, boundsW - elW - padX * 2);
        var maxY = Math.max(0, boundsH - elH - padY * 2);
        x = Math.min(Math.max(padX, x), padX + maxX);
        y = Math.min(Math.max(padY, y), padY + maxY);
        if (!started && boundsW > 0) {
          started = true;
          x = Game.rand(padX, padX + maxX);
          y = Game.rand(padY, padY + maxY);
          var a = Math.random() * Math.PI * 2;
          vx = Math.cos(a);
          vy = Math.sin(a);
          apply();
        }
      }

      measure();
      if (window.ResizeObserver) {
        var ro = new ResizeObserver(function () { measure(); });
        ro.observe(wrap);
        scope.onCleanup(function () { ro.disconnect(); });
      }
      scope.listen(window, 'resize', measure);

      /* взрыв записки */
      function explode() {
        if (blown) return;
        blown = true;
        var cx = x + elW / 2, cy = y + elH / 2;

        Sound.unlock();
        Sound.boom();

        var app = document.getElementById('app');
        app.classList.remove('shake');
        void app.offsetWidth;
        app.classList.add('shake');
        scope.timeout(function () { app.classList.remove('shake'); }, 650);

        // щепки и клочки бумаги в цвет материалов
        Game.domBurst(wrap, cx, cy, [P.ink, P.terra, P.sun, P.wood, P.ivory, P.sage], 30);
        Game.domBurst(wrap, cx - 36, cy - 22, [P.terra, P.ink, P.wood, P.ivory], 16);

        // штамп «БАБАХ!»
        var stamp = document.createElement('div');
        stamp.className = 'cipher-boom';
        stamp.textContent = 'БАБАХ!';
        stamp.style.left = cx.toFixed(0) + 'px';
        stamp.style.top = cy.toFixed(0) + 'px';
        wrap.appendChild(stamp);
        scope.timeout(function () { if (stamp.parentNode) stamp.parentNode.removeChild(stamp); }, 1000);

        el.style.display = 'none';
        note.textContent = 'БАБАХ! … но подарок ещё ждёт!';
        note.classList.add('after-boom');
      }

      scope.raf(function (dt) {
        if (!boundsW || blown) return;

        boomIn -= dt;
        if (boomIn <= 0) { explode(); return; }

        // разгон и вращение
        speed = Math.min(560, speed + dt * 70);
        rot += rotDir * dt * 430;
        if (Math.random() < dt * 0.8) rotDir = -rotDir;

        turnTimer -= dt;
        if (turnTimer <= 0) {
          turnTimer = 0.5 + Math.random() * 0.9;
          var ang = Math.atan2(vy, vx) + (Math.random() - 0.5) * 1.6;
          vx = Math.cos(ang);
          vy = Math.sin(ang);
          // не даём записке бесконечно тереться об верх/низ
          if (Math.abs(vy) < 0.24) { vy = vy >= 0 ? 0.24 : -0.24; vx = (vx >= 0 ? 1 : -1) * Math.sqrt(1 - vy * vy); }
        }

        x += vx * speed * dt;
        y += vy * speed * dt;

        var padX = Math.min(26, elW * 0.12);
        var padY = Math.min(26, elH * 0.2);
        var maxX = Math.max(padX, boundsW - elW - padX);
        var maxY = Math.max(padY, boundsH - elH - padY);
        if (x < padX) { x = padX; vx = Math.abs(vx); }
        if (x > maxX) { x = maxX; vx = -Math.abs(vx); }
        if (y < padY) { y = padY; vy = Math.abs(vy); }
        if (y > maxY) { y = maxY; vy = -Math.abs(vy); }

        apply();
      });

      var used = false;
      scope.listen(btn, 'click', function () {
        if (used) return;
        used = true;
        Sound.unlock();
        Sound.click();

        var win = null;
        try { win = window.open(window.GAME_CONFIG.giftUrl, '_blank'); } catch (e) { win = null; }

        // перекидываем игру в самое начало
        Game.goTo(0);

        // если всплывающее окно заблокировано — открываем ссылку в этой же вкладке
        if (!win) {
          setTimeout(function () { window.location.href = window.GAME_CONFIG.giftUrl; }, 150);
        }
      });

      scope.expose('cipher', {
        get boomIn() { return boomIn; },
        get blown() { return blown; },
        get rot() { return rot; },
        get speed() { return speed; }
      });
    }
  });
})();
