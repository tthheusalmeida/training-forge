/* Primeiro uso: escolha entre exemplo e do zero, e o passo a passo de 4 telas.
   Aqui ficam o desenho, a leitura dos campos e a montagem do estado; quem grava é o app.js. */
(function () {
  'use strict';
  var Forja = window.Forja;
  var context = window.ForjaContext;
  var escapeHtml = window.ForjaComponents.escapeHtml;
  var formatDecimal = window.ForjaComponents.formatDecimal;
  var field = window.ForjaComponents.field;
  var switchRow = window.ForjaComponents.switchRow;
  var rankBadge = window.ForjaComponents.rankBadge;
  var today = window.ForjaComponents.today;
  var WEEKDAY_NAMES = window.ForjaComponents.WEEKDAY_NAMES;
  var readStorage = window.ForjaStorage.readStorage;
  var KEY_PREVIOUS = window.ForjaStorage.KEY_PREVIOUS;
  var HABIT_NAMES = window.ForjaScreens.HABIT_NAMES;

  var STEP_COUNT = 4;
  var STEP_TITLES = ['Você', 'Meta', 'Sua semana', 'Hábitos'];
  var WEEK_ORDER = window.ForjaComponents.WEEK_ORDER;
  var WORKOUT_OPTIONS = [
    ['A', 'Treino A'],
    ['B', 'Treino B'],
    ['C', 'Treino C'],
    ['R', 'Corrida'],
    ['', 'Descanso'],
  ];
  var HABIT_TARGET_LABELS = {
    water: 'Água (litros por dia)',
    protein: 'Proteína (g por dia)',
    sleep: 'Sono (horas)',
    steps: 'Passos por dia',
  };
  /* campo do rascunho, chave de RANGE e nome usado na mensagem de erro */
  var STEP_NUMBERS = {
    1: [
      ['weight', 'w0', 'Peso'],
      ['fat', 'bf0', 'Gordura'],
    ],
    2: [
      ['goalWeight', 'wg', 'Peso meta'],
      ['goalFat', 'bfg', 'Gordura meta'],
      ['months', 'months', 'Duração'],
    ],
  };
  var STEP_FIELDS = {
    1: ['name', 'weight', 'fat'],
    2: ['goalWeight', 'goalFat', 'months'],
  };

  function templateFor(mode) {
    return mode === 'example' ? Forja.defaultState(today()) : Forja.createEmptyState(today());
  }

  /* Rascunho: o que está digitado, como texto, até o "Concluir". */
  function createDraft(mode) {
    var template = templateFor(mode),
      settings = template.settings,
      values = { name: '', weight: '', fat: '', goalWeight: '', goalFat: '', months: '6' };
    WEEK_ORDER.forEach(function (weekday) {
      values['day-' + weekday] = settings.schedule[weekday] || '';
    });
    settings.notif.items.forEach(function (item) {
      if (item.id === 'train' || item.id === 'run') values['time-' + item.id] = item.time;
    });
    var habitsOn = {};
    settings.habitDefs.forEach(function (definition) {
      habitsOn[definition.id] = definition.on;
    });
    Object.keys(HABIT_TARGET_LABELS).forEach(function (habitId) {
      values['habit-' + habitId] = formatDecimal(settings.habits[habitId]);
    });
    return { mode: mode, values: values, habitsOn: habitsOn, fight: mode === 'example', isTimesOpen: false };
  }

  function collectDraft(draft, container) {
    Array.prototype.forEach.call(container.querySelectorAll('[data-draft]'), function (input) {
      draft.values[input.dataset.draft] = input.value;
    });
    var times = container.querySelector('.onboarding-times');
    if (times) draft.isTimesOpen = times.open;
  }

  /* "Pular": o passo volta ao que veio pronto. */
  function resetStep(draft, step) {
    var fresh = createDraft(draft.mode);
    (STEP_FIELDS[step] || []).forEach(function (name) {
      draft.values[name] = fresh.values[name];
    });
    Object.keys(draft.values).forEach(function (name) {
      var isWeekField = step === 3 && /^(day|time)-/.test(name),
        isHabitField = step === 4 && /^habit-/.test(name);
      if (isWeekField || isHabitField) draft.values[name] = fresh.values[name];
    });
    if (step === 3) draft.fight = fresh.fight;
    if (step === 4) draft.habitsOn = fresh.habitsOn;
  }

  function parseDraftNumber(key, text) {
    return Forja.parseNumber(text, key === 'protein' || key === 'steps');
  }

  function rangeMessage(label, key) {
    var limits = Forja.RANGE[key];
    return label + ': use um número de ' + formatDecimal(limits[0]) + ' a ' + formatDecimal(limits[1]) + '.';
  }

  /* Vazio é válido. Devolve { campo: mensagem }. */
  function validateStep(draft, step) {
    var errors = {};
    function check(name, key, label) {
      var text = String(draft.values[name]).trim();
      if (text && !Forja.inRange(key, parseDraftNumber(key, text))) errors[name] = rangeMessage(label, key);
    }
    (STEP_NUMBERS[step] || []).forEach(function (entry) {
      check(entry[0], entry[1], entry[2]);
    });
    if (step === 4)
      Object.keys(HABIT_TARGET_LABELS).forEach(function (habitId) {
        if (draft.habitsOn[habitId]) check('habit-' + habitId, habitId, HABIT_NAMES[habitId]);
      });
    return errors;
  }

  /* Estado completo a partir do rascunho. Não cria pesagem nem histórico de agenda. */
  function buildState(draft) {
    var state = templateFor(draft.mode),
      settings = state.settings,
      values = draft.values;
    function optionalNumber(name, key) {
      var number = parseDraftNumber(key, String(values[name]).trim());
      return Forja.inRange(key, number) ? number : null;
    }
    var name = Forja.cleanName(values.name);
    if (name) settings.name = name;
    settings.w0 = optionalNumber('weight', 'w0');
    settings.bf0 = optionalNumber('fat', 'bf0');
    settings.wg = optionalNumber('goalWeight', 'wg');
    settings.bfg = optionalNumber('goalFat', 'bfg');
    var months = optionalNumber('months', 'months');
    settings.months = months === null ? 6 : Math.round(months);
    WEEK_ORDER.forEach(function (weekday) {
      settings.schedule[weekday] = values['day-' + weekday] || null;
    });
    settings.notif.items.forEach(function (item) {
      var time = values['time-' + item.id];
      if (time && /^([01]\d|2[0-3]):[0-5]\d$/.test(time)) item.time = time;
    });
    if (!draft.fight) settings.activities = [];
    settings.habitDefs.forEach(function (definition) {
      definition.on = !!draft.habitsOn[definition.id];
    });
    Object.keys(HABIT_TARGET_LABELS).forEach(function (habitId) {
      var target = optionalNumber('habit-' + habitId, habitId);
      if (draft.habitsOn[habitId] && target !== null) settings.habits[habitId] = target;
    });
    return state;
  }

  function draftField(draft, errors, name, label, attributes) {
    var error = errors[name];
    return (
      field(
        'onboarding-' + name,
        label,
        draft.values[name],
        'data-draft="' + name + '" autocomplete="off" ' + (attributes || '') + (error ? ' aria-invalid="true"' : ''),
      ) + (error ? '<div class="small onboarding-error" role="alert">' + escapeHtml(error) + '</div>' : '')
    );
  }

  function personStep(draft, errors) {
    return (
      draftField(draft, errors, 'name', 'Nome', 'maxlength="' + Forja.NAME_MAX_LENGTH + '"') +
      draftField(draft, errors, 'weight', 'Peso atual (kg)', 'inputmode="decimal"') +
      draftField(draft, errors, 'fat', 'Gordura atual (%)', 'inputmode="decimal"')
    );
  }

  function goalStep(draft, errors) {
    return (
      draftField(draft, errors, 'goalWeight', 'Peso meta (kg)', 'inputmode="decimal"') +
      draftField(draft, errors, 'goalFat', 'Gordura meta (%)', 'inputmode="decimal"') +
      draftField(draft, errors, 'months', 'Duração (meses)', 'inputmode="numeric"')
    );
  }

  function weekStep(draft) {
    var days = WEEK_ORDER.map(function (weekday) {
      var name = 'day-' + weekday;
      return (
        '<div class="onboarding-day"><label for="onboarding-' +
        name +
        '">' +
        WEEKDAY_NAMES[weekday] +
        '</label><select id="onboarding-' +
        name +
        '" data-draft="' +
        name +
        '">' +
        WORKOUT_OPTIONS.map(function (option) {
          return (
            '<option value="' +
            option[0] +
            '"' +
            (draft.values[name] === option[0] ? ' selected' : '') +
            '>' +
            option[1] +
            '</option>'
          );
        }).join('') +
        '</select></div>'
      );
    }).join('');
    function timeField(id, label) {
      return (
        '<div class="field"><label for="onboarding-time-' +
        id +
        '">' +
        label +
        '</label><input type="time" id="onboarding-time-' +
        id +
        '" data-draft="time-' +
        id +
        '" value="' +
        escapeHtml(draft.values['time-' + id]) +
        '"></div>'
      );
    }
    return (
      days +
      '<details class="onboarding-times"' +
      (draft.isTimesOpen ? ' open' : '') +
      '><summary>Horários</summary>' +
      timeField('train', 'Treino') +
      timeField('run', 'Corrida') +
      '</details>' +
      (draft.mode === 'example'
        ? switchRow('onboarding-fight-title', 'Luta (atividade extra)', draft.fight, {
            'data-action': 'toggleOnboardingFight',
          })
        : '')
    );
  }

  function habitStep(draft, errors) {
    var rows = Object.keys(HABIT_NAMES)
      .map(function (habitId) {
        var row = switchRow('onboarding-habit-title-' + habitId, HABIT_NAMES[habitId], draft.habitsOn[habitId], {
          'data-action': 'toggleOnboardingHabit',
          'data-key': habitId,
        });
        if (draft.habitsOn[habitId] && HABIT_TARGET_LABELS[habitId])
          row += draftField(draft, errors, 'habit-' + habitId, HABIT_TARGET_LABELS[habitId], 'inputmode="decimal"');
        return row;
      })
      .join('');
    return (
      rows +
      '<div class="onboarding-rank"><span class="small">Você começa como</span>' +
      rankBadge({ rankIndex: 0, filledStars: 0, size: 'large' }) +
      '<b>' +
      escapeHtml(Forja.rankByIndex(0).name) +
      '</b></div>'
    );
  }

  function choiceScreen() {
    function option(mode, title, subtitle) {
      return (
        '<button type="button" class="card onboarding-option" data-action="chooseStart" data-mode="' +
        mode +
        '"><span class="heading-2">' +
        title +
        '</span><span class="small">' +
        subtitle +
        '</span></button>'
      );
    }
    return (
      '<div class="screen onboarding"><h1 id="onboarding-title" class="onboarding-title" tabindex="-1">Bem-vindo à Forja</h1>' +
      option('example', 'Começar com o treino de exemplo', 'Treinos A/B/C, corrida e luta, sem histórico') +
      option('empty', 'Começar do zero', 'Tudo em branco, você monta') +
      '<button type="button" class="onboarding-link" data-action="pickImportFile">Já tenho um backup</button>' +
      '<input type="file" id="import-file" accept="application/json,.json" hidden>' +
      (readStorage(KEY_PREVIOUS)
        ? '<button type="button" class="onboarding-link" data-action="openSheet" data-sheet="restore">Restaurar versão anterior</button>'
        : '') +
      '</div>'
    );
  }

  function viewOnboarding() {
    var onboarding = context.onboarding,
      step = onboarding.step;
    if (step === 0) return choiceScreen();
    var draft = onboarding.draft,
      errors = onboarding.errors || {},
      render = [personStep, goalStep, weekStep, habitStep][step - 1];
    return (
      '<div class="screen onboarding"><p class="caption">Passo ' +
      step +
      ' de ' +
      STEP_COUNT +
      '</p><h1 id="onboarding-title" class="onboarding-title" tabindex="-1">' +
      STEP_TITLES[step - 1] +
      '</h1><div class="card stack-12">' +
      render(draft, errors) +
      '</div><div class="onboarding-actions"><button type="button" class="button" data-action="nextOnboardingStep">' +
      (step === STEP_COUNT ? 'Concluir' : 'Continuar') +
      '</button><div class="two-columns"><button type="button" class="button ghost" data-action="previousOnboardingStep">Voltar</button><button type="button" class="button ghost" data-action="skipOnboardingStep">Pular</button></div></div></div>'
    );
  }

  var ForjaScreens = (window.ForjaScreens = window.ForjaScreens || {});
  ForjaScreens.ONBOARDING_STEP_COUNT = STEP_COUNT;
  ForjaScreens.viewOnboarding = viewOnboarding;
  ForjaScreens.createDraft = createDraft;
  ForjaScreens.collectDraft = collectDraft;
  ForjaScreens.resetStep = resetStep;
  ForjaScreens.validateStep = validateStep;
  ForjaScreens.buildState = buildState;
})();
