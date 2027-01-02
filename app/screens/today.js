/* Tela Hoje. */
(function () {
  'use strict';
  var Forja = window.Forja;
  var context = window.ForjaContext;
  var dayLabel = window.ForjaComponents.dayLabel;
  var escapeHtml = window.ForjaComponents.escapeHtml;
  var formatNumber = window.ForjaComponents.formatNumber;
  var formatTime = window.ForjaComponents.formatTime;
  var INK_COLOR = window.ForjaComponents.INK_COLOR;
  var shortDate = window.ForjaComponents.shortDate;
  var today = window.ForjaComponents.today;
  var KEY_BACKUP_SNOOZE = window.ForjaStorage.KEY_BACKUP_SNOOZE;
  var KEY_LAST_BACKUP = window.ForjaStorage.KEY_LAST_BACKUP;
  var readStorage = window.ForjaStorage.readStorage;
  var activityIcon = window.ForjaComponents.activityIcon;
  var habitIcon = window.ForjaComponents.habitIcon;
  var renderIcon = window.ForjaComponents.renderIcon;
  var segmentedTabs = window.ForjaComponents.segmentedTabs;
  var timeLine = window.ForjaScreens.timeLine;
  var replacedLabel = window.ForjaScreens.replacedLabel;

  /* ---------- HOJE ---------- */
  function renderExerciseBlock(exercise, planKey, turnId) {
    var today = Forja.exerciseToday(context.appState, exercise, context.date);
    var isOpen = context.openOverrides[context.date + exercise.id];
    if (isOpen === undefined) isOpen = exercise.id === turnId;
    var group =
      Forja.workoutOn(context.appState, context.date, planKey).ex.filter(function (other) {
        return other.g && other.g === exercise.g;
      }).length > 1;
    var repsRange = exercise.min === exercise.max ? exercise.min : exercise.min + '-' + exercise.max;
    var unit = exercise.kind === 'tempo' ? ' s' : '';
    var html =
      '<div class="exercise' +
      (isOpen ? ' is-open' : '') +
      '" data-id="' +
      exercise.id +
      '"><button class="exercise-header" data-action="toggleExercise" data-id="' +
      exercise.id +
      '" aria-expanded="' +
      isOpen +
      '">' +
      '<span class="badge' +
      (today.done === exercise.sets ? ' is-complete' : '') +
      '">' +
      escapeHtml(exercise.o) +
      '</span>' +
      '<span class="grow"><span class="exercise-title">' +
      escapeHtml(exercise.n) +
      '</span><br><span class="exercise-meta">' +
      exercise.sets +
      ' × ' +
      repsRange +
      unit +
      (group ? ' • superset' : '') +
      '</span></span>' +
      '<span class="exercise-meta">' +
      today.done +
      '/' +
      exercise.sets +
      '</span><span class="chevron">' +
      renderIcon('chev', 22) +
      '</span></button>';
    if (isOpen) {
      if (today.last) {
        var lastSetsText = today.last.sets
          .map(function (set) {
            return set.r;
          })
          .join(' · ');
        var lastLoad = Forja.workLoad(today.last);
        html +=
          '<div class="small last-session">Última vez (' +
          shortDate(today.last.d) +
          '): ' +
          (exercise.kind === 'kg'
            ? formatNumber(lastLoad) + ' kg × '
            : exercise.kind === 'corpo' && lastLoad > 0
              ? '+' + formatNumber(lastLoad) + ' kg × '
              : '') +
          lastSetsText +
          unit +
          '</div>';
      }
      html += '<div class="sets' + (exercise.sets === 3 ? ' three-sets' : '') + '">';
      for (var index = 0; index < exercise.sets; index++) {
        var completedSet = today.sets[index],
          statusClass = completedSet ? 'is-done' : index === today.active ? 'is-active' : 'is-pending';
        var shownReps = completedSet ? completedSet.r : today.targets[index];
        html +=
          '<div class="set-wrapper"><button class="set ' +
          statusClass +
          '" data-action="toggleSet" data-id="' +
          exercise.id +
          '" data-index="' +
          index +
          '" aria-label="Série ' +
          (index + 1) +
          ': ' +
          (completedSet ? 'feita, ' : 'pendente, ') +
          shownReps +
          (exercise.kind === 'tempo' ? ' segundos' : ' repetições') +
          '"><span class="set-number">Série ' +
          (index + 1) +
          '</span><span class="set-value">' +
          (completedSet ? renderIcon('check', 18, INK_COLOR, 3.2) : '') +
          shownReps +
          (exercise.kind === 'tempo' ? ' S' : ' REPS') +
          '</span><span class="set-xp">+' +
          Forja.XP.set +
          ' XP</span></button><div class="set-status screen-reader-only">' +
          (completedSet ? 'FEITA' : index === today.active ? 'ATIVA' : 'PENDENTE') +
          '</div></div>';
      }
      html += '</div>';
      if (today.suggestion) {
        html +=
          '<div class="suggestion"><button class="button" data-action="applySuggestion" data-id="' +
          exercise.id +
          '">' +
          renderIcon('bolt', 20, '#fff', 2, '#fff') +
          (exercise.kind === 'kg'
            ? 'Subir carga para ' + formatNumber(today.suggestion.load) + ' kg'
            : 'Lastro de +' + formatNumber(today.suggestion.load) + ' kg') +
          ' →</button><div class="small">Você fechou ' +
          exercise.max +
          ' repetições em todas as séries da última vez.</div></div>';
      }
      if (exercise.kind !== 'tempo') {
        html +=
          '<div class="load-row"><span class="caption">' +
          (exercise.kind === 'kg' ? 'Carga' : 'Lastro') +
          '</span><div class="stepper"><button data-action="changeLoad" data-id="' +
          exercise.id +
          '" data-delta="-' +
          (exercise.step || 2.5) +
          '" aria-label="Diminuir">−</button><span class="stepper-value">' +
          (exercise.kind === 'corpo' && !today.load
            ? 'sem'
            : (exercise.kind === 'corpo' ? '+' : '') + formatNumber(today.load) + ' kg') +
          '</span><button data-action="changeLoad" data-id="' +
          exercise.id +
          '" data-delta="' +
          (exercise.step || 2.5) +
          '" aria-label="Aumentar">+</button></div></div>';
      }
      var tipKey = 'tip-' + context.date + exercise.id;
      html +=
        '<details class="tip-box" data-remember="' +
        escapeHtml(tipKey) +
        '"' +
        (context.openSections[tipKey] ? ' open' : '') +
        '><summary>Dica e vídeo</summary><div class="tip">' +
        escapeHtml(exercise.tip) +
        ' <a href="' +
        Forja.videoSearchUrl(exercise.q || exercise.n + ' execução') +
        '" target="_blank" rel="noopener">Ver vídeo</a></div></details>';
      if (planKey === 'X')
        html +=
          '<button class="button ghost small-size ad-hoc-edit" data-action="openSheet" data-sheet="adHocExercise" data-id="' +
          exercise.id +
          '">Editar exercício</button>';
    }
    return html + '</div>';
  }
  function renderRunCard(swap) {
    var log = context.appState.logs[context.date] || {},
      run = log.run || {};
    return (
      '<div class="card today-card"><div class="row" style="align-items:flex-start;gap:8px">' +
      renderIcon('flame', 22) +
      '<h2 class="heading-2 grow">Corrida do dia • semana\u00a0' +
      Forja.runWeek(context.appState, context.date) +
      '</h2></div>' +
      timeLine('run') +
      '<p style="margin:12px 0;font-size:17px;line-height:1.4">' +
      escapeHtml(Forja.runInstructions(context.appState, context.date)) +
      '</p>' +
      '<div class="two-columns" style="margin-bottom:12px"><div class="field"><label for="run-minutes">Minutos</label><input id="run-minutes" data-field="runMinutes" inputmode="decimal" value="' +
      (run.min || '') +
      '" placeholder="30"></div><div class="field"><label for="run-distance">Quilômetros</label><input id="run-distance" data-field="runKilometers" inputmode="decimal" value="' +
      (run.km ? String(run.km).replace('.', ',') : '') +
      '" placeholder="opcional"></div></div>' +
      '<button class="button ' +
      (run.done ? 'yellow' : '') +
      '" data-action="completeRun">' +
      (run.done
        ? renderIcon('check', 20, INK_COLOR, 3) + 'Corrida concluída +' + Forja.XP.run + ' XP'
        : 'Concluir corrida +' + Forja.XP.run + ' XP') +
      '</button>' +
      (swap || '') +
      '</div>'
    );
  }
  function extraRun() {
    var log = context.appState.logs[context.date];
    return !!(log && (log.runOn || (log.run && (log.run.done || log.run.min || log.run.km))));
  }
  /* Botões do treino avulso: incluir exercício, guardar para repetir e voltar ao treino do dia. */
  function adHocActions(custom) {
    var saved = (context.appState.settings.savedWorkouts || []).filter(function (workout) {
        return workout.id === custom.savedId;
      })[0],
      isUpToDate = !!saved && JSON.stringify(saved.ex) === JSON.stringify(custom.ex);
    var html =
      '<div class="stack-8 ad-hoc-actions"><button class="button ghost" data-action="openSheet" data-sheet="adHocExerciseNew">' +
      renderIcon('plus', 20) +
      ' Adicionar exercício</button>';
    if (custom.ex.length)
      html += isUpToDate
        ? '<p class="small ad-hoc-saved">Salvo em Meus treinos.</p>'
        : '<button class="button ghost" data-action="saveAdHoc">' +
          (saved ? 'Atualizar em Meus treinos' : 'Salvar em Meus treinos') +
          '</button>';
    if (!Forja.doneSetsOfPlan(context.appState, context.date, 'X'))
      html +=
        '<button class="button ghost" data-action="cancelAdHoc">Voltar ao treino ' +
        replacedLabel(custom.replaces).replace(/^d[ao] /, '') +
        '</button>';
    return html + '</div>';
  }
  function workoutCard() {
    var key = Forja.workoutFor(context.appState, context.date),
      breakdown = Forja.dayBreakdown(context.appState, context.date);
    var extra = key !== 'R' && extraRun() ? renderRunCard('') : '';
    var swapButton =
      '<button class="button ghost small-size" data-action="openSheet" data-sheet="workoutOfDay" style="margin-top:12px">Trocar treino do dia</button>';
    var schedule = context.appState.settings.schedule;
    var isWeekEmpty = Object.keys(schedule).every(function (weekday) {
      return !schedule[weekday];
    });
    if (!key && isWeekEmpty)
      return (
        '<div class="card"><h2 class="heading-2">Nenhum treino planejado</h2><p class="small" style="margin:8px 0 12px">Escolha em que dias você treina e o que faz em cada um.</p><button class="button" data-action="nav" data-view="plano">Montar meu plano</button>' +
        swapButton +
        '</div>' +
        extra
      );
    var workout = key && key !== 'R' ? Forja.workoutOn(context.appState, context.date, key) : null;
    var isAdHoc = key === 'X' && !!workout;
    var adHocNotice = isAdHoc
      ? '<p class="note-box ad-hoc-notice"><b>Treino avulso</b> no lugar ' + replacedLabel(workout.replaces) + '</p>'
      : '';
    if (workout && !isAdHoc && !workout.ex.length)
      return (
        '<div class="card"><h2 class="heading-2">' +
        escapeHtml(workout.name) +
        '</h2><p class="small" style="margin:8px 0 12px">Este treino ainda não tem exercícios.</p><button class="button" data-action="editWorkoutPlan" data-key="' +
        key +
        '">Adicione exercícios</button>' +
        swapButton +
        '</div>' +
        extra
      );
    if (workout) {
      var doneSets = Forja.doneSetsOfPlan(context.appState, context.date, key),
        totalSets = Forja.plannedSets(context.appState, key, context.date);
      var html =
        '<div class="card today-card workout-card"><div class="row workout-head">' +
        renderIcon('swords', 22) +
        '<div class="grow"><h2 class="heading-2">' +
        escapeHtml(workout.name) +
        '</h2><div class="small">' +
        (isAdHoc ? 'Mesma pontuação dos outros treinos' : escapeHtml(workout.sub)) +
        '</div>' +
        (isAdHoc ? '' : timeLine('train')) +
        '</div><button class="icon-button" data-action="openSheet" data-sheet="workoutOfDay" aria-label="Trocar treino do dia" title="Trocar treino do dia">' +
        renderIcon('swap', 22) +
        '</button></div>' +
        adHocNotice +
        '<div class="row space-between small workout-progress"><span>' +
        doneSets +
        ' de ' +
        totalSets +
        ' séries</span><span>' +
        (breakdown.complete
          ? 'Treino completo: +' + Forja.XP.workout + ' XP'
          : 'Completar: +' + Forja.XP.workout + ' XP') +
        '</span></div><div class="bar small-size"><i data-bar-key="wk" class="' +
        (doneSets ? '' : 'is-zero') +
        '" style="width:' +
        (totalSets ? (doneSets / totalSets) * 100 : 0).toFixed(0) +
        '%"></i></div><div class="exercise-list">';
      var turnId = Forja.exerciseOfTurn(context.appState, key, context.date);
      workout.ex.forEach(function (exercise) {
        html += renderExerciseBlock(exercise, key, turnId);
      });
      return html + '</div>' + (isAdHoc ? adHocActions(workout) : '') + '</div>' + extra;
    }
    if (key === 'R') return renderRunCard(swapButton);
    return (
      '<div class="card"><h2 class="heading-2">Dia de descanso</h2><p class="small" style="margin:8px 0 0">Músculo cresce na recuperação. Durma bem, beba água e caminhe. Se quiser treinar mesmo assim, troque o treino do dia.</p>' +
      swapButton +
      '</div>' +
      extra
    );
  }
  function renderHabitsCard() {
    var goals = context.appState.settings.habits,
      values = Forja.habitValues(context.appState, context.date),
      breakdown = Forja.dayBreakdown(context.appState, context.date),
      XP_VALUES = Forja.XP;
    var checkIcon = renderIcon('check', 16, '#3f8f4f', 3.4);
    function renderButton(options) {
      return (
        '<button class="habit-done' +
        (options.done ? ' is-active' : '') +
        (options.className ? ' ' + options.className : '') +
        '" data-action="' +
        options.action +
        '" data-key="' +
        options.key +
        '"' +
        (options.sheet ? ' data-sheet="' + options.sheet + '"' : '') +
        ' aria-pressed="' +
        !!options.done +
        '" aria-label="' +
        (options.done ? 'Desfazer: ' : 'Concluir: ') +
        options.name +
        '">' +
        '<span class="habit-done-label">' +
        options.label +
        '</span><span class="habit-done-xp">+' +
        options.xp +
        ' XP</span></button>'
      );
    }
    function renderRow(options) {
      var main =
        '<span class="icon-box">' +
        options.icon +
        '</span><span class="habit-body"><span class="habit-name">' +
        options.name +
        (options.done ? checkIcon : '') +
        '</span><span class="habit-value">' +
        options.subtitle +
        '</span>' +
        (options.percent === undefined
          ? ''
          : '<span class="bar small-size"><i data-bar-key="h-' +
            options.key +
            '" class="' +
            (options.percent > 0 ? '' : 'is-zero') +
            '" style="width:' +
            Math.max(0, Math.min(100, options.percent)).toFixed(0) +
            '%;background:' +
            options.color +
            '"></i></span>') +
        '</span>';
      options.label = options.label || (options.done ? renderIcon('check', 18, '#fff', 3.4) + 'Feito' : 'Concluir');
      options.action = options.action || 'completeHabit';
      return (
        '<div class="habit-row' +
        (options.done ? ' is-done' : '') +
        '" data-key="' +
        options.key +
        '">' +
        (options.tapSheet
          ? '<button class="habit-main" data-action="openSheet" data-sheet="' +
            options.tapSheet +
            '" data-key="' +
            options.key +
            '" aria-label="Ajustar ' +
            options.name +
            '">' +
            main +
            '</button>'
          : '<div class="habit-main">' + main + '</div>') +
        renderButton(options) +
        '</div>'
      );
    }
    var html = '<div class="card today-card" id="day-habits"><h2 class="screen-reader-only">Hábitos do dia</h2>';
    function percentOfTarget(value, target) {
      return Math.min(100, (value / target) * 100);
    }
    var isHabitDone = function (key) {
      return Forja.habitDone(context.appState, context.date, key);
    };
    var builtinRows = {
      water: function () {
        return {
          name: 'Água',
          subtitle: formatNumber((values.water || 0) / 1000) + ' L / ' + formatNumber(goals.water) + ' L',
          percent: percentOfTarget(values.water || 0, goals.water * 1000),
          color: 'var(--teal)',
          icon: habitIcon('water'),
          tapSheet: 'habit',
        };
      },
      protein: function () {
        return {
          name: 'Proteína',
          subtitle: formatNumber(values.protein || 0, 0) + ' g / ' + formatNumber(goals.protein, 0) + ' g',
          percent: percentOfTarget(values.protein || 0, goals.protein),
          color: 'var(--green)',
          icon: habitIcon('protein'),
          tapSheet: 'habit',
        };
      },
      sleep: function () {
        return {
          name: 'Sono',
          subtitle: formatNumber(values.sleep || 0) + ' h / ' + formatNumber(goals.sleep) + ' h',
          percent: percentOfTarget(values.sleep || 0, goals.sleep),
          color: 'var(--violet)',
          icon: habitIcon('sleep'),
          tapSheet: 'habit',
        };
      },
      steps: function () {
        return {
          name: 'Passos',
          subtitle: formatNumber(values.steps || 0, 0) + ' / ' + formatNumber(goals.steps, 0),
          percent: percentOfTarget(values.steps || 0, goals.steps),
          color: 'var(--gold)',
          icon: habitIcon('steps'),
          tapSheet: 'habit',
        };
      },
      ice: function () {
        return { name: 'Banho gelado', subtitle: 'Água fria, sem negociar', icon: habitIcon('ice') };
      },
    };
    context.appState.settings.habitDefs.forEach(function (definition) {
      if (!definition.on) return;
      var rowOptions = builtinRows[definition.id]
        ? builtinRows[definition.id]()
        : { name: escapeHtml(definition.name), subtitle: 'Sim ou não', icon: renderIcon('check', 28, INK_COLOR, 2) };
      rowOptions.key = definition.id;
      rowOptions.done = isHabitDone(definition.id);
      rowOptions.xp = XP_VALUES.habit;
      html += renderRow(rowOptions);
    });
    Forja.dayActivities(context.appState, context.date).forEach(function (activityRow) {
      var subtitle =
        (activityRow.time ? formatTime(activityRow.time) : 'Sem horário') +
        (activityRow.extra ? ' • extra de hoje' : '') +
        (activityRow.removed ? ' • atividade removida' : '');
      html += renderRow({
        key: activityRow.id,
        name: escapeHtml(activityRow.name),
        subtitle: subtitle,
        done: activityRow.done,
        icon: activityIcon(activityRow.icon),
        xp: activityRow.xp,
        action: 'completeActivity',
      });
    });
    var weighings = context.appState.weights.filter(function (entry) {
      return entry.d === context.date;
    })[0];
    html += renderRow({
      key: 'weight',
      name: 'Peso de hoje',
      subtitle: weighings ? 'Registrado' : 'Pese-se em jejum',
      done: !!weighings,
      icon: renderIcon('scale', 28, INK_COLOR, 2),
      xp: XP_VALUES.weigh,
      action: 'openSheet',
      tapSheet: 'weight',
      className: 'is-weight',
      label: weighings ? formatNumber(weighings.kg) + ' kg' : 'Registrar',
    }).replace(
      'data-action="openSheet" data-key="weight"',
      'data-action="openSheet" data-sheet="weight" data-key="weight"',
    );
    if (!breakdown.habitTotal)
      return (
        html +
        '<p class="small" style="margin:12px 0 8px">Nenhum hábito ligado.</p><button class="button ghost small-size" style="width:100%" data-action="nav" data-view="ajustes">Escolher hábitos em Ajustes</button></div>'
      );
    html +=
      '<div class="small habits-foot">Toque no hábito para lançar parcial · ' +
      (breakdown.allHabits ? 'bônus' : 'todos:') +
      ' +' +
      XP_VALUES.allHabits +
      ' XP</div></div>';
    return html;
  }
  function backupNotice(xpMap) {
    var lastBackup = readStorage(KEY_LAST_BACKUP);
    if (context.backupShown === null)
      context.backupShown = Forja.backupDue(
        context.appState,
        today(),
        lastBackup,
        readStorage(KEY_BACKUP_SNOOZE),
        xpMap,
      );
    if (!context.backupShown || context.appState.settings.demo) return '';
    return (
      '<div class="note-box backup-notice">Seus registros só existem neste aparelho. ' +
      (lastBackup
        ? 'Último backup em ' + shortDate(lastBackup) + '/' + lastBackup.slice(0, 4) + '.'
        : 'Você ainda não exportou um backup.') +
      '<div class="row" style="margin-top:8px;flex-wrap:wrap"><button class="button ghost small-size grow" data-action="exportBackup">Exportar agora</button><button class="button ghost small-size grow" data-action="snoozeBackupNotice">Lembrar em 7 dias</button></div></div>'
    );
  }
  /* Seção escolhida à mão; sem escolha, Treino, ou Hábitos quando o dia não tem treino. */
  function todaySection() {
    if (context.todaySection) return context.todaySection;
    return Forja.workoutFor(context.appState, context.date) || extraRun() ? 'workout' : 'habits';
  }
  function sectionTabs(section) {
    var breakdown = Forja.dayBreakdown(context.appState, context.date);
    return segmentedTabs(
      [
        ['workout', 'Treino'],
        [
          'habits',
          'Hábitos' + (breakdown.habitTotal ? ' ' + breakdown.habits.length + '/' + breakdown.habitTotal : ''),
        ],
      ],
      { current: section, action: 'selectTodaySection', className: 'today-sections', groupLabel: 'Seções do dia' },
    );
  }
  function viewToday() {
    var xpMap = Forja.xpByDate(context.appState),
      isToday = context.date === today(),
      section = todaySection();
    var html = '<div class="screen today">';
    html +=
      '<div class="date-bar' +
      (isToday ? '' : ' is-past') +
      '"><button class="icon-button" data-action="changeDay" data-delta="-1" aria-label="Dia anterior">' +
      renderIcon('left', 22) +
      '</button><div class="date-bar-label">' +
      (isToday ? 'Hoje • ' : '') +
      dayLabel(context.date) +
      '<div class="small" style="font-family:var(--body-font);text-transform:none;font-weight:400">+' +
      formatNumber(Forja.dayBreakdown(context.appState, context.date).total, 0) +
      ' XP no dia</div>' +
      (isToday
        ? ''
        : '<div class="past-label">Editando dia anterior</div><button class="button small-size" data-action="goToday">Voltar para hoje</button>') +
      '</div><button class="icon-button" data-action="changeDay" data-delta="1" aria-label="Próximo dia"' +
      (context.date >= today() ? ' disabled' : '') +
      '>' +
      renderIcon('right', 22) +
      '</button></div>';
    if (context.appState.settings.demo)
      html +=
        '<div class="note-box is-demo">Dados de exemplo. O que você marcar aqui não é guardado.<button class="button ghost small-size" style="margin-top:8px;width:100%" data-action="exitDemo">Voltar aos meus dados</button></div>';
    if (context.corrupt)
      html +=
        '<div class="note-box" role="alert">Seus dados salvos não puderam ser lidos. Guardamos uma cópia do texto original neste aparelho (baixe em Ajustes, Seus dados). Você pode importar um backup ou começar do zero; nada é apagado até você registrar algo novo.</div>';
    if (context.memoryOnly)
      html +=
        '<div class="note-box">Este navegador não permite guardar dados. O que você registrar vale só até fechar a página.</div>';
    html += sectionTabs(section) + backupNotice(xpMap);
    html += section === 'habits' ? renderHabitsCard() : workoutCard();
    return html + '</div>';
  }

  var ForjaScreens = (window.ForjaScreens = window.ForjaScreens || {});
  ForjaScreens.viewToday = viewToday;
})();
