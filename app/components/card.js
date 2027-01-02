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

  /* Cartão que abre e fecha. title é texto; note e content já são HTML escrito ou escapado por quem chama.
     options: { key, attribute, className, isOpen, note } */
  function collapsibleCard(title, content, options) {
    return (
      '<details class="card about-card' +
      (options.className ? ' ' + options.className : '') +
      '" ' +
      options.attribute +
      '="' +
      escapeHtml(options.key) +
      '"' +
      (options.isOpen ? ' open' : '') +
      '><summary><span class="grow"><h2 class="heading-2">' +
      escapeHtml(title) +
      '</h2>' +
      (options.note ? '<span class="small card-note">' + options.note + '</span>' : '') +
      '</span></summary>' +
      content +
      '</details>'
    );
  }

  var ForjaComponents = (window.ForjaComponents = window.ForjaComponents || {});
  ForjaComponents.cardOpening = cardOpening;
  ForjaComponents.collapsibleCard = collapsibleCard;
})();
