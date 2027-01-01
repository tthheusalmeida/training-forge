/* Movimento: o que o JavaScript precisa saber para animar. Nenhum dado depende daqui. */
(function () {
  'use strict';

  /* Lido na hora: a pessoa pode mudar a preferência do aparelho com o app aberto. */
  function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  /* Roda de novo a animação da classe. A classe sai quando a animação do próprio elemento termina. */
  function restartAnimation(element, className) {
    if (!element || prefersReducedMotion()) return;
    element.classList.remove(className);
    void element.offsetWidth;
    element.classList.add(className);
    element.addEventListener('animationend', function handleEnd(event) {
      if (event.target !== element) return;
      element.classList.remove(className);
      element.removeEventListener('animationend', handleEnd);
    });
  }

  var ForjaComponents = (window.ForjaComponents = window.ForjaComponents || {});
  ForjaComponents.prefersReducedMotion = prefersReducedMotion;
  ForjaComponents.restartAnimation = restartAnimation;
})();
