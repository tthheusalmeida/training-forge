/* Botões lado a lado em que um fica marcado. */
(function () {
  'use strict';
  var escapeHtml = window.ForjaComponents.escapeHtml;

  /* options: [[chave, rótulo]]; tabs: { current, action, keyAttribute, className, style, groupLabel } */
  function segmentedTabs(options, tabs) {
    var buttons = options
      .map(function (option) {
        var isCurrent = tabs.current === option[0];
        return (
          '<button class="' +
          (isCurrent ? 'is-active' : '') +
          '" data-action="' +
          tabs.action +
          '" ' +
          (tabs.keyAttribute || 'data-key') +
          '="' +
          escapeHtml(option[0]) +
          '" aria-pressed="' +
          isCurrent +
          '">' +
          escapeHtml(option[1]) +
          '</button>'
        );
      })
      .join('');
    return (
      '<div class="segmented' +
      (tabs.className ? ' ' + tabs.className : '') +
      '"' +
      (tabs.style ? ' style="' + tabs.style + '"' : '') +
      (tabs.groupLabel ? ' role="group" aria-label="' + escapeHtml(tabs.groupLabel) + '"' : '') +
      '>' +
      buttons +
      '</div>'
    );
  }

  var ForjaComponents = (window.ForjaComponents = window.ForjaComponents || {});
  ForjaComponents.GENDER_OPTIONS = [
    ['male', 'Homem'],
    ['female', 'Mulher'],
  ];
  ForjaComponents.segmentedTabs = segmentedTabs;
})();
