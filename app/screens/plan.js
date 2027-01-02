/* Tela Plano. */
(function () {
  'use strict';
  var segmentedTabs = window.ForjaComponents.segmentedTabs;
  var cardOpening = window.ForjaComponents.cardOpening;
  var Forja = window.Forja;
  var context = window.ForjaContext;
  var escapeHtml = window.ForjaComponents.escapeHtml;
  var formatTime = window.ForjaComponents.formatTime;
  var INK_COLOR = window.ForjaComponents.INK_COLOR;
  var today = window.ForjaComponents.today;
  var WEEKDAY_NAMES = window.ForjaComponents.WEEKDAY_NAMES;
  var WEEKDAY_SHORT_NAMES = window.ForjaComponents.WEEKDAY_SHORT_NAMES;
  var renderIcon = window.ForjaComponents.renderIcon;
  var currentActivities = window.ForjaScreens.currentActivities;
  var itemOf = window.ForjaScreens.itemOf;
  var runDays = window.ForjaScreens.runDays;
  var smallHead = window.ForjaScreens.smallHead;

  var EXERCISE_KIND_LABELS = { kg: 'com carga', corpo: 'peso do corpo', tempo: 'por tempo' };
  function planSummary() {
    var schedule = context.appState.settings.schedule,
      workoutDays = [0, 1, 2, 3, 4, 5, 6].filter(function (weekday) {
        return ['A', 'B', 'C'].indexOf(schedule[weekday]) >= 0;
      }).length,
      runCount = runDays().length,
      parts = [];
    if (workoutDays) parts.push(workoutDays + ' FORÇA');
    if (runCount) parts.push(runCount + ' CORRIDA');
    currentActivities().forEach(function (activity) {
      parts.push(escapeHtml(activity.name));
    });
    return parts.length ? parts.join(' + ') + ' • ' : '';
  }
  /* Treinos avulsos guardados para repetir; são usados em Hoje > Trocar treino do dia. */
  function savedWorkoutsCard() {
    var saved = context.appState.settings.savedWorkouts || [];
    if (!saved.length) return '';
    return (
      cardOpening('Meus treinos') +
      '<p class="small">Para usar: em Hoje, "Trocar treino do dia" e "Treino avulso".</p>' +
      saved
        .map(function (workout) {
          return (
            '<div class="row space-between saved-workout"><span class="grow">' +
            escapeHtml(workout.name) +
            '</span><button class="button ghost small-size" data-action="openSheet" data-sheet="removeSavedWorkout" data-id="' +
            workout.id +
            '">Remover</button></div>'
          );
        })
        .join('') +
      '</div>'
    );
  }
  function viewPlan() {
    var settings = context.appState.settings,
      week = Forja.programWeek(context.appState, today()),
      runningWeek = Forja.runWeek(context.appState, today()),
      totalWeeks = settings.months * 4.345;
    var hasRun = runDays().length > 0;
    if (!hasRun && context.planTab === 'R') context.planTab = 'A';
    var html =
      '<div class="screen">' +
      smallHead(
        'PLANO',
        planSummary() + settings.months + ' MESES',
        'SEMANA ' + week + ' DE ' + Math.round(totalWeeks),
      );
    html += cardOpening('Semana', 12) + '<div class="week">';
    window.ForjaComponents.WEEK_ORDER.forEach(function (weekday) {
      var workoutKey = settings.schedule[weekday],
        on = !!workoutKey,
        label = workoutKey === 'R' ? 'Co' : workoutKey || '–';
      var activities = currentActivities().filter(function (activity) {
        return activity.days.indexOf(weekday) >= 0;
      });
      html +=
        '<button class="weekday" data-action="openSheet" data-sheet="weekday" data-weekday="' +
        weekday +
        '" aria-label="' +
        WEEKDAY_NAMES[weekday] +
        ': ' +
        (workoutKey === 'R' ? 'corrida' : workoutKey ? 'treino ' + workoutKey : 'descanso') +
        activities
          .map(function (activity) {
            return ', ' + escapeHtml(activity.name);
          })
          .join('') +
        '"><span class="weekday-name">' +
        WEEKDAY_SHORT_NAMES[weekday] +
        '</span><span class="weekday-workout ' +
        (on ? 'is-active' : '') +
        (weekday === Forja.weekdayOf(today()) ? ' is-today' : '') +
        '">' +
        label +
        '</span><span class="weekday-activity">' +
        (activities.length
          ? escapeHtml(activities[0].name.slice(0, 4).toLowerCase()) + (activities.length > 1 ? '+' : '')
          : '') +
        '</span></button>';
    });
    html +=
      '</div><div class="small" style="margin-top:8px">A, B e C: força. ' +
      (runDays().length ? 'Co: corrida. ' : '') +
      'Atividades extras ficam em Ajustes. Toque num dia para mudar.</div></div>';
    var planTabs = [
      ['A', 'A'],
      ['B', 'B'],
      ['C', 'C'],
    ];
    if (hasRun) planTabs.push(['R', 'Corrida']);
    html += segmentedTabs(planTabs, { current: context.planTab, action: 'selectPlanTab' });
    if (context.planTab === 'R') {
      html +=
        '<div class="card"><h2 class="heading-2">Corrida</h2><p class="small" style="margin:4px 0 8px">Dias: ' +
        runDays()
          .map(function (weekday) {
            return WEEKDAY_NAMES[weekday];
          })
          .join(', ') +
        (itemOf('run') ? '. Início às ' + formatTime(itemOf('run').time) : '') +
        '. Quem está voltando começa alternando trote e caminhada e só depois acrescenta os tiros da 2ª corrida da semana.</p><table class="table"><tbody>';
      Forja.RUN_STAGES.forEach(function (stage) {
        var isCurrent = runningWeek >= stage.firstWeek && runningWeek <= stage.lastWeek;
        html +=
          '<tr class="' +
          (isCurrent ? 'is-current' : '') +
          '"><td>' +
          (stage.lastWeek === 999
            ? 'Sem. ' + stage.firstWeek + '+'
            : 'Sem. ' + stage.firstWeek + '-' + stage.lastWeek) +
          '</td><td>' +
          (stage.text
            ? escapeHtml(stage.text)
            : '<b>1ª corrida:</b> ' +
              escapeHtml(stage.firstRun) +
              '<br><b>2ª corrida:</b> ' +
              escapeHtml(stage.secondRun)) +
          '</td></tr>';
      });
      html +=
        '</tbody></table><div class="note-box" style="margin-top:12px">Ritmo de conversa: você consegue falar frases inteiras correndo. Se a canela ou o joelho doerem, troque uma corrida por bicicleta ou elíptico.</div></div>';
    } else {
      var workout = context.appState.plan[context.planTab];
      html +=
        '<div class="card"><div class="row space-between"><div class="grow"><h2 class="heading-2">' +
        escapeHtml(workout.name) +
        '</h2><div class="small">' +
        escapeHtml(workout.sub) +
        ' • cerca de 50 min</div></div><button class="icon-button" data-action="openSheet" data-sheet="workoutName" aria-label="Renomear treino">' +
        renderIcon('pencil', 20) +
        '</button></div><div style="margin-top:8px">';
      workout.ex.forEach(function (exercise) {
        var group =
          exercise.g &&
          workout.ex.filter(function (other) {
            return other.g === exercise.g;
          }).length > 1;
        html +=
          '<div class="plan-exercise' +
          (group ? ' is-superset' : '') +
          '" data-id="' +
          escapeHtml(exercise.id) +
          '"><span class="plan-exercise-order">' +
          escapeHtml(exercise.o) +
          '</span><div><div class="plan-exercise-name">' +
          escapeHtml(exercise.n) +
          '</div><div class="small">' +
          exercise.sets +
          ' × ' +
          (exercise.min === exercise.max ? exercise.min : exercise.min + '-' + exercise.max) +
          (exercise.kind === 'tempo' ? ' s' : '') +
          ' • ' +
          EXERCISE_KIND_LABELS[exercise.kind] +
          (group ? ' • superset' : '') +
          '</div></div><a class="icon-button" href="' +
          Forja.videoSearchUrl(exercise.q || exercise.n + ' execução') +
          '" target="_blank" rel="noopener" aria-label="Ver vídeo de ' +
          escapeHtml(exercise.n) +
          '">' +
          renderIcon('play', 18, INK_COLOR, 2, INK_COLOR) +
          '</a><button class="icon-button" data-action="openSheet" data-sheet="exercise" data-id="' +
          exercise.id +
          '" aria-label="Editar ' +
          escapeHtml(exercise.n) +
          '">' +
          renderIcon('pencil', 20) +
          '</button></div>';
      });
      html +=
        '</div><button class="button ghost" style="margin-top:12px;border-style:dashed;box-shadow:none" data-action="openSheet" data-sheet="exerciseNew">' +
        renderIcon('plus', 20) +
        ' Adicionar exercício</button><div class="small" style="margin-top:12px">Exercícios com o mesmo número de superset (2A e 2B) são feitos em sequência: um, depois o outro, descanso de 1:30 a 2 min.</div></div>';
    }
    html += savedWorkoutsCard();
    return html + '</div>';
  }

  var ForjaScreens = (window.ForjaScreens = window.ForjaScreens || {});
  ForjaScreens.viewPlan = viewPlan;
})();
