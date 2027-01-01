/* Cartão com título. */
(function () {
  'use strict';
  var escapeHtml = window.ForjaComponents.escapeHtml;

  /* Abre o cartão e escreve o título; quem chama fecha com </div>. */
  function cardOpening(title, bottomMargin, id) {
    return (
      '<div class="card"' +
      (id ? ' id="' + escapeHtml(id) + '"' : '') +
      '><h2 class="heading-2" style="margin-bottom:' +
      bottomMargin +
      'px">' +
      escapeHtml(title) +
      '</h2>'
    );
  }

  var ForjaComponents = (window.ForjaComponents = window.ForjaComponents || {});
  ForjaComponents.cardOpening = cardOpening;
})();
