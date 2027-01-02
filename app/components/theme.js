/* Tema claro ou escuro. Preferência do aparelho: fica fora dos dados e do backup.
   Carregado no <head>, antes do CSS, para a primeira pintura já sair no tema certo. */
(function () {
  'use strict';
  var KEY_THEME = 'forja.v1.theme';
  var CHOICES = ['system', 'light', 'dark'];
  /* cor da barra do navegador: a mesma de --paper em cada tema */
  var BROWSER_COLORS = { light: '#f1e4cf', dark: '#1b1410' };
  var darkQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function stored() {
    try {
      var value = localStorage.getItem(KEY_THEME);
      return CHOICES.indexOf(value) >= 0 ? value : 'system';
    } catch (error) {
      return 'system';
    }
  }
  /* vale mesmo quando o navegador não deixa gravar */
  var current = stored();

  function apply() {
    var theme = current === 'system' ? (darkQuery && darkQuery.matches ? 'dark' : 'light') : current;
    document.documentElement.setAttribute('data-theme', theme);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', BROWSER_COLORS[theme]);
  }
  function choose(value) {
    if (CHOICES.indexOf(value) < 0) return;
    current = value;
    try {
      localStorage.setItem(KEY_THEME, value);
    } catch (error) {}
    apply();
  }

  apply();
  if (darkQuery && darkQuery.addEventListener) darkQuery.addEventListener('change', apply);
  else if (darkQuery) darkQuery.addListener(apply);
  window.addEventListener('storage', function (event) {
    if (event.key !== KEY_THEME && event.key !== null) return;
    current = stored();
    apply();
  });

  window.ForjaTheme = {
    choose: choose,
    choice: function () {
      return current;
    },
  };
})();
