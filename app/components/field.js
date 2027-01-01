/* Campo de texto com rótulo. */
(function () {
  'use strict';
  var escapeHtml = window.ForjaComponents.escapeHtml;

  /* ---------- sheets ---------- */
  function field(id, label, value, attributes) {
    return (
      '<div class="field"><label for="' +
      id +
      '">' +
      label +
      '</label><input id="' +
      id +
      '" ' +
      (attributes || '') +
      ' value="' +
      escapeHtml(value) +
      '"></div>'
    );
  }

  var ForjaComponents = (window.ForjaComponents = window.ForjaComponents || {});
  ForjaComponents.field = field;
})();
