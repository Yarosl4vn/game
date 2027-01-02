/* ============================================================
   ЗАПУСК: стартовый экран, пауза, звук, горячие клавиши.
   ============================================================ */
(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };

  /* ---------- звук ---------- */
  var muteBtn = $('mute-btn');
  function syncMute() {
    var m = Sound.isMuted();
    muteBtn.classList.toggle('muted', m);
    muteBtn.setAttribute('aria-label', m ? 'Включить звук' : 'Выключить звук');
  }
  muteBtn.addEventListener('click', function () {
    Sound.toggleMute();
    if (!Sound.isMuted()) { Sound.unlock(); Sound.click(); }
    syncMute();
  });
  syncMute();

  /* первый жест на странице разблокирует звук на телефонах */
  document.addEventListener('pointerdown', function once() {
    Sound.unlock();
    document.removeEventListener('pointerdown', once);
  }, { passive: true });

  /* ---------- старт ---------- */
  $('start-btn').addEventListener('click', function () {
    Sound.unlock();
    Sound.click();
    Game.startGame();
  });

  /* ---------- пауза ---------- */
  $('pause-btn').addEventListener('click', function () {
    Sound.unlock();
    Sound.click();
    Game.togglePause();
  });
  $('resume-btn').addEventListener('click', function () {
    Sound.click();
    Game.setPaused(false);
  });
  $('restart-btn').addEventListener('click', function () {
    Sound.click();
    Game.setPaused(false);
    Game.goTo(0);
  });

  /* ---------- админ-панель ---------- */
  var taps = 0, form = $('admin-form'), code = $('admin-code'), levels = $('admin-levels');
  document.addEventListener('game:pause', function () {
    taps = 0; code.value = ''; form.hidden = true; levels.hidden = true;
  });
  $('pause-word').addEventListener('click', function () {
    if (++taps >= 5 && levels.hidden) { form.hidden = false; code.focus(); }
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (code.value !== String(window.GAME_CONFIG.adminCode)) {
      code.value = ''; code.placeholder = 'Неверный код';
      return;
    }
    form.hidden = true; levels.hidden = false; levels.innerHTML = '';
    for (var i = 0; i < Game.count; i++) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'btn'; b.textContent = i + 1;
      b.onclick = (function (n) { return function () { Game.goTo(n); }; })(i);
      levels.appendChild(b);
    }
  });

  /* ---------- клавиатура ---------- */
  document.addEventListener('keydown', function (e) {
    if (e.target.tagName === 'INPUT') return;
    // пока идёт мультик про цветы — пауза и рестарт недоступны, его надо досмотреть
    if (document.querySelector('.cartoon:not([hidden])')) { e.preventDefault(); return; }
    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (Game.index >= 0) { e.preventDefault(); Game.togglePause(); }
      return;
    }
    if (e.code === 'KeyR') {
      var startVisible = $('start-screen').classList.contains('show');
      if (Game.index >= 0 && !startVisible) {
        e.preventDefault();
        if (Game.isPaused()) Game.setPaused(false);
        Game.goTo(0);
      }
    }
  });

  /* защита от случайного зума двойным тапом */
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
})();
