/* Campo numérico com botões de menos e mais. */
(function () {
  'use strict';
  var formatDecimal = window.ForjaComponents.formatDecimal;

  function stepper(id, value, step, label) {
    return (
      '<div class="field"><label for="' +
      id +
      '">' +
      label +
      '</label><div class="stepper" style="justify-content:space-between"><button type="button" data-action="stepInputValue" data-target-input="' +
      id +
      '" data-delta="-' +
      step +
      '" aria-label="Diminuir ' +
      label.toLowerCase() +
      '">−</button><input id="' +
      id +
      '" inputmode="decimal" value="' +
      formatDecimal(value) +
      '" style="text-align:center;max-width:140px"><button type="button" data-action="stepInputValue" data-target-input="' +
      id +
      '" data-delta="' +
      step +
      '" aria-label="Aumentar ' +
      label.toLowerCase() +
      '">+</button></div></div>'
    );
  }

  var ForjaComponents = (window.ForjaComponents = window.ForjaComponents || {});
  ForjaComponents.stepper = stepper;
})();
