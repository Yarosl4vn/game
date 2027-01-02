/* ============================================================
   УРОВЕНЬ 8 — ВИКТОРИНА
   10 вопросов, по три варианта ответа. Неправильный ответ — всё сначала.
   Особый 9-й вопрос: пока не дёрнешь верёвку и не досмотришь
   мультик про цветы до конца — ответить нельзя.
   ============================================================ */
(function () {
  'use strict';

  var QUESTIONS = [
    { q: 'Корень из 9:', opts: ['67', '9', '3'], correct: [2] },
    { q: '67-67+67', opts: ['67', '67⁶⁷', '-67'], correct: [0] },
    { q: 'Ты вонючая срака!', opts: ['Да', 'Вариант 1', 'соглашусь с вторым вариантом'], correct: [0, 1, 2] },
    { q: 'Какой сейчас год?', opts: ['2067', '6727', 'Бурмалдец'], correct: [2] },
    { q: 'В чем смысл жизни?', opts: ['', '', ''], correct: [0, 1, 2] },
    { q: 'Чей Крым?', opts: ['Украина', 'Украина', 'Независимое государство'], correct: [2] },
    { q: 'Какого цвет это изображение? (изображения нету)', opts: ['Тут нету никакого изображения!', '67', 'Фиолетовый'], correct: [0] },
    { q: 'Зачем ты шлешь волосатых зайцев в 13:07 ночи послезавтра???', opts: ['Какие зайца??', 'Чтобы мыло было вкуснее по вторникам', 'По приколу'], correct: [1] },
    { q: 'Потяни за верёвку и посмотри на вверх побегам цветов', opts: ['не.. не буду.. это же опасно!', 'Зачем мне это делать', 'Выключи свет за горами'], correct: [0] },
    { q: 'Сосчитай кол-во волос на синий груше вчера в понедельник', opts: ['Груша лысая', '3078', 'Груша вообще-то желтая'], correct: [0] }
  ];

  var ROPE_QUESTION = 8;    // индекс вопроса с верёвкой (9-й по счёту)
  var CARTOON_SRC = 'assets/q9-flowers.mp4';

  Game.register({
    id: 'quiz',
    title: 'Викторина',
    mount: function (root, scope) {
      root.innerHTML =
        '<div class="quiz-wrap" id="quiz-wrap">' +
          '<div class="quiz-head"><span id="quiz-count"></span></div>' +
          '<div class="quiz-card"><div class="quiz-q" id="quiz-q"></div></div>' +
          '<div class="quiz-note" id="quiz-note" hidden></div>' +
          '<div class="quiz-opts" id="quiz-opts"></div>' +
        '</div>' +
        '<div class="cartoon" id="cartoon" hidden>' +
          '<div class="cartoon-box">' +
            '<div class="cartoon-title">Мультик про цветы</div>' +
            '<div class="cartoon-screen">' +
              '<video id="cartoon-video" src="' + CARTOON_SRC + '" playsinline muted preload="auto" disablepictureinpicture></video>' +
            '</div>' +
            '<div class="cartoon-bar"><i id="cartoon-fill"></i></div>' +
            '<div class="cartoon-cap" id="cartoon-cap"></div>' +
          '</div>' +
        '</div>';

      var wrap = root.querySelector('#quiz-wrap');
      var countEl = root.querySelector('#quiz-count');
      var qEl = root.querySelector('#quiz-q');
      var noteEl = root.querySelector('#quiz-note');
      var optsEl = root.querySelector('#quiz-opts');
      var cartoon = root.querySelector('#cartoon');
      var cVideo = root.querySelector('#cartoon-video');
      var cFill = root.querySelector('#cartoon-fill');
      var cCap = root.querySelector('#cartoon-cap');

      var idx = 0;
      var locked = false;
      var answersOpen = false;     // 9-й вопрос: ответы открыты после мультика
      var cartoonPlaying = false;

      /* ---------- мультик ---------- */
      function openCartoon() {
        if (cartoonPlaying) return;
        cartoonPlaying = true;
        cartoon.hidden = false;
        cFill.style.width = '0%';
        cCap.textContent = 'Смотри мультик до конца…';
        try { cVideo.currentTime = 0; } catch (e) {}
        var p = cVideo.play();
        if (p && p.catch) {
          p.catch(function () {
            cCap.textContent = 'Нажми на экран, чтобы запустить мультик';
          });
        }
      }

      function finishCartoon() {
        if (!cartoonPlaying) return;
        cartoonPlaying = false;
        try { cVideo.pause(); } catch (e) {}
        cartoon.hidden = true;
        Sound.correct();
        unlockAnswers();
      }

      function unlockAnswers() {
        if (answersOpen) return;
        answersOpen = true;
        optsEl.classList.remove('waiting');
        optsEl.classList.add('unlocked');
        var opts = optsEl.querySelectorAll('.quiz-opt');
        for (var i = 0; i < opts.length; i++) {
          opts[i].classList.remove('wait');
          opts[i].removeAttribute('data-wait');
        }
        noteEl.textContent = 'Мультик посмотрен — теперь отвечай!';
        noteEl.className = 'quiz-note ok';
      }

      scope.listen(cVideo, 'ended', finishCartoon);
      scope.listen(cVideo, 'error', finishCartoon); // видео не загрузилось — не блокируем игру
      scope.listen(cVideo, 'timeupdate', function () {
        if (!cartoonPlaying) return;
        if (cVideo.duration && cVideo.currentTime >= cVideo.duration - 0.08) finishCartoon();
      });
      scope.listen(cVideo, 'contextmenu', function (e) { e.preventDefault(); });
      scope.listen(cartoon, 'pointerdown', function () {
        if (!cartoonPlaying) return;
        if (cVideo.paused) {
          var p = cVideo.play();
          if (p && p.catch) p.catch(function () {});
        }
      });

      // если игру поставили на паузу — мультик тоже встаёт на паузу
      function onGamePause() {
        if (!cartoonPlaying) return;
        if (Game.isPaused()) {
          try { cVideo.pause(); } catch (e) {}
        } else {
          var p = cVideo.play();
          if (p && p.catch) p.catch(function () {});
        }
      }
      document.addEventListener('game:pause', onGamePause);
      scope.onCleanup(function () {
        document.removeEventListener('game:pause', onGamePause);
        try { cVideo.pause(); } catch (e) {}
      });

      // полоса прогресса мультика
      scope.raf(function () {
        if (!cartoonPlaying || !cVideo.duration || isNaN(cVideo.duration)) return;
        var pct = Math.min(100, cVideo.currentTime / cVideo.duration * 100);
        cFill.style.width = pct.toFixed(1) + '%';
        var left = Math.max(0, Math.ceil(cVideo.duration - cVideo.currentTime));
        cCap.textContent = 'Смотри мультик до конца… ещё ' + left + ' с';
      });

      /* ---------- цветы и верёвка (9-й вопрос) ---------- */
      function addDeco() {
        var d = document.createElement('div');
        d.className = 'quiz-deco';
        var flowers = '';
        for (var i = 0; i < 5; i++) {
          // у каждого цветка своё число лепестков: 8, 6, 7, 6, 6
          var n = i === 0 ? 8 : (i === 2 ? 7 : 6);
          var petals = '';
          for (var k = 0; k < n; k++) {
            petals += '<ellipse cx="28" cy="13.6" rx="6" ry="10.4" transform="rotate(' + (k * 360 / n).toFixed(2) + ' 28 25)"/>';
          }
          flowers +=
            '<svg viewBox="0 0 56 72" class="flower f' + i + '" aria-hidden="true">' +
              '<path class="stem" d="M28 72 C27 60 29.5 48 28 34"/>' +
              '<path class="leaf" d="M28.5 56 C19 55.5 12.5 49 11 41 C20.5 41.5 26.5 47 28.5 56 Z"/>' +
              '<path class="leaf" d="M28 64 C36.5 63.5 43 57.5 45 49.5 C36 50 30 55.5 28 64 Z"/>' +
              '<g class="petals">' + petals + '</g>' +
              '<circle class="core" cx="28" cy="25" r="6.4"/>' +
              '<circle class="dot" cx="25.6" cy="24.2" r="1.05"/>' +
              '<circle class="dot" cx="29.2" cy="26.8" r="1.05"/>' +
              '<circle class="dot" cx="30.2" cy="22.8" r="1.05"/>' +
            '</svg>';
        }
        d.innerHTML =
          '<div class="quiz-flowers" aria-hidden="true">' + flowers + '</div>' +
          '<div class="quiz-rope' + (answersOpen ? ' pulled' : '') + '" id="quiz-rope" aria-hidden="true"><i class="rope-line"></i><i class="rope-knot"></i></div>';
        wrap.appendChild(d);

        var rope = d.querySelector('#quiz-rope');
        scope.listen(rope, 'pointerdown', function (e) {
          e.preventDefault();
          Sound.unlock();
          rope.classList.remove('pull');
          void rope.offsetWidth;
          rope.classList.add('pull');
          Sound.swoosh();
          if (answersOpen || cartoonPlaying) return;
          rope.classList.add('pulled');
          noteEl.textContent = 'Мультик пошёл… смотри до конца!';
          openCartoon();
        });
      }

      /* ---------- отрисовка вопроса ---------- */
      function render() {
        locked = false;
        if (idx !== ROPE_QUESTION) answersOpen = false;
        var item = QUESTIONS[idx];
        var oldDeco = wrap.querySelector('.quiz-deco');
        if (oldDeco) oldDeco.parentNode.removeChild(oldDeco);

        var waiting = idx === ROPE_QUESTION && !answersOpen;

        countEl.textContent = 'Вопрос ' + (idx + 1) + ' из ' + QUESTIONS.length;
        qEl.textContent = item.q;
        qEl.className = 'quiz-q' + (item.q.length > 48 ? ' long' : '');
        wrap.classList.toggle('has-deco', idx === ROPE_QUESTION);

        noteEl.hidden = true;
        noteEl.textContent = '';
        noteEl.className = 'quiz-note';

        optsEl.innerHTML = '';
        optsEl.className = 'quiz-opts';
        for (var i = 0; i < item.opts.length; i++) {
          var b = document.createElement('button');
          b.type = 'button';
          b.className = 'quiz-opt' + (item.opts[i] === '' ? ' blank' : '') + (waiting ? ' wait' : '');
          b.setAttribute('data-i', String(i));
          if (waiting) b.setAttribute('data-wait', '1');
          b.textContent = item.opts[i];
          optsEl.appendChild(b);
        }
        optsEl.classList.remove('enter');
        void optsEl.offsetWidth;
        optsEl.classList.add('enter');

        if (idx === ROPE_QUESTION) {
          addDeco();
          noteEl.hidden = false;
          if (waiting) {
            noteEl.textContent = 'Сначала дёрни верёвку и посмотри мультик до конца';
            optsEl.classList.add('waiting');
          } else {
            noteEl.textContent = 'Мультик посмотрен — теперь отвечай!';
            noteEl.className = 'quiz-note ok';
            optsEl.classList.add('unlocked');
          }
        }
      }

      function onPick(i, btn) {
        if (locked) return;
        if (btn && btn.classList.contains('wait')) {
          noteEl.classList.remove('nudge');
          void noteEl.offsetWidth;
          noteEl.classList.add('nudge');
          Sound.click();
          return;
        }
        locked = true;
        Sound.unlock();
        var item = QUESTIONS[idx];
        if (item.correct.indexOf(i) !== -1) {
          btn.classList.add('good');
          Sound.correct();
          var wr = wrap.getBoundingClientRect(), br = btn.getBoundingClientRect();
          Game.domBurst(wrap, br.left - wr.left + br.width / 2, br.top - wr.top + br.height / 2,
            [Game.PAL.sage, Game.PAL.sun, Game.PAL.terra, Game.PAL.ivory], 10);
          scope.timeout(function () {
            idx++;
            if (idx >= QUESTIONS.length) scope.next();
            else render();
          }, 400);
        } else {
          btn.classList.add('bad');
          Sound.wrong();
          scope.timeout(function () {
            scope.fail('Неправильный ответ! Всё сначала!');
          }, 750);
        }
      }

      scope.listen(optsEl, 'click', function (e) {
        var btn = e.target.closest ? e.target.closest('.quiz-opt') : null;
        if (!btn) return;
        Sound.click();
        onPick(parseInt(btn.getAttribute('data-i'), 10), btn);
      });

      render();
    }
  });
})();
