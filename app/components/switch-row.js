/* Interruptor (liga/desliga) e a linha com título e interruptor. */
(function () {
  'use strict';
  var escapeHtml = window.ForjaComponents.escapeHtml;

  /* attributes: { 'data-action': ..., 'aria-label': ... }; os valores são escapados aqui. */
  function switchButton(isOn, attributes) {
    var extra = Object.keys(attributes)
      .map(function (name) {
        return ' ' + name + '="' + escapeHtml(attributes[name]) + '"';
      })
      .join('');
    return (
      '<button type="button" class="switch ' +
      (isOn ? 'is-active' : '') +
      '" role="switch" aria-checked="' +
      !!isOn +
      '"' +
      extra +
      '><i></i></button>'
    );
  }
  function switchRow(titleId, title, isOn, attributes) {
    return (
      '<div class="setting-row"><div class="setting-title" id="' +
      escapeHtml(titleId) +
      '">' +
      escapeHtml(title) +
      '</div>' +
      switchButton(isOn, Object.assign({ 'aria-labelledby': titleId }, attributes)) +
      '</div>'
    );
  }

  var ForjaComponents = (window.ForjaComponents = window.ForjaComponents || {});
  ForjaComponents.switchButton = switchButton;
  ForjaComponents.switchRow = switchRow;
})();
