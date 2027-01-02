/* ============================================================
   УРОВЕНЬ 10 — ФИНАЛ
   Поздравление и переход на ссылку (finalUrl в js/config.js).
   ============================================================ */
(function () {
  'use strict';

  var CFG = window.GAME_CONFIG;

  Game.register({
    id: 'final',
    title: 'Финал',
    mount: function (root, scope) {
      root.innerHTML =
        '<div class="final-wrap" id="final-wrap">' +
          '<div class="final-confetti" id="final-confetti" aria-hidden="true"></div>' +
          '<div class="final-card">' +
            '<div class="final-kicker">10 из 10 пройдено</div>' +
            '<h1 class="final-title">ПОЗДРАВЛЯЮ!</h1>' +
            '<p class="final-text">Ты прошёл все 10 уровней, ни разу не сдался и заслужил подарок. Это было эпично.</p>' +
            '<a class="final-btn" id="final-btn" href="#">Забрать подарок</a>' +
            '<div class="final-count">Перекину на подарок через <b id="final-sec">' + CFG.finalRedirectDelay + '</b> с…</div>' +
          '</div>' +
        '</div>';

      var conf = root.querySelector('#final-confetti');
      var btn = root.querySelector('#final-btn');
      var secEl = root.querySelector('#final-sec');
      var colors = ['#c96a4a', '#8fae74', '#e9c76b', '#a9744a', '#bdb6a6', '#d98a6a'];
      var html = '';
      for (var i = 0; i < 44; i++) {
        var left = (Math.random() * 100).toFixed(1);
        var delay = (Math.random() * 3).toFixed(2);
        var dur = (2.6 + Math.random() * 2.2).toFixed(2);
        var size = 6 + Math.random() * 8;
        html += '<i style="left:' + left + '%;width:' + size.toFixed(0) + 'px;height:' + (size * 0.45).toFixed(0) +
          'px;background:' + colors[i % colors.length] + ';animation-delay:-' + delay + 's;animation-duration:' + dur + 's"></i>';
      }
      conf.innerHTML = html;

      btn.setAttribute('href', CFG.finalUrl);

      var left = CFG.finalRedirectDelay;
      var done = false;
      function go() {
        if (done) return;
        done = true;
        window.location.href = CFG.finalUrl;
      }
      scope.onCleanup(function () { done = true; });

      Sound.win();

      scope.interval(function () {
        left--;
        if (left > 0) {
          secEl.textContent = String(left);
        } else {
          secEl.textContent = '0';
          go();
        }
      }, 1000);

      scope.listen(btn, 'click', function (e) {
        e.preventDefault();
        Sound.unlock();
        Sound.win();
        go();
      });
    }
  });
})();
