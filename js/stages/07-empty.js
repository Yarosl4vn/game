/* ============================================================
   УРОВЕНЬ 7 — ПУСТАЯ СТРАНИЦА
   «Нет» взрывается, остаётся «да». Нажал «да» — 10 секунд смеха
   и переход дальше.
   ============================================================ */
(function () {
  'use strict';

  var LAUGH = window.GAME_CONFIG.laughSeconds;
  var P = Game.PAL;

  Game.register({
    id: 'empty',
    title: 'Пустая страница',
    mount: function (root, scope) {
      root.innerHTML =
        '<div class="empty-wrap" id="empty-wrap">' +
          '<div class="empty-paper">' +
            '<h1 class="empty-title">Я тупая срака вонючая</h1>' +
            '<div class="empty-checks" id="empty-checks">' +
              '<button class="chk locked" id="chk-yes" type="button"><i class="chk-box"></i><span>да</span></button>' +
              '<button class="chk locked" id="chk-no" type="button"><i class="chk-box"></i><span>нет</span></button>' +
            '</div>' +
            '<div class="empty-note" id="empty-note">Сначала подтверди, что ты не робот</div>' +
            '<div class="empty-captcha" id="empty-captcha"></div>' +
            '<div class="empty-status" id="empty-status"></div>' +
            '<div class="empty-laughbar" id="empty-laughbar"><i id="empty-laughfill"></i></div>' +
          '</div>' +
        '</div>';

      var wrap = root.querySelector('#empty-wrap');
      var checks = root.querySelector('#empty-checks');
      var yes = root.querySelector('#chk-yes');
      var no = root.querySelector('#chk-no');
      var note = root.querySelector('#empty-note');
      var capSlot = root.querySelector('#empty-captcha');
      var status = root.querySelector('#empty-status');
      var bar = root.querySelector('#empty-laughbar');
      var fill = root.querySelector('#empty-laughfill');

      var laughing = false;
      var exploded = false;

      /* ---------- капча: без неё галочки не нажимаются ---------- */
      var CAPTCHA_WORD = 'ответить';
      var capPassed = false;
      var capTargets = {};
      var capSelected = {};

      function unlockChecks() {
        capPassed = true;
        capSlot.innerHTML = '';
        wrap.classList.remove('has-captcha');
        yes.classList.remove('locked');
        no.classList.remove('locked');
        checks.classList.add('unlocked');
        note.textContent = 'Проверка пройдена — теперь отвечай!';
        note.className = 'empty-note ok';
      }

      function buildCaptcha(errText) {
        capSlot.innerHTML = '';
        capSelected = {};
        var items = [CAPTCHA_WORD, CAPTCHA_WORD, CAPTCHA_WORD];
        var decoys = Game.shuffle(['ответ', 'ответь', 'ответил', 'ответный', 'отвечать', 'спросить', 'робот', 'я не робот', 'не робот', 'подтвердить', 'отправить', 'отметить']).slice(0, 7);
        items = Game.shuffle(items.concat(decoys));
        capTargets = {};
        for (var i = 0; i < items.length; i++) if (items[i] === CAPTCHA_WORD) capTargets[i] = true;

        var grid = '';
        for (var j = 0; j < items.length; j++) {
          grid += '<button type="button" class="cap-tile" data-i="' + j + '" aria-pressed="false"><i class="cap-box"></i><span>' + items[j] + '</span></button>';
        }
        var el = document.createElement('div');
        el.className = 'captcha';
        el.innerHTML =
          '<div class="captcha-head">' +
            '<span class="captcha-badge" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22"><rect x="4" y="8" width="16" height="12" fill="#f3ecdc" stroke="#33291f" stroke-width="2"/><path d="M12 8V4.5" fill="none" stroke="#33291f" stroke-width="2"/><circle cx="12" cy="3.4" r="1.7" fill="#33291f"/><circle cx="9" cy="13.5" r="1.7" fill="#33291f"/><circle cx="15" cy="13.5" r="1.7" fill="#33291f"/><path d="M9 17.2h6" fill="none" stroke="#33291f" stroke-width="2" stroke-linecap="round"/></svg></span>' +
            '<div><div class="captcha-title">Подтверди, что ты не робот</div>' +
            '<div class="captcha-task">Выбери все клетки со словом «<b>' + CAPTCHA_WORD + '</b>» и нажми «Подтвердить»</div></div>' +
          '</div>' +
          '<div class="captcha-grid" id="cap-grid">' + grid + '</div>' +
          '<div class="captcha-foot"><button type="button" class="btn btn-primary captcha-btn" id="cap-check">Подтвердить</button></div>' +
          '<div class="captcha-msg' + (errText ? ' err' : '') + '" id="cap-msg">' + (errText || 'Выбрано: 0') + '</div>';
        capSlot.appendChild(el);

        scope.listen(el.querySelector('#cap-grid'), 'click', function (e) {
          var tile = e.target.closest ? e.target.closest('.cap-tile') : null;
          if (!tile || el.classList.contains('done')) return;
          Sound.unlock();
          Sound.click();
          var n = parseInt(tile.getAttribute('data-i'), 10);
          if (capSelected[n]) {
            delete capSelected[n];
            tile.classList.remove('sel');
            tile.setAttribute('aria-pressed', 'false');
          } else {
            capSelected[n] = true;
            tile.classList.add('sel');
            tile.setAttribute('aria-pressed', 'true');
          }
          var cnt = 0;
          for (var k in capSelected) if (capSelected[k]) cnt++;
          var msgEl = el.querySelector('#cap-msg');
          msgEl.className = 'captcha-msg';
          msgEl.textContent = 'Выбрано: ' + cnt;
        });

        scope.listen(el.querySelector('#cap-check'), 'click', function () {
          if (el.classList.contains('done')) return;
          Sound.unlock();
          Sound.click();
          var ok = true;
          var tiles = el.querySelectorAll('.cap-tile');
          for (var k = 0; k < tiles.length; k++) {
            if (!!capSelected[k] !== !!capTargets[k]) ok = false;
          }
          var msgEl = el.querySelector('#cap-msg');
          if (ok) {
            el.classList.add('done');
            Sound.correct();
            msgEl.className = 'captcha-msg ok';
            msgEl.textContent = 'Проверка пройдена!';
            scope.timeout(function () { unlockChecks(); }, 480);
          } else {
            Sound.wrong();
            el.classList.remove('bad');
            void el.offsetWidth;
            el.classList.add('bad');
            msgEl.className = 'captcha-msg err';
            msgEl.textContent = 'Капча не пройдена — клетки новые, попробуй ещё раз';
            scope.timeout(function () { buildCaptcha('Капча не пройдена — клетки новые, попробуй ещё раз'); }, 750);
          }
        });
      }

      function requireCaptcha() {
        note.hidden = false;
        note.classList.remove('nudge');
        void note.offsetWidth;
        note.classList.add('nudge');
        Sound.click();
      }

      wrap.classList.add('has-captcha');
      buildCaptcha();

      function explode(el) {
        if (exploded) return;
        exploded = true;
        note.hidden = true;
        Sound.unlock();
        Sound.boom();

        var stageRect = root.getBoundingClientRect();
        var r = el.getBoundingClientRect();
        var cx = r.left - stageRect.left + r.width / 2;
        var cy = r.top - stageRect.top + r.height / 2;

        var layer = document.createElement('div');
        layer.className = 'boom-layer';
        root.appendChild(layer);

        var colors = [P.ink, P.terra, P.sun, P.wood, P.ivory, P.sage];
        for (var i = 0; i < 30; i++) {
          var p = document.createElement('i');
          var ang = Math.random() * Math.PI * 2;
          var dist = 50 + Math.random() * 200;
          p.className = 'boom-p';
          p.style.left = cx + 'px';
          p.style.top = cy + 'px';
          p.style.background = colors[i % colors.length];
          p.style.setProperty('--dx', (Math.cos(ang) * dist).toFixed(1) + 'px');
          p.style.setProperty('--dy', (Math.sin(ang) * dist - 40).toFixed(1) + 'px');
          p.style.setProperty('--rot', (Math.random() * 720 - 360).toFixed(0) + 'deg');
          p.style.width = (5 + Math.random() * 10).toFixed(0) + 'px';
          p.style.height = (5 + Math.random() * 10).toFixed(0) + 'px';
          p.style.animationDelay = (Math.random() * 0.05).toFixed(2) + 's';
          layer.appendChild(p);
        }

        el.classList.add('blown');
        wrap.classList.add('shake');
        status.textContent = 'Ой. «Нет» взорвалось. Осталось только «да».';

        scope.timeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 380);
        scope.timeout(function () { wrap.classList.remove('shake'); }, 520);
        scope.timeout(function () { if (layer.parentNode) layer.parentNode.removeChild(layer); }, 1100);
      }

      function startLaugh() {
        if (laughing) return;
        laughing = true;
        note.hidden = true;
        Sound.unlock();
        yes.classList.add('checked');
        yes.disabled = true;
        if (no && no.parentNode) no.disabled = true;

        wrap.classList.add('laughing');
        status.textContent = 'ХА-ХА-ХА-ХА-ХА…';
        bar.classList.add('show');
        var passed = 0;
        fill.style.transition = 'none';
        scope.raf(function (dt) { passed += dt; fill.style.width = Math.min(100, passed / LAUGH * 100) + '%'; });

        Sound.laugh(LAUGH);

        var left = LAUGH;
        scope.interval(function () {
          left--;
          if (left > 0) status.textContent = 'ХА-ХА-ХА… осталось ' + left + ' с';
        }, 1000);

        // всплывающие «ХА»
        scope.interval(function () {
          var ha = document.createElement('span');
          ha.className = 'ha';
          ha.textContent = Math.random() < 0.5 ? 'ХА' : 'ХА-ХА';
          ha.style.left = (6 + Math.random() * 74) + '%';
          ha.style.top = (10 + Math.random() * 72) + '%';
          wrap.appendChild(ha);
          setTimeout(function () { if (ha.parentNode) ha.parentNode.removeChild(ha); }, 1300);
        }, 240);

        scope.timeout(function () {
          Sound.stopLaugh();
          wrap.classList.remove('laughing');
          status.textContent = 'Насмеялись. Идём дальше…';
          scope.win();
        }, LAUGH * 1000);
      }

      scope.listen(no, 'click', function () {
        if (!capPassed) { requireCaptcha(); return; }
        Sound.click();
        explode(no);
      });

      scope.listen(yes, 'click', function () {
        if (!capPassed) { requireCaptcha(); return; }
        startLaugh();
      });
    }
  });
})();
