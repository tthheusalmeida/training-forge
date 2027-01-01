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

  /* A cópia que sai não pode ser achada nem acionada pelo app: perde ids, ações e nomes. */
  var GHOST_REMOVED_ATTRIBUTES = ['id', 'data-action', 'name', 'for'];
  /* A saída dura 270 ms; o fundo deixa o toque passar antes, para não atrasar o próximo toque. */
  var GHOST_LIFETIME = 280;
  var GHOST_BLOCKS_TOUCH = 180;

  /* Anima a saída de um fundo escuro (folha ou aviso de nível) numa cópia, sem atrasar o app:
     quem chama remove ou redesenha o original logo em seguida. O fundo da cópia segura o toque
     enquanto sai; o conteúdo fica inerte. */
  function leaveWithGhost(element) {
    if (!element || prefersReducedMotion()) return;
    var ghost = element.cloneNode(true),
      descendants = Array.prototype.slice.call(ghost.querySelectorAll('*'));
    /* cloneNode não leva a opção escolhida das listas */
    var selects = element.querySelectorAll('select');
    Array.prototype.forEach.call(ghost.querySelectorAll('select'), function (select, index) {
      select.value = selects[index].value;
    });
    [ghost].concat(descendants).forEach(function (node) {
      GHOST_REMOVED_ATTRIBUTES.forEach(function (attribute) {
        node.removeAttribute(attribute);
      });
    });
    /* o app põe "animation: none" no que é redesenhado aberto, o que mataria a saída */
    ghost.removeAttribute('style');
    Array.prototype.forEach.call(ghost.children, function (child) {
      child.removeAttribute('style');
      child.setAttribute('inert', '');
    });
    ghost.setAttribute('data-ghost', '');
    ghost.setAttribute('aria-hidden', 'true');
    ghost.classList.add('is-leaving');
    document.body.appendChild(ghost);
    if (element.firstElementChild) ghost.firstElementChild.scrollTop = element.firstElementChild.scrollTop;
    setTimeout(function () {
      ghost.style.pointerEvents = 'none';
    }, GHOST_BLOCKS_TOUCH);
    setTimeout(function () {
      ghost.remove();
    }, GHOST_LIFETIME);
  }

  var ForjaComponents = (window.ForjaComponents = window.ForjaComponents || {});
  ForjaComponents.prefersReducedMotion = prefersReducedMotion;
  ForjaComponents.restartAnimation = restartAnimation;
  ForjaComponents.leaveWithGhost = leaveWithGhost;
})();
