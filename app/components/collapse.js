/* Abrir e fechar blocos recolhíveis animando a altura. Nenhum dado depende daqui. */
(function () {
  'use strict';
  var prefersReducedMotion = window.ForjaComponents.prefersReducedMotion;
  var COLLAPSE_DURATION = 300;
  var COLLAPSE_EASING = 'cubic-bezier(0.2, 0.8, 0.2, 1)';

  function stopAnimation(element) {
    if (!element.collapseAnimation) return;
    element.collapseAnimation.cancel();
    element.collapseAnimation = null;
    element.style.overflow = '';
  }

  function animateHeight(element, fromHeight, toHeight, onFinish) {
    stopAnimation(element);
    element.style.overflow = 'hidden';
    var animation = element.animate([{ height: fromHeight + 'px' }, { height: toHeight + 'px' }], {
      duration: COLLAPSE_DURATION,
      easing: COLLAPSE_EASING,
    });
    element.collapseAnimation = animation;
    animation.onfinish = function () {
      element.collapseAnimation = null;
      element.style.overflow = '';
      if (onFinish) onFinish();
    };
  }

  /* Para <details>. Devolve false quando o navegador deve abrir ou fechar sozinho (movimento reduzido). */
  function toggleDetails(details) {
    if (prefersReducedMotion() || !details.animate) return false;
    var isOpening = !details.open || details.classList.contains('is-closing');
    var fromHeight = details.offsetHeight;
    stopAnimation(details);
    details.classList.toggle('is-closing', !isOpening);
    if (isOpening) {
      details.open = true;
      animateHeight(details, fromHeight, details.offsetHeight);
      return true;
    }
    details.open = false;
    var closedHeight = details.offsetHeight;
    details.open = true;
    animateHeight(details, fromHeight, closedHeight, function () {
      details.open = false;
      details.classList.remove('is-closing');
    });
    return true;
  }

  /* Antes de redesenhar: altura do bloco e cópia do que vem depois do cabeçalho dele. */
  function captureBlock(element) {
    var body = document.createElement('div');
    body.setAttribute('data-ghost', '');
    body.setAttribute('aria-hidden', 'true');
    body.setAttribute('inert', '');
    Array.prototype.slice.call(element.children, 1).forEach(function (child) {
      body.appendChild(child.cloneNode(true));
    });
    Array.prototype.forEach.call(body.querySelectorAll('*'), function (node) {
      ['id', 'data-action', 'name', 'for'].forEach(function (attribute) {
        node.removeAttribute(attribute);
      });
    });
    return { height: element.offsetHeight, isOpen: element.classList.contains('is-open'), body: body };
  }

  /* Depois de redesenhar: anima o bloco que abriu ou fechou. Ao fechar, a cópia sai junto com a altura. */
  function animateBlock(element, before) {
    var isOpen = element.classList.contains('is-open');
    if (prefersReducedMotion() || !element.animate || before.isOpen === isOpen) return;
    var toHeight = element.offsetHeight;
    var leavingBody = isOpen ? null : before.body;
    if (leavingBody) element.appendChild(leavingBody);
    animateHeight(element, before.height, toHeight, function () {
      if (leavingBody) leavingBody.remove();
    });
  }

  var ForjaComponents = window.ForjaComponents;
  ForjaComponents.toggleDetails = toggleDetails;
  ForjaComponents.captureBlock = captureBlock;
  ForjaComponents.animateBlock = animateBlock;
})();
