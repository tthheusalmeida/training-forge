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
  var switchButton = window.ForjaComponents.switchButton;
  var segmentedTabs = window.ForjaComponents.segmentedTabs;
  var GENDER_OPTIONS = window.ForjaComponents.GENDER_OPTIONS;
  var rankBadge = window.ForjaComponents.rankBadge;
  var today = window.ForjaComponents.today;
  var renderIcon = window.ForjaComponents.renderIcon;
  var habitIcon = window.ForjaComponents.habitIcon;
  var WEEKDAY_SHORT_NAMES = window.ForjaComponents.WEEKDAY_SHORT_NAMES;
  var WEEKDAY_NAMES = window.ForjaComponents.WEEKDAY_NAMES;
  var readStorage = window.ForjaStorage.readStorage;
  var KEY_PREVIOUS = window.ForjaStorage.KEY_PREVIOUS;
  var HABIT_NAMES = window.ForjaScreens.HABIT_NAMES;

  var STEP_COUNT = 4;
  var STEP_TITLES = ['Você', 'Meta', 'Sua semana', 'Hábitos'];
  var STEP_SUBTITLES = ['Seu ponto de partida', 'Aonde você quer chegar', 'Monte a rotina', 'O que você faz todo dia'];
  var STEP_ICONS = ['person', 'target', 'calendar', 'check'];
  /* unidade escrita no campo de meta de cada hábito (o nome já está no cartão) */
  var HABIT_UNITS = { water: 'Litros por dia', protein: 'Gramas por dia', sleep: 'Horas', steps: 'Por dia' };
  /* letra e cor de cada opção no mapa da semana */
  var DAY_MARKS = { A: 'A', B: 'B', C: 'C', R: 'Co' };
  var DAY_CLASSES = { A: 'is-workout', B: 'is-workout', C: 'is-workout', R: 'is-running' };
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
      values = { gender: settings.gender, name: '', weight: '', fat: '', goalWeight: '', goalFat: '', months: '6' };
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
    settings.gender = values.gender;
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

  function twoColumns(first, second) {
    return '<div class="two-columns"><div>' + first + '</div><div>' + second + '</div></div>';
  }

  /* Ilustração de fundo inteiro (forja). Decorativa: a escolha é dita pelo controle Homem | Mulher. */
  function mascot(gender, className) {
    return (
      '<img class="mascot ' +
      className +
      '" src="images/mascote-' +
      (gender === 'female' ? 'mulher' : 'homem') +
      '.webp" alt="" width="984" height="554" decoding="sync">'
    );
  }

  function personStep(draft, errors) {
    return (
      mascot(draft.values.gender, 'onboarding-mascot') +
      segmentedTabs(GENDER_OPTIONS, {
        current: draft.values.gender,
        action: 'selectOnboardingGender',
        className: 'gender-choice',
        groupLabel: 'Você é',
      }) +
      '<div>' +
      draftField(draft, errors, 'name', 'Nome', 'maxlength="' + Forja.NAME_MAX_LENGTH + '"') +
      '</div>' +
      twoColumns(
        draftField(draft, errors, 'weight', 'Peso atual (kg)', 'inputmode="decimal"'),
        draftField(draft, errors, 'fat', 'Gordura atual (%)', 'inputmode="decimal"'),
      )
    );
  }

  function goalStep(draft, errors) {
    return (
      twoColumns(
        draftField(draft, errors, 'goalWeight', 'Peso meta (kg)', 'inputmode="decimal"'),
        draftField(draft, errors, 'goalFat', 'Gordura meta (%)', 'inputmode="decimal"'),
      ) +
      '<div>' +
      draftField(draft, errors, 'months', 'Duração (meses)', 'inputmode="numeric"') +
      '</div><div class="onboarding-summary" data-preview="goal">' +
      goalSummary(draft) +
      '</div>'
    );
  }

  /* "72 kg → 68 kg em 6 meses": só com os dois pesos válidos. */
  function goalSummary(draft) {
    var weight = parseDraftNumber('w0', String(draft.values.weight).trim()),
      goal = parseDraftNumber('wg', String(draft.values.goalWeight).trim()),
      months = parseDraftNumber('months', String(draft.values.months).trim());
    if (!Forja.inRange('w0', weight) || !Forja.inRange('wg', goal)) return '';
    return (
      '<p class="onboarding-summary-weights"><b>' +
      formatDecimal(weight) +
      ' kg</b> → <b>' +
      formatDecimal(goal) +
      ' kg</b></p>' +
      (Forja.inRange('months', months) ? '<p class="small">em ' + Math.round(months) + ' meses</p>' : '')
    );
  }

  /* Sete quadrados, de domingo a sábado, com o que foi escolhido em cada dia. */
  function weekMap(draft) {
    return WEEK_ORDER.map(function (weekday) {
      var choice = draft.values['day-' + weekday];
      return (
        '<span class="week-map-day"><span class="week-map-name">' +
        WEEKDAY_SHORT_NAMES[weekday] +
        '</span><span class="week-map-box ' +
        (DAY_CLASSES[choice] || 'is-rest') +
        '">' +
        (DAY_MARKS[choice] || '–') +
        '</span></span>'
      );
    }).join('');
  }

  /* Atualiza o resumo da meta e o mapa da semana enquanto a pessoa preenche, sem redesenhar a tela. */
  function refreshOnboardingPreview(draft, container) {
    collectDraft(draft, container);
    var goal = container.querySelector('[data-preview="goal"]'),
      week = container.querySelector('[data-preview="week"]');
    if (goal) goal.innerHTML = goalSummary(draft);
    if (week) week.innerHTML = weekMap(draft);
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
      '<div class="week-map" data-preview="week" aria-hidden="true">' +
      weekMap(draft) +
      '</div><div class="onboarding-days">' +
      days +
      (draft.mode === 'example'
        ? '<div class="onboarding-fight">' +
          switchRow('onboarding-fight-title', 'Luta (atividade extra)', draft.fight, {
            'data-action': 'toggleOnboardingFight',
          }) +
          '</div>'
        : '') +
      '</div><details class="onboarding-times"' +
      (draft.isTimesOpen ? ' open' : '') +
      '><summary>Horários</summary><div class="two-columns">' +
      timeField('train', 'Treino') +
      timeField('run', 'Corrida') +
      '</div></details>'
    );
  }

  /* Uma linha por hábito: ícone, nome e unidade, campo da meta e interruptor. */
  function habitLine(draft, errors, habitId) {
    var isOn = !!draft.habitsOn[habitId],
      unit = HABIT_UNITS[habitId],
      name = 'habit-' + habitId,
      titleId = 'onboarding-habit-title-' + habitId,
      error = errors[name],
      input = '';
    if (isOn && unit)
      input =
        '<input id="onboarding-' +
        name +
        '" data-draft="' +
        name +
        '" value="' +
        escapeHtml(draft.values[name]) +
        '" inputmode="decimal" autocomplete="off" aria-label="' +
        HABIT_NAMES[habitId] +
        ', ' +
        unit +
        '"' +
        (error ? ' aria-invalid="true"' : '') +
        '>';
    return (
      '<div class="onboarding-habit' +
      (isOn ? ' is-on' : '') +
      '"><span class="onboarding-habit-icon">' +
      habitIcon(habitId) +
      '</span><div class="onboarding-habit-text"><div class="setting-title" id="' +
      titleId +
      '">' +
      HABIT_NAMES[habitId] +
      '</div>' +
      (isOn && unit ? '<span class="small">' + unit + '</span>' : '') +
      '</div><div class="onboarding-habit-target field">' +
      input +
      '</div>' +
      switchButton(isOn, { 'aria-labelledby': titleId, 'data-action': 'toggleOnboardingHabit', 'data-key': habitId }) +
      (error && input ? '<div class="small onboarding-error" role="alert">' + escapeHtml(error) + '</div>' : '') +
      '</div>'
    );
  }

  function habitStep(draft, errors) {
    var lines = Object.keys(HABIT_NAMES)
      .map(function (habitId) {
        return habitLine(draft, errors, habitId);
      })
      .join('');
    return (
      '<div class="onboarding-habits">' +
      lines +
      '</div><div class="onboarding-rank"><span class="small">Você começa como</span>' +
      rankBadge({ rankIndex: 0, filledStars: 0, size: 'medium' }) +
      '<b>' +
      escapeHtml(Forja.rankByIndex(0).name) +
      '</b></div>'
    );
  }

  function choiceScreen() {
    function option(mode, icon, title, subtitle, chips) {
      return (
        '<button type="button" class="card onboarding-option" data-action="chooseStart" data-mode="' +
        mode +
        '"><span class="onboarding-option-icon' +
        (mode === 'empty' ? ' is-empty' : '') +
        '">' +
        renderIcon(icon, 30, 'currentColor', 2.2) +
        '</span><span class="onboarding-option-text"><span class="heading-2">' +
        title +
        '</span><span class="small">' +
        subtitle +
        '</span><span class="onboarding-chips">' +
        chips
          .map(function (chip) {
            return '<span class="chip">' + chip + '</span>';
          })
          .join('') +
        '</span></span></button>'
      );
    }
    return (
      '<div class="screen onboarding is-choice"><h1 id="onboarding-title" class="onboarding-title" tabindex="-1">Bem-vindo à Forja</h1>' +
      '<img class="onboarding-hero" src="logo.png" alt="" width="480" height="474" decoding="sync">' +
      '<p class="onboarding-tagline">Seu treino vira progresso.</p>' +
      option('example', 'swords', 'Começar com o treino de exemplo', 'Treinos prontos, sem histórico', [
        'A',
        'B',
        'C',
        'Corrida',
        'Luta',
      ]) +
      option('empty', 'pencil', 'Começar do zero', 'Tudo em branco, você monta', ['Seu plano']) +
      '<button type="button" class="onboarding-link" data-action="pickImportFile">Já tenho um backup</button>' +
      '<input type="file" id="import-file" accept="application/json,.json" hidden>' +
      (readStorage(KEY_PREVIOUS)
        ? '<button type="button" class="onboarding-link" data-action="openSheet" data-sheet="restore">Restaurar versão anterior</button>'
        : '') +
      '</div>'
    );
  }

  /* Barra de 4 partes: feitas, atual e futuras. */
  function stepProgress(step) {
    var segments = '';
    for (var number = 1; number <= STEP_COUNT; number++)
      segments +=
        '<span class="step-segment' + (number < step ? ' is-done' : number === step ? ' is-current' : '') + '"></span>';
    return '<div class="step-progress" aria-hidden="true">' + segments + '</div>';
  }

  function stepHeader(step) {
    return (
      '<div class="onboarding-header"><div class="onboarding-panel is-step-' +
      step +
      '"><span class="onboarding-panel-art">' +
      renderIcon(STEP_ICONS[step - 1], 24, 'currentColor', 2) +
      '</span><div class="grow"><h1 id="onboarding-title" class="onboarding-title" tabindex="-1">' +
      STEP_TITLES[step - 1] +
      '</h1><p class="small">' +
      STEP_SUBTITLES[step - 1] +
      '</p></div><span class="caption"><span class="screen-reader-only">Passo </span>' +
      step +
      ' de ' +
      STEP_COUNT +
      '</span></div>' +
      stepProgress(step) +
      '</div>'
    );
  }

  function footerButton(action, label, className) {
    return '<button type="button" class="button' + className + '" data-action="' + action + '">' + label + '</button>';
  }

  function viewOnboarding() {
    var onboarding = context.onboarding,
      step = onboarding.step;
    if (step === 0) return choiceScreen();
    var draft = onboarding.draft,
      errors = onboarding.errors || {},
      render = [personStep, goalStep, weekStep, habitStep][step - 1];
    return (
      '<div class="screen onboarding is-step">' +
      stepHeader(step) +
      '<div class="card onboarding-card">' +
      render(draft, errors) +
      '</div><div class="onboarding-actions">' +
      footerButton('previousOnboardingStep', 'Voltar', ' ghost') +
      footerButton('skipOnboardingStep', 'Pular', ' ghost') +
      footerButton('nextOnboardingStep', step === STEP_COUNT ? 'Concluir' : 'Continuar', '') +
      '</div></div>'
    );
  }

  var ForjaScreens = (window.ForjaScreens = window.ForjaScreens || {});
  ForjaScreens.ONBOARDING_STEP_COUNT = STEP_COUNT;
  ForjaScreens.viewOnboarding = viewOnboarding;
  ForjaScreens.refreshOnboardingPreview = refreshOnboardingPreview;
  ForjaScreens.createDraft = createDraft;
  ForjaScreens.collectDraft = collectDraft;
  ForjaScreens.resetStep = resetStep;
  ForjaScreens.validateStep = validateStep;
  ForjaScreens.buildState = buildState;
})();
