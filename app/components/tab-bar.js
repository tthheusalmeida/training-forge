/* Barra de abas do rodapé. */
(function () {
  'use strict';
  var context = window.ForjaContext;
  var INK_COLOR = window.ForjaComponents.INK_COLOR;
  var renderIcon = window.ForjaComponents.renderIcon;

  function renderTabBar() {
    function renderTab(id, label, icon) {
      var on = context.view === id;
      return (
        '<button class="' +
        (on ? 'is-active' : '') +
        '" data-action="nav" data-view="' +
        id +
        '" aria-label="' +
        label +
        '"' +
        (on ? ' aria-current="page"' : '') +
        '>' +
        icon +
        '<span>' +
        label +
        '</span></button>'
      );
    }
    var homeIconPaths =
      context.view === 'hoje'
        ? '<svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#d03a20" stroke="' +
          INK_COLOR +
          '" stroke-width="1.6"/><path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'
        : renderIcon('swords', 26);
    var barsIconPaths =
      '<svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" stroke="' +
      (context.view === 'progresso' ? '#d03a20' : INK_COLOR) +
      '" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="12" width="5" height="9"/><rect x="9.5" y="5" width="5" height="16"/><rect x="16" y="9" width="5" height="12"/></svg>';
    return (
      '<nav class="tab-bar" aria-label="Principal">' +
      renderTab('hoje', 'Hoje', homeIconPaths) +
      renderTab('progresso', 'Progresso', barsIconPaths) +
      renderTab('plano', 'Plano', renderIcon('scroll', 26)) +
      renderTab('ajustes', 'Ajustes', renderIcon('gear', 26)) +
      renderTab('sobre', 'Sobre', renderIcon('info', 26)) +
      '</nav>'
    );
  }

  var ForjaComponents = (window.ForjaComponents = window.ForjaComponents || {});
  ForjaComponents.renderTabBar = renderTabBar;
})();
