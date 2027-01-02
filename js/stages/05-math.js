/* ============================================================
   УРОВЕНЬ 5 — МАТЕМАТИКА
   На каждый пример даётся 2,5 секунды. Числа от 1 до 9,
   встречаются +, −, ×, ÷ и корень. Ошибка или просрочка — всё сначала.
   ============================================================ */
(function () {
  'use strict';

  var LIMIT = window.GAME_CONFIG.mathTime;
  var TOTAL = window.GAME_CONFIG.mathQuestions;

  function fmt(sec) {
    return sec.toFixed(1).replace('.', ',') + ' с';
  }

  function genQuestion() {
    var r = Math.random();
    if (r < 0.2) {
      var n = Game.randInt(1, 9);
      return { text: '√' + (n * n) + ' = ?', answer: String(n) };
    }
    var kind = Math.floor((r - 0.2) / 0.2); // 0 +, 1 −, 2 ×, 3 ÷
    var a = Game.randInt(1, 9);
    var b = Game.randInt(1, 9);
    if (kind === 0) return { text: a + ' + ' + b + ' = ?', answer: String(a + b) };
    if (kind === 1) {
      if (a < b) { var t = a; a = b; b = t; }
      return { text: a + ' − ' + b + ' = ?', answer: String(a - b) };
    }
    if (kind === 2) return { text: a + ' × ' + b + ' = ?', answer: String(a * b) };
    return { text: (a * b) + ' ÷ ' + b + ' = ?', answer: String(a) };
  }

  var ICON_DEL = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5h11a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H9l-6-7 6-7z"/><path d="M12 9l6 6M18 9l-6 6"/></svg>';
  var ICON_OK = '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5l5 5L20 6.5"/></svg>';

  Game.register({
    id: 'math',
    title: 'Математика',
    mount: function (root, scope) {
      var P = Game.PAL;
      var keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'ok'];
      var padHtml = '';
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        if (k === 'del') padHtml += '<button class="key key-del" data-k="del" aria-label="Стереть">' + ICON_DEL + '</button>';
        else if (k === 'ok') padHtml += '<button class="key key-ok" data-k="ok" aria-label="Ответить">' + ICON_OK + '</button>';
        else padHtml += '<button class="key" data-k="' + k + '">' + k + '</button>';
      }

      root.innerHTML =
        '<div class="math-wrap">' +
          '<div class="math-head">' +
            '<span class="math-count" id="math-count"></span>' +
            '<span class="math-time" id="math-time"></span>' +
          '</div>' +
          '<div class="math-bar"><i id="math-bar"></i></div>' +
          '<div class="math-question" id="math-q"></div>' +
          '<div class="math-answer" id="math-answer"><span id="math-val">?</span></div>' +
          '<div class="math-pad" id="math-pad">' + padHtml + '</div>' +
          '<div class="math-msg" id="math-msg">Введи ответ и нажми галочку</div>' +
        '</div>';

      var wrap = root.querySelector('.math-wrap');
      var els = {
        count: root.querySelector('#math-count'),
        time: root.querySelector('#math-time'),
        bar: root.querySelector('#math-bar'),
        q: root.querySelector('#math-q'),
        answer: root.querySelector('#math-answer'),
        val: root.querySelector('#math-val'),
        pad: root.querySelector('#math-pad'),
        msg: root.querySelector('#math-msg')
      };

      var qIndex = 0;
      var current = null;
      var input = '';
      var elapsed = 0;
      var running = false;
      var locked = false;
      var freeze = 0; // короткая заморозка таймера после верного ответа

      function renderInput() {
        els.val.textContent = input === '' ? '?' : input;
      }

      function nextQuestion() {
        if (qIndex >= TOTAL) { scope.next(); return; }
        current = genQuestion();
        input = '';
        elapsed = 0;
        freeze = 0;
        locked = false;
        running = true;

        els.count.textContent = 'Пример ' + (qIndex + 1) + ' из ' + TOTAL;
        els.q.textContent = current.text;
        els.answer.className = 'math-answer';
        els.msg.textContent = 'Введи ответ и нажми галочку';
        els.msg.className = 'math-msg';
        els.time.textContent = fmt(LIMIT);
        els.time.classList.remove('low');
        els.bar.style.width = '100%';
        els.bar.classList.remove('low');
        renderInput();
      }

      function submit() {
        if (!current || locked) return;
        if (input === '') {
          els.answer.classList.remove('nudge');
          void els.answer.offsetWidth;
          els.answer.classList.add('nudge');
          return;
        }
        locked = true;
        running = false;

        if (input === current.answer) {
          Sound.correct();
          els.answer.classList.add('good');
          els.msg.textContent = 'Верно!';
          els.msg.className = 'math-msg good';
          Game.domBurst(wrap, els.answer.offsetLeft + els.answer.offsetWidth / 2, els.answer.offsetTop + els.answer.offsetHeight / 2,
            [P.sage, P.sun, P.terra, P.ivory], 12);
          qIndex++;
          scope.timeout(function () { nextQuestion(); }, 420);
        } else {
          Sound.wrong();
          els.answer.classList.add('bad');
          els.msg.textContent = 'Правильный ответ: ' + current.answer;
          els.msg.className = 'math-msg bad';
          scope.timeout(function () { scope.fail('Неправильно! Всё сначала!'); }, 800);
        }
      }

      function timeUp() {
        if (locked) return;
        locked = true;
        running = false;
        Sound.wrong();
        els.answer.classList.add('bad');
        els.val.textContent = current.answer;
        els.msg.textContent = 'Время вышло! Правильный ответ: ' + current.answer;
        els.msg.className = 'math-msg bad';
        scope.timeout(function () { scope.fail('Время вышло! Всё сначала!'); }, 850);
      }

      function press(k) {
        if (!current || locked) return;
        Sound.unlock();
        if (k === 'del') {
          input = input.slice(0, -1);
          renderInput();
          Sound.key();
          return;
        }
        if (k === 'ok') { Sound.key(); submit(); return; }
        if (input.length >= 2) return;
        if (input === '0') input = '';
        input += k;
        renderInput();
        Sound.key();
      }

      scope.listen(els.pad, 'pointerdown', function (e) {
        var btn = e.target.closest ? e.target.closest('.key') : null;
        if (!btn) return;
        e.preventDefault();
        press(btn.getAttribute('data-k'));
      });

      scope.listen(window, 'keydown', function (e) {
        if (e.code === 'Backspace') { e.preventDefault(); press('del'); return; }
        if (e.code === 'Enter' || e.code === 'NumpadEnter') { e.preventDefault(); press('ok'); return; }
        if (e.key >= '0' && e.key <= '9') { press(e.key); }
      });

      scope.raf(function (dt) {
        if (!running || locked || !current) return;
        elapsed += dt;
        var left = Math.max(0, LIMIT - elapsed);
        var frac = left / LIMIT;
        els.bar.style.width = (frac * 100) + '%';
        els.time.textContent = fmt(left);
        if (frac < 0.34) {
          els.bar.classList.add('low');
          els.time.classList.add('low');
        }
        if (left <= 0) timeUp();
      });

      nextQuestion();
    }
  });
})();
