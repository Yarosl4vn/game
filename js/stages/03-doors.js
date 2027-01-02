/* ============================================================
   УРОВЕНЬ 3 — ТРИ ДВЕРИ
   10 комнат подряд. В каждой комнате 3 двери: только одна
   правильная. Ошибся — всё сначала.
   ============================================================ */
(function () {
  'use strict';

  var ROUNDS = 10;

  Game.register({
    id: 'doors',
    title: 'Двери',
    mount: function (root, scope) {
      root.innerHTML =
        '<div class="doors-scene">' +
          '<div class="doors-head">' +
            '<div class="doors-round">Комната <b id="doors-round">1</b> из ' + ROUNDS + '</div>' +
            '<div class="doors-sub">Две двери ведут в тупик. Одна — дальше.</div>' +
          '</div>' +
          '<div class="doors-row" id="doors-row"></div>' +
          '<div class="doors-foot" id="doors-foot">Выбери дверь</div>' +
        '</div>';

      var row = root.querySelector('#doors-row');
      var foot = root.querySelector('#doors-foot');
      var roundEl = root.querySelector('#doors-round');

      var round = 1;
      var correct = 0;
      var locked = false;

      function renderRoom() {
        locked = false;
        // правильная дверь берётся из последовательности в config.js (не случайная)
        var seq = window.GAME_CONFIG.doorsSequence;
        if (!seq || !seq.length) seq = [1, 2, 3];
        var doorNumber = parseInt(seq[(round - 1) % seq.length], 10);
        if (isNaN(doorNumber)) doorNumber = 1;
        correct = Math.max(0, Math.min(2, doorNumber - 1));
        roundEl.textContent = String(round);
        foot.textContent = 'Выбери дверь';
        foot.className = 'doors-foot';

        var html = '';
        for (var i = 0; i < 3; i++) {
          html +=
            '<div class="door-slot" data-slot="' + i + '">' +
              '<div class="door-light"><span class="door-light-text">ТУПИК</span></div>' +
              '<button class="door" data-i="' + i + '" aria-label="Дверь ' + (i + 1) + '">' +
                '<span class="door-leaf">' +
                  '<span class="door-panel door-panel-top"></span>' +
                  '<span class="door-panel door-panel-bottom"></span>' +
                  '<span class="door-handle"></span>' +
                  '<span class="door-num">' + (i + 1) + '</span>' +
                '</span>' +
              '</button>' +
            '</div>';
        }
        row.innerHTML = html;
        row.classList.remove('enter');
        void row.offsetWidth;
        row.classList.add('enter');
      }

      function onPick(i, doorEl) {
        if (locked) return;
        locked = true;
        Sound.unlock();

        var slot = doorEl.parentElement;
        var slots = row.querySelectorAll('.door-slot');
        for (var k = 0; k < slots.length; k++) slots[k].classList.add('frozen');

        if (i === correct) {
          doorEl.classList.add('open');
          slot.classList.add('right');
          Sound.correct();
          foot.textContent = 'Правильно! Идём дальше…';
          foot.className = 'doors-foot good';
          scope.timeout(function () {
            if (round >= ROUNDS) {
              Sound.win();
              scope.next();
            } else {
              round++;
              renderRoom();
            }
          }, 900);
        } else {
          doorEl.classList.add('wrong');
          slot.classList.add('wrong');
          Sound.wrong();
          foot.textContent = 'Не та дверь…';
          foot.className = 'doors-foot bad';
          scope.timeout(function () {
            scope.fail('Не та дверь! Всё сначала!');
          }, 950);
        }
      }

      scope.listen(row, 'click', function (e) {
        var door = e.target.closest ? e.target.closest('.door') : null;
        if (!door) return;
        Sound.click();
        onPick(parseInt(door.getAttribute('data-i'), 10), door);
      });

      renderRoom();

      scope.expose('doors', {
        get correct() { return correct; },
        get round() { return round; },
        get locked() { return locked; }
      });
    }
  });
})();
