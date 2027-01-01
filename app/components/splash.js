/* Tela de carregamento: o desenho está no index.html; aqui só se decide quando ele sai.
   Aparece uma vez por abertura do app: recargas automáticas (atualização, outra aba) não repetem. */
(function () {
  'use strict';
  var VISIBLE_TIME = 2300;
  var VISIBLE_TIME_REDUCED = 500;
  var LEAVE_TIME = 750;
  var SHOWN_KEY = 'forja.splash';

  var splash = document.getElementById('splash');
  if (!splash) return;

  function wasShown() {
    try {
      if (sessionStorage.getItem(SHOWN_KEY)) return true;
      sessionStorage.setItem(SHOWN_KEY, '1');
    } catch (error) {}
    return false;
  }

  /* Navegadores automatizados (testes) não esperam a abertura, a menos que peçam. */
  var isAutomated = navigator.webdriver && !window.forjaShowSplash;
  if (isAutomated || wasShown()) {
    splash.remove();
    return;
  }

  var isLeaving = false;
  function leave() {
    if (isLeaving) return;
    isLeaving = true;
    splash.classList.add('is-leaving');
    setTimeout(function () {
      splash.remove();
    }, LEAVE_TIME);
  }

  var isReduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  setTimeout(leave, isReduced ? VISIBLE_TIME_REDUCED : VISIBLE_TIME);
  splash.addEventListener('click', leave);
})();
