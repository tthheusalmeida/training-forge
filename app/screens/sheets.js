/* Conteúdo das folhas que sobem de baixo. */
(function () {
  'use strict';
  var sheetFrame = window.ForjaComponents.sheetFrame;
  var switchRow = window.ForjaComponents.switchRow;
  var Forja = window.Forja;
  var context = window.ForjaContext;
  var dayLabel = window.ForjaComponents.dayLabel;
  var escapeHtml = window.ForjaComponents.escapeHtml;
  var formatDecimal = window.ForjaComponents.formatDecimal;
  var formatNumber = window.ForjaComponents.formatNumber;
  var shortDate = window.ForjaComponents.shortDate;
  var WEEKDAY_NAMES = window.ForjaComponents.WEEKDAY_NAMES;
  var WEEKDAY_SHORT_NAMES = window.ForjaComponents.WEEKDAY_SHORT_NAMES;
  var hasData = window.ForjaStorage.hasData;
  var KEY_PREVIOUS_AT = window.ForjaStorage.KEY_PREVIOUS_AT;
  var readStorage = window.ForjaStorage.readStorage;
  var realState = window.ForjaStorage.realState;
  var activityIcon = window.ForjaComponents.activityIcon;
  var HABIT_ICON_NAMES = window.ForjaComponents.HABIT_ICON_NAMES;
  var field = window.ForjaComponents.field;
  var stepper = window.ForjaComponents.stepper;
  var itemOf = window.ForjaScreens.itemOf;
  var exDetail = window.ForjaScreens.exDetail;

  function weekdayActivities(weekday) {
    return context.appState.settings.activities
      .map(function (activity) {
        return switchRow('weekday-activity-' + activity.id, activity.name, activity.days.indexOf(weekday) >= 0, {
          'data-action': 'toggleWeekdayActivity',
          'data-weekday': weekday,
          'data-id': activity.id,
        });
      })
      .join('');
  }
  function extrasHtml() {
    var log = context.appState.logs[context.date] || {},
      scheduledIds = Forja.activityIdsOn(context.appState, context.date),
      html = '';
    context.appState.settings.activities.forEach(function (activity) {
      if (!activity.on || scheduledIds.indexOf(activity.id) >= 0 || (log.acts && log.acts[activity.id])) return;
      var isAdded = (log.actOn || []).indexOf(activity.id) >= 0;
      html +=
        '<button class="button ghost" data-action="' +
        (isAdded ? 'delExtra' : 'addExtra') +
        '" data-id="' +
        activity.id +
        '">' +
        (isAdded ? 'Tirar ' : 'Adicionar atividade extra: ') +
        escapeHtml(activity.name) +
        (isAdded ? ' de hoje' : '') +
        '</button>';
    });
    return html;
  }
  function activityForm(activity, id) {
    var iconOptions = Forja.ACTIVITY_ICONS.map(function (iconName) {
      return (
        '<button type="button" role="radio" aria-checked="' +
        (activity.icon === iconName) +
        '" data-action="chooseActivityIcon" data-icon="' +
        iconName +
        '" aria-label="' +
        HABIT_ICON_NAMES[iconName] +
        '" style="' +
        (activity.icon === iconName ? 'background:var(--yellow)' : '') +
        '">' +
        activityIcon(iconName) +
        '</button>'
      );
    }).join('');
    var weekdayButtons = window.ForjaComponents.WEEK_ORDER.map(function (weekday) {
      return (
        '<button type="button" data-action="toggleActivityDay" data-weekday="' +
        weekday +
        '" aria-pressed="' +
        (activity.days.indexOf(weekday) >= 0) +
        '" aria-label="' +
        WEEKDAY_NAMES[weekday] +
        '">' +
        WEEKDAY_SHORT_NAMES[weekday] +
        '</button>'
      );
    }).join('');
    return (
      '<h2 class="heading-2">' +
      (id ? 'Editar atividade' : 'Nova atividade') +
      '</h2>' +
      field('activity-name', 'Nome', activity.name, 'maxlength="24" autocomplete="off"') +
      '<div class="field"><label id="activity-icon-label">Ícone</label><div class="quick-options" role="radiogroup" aria-labelledby="activity-icon-label">' +
      iconOptions +
      '</div></div>' +
      '<div class="field"><label id="activity-days-label">Dias</label><div class="quick-options" role="group" aria-labelledby="activity-days-label">' +
      weekdayButtons +
      '</div></div>' +
      '<div class="two-columns">' +
      field('activity-time', 'Início', activity.time || '', 'type="time"') +
      field('activity-end', 'Fim (opcional)', activity.end || '', 'type="time"') +
      '</div>' +
      '<div class="two-columns">' +
      field('activity-lead', 'Avisar antes (min)', activity.remind.lead, 'inputmode="numeric"') +
      field('activity-xp', 'XP', activity.xp, 'inputmode="numeric"') +
      '</div>' +
      switchRow('switch-remind', 'Avisar no horário', activity.remind.on, {
        'data-action': 'toggleActivityFlag',
        'data-field': 'remind',
      }) +
      switchRow('switch-streak', 'Conta para a sequência', activity.streak, {
        'data-action': 'toggleActivityFlag',
        'data-field': 'streak',
      }) +
      '<div class="small">Ao marcar, o XP fica gravado: mudar o valor depois não altera dias já marcados. Atividades novas não quebram a sequência se você perder.</div>' +
      '<div id="activity-error" class="small" role="alert" style="color:var(--red-dark);min-height:18px"></div>' +
      '<button class="button" data-action="saveActivity" data-id="' +
      (id || '') +
      '">Salvar</button>' +
      (id
        ? '<button class="button danger" data-action="openSheet" data-sheet="activityDelete" data-id="' +
          id +
          '">Remover atividade</button>'
        : '') +
      '<button class="button ghost" data-action="closeSheet">Cancelar</button>'
    );
  }
  /* Entrada para o treino avulso, dentro de "Trocar treino do dia". */
  function adHocEntry() {
    var state = context.appState,
      key = Forja.workoutFor(state, context.date);
    if (!Forja.canStartAdHoc(state, context.date))
      return (
        '<p class="small">' +
        (key === 'X'
          ? 'O treino avulso de hoje já começou.'
          : 'O treino deste dia já foi completado: o avulso não entra no lugar dele.') +
        '</p>'
      );
    var replaced = key === 'X' ? state.logs[context.date].custom.replaces : key;
    return (
      '<button class="button ghost" data-action="openSheet" data-sheet="adHoc">Treino avulso, no lugar ' +
      window.ForjaScreens.replacedLabel(replaced) +
      '</button>'
    );
  }
  function sheetHtml() {
    var current = context.sheet,
      html = '';
    if (current.name === 'series') {
      var setExercise = Forja.exerciseOn(context.appState, context.date, current.id),
        today = Forja.exerciseToday(context.appState, setExercise, context.date),
        currentSet = today.sets[current.index];
      var kind = setExercise.kind;
      html =
        '<h2 class="heading-2">' +
        escapeHtml(setExercise.n) +
        ' • série ' +
        (current.index + 1) +
        '</h2>' +
        stepper(
          'set-reps',
          currentSet ? currentSet.r : today.targets[current.index],
          1,
          kind === 'tempo' ? 'Segundos' : 'Repetições',
        ) +
        (kind !== 'tempo'
          ? stepper(
              'set-load',
              currentSet ? currentSet.l || 0 : today.load,
              setExercise.step || 2.5,
              kind === 'kg' ? 'Carga (kg)' : 'Lastro (kg)',
            )
          : '') +
        '<button class="button" data-action="saveSet">Salvar</button><button class="button danger" data-action="undoSet">Desfazer série</button>';
    } else if (current.name === 'habit') {
      var habitKey = current.key,
        values = Forja.habitValues(context.appState, context.date),
        goals = context.appState.settings.habits;
      var titles = {
        water: [
          'Água',
          'ml',
          values.water || 0,
          [
            ['-250', -250],
            ['+250', 250],
            ['+500', 500],
            ['+1 L', 1000],
          ],
        ],
        protein: [
          'Proteína',
          'g',
          values.protein || 0,
          [
            ['-10', -10],
            ['+10', 10],
            ['+25', 25],
            ['+50', 50],
          ],
        ],
        sleep: [
          'Sono',
          'horas',
          values.sleep || 0,
          [
            ['-0,5', -0.5],
            ['+0,5', 0.5],
            ['+1', 1],
          ],
        ],
        steps: [
          'Passos',
          'passos',
          values.steps || 0,
          [
            ['-1.000', -1000],
            ['+1.000', 1000],
            ['+2.500', 2500],
          ],
        ],
      }[habitKey];
      var goal = {
        water: formatNumber(goals.water) + ' L',
        protein: goals.protein + ' g',
        sleep: goals.sleep + ' h',
        steps: formatNumber(goals.steps, 0),
      }[habitKey];
      html =
        '<h2 class="heading-2">' +
        titles[0] +
        '</h2><div class="small">Meta do dia: ' +
        goal +
        '</div>' +
        field('habit-amount', titles[0] + ' (' + titles[1] + ')', formatDecimal(titles[2]), 'inputmode="decimal"') +
        '<div class="quick-options">' +
        titles[3]
          .map(function (amount) {
            return (
              '<button data-action="addHabitAmount" data-key="' +
              habitKey +
              '" data-delta="' +
              amount[1] +
              '">' +
              amount[0] +
              '</button>'
            );
          })
          .join('') +
        '</div><button class="button" data-action="saveHabit" data-key="' +
        habitKey +
        '">Salvar</button>';
    } else if (current.name === 'weight') {
      var recentWeighings =
          context.appState.weights.filter(function (entry) {
            return entry.d === context.date;
          })[0] || {},
        lastWeighing = context.appState.weights[context.appState.weights.length - 1] || {};
      html =
        '<h2 class="heading-2">Peso • ' +
        dayLabel(context.date) +
        '</h2><div class="small">Pese em jejum, depois de ir ao banheiro. Olhe a média da semana, não o dia. Gordura e cintura são opcionais.</div>' +
        '<div class="three-columns">' +
        field(
          'weigh-weight',
          'Peso (kg)',
          formatDecimal(recentWeighings.kg || lastWeighing.kg),
          'inputmode="decimal" placeholder="' + formatDecimal(context.appState.settings.w0) + '"',
        ) +
        field(
          'weigh-body-fat',
          'Gordura (%)',
          formatDecimal(recentWeighings.bf || ''),
          'inputmode="decimal" placeholder="–"',
        ) +
        field(
          'weigh-waist',
          'Cintura (cm)',
          formatDecimal(recentWeighings.waist || ''),
          'inputmode="decimal" placeholder="–"',
        ) +
        '</div><div id="weight-error" class="small" role="alert" style="color:var(--red-dark)" hidden></div><button class="button" data-action="saveWeight">Salvar +' +
        Forja.XP.weigh +
        ' XP</button>' +
        (recentWeighings.kg
          ? '<button class="button danger" data-action="deleteWeight">Remover registro</button>'
          : '');
    } else if (current.name === 'workoutOfDay') {
      var todayWorkoutKey = Forja.workoutFor(context.appState, context.date);
      function option(key, label) {
        return (
          '<button class="button ' +
          (todayWorkoutKey === key ? 'yellow' : 'ghost') +
          '" data-action="chooseWorkout" data-key="' +
          (key || '') +
          '">' +
          label +
          '</button>'
        );
      }
      html =
        '<h2 class="heading-2">Treino de ' +
        dayLabel(context.date) +
        '</h2>' +
        option('A', 'A • ' + escapeHtml(context.appState.plan.A.sub)) +
        option('B', 'B • ' + escapeHtml(context.appState.plan.B.sub)) +
        option('C', 'C • ' + escapeHtml(context.appState.plan.C.sub)) +
        option('R', 'Corrida') +
        option(null, 'Descanso') +
        adHocEntry() +
        (todayWorkoutKey !== 'R' &&
        !(
          context.appState.logs[context.date] &&
          context.appState.logs[context.date].run &&
          (context.appState.logs[context.date].run.done ||
            context.appState.logs[context.date].run.min ||
            context.appState.logs[context.date].run.km)
        )
          ? '<button class="button ghost" data-action="toggleRunForDay">' +
            (context.appState.logs[context.date] && context.appState.logs[context.date].runOn
              ? 'Tirar a corrida de hoje'
              : 'Também registrar corrida hoje') +
            '</button>'
          : '') +
        extrasHtml();
    } else if (current.name === 'weekday') {
      var pickedWeekday = current.weekday,
        scheduledKey = context.appState.settings.schedule[pickedWeekday];
      function weekdayOption(key, label) {
        return (
          '<button class="button small-size ' +
          (scheduledKey === key ? 'yellow' : 'ghost') +
          '" style="flex:1" data-action="setWeekdayWorkout" data-weekday="' +
          pickedWeekday +
          '" data-key="' +
          (key || '') +
          '">' +
          label +
          '</button>'
        );
      }
      html =
        '<h2 class="heading-2">' +
        WEEKDAY_NAMES[pickedWeekday] +
        '</h2><div class="row" style="flex-wrap:wrap">' +
        weekdayOption('A', 'A') +
        weekdayOption('B', 'B') +
        weekdayOption('C', 'C') +
        weekdayOption('R', 'Corrida') +
        weekdayOption(null, 'Descanso') +
        '</div>' +
        weekdayActivities(pickedWeekday) +
        '<button class="button ghost" data-action="closeSheet">Fechar</button>';
    } else if (current.name === 'adHoc') {
      var savedWorkouts = context.appState.settings.savedWorkouts || [];
      var todayKey = Forja.workoutFor(context.appState, context.date);
      html =
        '<h2 class="heading-2">Treino avulso</h2><p class="note-box">Entra <b>no lugar ' +
        window.ForjaScreens.replacedLabel(
          todayKey === 'X' ? context.appState.logs[context.date].custom.replaces : todayKey,
        ) +
        '</b> neste dia. A pontuação é a mesma.</p>' +
        (savedWorkouts.length
          ? '<p class="caption">Meus treinos</p>' +
            savedWorkouts
              .map(function (saved) {
                return (
                  '<button class="button ghost" data-action="startAdHoc" data-id="' +
                  saved.id +
                  '">' +
                  escapeHtml(saved.name) +
                  '</button>'
                );
              })
              .join('')
          : '') +
        field('ad-hoc-name', 'Nome do treino novo', '', 'maxlength="40" autocomplete="off" placeholder="L-sit"') +
        '<button class="button" data-action="startAdHoc">Começar</button>';
    } else if (current.name === 'removeSavedWorkout') {
      var removed = (context.appState.settings.savedWorkouts || []).filter(function (saved) {
        return saved.id === current.id;
      })[0];
      html =
        '<h2 class="heading-2">Remover de Meus treinos?</h2><p class="small">' +
        escapeHtml(removed ? removed.name : '') +
        '. Os dias em que você fez esse treino não mudam.</p><button class="button danger" data-action="confirmRemoveSavedWorkout" data-id="' +
        current.id +
        '">Remover</button><button class="button ghost" data-action="closeSheet">Cancelar</button>';
    } else if (current.name === 'exerciseRename') {
      html =
        '<h2 class="heading-2">Mudou o nome</h2><p class="small">Esse exercício já tem séries registradas. O que é <b>' +
        escapeHtml(current.values.n) +
        '</b>?</p><button class="button" data-action="confirmExerciseName" data-key="same">O mesmo exercício, só corrigi o nome</button>' +
        '<button class="button ghost" data-action="confirmExerciseName" data-key="new">Outro exercício (começa histórico novo)</button>';
    } else if (
      current.name === 'exercise' ||
      current.name === 'exerciseNew' ||
      current.name === 'adHocExercise' ||
      current.name === 'adHocExerciseNew'
    ) {
      var isAdHocForm = current.name.indexOf('adHoc') === 0,
        isEditing = current.name === 'exercise' || current.name === 'adHocExercise';
      var editedExercise = isEditing
        ? isAdHocForm
          ? Forja.exerciseOn(context.appState, context.date, current.id)
          : Forja.currentExercise(context.appState, current.id)
        : { n: '', o: '', sets: 3, min: 8, max: 12, kind: 'kg', load: 0, g: '', tip: '', q: '' };
      html =
        '<h2 class="heading-2">' +
        (isEditing ? 'Editar exercício' : 'Novo exercício') +
        '</h2>' +
        field('exercise-name', 'Nome', editedExercise.n, 'maxlength="60"') +
        '<div class="three-columns">' +
        field('exercise-order', 'Ordem', editedExercise.o, 'maxlength="4" placeholder="2A"') +
        field('exercise-sets', 'Séries', editedExercise.sets, 'inputmode="numeric"') +
        field('exercise-superset', 'Superset', editedExercise.g, 'maxlength="2" placeholder="2"') +
        '</div><div class="two-columns">' +
        field('exercise-min-reps', 'Repetições (mín.)', editedExercise.min, 'inputmode="numeric"') +
        field('exercise-max-reps', 'Repetições (máx.)', editedExercise.max, 'inputmode="numeric"') +
        '</div><div class="two-columns"><div class="field"><label for="exercise-kind">Tipo</label><select id="exercise-kind"><option value="kg"' +
        (editedExercise.kind === 'kg' ? ' selected' : '') +
        '>Com carga</option><option value="corpo"' +
        (editedExercise.kind === 'corpo' ? ' selected' : '') +
        '>Peso do corpo</option><option value="tempo"' +
        (editedExercise.kind === 'tempo' ? ' selected' : '') +
        '>Por tempo</option></select></div>' +
        field('exercise-load', 'Carga inicial (kg)', editedExercise.load, 'inputmode="decimal"') +
        '</div><div class="field"><label for="exercise-tip">Como fazer</label><textarea id="exercise-tip">' +
        escapeHtml(editedExercise.tip) +
        '</textarea></div><button class="button" data-action="saveExercise" data-id="' +
        (current.id || '') +
        '">Salvar</button>' +
        (current.name === 'adHocExercise' &&
        !((context.appState.logs[context.date].sets || {})[current.id] || []).some(Boolean)
          ? '<button class="button danger" data-action="removeAdHocExercise" data-id="' +
            current.id +
            '">Remover exercício</button>'
          : '') +
        (current.name === 'exercise'
          ? '<div class="two-columns"><button class="button ghost small-size" data-action="moveExercise" data-id="' +
            current.id +
            '" data-delta="-1">Subir na lista</button><button class="button ghost small-size" data-action="moveExercise" data-id="' +
            current.id +
            '" data-delta="1">Descer na lista</button></div><button class="button danger" data-action="openSheet" data-sheet="exerciseDelete" data-id="' +
            current.id +
            '">Remover exercício</button>'
          : '');
    } else if (current.name === 'exerciseDelete') {
      var found = Forja.currentExercise(context.appState, current.id);
      html =
        '<h2 class="heading-2">Remover exercício?</h2><p class="small">' +
        escapeHtml(found ? found.n : '') +
        ' sai do treino. As séries que você já registrou continuam guardadas no histórico.</p><button class="button danger" data-action="confirmDeleteExercise" data-id="' +
        current.id +
        '">Remover</button><button class="button ghost" data-action="closeSheet">Cancelar</button>';
    } else if (current.name === 'restore') {
      var previousAt = readStorage(KEY_PREVIOUS_AT);
      var warning = ' Os dados de agora ficam guardados no lugar, então dá para desfazer.';
      if (context.appState.settings.demo)
        warning =
          ' Os dados de exemplo são descartados.' +
          (hasData(realState())
            ? ' Os seus, de antes do exemplo, ficam guardados no lugar, então dá para desfazer.'
            : '');
      html =
        '<h2 class="heading-2">Restaurar versão anterior?</h2><p class="small">Volta para a cópia guardada automaticamente' +
        (previousAt ? ' em ' + shortDate(previousAt) : '') +
        '.' +
        warning +
        '</p><button class="button" data-action="confirmRestore">Restaurar</button><button class="button ghost" data-action="closeSheet">Cancelar</button>';
    } else if (current.name === 'importError') {
      html =
        '<h2 class="heading-2">' +
        escapeHtml(current.title || 'Não foi possível importar') +
        '</h2><p class="small">' +
        escapeHtml(current.message) +
        (current.title ? '' : ' Seus dados atuais não foram alterados.') +
        '</p><button class="button ghost" data-action="closeSheet">Fechar</button>';
    } else if (current.name === 'backupText') {
      html =
        '<h2 class="heading-2">' +
        escapeHtml(current.title || 'Backup como texto') +
        '</h2><p class="small">Se o download não funcionar, copie o texto abaixo e cole em um arquivo ou em uma nota.</p><div class="field"><label for="backup-text">Conteúdo</label><textarea id="backup-text" readonly rows="6">' +
        escapeHtml(current.text != null ? current.text : JSON.stringify(context.appState)) +
        '</textarea></div><button class="button" data-action="copyText">Copiar</button><button class="button ghost" data-action="closeSheet">Fechar</button>';
    } else if (current.name === 'workoutName') {
      var workout = context.appState.plan[context.planTab];
      html =
        '<h2 class="heading-2">Renomear treino</h2>' +
        field('workout-name', 'Nome', workout.name) +
        field('workout-subtitle', 'Foco', workout.sub) +
        '<button class="button" data-action="saveWorkoutName">Salvar</button>';
    } else if (current.name === 'reminder') {
      var reminder = itemOf(current.id),
        derived = reminder.id === 'train' || reminder.id === 'run';
      html =
        '<h2 class="heading-2">' +
        escapeHtml(reminder.label) +
        '</h2><div class="field"><label for="reminder-time">' +
        (derived ? 'Horário de início' : 'Horário') +
        '</label><input id="reminder-time" type="time" value="' +
        reminder.time +
        '"></div>' +
        (derived
          ? '<div class="field"><label for="reminder-lead">Avisar antes (min)</label><input id="reminder-lead" inputmode="numeric" value="' +
            (reminder.lead || 0) +
            '"></div><div class="small">Os dias vêm do cronograma do Plano.</div>'
          : '<div class="field"><label>Dias</label><div class="quick-options">' +
            window.ForjaComponents.WEEK_ORDER.map(function (weekday) {
              return (
                '<button type="button" data-action="toggleReminderDay" data-id="' +
                reminder.id +
                '" data-weekday="' +
                weekday +
                '" aria-pressed="' +
                (reminder.days.indexOf(weekday) >= 0) +
                '" style="' +
                (reminder.days.indexOf(weekday) >= 0 ? 'background:var(--yellow)' : '') +
                '">' +
                WEEKDAY_SHORT_NAMES[weekday] +
                '</button>'
              );
            }).join('') +
            '</div></div>') +
        '<button class="button" data-action="saveReminder" data-id="' +
        reminder.id +
        '">Salvar</button>';
    } else if (current.name === 'activity') {
      var existing = current.id ? Forja.activityById(context.appState, current.id) : null;
      html = activityForm(
        existing
          ? JSON.parse(JSON.stringify(existing))
          : {
              name: '',
              icon: 'fist',
              days: [],
              time: null,
              end: null,
              remind: { on: false, lead: 30 },
              xp: 150,
              streak: false,
            },
        current.id,
      );
    } else if (current.name === 'activityDelete') {
      var editedActivity = Forja.activityById(context.appState, current.id);
      html =
        '<h2 class="heading-2">Remover atividade?</h2><p class="small">' +
        escapeHtml(editedActivity ? editedActivity.name : '') +
        ' sai da sua rotina e dos lembretes. O XP já ganho continua valendo e os dias marcados mantêm o nome.</p><button class="button danger" data-action="confirmDeleteActivity" data-id="' +
        current.id +
        '">Remover</button><button class="button ghost" data-action="closeSheet">Cancelar</button>';
    } else if (current.name === 'habitDefinition') {
      var editedDefinition = current.id
        ? context.appState.settings.habitDefs.filter(function (definition) {
            return definition.id === current.id;
          })[0]
        : null;
      html =
        '<h2 class="heading-2">' +
        (editedDefinition ? 'Editar hábito' : 'Novo hábito') +
        '</h2>' +
        field(
          'habit-name',
          'Nome',
          editedDefinition ? editedDefinition.name : '',
          'maxlength="24" autocomplete="off"',
        ) +
        '<div class="small">Hábito de sim ou não: um toque conclui e vale +' +
        Forja.XP.habit +
        ' XP.</div><div id="habit-error" class="small" role="alert" style="color:var(--red-dark);min-height:18px"></div><button class="button" data-action="saveHabitDefinition" data-id="' +
        (current.id || '') +
        '">Salvar</button>' +
        (editedDefinition
          ? '<button class="button danger" data-action="openSheet" data-sheet="habitDefinitionDelete" data-id="' +
            current.id +
            '">Apagar hábito</button>'
          : '') +
        '<button class="button ghost" data-action="closeSheet">Cancelar</button>';
    } else if (current.name === 'habitDefinitionDelete') {
      var removedDefinition = context.appState.settings.habitDefs.filter(function (definition) {
        return definition.id === current.id;
      })[0];
      html =
        '<h2 class="heading-2">Apagar hábito?</h2><p class="small">' +
        escapeHtml(removedDefinition ? removedDefinition.name : '') +
        ' some de Hoje. O XP dos dias passados continua valendo.</p><button class="button danger" data-action="confirmDeleteHabitDefinition" data-id="' +
        current.id +
        '">Apagar</button><button class="button ghost" data-action="closeSheet">Cancelar</button>';
    } else if (current.name === 'exerciseHistory') {
      html = exDetail(current.id);
    } else if (current.name === 'history') {
      var dates = Forja.xpByDate(context.appState),
        sortedDates = Object.keys(dates).sort().reverse();
      html = '<h2 class="heading-2">Histórico completo</h2>';
      if (!sortedDates.length) html += '<div class="empty">Nada registrado ainda.</div>';
      sortedDates.forEach(function (logDate) {
        var breakdown = Forja.dayBreakdown(context.appState, logDate),
          workoutKey = Forja.workoutFor(context.appState, logDate),
          parts = [];
        if (breakdown.sets)
          parts.push(breakdown.sets + ' séries' + (workoutKey && workoutKey !== 'R' ? ' (' + workoutKey + ')' : ''));
        if (breakdown.run) parts.push('corrida');
        breakdown.acts.forEach(function (activity) {
          parts.push(escapeHtml(activity.n));
        });
        if (breakdown.habits.length) {
          parts.push(breakdown.habits.length + '/' + breakdown.habitTotal + ' hábitos');
          context.appState.settings.habitDefs.forEach(function (definition) {
            if (definition.type === 'bool' && breakdown.habits.indexOf(definition.id) >= 0)
              parts.push(escapeHtml(definition.name));
          });
        }
        if (breakdown.weigh) {
          var weighings = context.appState.weights.filter(function (entry) {
            return entry.d === logDate;
          })[0];
          parts.push(formatNumber(weighings.kg) + ' kg');
        }
        html +=
          '<button class="habit" style="grid-template-columns:1fr auto" data-action="pickDay" data-date="' +
          logDate +
          '"><div><div class="habit-name">' +
          dayLabel(logDate) +
          '</div><div class="small">' +
          (parts.join(' • ') || 'sem registro') +
          '</div></div><span class="chip is-yellow">+' +
          formatNumber(breakdown.total, 0) +
          ' XP</span></button>';
      });
      html += '<button class="button ghost" data-action="closeSheet">Fechar</button>';
    } else if (current.name === 'demo') {
      html =
        '<h2 class="heading-2">Ver o app cheio (dados fictícios)</h2><p class="small">Isto substitui o que você registrou por 9 semanas de dados fictícios, só para ver o app cheio. Exporte um backup antes se já tem dados seus.</p><button class="button" data-action="confirmDemo">Carregar dados fictícios</button><button class="button ghost" data-action="closeSheet">Cancelar</button>';
    } else if (current.name === 'wipe') {
      html =
        '<h2 class="heading-2">Apagar tudo?</h2><p class="small">Treinos, pesos, hábitos e ajustes saem deste aparelho e você volta à tela inicial. Se houver registros, uma cópia fica em Restaurar versão anterior até a próxima importação, exclusão ou dados fictícios.</p><button class="button danger" data-action="confirmWipe">Apagar tudo</button><button class="button ghost" data-action="closeSheet">Cancelar</button>';
    } else if (current.name === 'importConfirm') {
      var formatLine = function (entry) {
        return (
          entry.days +
          (entry.days === 1 ? ' dia' : ' dias') +
          ' com registro, ' +
          entry.weights +
          (entry.weights === 1 ? ' pesagem' : ' pesagens') +
          (entry.last ? ', último em ' + shortDate(entry.last) + '/' + entry.last.slice(0, 4) : '')
        );
      };
      html =
        '<h2 class="heading-2">Importar backup?</h2><p class="small">O backup substitui o que está neste aparelho.</p><p class="small"><b>Arquivo:</b> ' +
        formatLine(current.file) +
        '.<br><b>Neste aparelho:</b> ' +
        formatLine(current.here) +
        '.</p>' +
        (Forja.backupLooksOlder(current.file, current.here)
          ? '<div class="note-box" role="alert">Atenção: o arquivo parece ter menos registros, ou mais antigos, que este aparelho.</div>'
          : '') +
        '<button class="button" data-action="confirmImport">Importar</button><button class="button ghost" data-action="closeSheet">Cancelar</button>';
    }
    return sheetFrame(html);
  }

  var ForjaScreens = (window.ForjaScreens = window.ForjaScreens || {});
  ForjaScreens.sheetHtml = sheetHtml;
})();
