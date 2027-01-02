/* Peças usadas por mais de uma tela. */
(function () {
  'use strict';
  var Forja = window.Forja;
  var context = window.ForjaContext;
  var formatNumber = window.ForjaComponents.formatNumber;
  var formatTime = window.ForjaComponents.formatTime;

  var HABIT_NAMES = { water: 'Água', protein: 'Proteína', sleep: 'Sono', steps: 'Passos', ice: 'Banho gelado' };
  function totalNow() {
    return Forja.totalXP(context.appState);
  }
  /* ---------- peças de tela ---------- */
  function smallHead(title, sub, ribbon) {
    return (
      '<div class="title-box' +
      (ribbon ? ' with-ribbon' : '') +
      '"><h1>' +
      title +
      '</h1><span class="caption">' +
      sub +
      '</span>' +
      (ribbon ? '<div class="ribbon">' + ribbon + '</div>' : '') +
      '</div>'
    );
  }
  /* Só o que foi preenchido; sem meta nenhuma, diz onde definir. */
  function goalLine() {
    var settings = context.appState.settings;
    function goalPart(start, goal, unit, suffix) {
      if (goal == null) return '';
      return (start == null ? '' : formatNumber(start) + unit + ' → ') + formatNumber(goal) + unit + suffix;
    }
    var weight = goalPart(settings.w0, settings.wg, ' kg', ''),
      fat = goalPart(settings.bf0, settings.bfg, '%', ' BF');
    if (!weight && !fat) return 'Defina sua meta em Ajustes';
    var goals = weight && fat ? weight + ' (' + fat + ')' : weight || fat;
    return 'META: ' + goals + ' • ' + settings.months + ' MESES';
  }
  function itemOf(reminderId) {
    return (
      context.appState.settings.notif.items.filter(function (reminder) {
        return reminder.id === reminderId;
      })[0] || null
    );
  }
  function timeLine(id) {
    var item = itemOf(id);
    if (!item) return '';
    return (
      '<div class="small start-time" style="margin-top:4px">Início às ' +
      formatTime(item.time) +
      (item.on && item.lead ? ' • aviso ' + item.lead + ' min antes' : '') +
      '</div>'
    );
  }
  /* O que o treino avulso substituiu, para ler em "no lugar ...". */
  function replacedLabel(key) {
    if (key === 'R') return 'da corrida';
    return key ? 'do Treino ' + key : 'do descanso';
  }
  /* ---------- PLANO ---------- */
  function currentActivities() {
    return context.appState.settings.activities.filter(function (activity) {
      return activity.on;
    });
  }
  function runDays() {
    return window.ForjaComponents.WEEK_ORDER.filter(function (weekday) {
      return context.appState.settings.schedule[weekday] === 'R';
    });
  }

  var ForjaScreens = (window.ForjaScreens = window.ForjaScreens || {});
  ForjaScreens.HABIT_NAMES = HABIT_NAMES;
  ForjaScreens.totalNow = totalNow;
  ForjaScreens.smallHead = smallHead;
  ForjaScreens.goalLine = goalLine;
  ForjaScreens.itemOf = itemOf;
  ForjaScreens.timeLine = timeLine;
  ForjaScreens.replacedLabel = replacedLabel;
  ForjaScreens.currentActivities = currentActivities;
  ForjaScreens.runDays = runDays;
})();
