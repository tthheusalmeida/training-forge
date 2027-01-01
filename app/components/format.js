/* Formatação de texto, números e datas. */
(function () {
  'use strict';
  var Forja = window.Forja;

  var WEEKDAY_NAMES = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  var WEEKDAY_SHORT_NAMES = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'];
  /* A semana aparece de domingo (0) a sábado (6). */
  var WEEK_ORDER = [0, 1, 2, 3, 4, 5, 6];
  var MONTH_NAMES = [
    'janeiro',
    'fevereiro',
    'março',
    'abril',
    'maio',
    'junho',
    'julho',
    'agosto',
    'setembro',
    'outubro',
    'novembro',
    'dezembro',
  ];
  /* ---------- utilitários ---------- */
  function today() {
    return Forja.toIsoDate(new Date());
  }
  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (character) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character];
    });
  }
  function formatTime(time) {
    return String(time).replace(':', 'h');
  }
  function formatDecimal(number) {
    return number == null || number === '' ? '' : String(number).replace('.', ',');
  }
  function formatNumber(number, digits) {
    if (number == null || isNaN(number)) return '–';
    return Number(number).toLocaleString('pt-BR', { maximumFractionDigits: digits == null ? 1 : digits });
  }
  /* "72,5 kg", ou um traço quando não há valor. */
  function formatWithUnit(value, unit) {
    return value == null ? '–' : formatNumber(value) + unit;
  }
  function dayLabel(isoDate) {
    var date = Forja.parseIsoDate(isoDate);
    return WEEKDAY_NAMES[date.getDay()] + ', ' + date.getDate() + ' de ' + MONTH_NAMES[date.getMonth()];
  }
  function shortDate(isoDate) {
    var date = Forja.parseIsoDate(isoDate);
    return date.getDate() + '/' + (date.getMonth() + 1);
  }
  var INK_COLOR = '#2a1a14';
  function formatDayMonth(isoDate) {
    return isoDate.slice(8) + '/' + isoDate.slice(5, 7);
  }
  function formatCompact(value) {
    return value >= 1000 ? formatNumber(value / 1000, 1) + 'k' : formatNumber(value, 0);
  }

  var ForjaComponents = (window.ForjaComponents = window.ForjaComponents || {});
  ForjaComponents.WEEKDAY_NAMES = WEEKDAY_NAMES;
  ForjaComponents.WEEKDAY_SHORT_NAMES = WEEKDAY_SHORT_NAMES;
  ForjaComponents.WEEK_ORDER = WEEK_ORDER;
  ForjaComponents.MONTH_NAMES = MONTH_NAMES;
  ForjaComponents.today = today;
  ForjaComponents.escapeHtml = escapeHtml;
  ForjaComponents.formatTime = formatTime;
  ForjaComponents.formatDecimal = formatDecimal;
  ForjaComponents.formatNumber = formatNumber;
  ForjaComponents.formatWithUnit = formatWithUnit;
  ForjaComponents.dayLabel = dayLabel;
  ForjaComponents.shortDate = shortDate;
  ForjaComponents.INK_COLOR = INK_COLOR;
  ForjaComponents.formatDayMonth = formatDayMonth;
  ForjaComponents.formatCompact = formatCompact;
})();
