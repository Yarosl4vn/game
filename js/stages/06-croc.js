/* ============================================================
   УРОВЕНЬ 6 — КРОКОДИЛ
   Болотный крокодил с восемью зубами. Нажми нужное количество
   безопасных зубов, но среди них прячутся ложные.
   Нажал ложный — пасть захлопнулась, и всё сначала.
   ============================================================ */
(function () {
  'use strict';

  var LEVELS = [
    { need: 1, bad: 1 }, // уровень 1: нажать 1 зуб, 1 ложный
    { need: 2, bad: 1 }, // уровень 2: нажать 2 зуба, 1 ложный
    { need: 2, bad: 2 }, // уровень 3: нажать 2 зуба, 2 ложных
    { need: 5, bad: 1 }  // уровень 4: нажать 5 зубов, 1 ложный
  ];

  function plural(n, one, few, many) {
    var n10 = n % 10, n100 = n % 100;
    if (n10 === 1 && n100 !== 11) return one;
    if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return few;
    return many;
  }

  function toothTop(i, x) {
    return '<g class="tooth tooth-top" data-i="' + i + '" transform="translate(' + x + ',180)">' +
      '<g class="tooth-body">' +
        '<path d="M-16 0 L16 0 L4 44 Q0 50 -4 44 Z"/>' +
        '<rect class="hit" x="-24" y="-6" width="48" height="62"/>' +
      '</g></g>';
  }
  function toothBottom(i, x) {
    return '<g class="tooth tooth-bottom" data-i="' + i + '" transform="translate(' + x + ',304)">' +
      '<g class="tooth-body">' +
        '<path d="M-16 0 L16 0 L4 -44 Q0 -50 -4 -44 Z"/>' +
        '<rect class="hit" x="-24" y="-56" width="48" height="62"/>' +
      '</g></g>';
  }

  Game.register({
    id: 'croc',
    title: 'Крокодил',
    mount: function (root, scope) {
      var P = Game.PAL;

      root.innerHTML =
        '<div class="croc-wrap" id="croc-wrap">' +
          '<div class="croc-head">' +
            '<div class="croc-level" id="croc-level">Уровень 1 из 4</div>' +
            '<div class="croc-stats">' +
              '<span class="croc-chip">Нажато: <b id="croc-done">0</b> / <b id="croc-need">1</b></span>' +
              '<span class="croc-chip croc-chip-bad">Ложных зубов: <b id="croc-bad">1</b></span>' +
            '</div>' +
          '</div>' +
          '<div class="croc-stage">' +
            '<svg id="croc-svg" viewBox="0 0 360 440" xmlns="http://www.w3.org/2000/svg" aria-label="Крокодил с зубами">' +
              // тень под головой
              '<ellipse cx="184" cy="412" rx="142" ry="15" fill="rgba(51,41,31,.15)"/>' +
              // пасть
              '<rect x="52" y="148" width="256" height="164" rx="34" fill="#5e2f27" stroke="#33291f" stroke-width="4"/>' +
              // язык
              '<ellipse cx="180" cy="296" rx="72" ry="21" fill="#c96a4a" stroke="#33291f" stroke-width="4"/>' +
              // верхняя челюсть
              '<g id="croc-upper">' +
                '<circle cx="118" cy="64" r="31" fill="#8fae74" stroke="#33291f" stroke-width="4"/>' +
                '<circle cx="242" cy="64" r="31" fill="#8fae74" stroke="#33291f" stroke-width="4"/>' +
                '<path d="M42 168 L70 100 Q82 70 118 70 L242 70 Q278 70 290 100 L318 168 Q324 186 304 186 L56 186 Q36 186 42 168 Z" fill="#8fae74" stroke="#33291f" stroke-width="4" stroke-linejoin="round"/>' +
                // складки на морде
                '<path d="M76 146 q12 -12 24 0 M110 162 q12 -12 24 0 M260 146 q12 -12 24 0 M226 162 q12 -12 24 0" stroke="#6b8a56" stroke-width="4" fill="none" stroke-linecap="round"/>' +
                // ноздри
                '<ellipse cx="168" cy="112" rx="7" ry="9" fill="#33291f" transform="rotate(-14 168 112)"/>' +
                '<ellipse cx="192" cy="112" rx="7" ry="9" fill="#33291f" transform="rotate(14 192 112)"/>' +
                // глаза
                '<circle cx="118" cy="62" r="18" fill="#f8f2e2" stroke="#33291f" stroke-width="4"/>' +
                '<ellipse cx="118" cy="62" rx="5" ry="12" fill="#33291f"/>' +
                '<circle cx="112" cy="55" r="3.2" fill="#f8f2e2"/>' +
                '<circle cx="242" cy="62" r="18" fill="#f8f2e2" stroke="#33291f" stroke-width="4"/>' +
                '<ellipse cx="242" cy="62" rx="5" ry="12" fill="#33291f"/>' +
                '<circle cx="236" cy="55" r="3.2" fill="#f8f2e2"/>' +
                // веки
                '<path d="M99 56 q19 -12 38 0" stroke="#33291f" stroke-width="3.4" fill="none" stroke-linecap="round"/>' +
                '<path d="M223 56 q19 -12 38 0" stroke="#33291f" stroke-width="3.4" fill="none" stroke-linecap="round"/>' +
                toothTop(0, 96) + toothTop(1, 152) + toothTop(2, 208) + toothTop(3, 264) +
              '</g>' +
              // нижняя челюсть
              '<g id="croc-lower">' +
                '<path d="M58 300 L302 300 Q320 300 316 320 L298 386 Q292 406 268 406 L92 406 Q68 406 62 386 L44 320 Q40 300 58 300 Z" fill="#7a9a62" stroke="#33291f" stroke-width="4" stroke-linejoin="round"/>' +
                // чешуйки на подбородке
                '<path d="M116 358 q12 10 24 0 M158 376 q12 10 24 0 M210 366 q12 10 24 0 M246 384 q12 10 24 0" stroke="#6b8a56" stroke-width="4" fill="none" stroke-linecap="round"/>' +
                toothBottom(4, 120) + toothBottom(5, 176) + toothBottom(6, 232) + toothBottom(7, 288) +
              '</g>' +
            '</svg>' +
          '</div>' +
          '<div class="croc-hint" id="croc-hint"></div>' +
        '</div>';

      var wrap = root.querySelector('#croc-wrap');
      var svg = root.querySelector('#croc-svg');
      var els = {
        level: root.querySelector('#croc-level'),
        done: root.querySelector('#croc-done'),
        need: root.querySelector('#croc-need'),
        bad: root.querySelector('#croc-bad'),
        hint: root.querySelector('#croc-hint')
      };

      var level = 0;
      var badSet = {};
      var pressed = {};
      var goodCount = 0;
      var locked = false;

      function burstAt(el, colors, n) {
        var wr = wrap.getBoundingClientRect();
        var r = el.getBoundingClientRect();
        Game.domBurst(wrap, r.left - wr.left + r.width / 2, r.top - wr.top + r.height / 2, colors, n);
      }

      function setupLevel() {
        locked = false;
        var need = LEVELS[level].need;
        var bad = LEVELS[level].bad;
        var order = Game.shuffle([0, 1, 2, 3, 4, 5, 6, 7]);
        badSet = {};
        for (var i = 0; i < bad; i++) badSet[order[i]] = true;
        pressed = {};
        goodCount = 0;

        svg.classList.remove('snap');
        var teeth = svg.querySelectorAll('.tooth');
        for (var t = 0; t < teeth.length; t++) teeth[t].classList.remove('down', 'bad');

        els.level.textContent = 'Уровень ' + (level + 1) + ' из ' + LEVELS.length;
        els.need.textContent = String(need);
        els.done.textContent = '0';
        els.bad.textContent = String(bad);
        els.hint.className = 'croc-hint';
        els.hint.textContent = 'Нажми ' + need + ' ' + plural(need, 'зуб', 'зуба', 'зубов') + ' подряд. Ложных зубов: ' + bad + '. Ошибёшься — всё сначала!';
      }

      scope.listen(svg, 'pointerdown', function (e) {
        var t = e.target.closest ? e.target.closest('.tooth') : null;
        if (!t || locked) return;
        e.preventDefault();
        Sound.unlock();

        var i = parseInt(t.getAttribute('data-i'), 10);
        if (pressed[i]) return;

        if (badSet[i]) {
          locked = true;
          t.classList.add('bad');
          svg.classList.add('snap');
          Sound.snap();
          burstAt(t, [P.terra, P.ivory, P.ink, P.wood], 12);
          els.hint.className = 'croc-hint bad';
          els.hint.textContent = 'ХРУМ! Это был ложный зуб…';
          scope.timeout(function () {
            scope.fail('Крокодил захлопнул пасть! Всё сначала!');
          }, 1050);
          return;
        }

        pressed[i] = true;
        goodCount++;
        t.classList.add('down');
        Sound.click();
        burstAt(t, [P.ivory, P.paper3], 4);
        els.done.textContent = String(goodCount);

        if (goodCount >= LEVELS[level].need) {
          locked = true;
          Sound.correct();
          els.hint.className = 'croc-hint good';
          els.hint.textContent = 'Зуб безопасный. Уровень пройден!';
          scope.timeout(function () {
            if (level < LEVELS.length - 1) {
              level++;
              setupLevel();
            } else {
              Sound.win();
              scope.next();
            }
          }, 850);
        }
      }, { passive: false });

      scope.listen(svg, 'contextmenu', function (e) { e.preventDefault(); });

      setupLevel();

      scope.expose('croc', {
        get bad() { var a = []; for (var k in badSet) if (badSet[k]) a.push(Number(k)); return a; },
        get level() { return level; },
        get need() { return LEVELS[level].need; },
        get good() { return goodCount; },
        get locked() { return locked; }
      });
    }
  });
})();
