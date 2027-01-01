/* Moldura das folhas que sobem de baixo. */
(function () {
  'use strict';
  var renderIcon = window.ForjaComponents.renderIcon;

  /* content já vem em HTML; o primeiro título vira o rótulo da caixa de diálogo. */
  function sheetFrame(content) {
    return (
      '<div class="scrim" data-action="dismissSheet"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title"><div class="sheet-header"><div class="sheet-grabber"></div><button type="button" class="icon-button sheet-close" data-action="closeSheet" aria-label="Fechar">' +
      renderIcon('x', 22) +
      '</button></div>' +
      content.replace('<h2 class="heading-2">', '<h2 class="heading-2" id="sheet-title">') +
      '</div></div>'
    );
  }

  var ForjaComponents = (window.ForjaComponents = window.ForjaComponents || {});
  ForjaComponents.sheetFrame = sheetFrame;
})();
