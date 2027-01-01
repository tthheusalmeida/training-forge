/* Forja: interface. Dados só no aparelho (localStorage). */
(function () {
  'use strict';
  var Forja = window.Forja;
  var STORAGE_KEY = 'forja.v1';
  var WEEKDAY_NAMES = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  var WEEKDAY_SHORT_NAMES = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'];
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
  var HABIT_NAMES = { water: 'Água', protein: 'Proteína', sleep: 'Sono', steps: 'Passos', ice: 'Banho gelado' };
  var HABIT_ICON_NAMES = {
    fist: 'Luva',
    swords: 'Espadas',
    flame: 'Chama',
    bolt: 'Raio',
    snow: 'Floco',
    steps: 'Tênis',
    water: 'Gota',
    check: 'Check',
    scale: 'Balança',
    play: 'Play',
  };
  var EXERCISE_KIND_LABELS = { kg: 'com carga', corpo: 'peso do corpo', tempo: 'por tempo' };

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
  function queryElement(selector, container) {
    return (container || document).querySelector(selector);
  }
  function queryAllElements(selector, container) {
    return Array.prototype.slice.call((container || document).querySelectorAll(selector));
  }
  function dayLabel(isoDate) {
    var date = Forja.parseIsoDate(isoDate);
    return WEEKDAY_NAMES[date.getDay()] + ', ' + date.getDate() + ' de ' + MONTH_NAMES[date.getMonth()];
  }
  function shortDate(isoDate) {
    var date = Forja.parseIsoDate(isoDate);
    return date.getDate() + '/' + (date.getMonth() + 1);
  }

  var KEY_CORRUPT = STORAGE_KEY + '.corrupt',
    KEY_PREVIOUS = STORAGE_KEY + '.prev',
    KEY_PREVIOUS_AT = STORAGE_KEY + '.prevAt',
    KEY_LAST_BACKUP = STORAGE_KEY + '.lastBackup',
    KEY_REAL_DATA = STORAGE_KEY + '.real',
    KEY_BACKUP_SNOOZE = STORAGE_KEY + '.bkpSnooze'; // .real: dados de antes do exemplo
  var memoryOnly = false,
    corrupt = false,
    dirty = false,
    persisted = null,
    appState;
  function readStorage(key) {
    try {
      return localStorage.getItem(key);
    } catch (error) {
      return null;
    }
  }
  function writeStorage(key, value) {
    try {
      localStorage.setItem(key, value);
      return true;
    } catch (error) {
      return false;
    }
  }
  function load() {
    var rawText = null;
    try {
      rawText = localStorage.getItem(STORAGE_KEY);
    } catch (error) {
      memoryOnly = true;
      return Forja.defaultState(today());
    }
    if (rawText) {
      try {
        var parsed = JSON.parse(rawText),
          validationError = Forja.validate(parsed);
        if (validationError) throw new Error(validationError);
        var migrated = Forja.migrate(parsed, today());
        /* dados no formato antigo: guarda o texto original antes do primeiro save v2 */
        if (!(parsed.v >= 2) && (!readStorage(KEY_PREVIOUS) || (readStorage(KEY_PREVIOUS_AT) || '') < today())) {
          if (writeStorage(KEY_PREVIOUS, rawText)) writeStorage(KEY_PREVIOUS_AT, today());
        }
        return migrated;
      } catch (error) {
        /* Nunca sobrescreve texto ilegível sem antes guardar uma cópia do original. */
        corrupt = true;
        var previousCorruptCopy = readStorage(KEY_CORRUPT);
        if (previousCorruptCopy !== rawText) {
          if (previousCorruptCopy) writeStorage(KEY_CORRUPT + '.old', previousCorruptCopy);
          writeStorage(KEY_CORRUPT, rawText);
        }
      }
    }
    return Forja.defaultState(today());
  }
  var saveTimer = null;
  function write() {
    if (corrupt && !dirty) return true; // nada novo para gravar: preserva o texto original
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
      return true;
    } catch (error) {
      memoryOnly = true;
      return false;
    }
  }
  function save() {
    dirty = true;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(write, 60);
  }
  function flushSave() {
    clearTimeout(saveTimer);
    return write();
  }
  /* Cópia de segurança de uma geração, antes de importar, carregar exemplo, apagar ou restaurar. */
  function hasData(state) {
    return Object.keys(state.logs).length > 0 || state.weights.length > 0;
  }
  function snapshotPrev() {
    if (memoryOnly) return true;
    var text = null;
    if (appState.settings.demo) {
      // o exemplo nunca vira cópia: guarda os dados reais de antes dele
      var realDataText = readStorage(KEY_REAL_DATA);
      try {
        if (realDataText && hasData(JSON.parse(realDataText))) text = realDataText;
      } catch (error) {}
    } else if (hasData(appState)) text = JSON.stringify(appState);
    if (text === null) return true;
    if (!writeStorage(KEY_PREVIOUS, text)) return false;
    writeStorage(KEY_PREVIOUS_AT, today());
    return true;
  }

  appState = load();
  var view = 'hoje',
    date = today(),
    lastToday = today(),
    pendingRoll = false,
    openerSelector = null,
    levelUpOpenerSelector = null,
    lastTouch = 0,
    updatePending = false,
    sheet = null,
    progressMode = 'semana',
    progressMonth = null,
    planTab = 'A',
    openOverrides = {},
    deferredPrompt = null,
    notificationPermission = 'default';

  function logFor(isoDate) {
    if (!appState.logs[isoDate]) appState.logs[isoDate] = {};
    return appState.logs[isoDate];
  }
  function totalNow() {
    return Forja.totalXP(appState);
  }

  /* ---------- ícones ---------- */
  var iconPaths = {
    swords:
      '<path d="M14.5 17.5 3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2M14.5 6.5 18 3h3v3l-3.5 3.5M5 14l4 4M7 17l-3 3M3 19l2 2"/>',
    scroll:
      '<path d="M15 12h-5M15 8h-5M19 17V5a2 2 0 0 0-2-2H4M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v2a1 1 0 0 0 1 1h3"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M19.1 4.9 17 7M7 17l-2.1 2.1"/>',
    flame: '<path d="M12 3c1 4 5 6 5 11a5 5 0 0 1-10 0c0-3 2-4 3-7 1 1 1 2 2 3 1-2 1-4 0-7z"/>',
    snow: '<path d="M12 2v20M4.9 7l14.2 10M4.9 17 19.1 7M9 3.5l3 2.5 3-2.5M9 20.5l3-2.5 3 2.5"/>',
    play: '<path d="M7 4v16l13-8z"/>',
    pencil: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    chev: '<path d="m6 9 6 6 6-6"/>',
    left: '<path d="m15 6-6 6 6 6"/>',
    right: '<path d="m9 6 6 6-6 6"/>',
    bolt: '<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>',
    check: '<path d="M5 12l4 4 10-10"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    fist: '<path d="M7 11V8a2 2 0 0 1 4 0v-1a2 2 0 0 1 4 0v1a2 2 0 0 1 4 0v6a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6v-3z"/>',
    scale: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 9a4 4 0 0 1 8 0z M12 9l2-2"/>',
  };
  function activityIcon(iconName) {
    return iconPaths[iconName] ? renderIcon(iconName, 28, INK_COLOR, 2) : habitIcon(iconName);
  }
  function renderIcon(name, size, color, strokeWidth, fill) {
    return (
      '<svg width="' +
      (size || 24) +
      '" height="' +
      (size || 24) +
      '" viewBox="0 0 24 24" fill="' +
      (fill || 'none') +
      '" stroke="' +
      (color || 'currentColor') +
      '" stroke-width="' +
      (strokeWidth || 2.2) +
      '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      iconPaths[name] +
      '</svg>'
    );
  }
  var INK_COLOR = '#2a1a14';
  function habitIcon(habitId) {
    var name =
      'width="40" height="40" viewBox="0 0 48 48" stroke="' +
      INK_COLOR +
      '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"';
    if (habitId === 'water')
      return (
        '<svg ' +
        name +
        '><rect x="19" y="3" width="10" height="6" rx="1" fill="#1f7f8e"/><path d="M20 9h8v5l5 6v21a3 3 0 0 1-3 3H18a3 3 0 0 1-3-3V20l5-6z" fill="#bfe3ea"/><path d="M15 28c3-2 5 2 9 0s6 2 9 0" fill="none"/><path d="M33 22h4a3 3 0 0 1 0 8h-4" fill="none"/></svg>'
      );
    if (habitId === 'protein')
      return (
        '<svg ' +
        name +
        '><ellipse cx="24" cy="38" rx="19" ry="6" fill="#fcf5e8"/><path d="M30 9c6 0 11 5 9 12-1 6-7 10-13 9l-9 8a4 4 0 1 1-5-5l8-9c-1-6 4-15 10-15z" fill="#e8a64a"/><path d="M28 14c3 0 5 2 5 4" fill="none"/></svg>'
      );
    if (habitId === 'sleep')
      return (
        '<svg ' +
        name +
        '><path d="M7 14c11-5 23-5 34 0 3 9 3 13 0 21-11 5-23 5-34 0-3-8-3-12 0-21z" fill="#d9d0fa"/><path d="M14 20c4 2 4 6 0 8M34 20c-4 2-4 6 0 8" fill="none"/></svg>'
      );
    if (habitId === 'steps')
      return (
        '<svg ' +
        name +
        '><path d="M5 34c0-5 3-8 7-8l7-3 5 5h11c5 0 8 3 8 7v4H5z" fill="#f3c27a"/><path d="M5 38h38M19 23l-2 5M24 28l-2 4" fill="none"/></svg>'
      );
    if (habitId === 'ice')
      return (
        '<svg ' +
        name +
        '><circle cx="24" cy="24" r="19" fill="#d3ecef"/><path d="M24 8v32M10 16l28 16M10 32l28-16M19 10l5 4 5-4M19 38l5-4 5 4" fill="none" stroke="#1f7f8e"/></svg>'
      );
    if (habitId === 'weight')
      return (
        '<svg ' +
        name +
        '><rect x="6" y="8" width="36" height="32" rx="5" fill="#fcf5e8"/><path d="M14 20a10 10 0 0 1 20 0z" fill="#f8d96a"/><path d="M24 20l4-6" fill="none"/></svg>'
      );
    return '';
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
  function goalLine() {
    var settings = appState.settings;
    return (
      'META: ' +
      formatNumber(settings.w0) +
      ' kg → ' +
      formatNumber(settings.wg) +
      ' kg (' +
      formatNumber(settings.bf0) +
      '% → ' +
      formatNumber(settings.bfg) +
      '% BF) • ' +
      settings.months +
      ' MESES'
    );
  }
  function renderTabBar() {
    function renderTab(id, label, icon) {
      var on = view === id;
      return (
        '<button class="' +
        (on ? 'is-active' : '') +
        '" data-action="nav" data-view="' +
        id +
        '" aria-label="' +
        label +
        '"' +
        (on ? ' aria-current="page"' : '') +
        '>' +
        icon +
        '<span>' +
        label +
        '</span></button>'
      );
    }
    var homeIconPaths =
      view === 'hoje'
        ? '<svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#d03a20" stroke="' +
          INK_COLOR +
          '" stroke-width="1.6"/><path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'
        : renderIcon('swords', 26);
    var barsIconPaths =
      '<svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" stroke="' +
      (view === 'progresso' ? '#d03a20' : INK_COLOR) +
      '" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="12" width="5" height="9"/><rect x="9.5" y="5" width="5" height="16"/><rect x="16" y="9" width="5" height="12"/></svg>';
    return (
      '<nav class="tab-bar" aria-label="Principal">' +
      renderTab('hoje', 'Hoje', homeIconPaths) +
      renderTab('progresso', 'Progresso', barsIconPaths) +
      renderTab('plano', 'Plano', renderIcon('scroll', 26)) +
      renderTab('ajustes', 'Ajustes', renderIcon('gear', 26)) +
      '</nav>'
    );
  }

  /* ---------- HOJE ---------- */
  function renderExerciseBlock(exercise, planKey) {
    var today = Forja.exerciseToday(appState, exercise, date);
    var isOpen = openOverrides[date + exercise.id];
    if (isOpen === undefined) isOpen = false;
    var group =
      appState.plan[planKey].ex.filter(function (other) {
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
          '<div class="small" style="margin-top:4px">Última vez (' +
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
          ' XP</span></button><div class="set-status">' +
          (completedSet ? 'FEITA' : index === today.active ? 'ATIVA' : 'PENDENTE') +
          '</div></div>';
      }
      html += '</div>';
      if (today.suggestion) {
        html +=
          '<div style="margin-top:12px"><button class="button" data-action="applySuggestion" data-id="' +
          exercise.id +
          '">' +
          renderIcon('bolt', 20, '#fff', 2, '#fff') +
          (exercise.kind === 'kg'
            ? 'Subir carga para ' + formatNumber(today.suggestion.load) + ' kg'
            : 'Lastro de +' + formatNumber(today.suggestion.load) + ' kg') +
          ' →</button><div class="small" style="margin-top:8px">Você fechou ' +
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
      html +=
        '<div class="tip">' +
        escapeHtml(exercise.tip) +
        ' <a href="' +
        Forja.videoSearchUrl(exercise.q || exercise.n + ' execução') +
        '" target="_blank" rel="noopener">Ver vídeo</a></div>';
    }
    return html + '</div>';
  }

  function itemOf(reminderId) {
    return (
      appState.settings.notif.items.filter(function (reminder) {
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
  function renderRunCard(swap) {
    var log = appState.logs[date] || {},
      run = log.run || {};
    return (
      '<div class="card"><div class="row" style="align-items:flex-start;gap:8px">' +
      renderIcon('flame', 22) +
      '<h2 class="heading-2 grow">Corrida do dia • semana\u00a0' +
      Forja.runWeek(appState, date) +
      '</h2></div>' +
      timeLine('run') +
      '<p style="margin:12px 0;font-size:17px;line-height:1.4">' +
      escapeHtml(Forja.runInstructions(appState, date)) +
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
    var log = appState.logs[date];
    return !!(log && (log.runOn || (log.run && (log.run.done || log.run.min || log.run.km))));
  }
  function workoutCard() {
    var key = Forja.workoutFor(appState, date),
      breakdown = Forja.dayBreakdown(appState, date);
    var extra = key !== 'R' && extraRun() ? renderRunCard('') : '';
    var swapButton =
      '<button class="button ghost small-size" data-action="openSheet" data-sheet="workoutOfDay" style="margin-top:12px">Trocar treino do dia</button>';
    if (key && appState.plan[key] && key !== 'R') {
      var workout = appState.plan[key];
      var html =
        '<div class="card"><div class="row" style="gap:8px;align-items:flex-start">' +
        renderIcon('swords', 22) +
        '<div class="grow"><h2 class="heading-2">' +
        escapeHtml(workout.name) +
        '</h2><div class="small">' +
        escapeHtml(workout.sub) +
        '</div></div></div>' +
        timeLine('train');
      var doneSets = Forja.doneSetsOfPlan(appState, date, key),
        totalSets = Forja.plannedSets(appState, key);
      html +=
        '<div class="row space-between small" style="margin:8px 0 12px"><span>' +
        doneSets +
        ' de ' +
        totalSets +
        ' séries</span><span>' +
        (breakdown.complete
          ? 'Treino completo: +' + Forja.XP.workout + ' XP'
          : 'Completar: +' + Forja.XP.workout + ' XP') +
        '</span></div><div class="bar small-size" style="margin-bottom:12px"><i data-bar-key="wk" class="' +
        (doneSets ? '' : 'is-zero') +
        '" style="width:' +
        (totalSets ? (doneSets / totalSets) * 100 : 0).toFixed(0) +
        '%"></i></div>';
      var firstOpen = null;
      workout.ex.forEach(function (exercise) {
        if (firstOpen === null && Forja.exerciseToday(appState, exercise, date).done < exercise.sets)
          firstOpen = exercise.id;
      });
      var first = workout.ex.filter(function (exercise) {
        return exercise.id === firstOpen;
      })[0];
      workout.ex.forEach(function (exercise) {
        /* o próximo exercício abre junto com o par do superset; o que foi fechado à mão fica fechado */
        var pair =
          first &&
          first.g &&
          exercise.g === first.g &&
          Forja.exerciseToday(appState, exercise, date).done < exercise.sets;
        if (openOverrides[date + exercise.id] === undefined && (exercise.id === firstOpen || pair))
          openOverrides[date + exercise.id] = true;
        html += renderExerciseBlock(exercise, key);
      });
      html +=
        '<div class="small" style="margin-top:8px">Toque numa série para marcar. Toque numa série feita para ajustar repetições e carga.</div>' +
        swapButton +
        '</div>';
      return html + extra;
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
    var goals = appState.settings.habits,
      values = Forja.habitValues(appState, date),
      breakdown = Forja.dayBreakdown(appState, date),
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
    var html = '<div class="card" id="day-habits"><h2 class="heading-2" style="margin-bottom:4px">Hábitos do dia</h2>';
    function percentOfTarget(value, target) {
      return Math.min(100, (value / target) * 100);
    }
    var isHabitDone = function (key) {
      return Forja.habitDone(appState, date, key);
    };
    var builtinRows = {
      water: function () {
        return {
          name: 'Água',
          subtitle: formatNumber((values.water || 0) / 1000) + ' L / ' + formatNumber(goals.water) + ' L',
          percent: percentOfTarget(values.water || 0, goals.water * 1000),
          color: '#1f7f8e',
          icon: habitIcon('water'),
          tapSheet: 'habit',
        };
      },
      protein: function () {
        return {
          name: 'Proteína',
          subtitle: formatNumber(values.protein || 0, 0) + ' g / ' + formatNumber(goals.protein, 0) + ' g',
          percent: percentOfTarget(values.protein || 0, goals.protein),
          color: '#3f8f4f',
          icon: habitIcon('protein'),
          tapSheet: 'habit',
        };
      },
      sleep: function () {
        return {
          name: 'Sono',
          subtitle: formatNumber(values.sleep || 0) + ' h / ' + formatNumber(goals.sleep) + ' h',
          percent: percentOfTarget(values.sleep || 0, goals.sleep),
          color: '#6f5bd0',
          icon: habitIcon('sleep'),
          tapSheet: 'habit',
        };
      },
      steps: function () {
        return {
          name: 'Passos',
          subtitle: formatNumber(values.steps || 0, 0) + ' / ' + formatNumber(goals.steps, 0),
          percent: percentOfTarget(values.steps || 0, goals.steps),
          color: '#e0a91f',
          icon: habitIcon('steps'),
          tapSheet: 'habit',
        };
      },
      ice: function () {
        return { name: 'Banho gelado', subtitle: 'Água fria, sem negociar', icon: habitIcon('ice') };
      },
    };
    appState.settings.habitDefs.forEach(function (definition) {
      if (!definition.on) return;
      var rowOptions = builtinRows[definition.id]
        ? builtinRows[definition.id]()
        : { name: escapeHtml(definition.name), subtitle: 'Sim ou não', icon: renderIcon('check', 28, INK_COLOR, 2) };
      rowOptions.key = definition.id;
      rowOptions.done = isHabitDone(definition.id);
      rowOptions.xp = XP_VALUES.habit;
      html += renderRow(rowOptions);
    });
    Forja.dayActivities(appState, date).forEach(function (activityRow) {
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
    var weighings = appState.weights.filter(function (entry) {
      return entry.d === date;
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
    html +=
      '<div class="small" style="margin-top:12px">Concluir marca a meta inteira. Toque no hábito para lançar um valor parcial. Completos: ' +
      breakdown.habits.length +
      ' de ' +
      breakdown.habitTotal +
      (breakdown.allHabits
        ? ' • bônus +' + XP_VALUES.allHabits + ' XP'
        : ' • todos juntos dão +' + XP_VALUES.allHabits + ' XP') +
      '</div></div>';
    return html;
  }

  /* Decidido ao entrar em Hoje: aparecer ou sumir no redesenho de um toque moveria o alvo sob o dedo. */
  var backupShown = null;
  function backupNotice(xpMap) {
    var lastBackup = readStorage(KEY_LAST_BACKUP);
    if (backupShown === null)
      backupShown = Forja.backupDue(appState, today(), lastBackup, readStorage(KEY_BACKUP_SNOOZE), xpMap);
    if (!backupShown || appState.settings.demo) return '';
    return (
      '<div class="note-box backup-notice">Seus registros só existem neste aparelho. ' +
      (lastBackup
        ? 'Último backup em ' + shortDate(lastBackup) + '/' + lastBackup.slice(0, 4) + '.'
        : 'Você ainda não exportou um backup.') +
      '<div class="row" style="margin-top:8px;flex-wrap:wrap"><button class="button ghost small-size grow" data-action="exportBackup">Exportar agora</button><button class="button ghost small-size grow" data-action="snoozeBackupNotice">Lembrar em 7 dias</button></div></div>'
    );
  }

  function habitsLink() {
    var breakdown = Forja.dayBreakdown(appState, date);
    return breakdown.habitTotal
      ? ' • <a href="#" class="habits-link" data-action="goHabits">Hábitos ' +
          breakdown.habits.length +
          '/' +
          breakdown.habitTotal +
          '</a>'
      : '';
  }

  function viewToday() {
    var xpMap = Forja.xpByDate(appState),
      isToday = date === today();
    var html = '<div class="screen">';
    html +=
      '<div class="date-bar' +
      (isToday ? '' : ' is-past') +
      '"><button class="icon-button" data-action="changeDay" data-delta="-1" aria-label="Dia anterior">' +
      renderIcon('left', 22) +
      '</button><div class="date-bar-label">' +
      (isToday ? 'Hoje • ' : '') +
      dayLabel(date) +
      '<div class="small" style="font-family:var(--body-font);text-transform:none;font-weight:400">+' +
      formatNumber(Forja.dayBreakdown(appState, date).total, 0) +
      ' XP no dia' +
      habitsLink() +
      '</div>' +
      (isToday
        ? ''
        : '<div class="past-label">Editando dia anterior</div><button class="button small-size" data-action="goToday">Voltar para hoje</button>') +
      '</div><button class="icon-button" data-action="changeDay" data-delta="1" aria-label="Próximo dia"' +
      (date >= today() ? ' disabled' : '') +
      '>' +
      renderIcon('right', 22) +
      '</button></div>';
    if (appState.settings.demo)
      html +=
        '<div class="note-box is-demo">Dados de exemplo. O que você marcar aqui não é guardado.<button class="button ghost small-size" style="margin-top:8px;width:100%" data-action="exitDemo">Voltar aos meus dados</button></div>';
    html += workoutCard() + backupNotice(xpMap) + renderHabitsCard();
    if (corrupt)
      html +=
        '<div class="note-box" role="alert">Seus dados salvos não puderam ser lidos. Guardamos uma cópia do texto original neste aparelho (baixe em Ajustes, Seus dados). Você pode importar um backup ou começar do zero; nada é apagado até você registrar algo novo.</div>';
    if (memoryOnly)
      html +=
        '<div class="note-box">Este navegador não permite guardar dados. O que você registrar vale só até fechar a página.</div>';
    return html + '</div>';
  }

  function weekBars() {
    var monday = Forja.weekStart(date === today() ? today() : date),
      values = [],
      maximum = 100,
      index;
    for (index = 0; index < 7; index++) {
      var dayDate = Forja.addDays(monday, index),
        breakdown = Forja.dayBreakdown(appState, dayDate);
      var restXP = breakdown.runXP + breakdown.actXP,
        activities = Forja.dayActivities(appState, dayDate).filter(function (activity) {
          return activity.done || activity.scheduled;
        });
      values.push({
        date: dayDate,
        total: breakdown.total,
        restXP: restXP,
        activityLabel: activities.length ? activities[0].name.slice(0, 4).toUpperCase() : '',
        run: breakdown.run,
      });
      if (breakdown.total > maximum) maximum = breakdown.total;
    }
    var WIDTH = 330,
      HEIGHT = 170,
      barWidth = 32,
      gap = (WIDTH - 7 * barWidth) / 8,
      base = 130,
      topPadding = 26,
      bars = '';
    values.forEach(function (entry, dayIndex) {
      var left = gap + dayIndex * (barWidth + gap),
        barHeight = (entry.total / maximum) * (base - topPadding),
        top = base - barHeight,
        restHeight = entry.total ? Math.min(barHeight, (entry.restXP / maximum) * (base - topPadding)) : 0;
      bars +=
        '<rect x="' +
        left.toFixed(1) +
        '" y="' +
        top.toFixed(1) +
        '" width="' +
        barWidth +
        '" height="' +
        Math.max(barHeight, 0).toFixed(1) +
        '" fill="#f8d96a" stroke="' +
        INK_COLOR +
        '" stroke-width="2"/>';
      if (restHeight > 2)
        bars +=
          '<rect x="' +
          left.toFixed(1) +
          '" y="' +
          (base - restHeight).toFixed(1) +
          '" width="' +
          barWidth +
          '" height="' +
          restHeight.toFixed(1) +
          '" fill="#1f7f8e" stroke="' +
          INK_COLOR +
          '" stroke-width="2"/>';
      bars +=
        '<text x="' +
        (left + barWidth / 2).toFixed(1) +
        '" y="' +
        (top - 6).toFixed(1) +
        '" text-anchor="middle" font-size="15" font-weight="600">' +
        (entry.total ? formatNumber(entry.total, 0) : '0') +
        '</text>';
      bars +=
        '<text x="' +
        (left + barWidth / 2).toFixed(1) +
        '" y="' +
        (base + 20) +
        '" text-anchor="middle" font-size="15" font-weight="' +
        (entry.date === today() ? 800 : 500) +
        '">' +
        WEEKDAY_SHORT_NAMES[Forja.weekdayOf(entry.date)] +
        '</text>';
      if (entry.activityLabel)
        bars +=
          '<text x="' +
          (left + barWidth / 2).toFixed(1) +
          '" y="' +
          (base + 36) +
          '" text-anchor="middle" font-size="12" font-weight="600" fill="#6b5546">' +
          escapeHtml(entry.activityLabel) +
          '</text>';
    });
    var sumDays = values.filter(function (entry) {
        return entry.date <= today();
      }),
      total = values.reduce(function (sum, entry) {
        return sum + entry.total;
      }, 0);
    var average = sumDays.length ? total / sumDays.length : 0;
    return {
      values: values,
      svg:
        svgHeader(
          'chart',
          WIDTH + ' ' + HEIGHT,
          'XP por dia da semana',
          'XP de cada dia da semana atual, de segunda a domingo',
        ) +
        '<line x1="6" x2="' +
        (WIDTH - 6) +
        '" y1="' +
        base +
        '" y2="' +
        base +
        '" stroke="' +
        INK_COLOR +
        '" stroke-width="2"/>' +
        bars +
        '</svg>',
      average: average,
      total: total,
    };
  }

  function monthView() {
    var monthKey = progressMonth || date.slice(0, 7),
      year = +monthKey.slice(0, 4),
      month = +monthKey.slice(5, 7) - 1;
    var firstDate = year + '-' + String(month + 1).padStart(2, '0') + '-01',
      daysInMonth = new Date(year, month + 1, 0).getDate();
    var leadingBlanks = (Forja.weekdayOf(firstDate) + 6) % 7,
      cells = '',
      dayNumber,
      total = 0,
      sessions = 0,
      activityCount = 0,
      maximum = 1;
    var values = [];
    for (dayNumber = 1; dayNumber <= daysInMonth; dayNumber++) {
      var monthDay = monthKey + '-' + String(dayNumber).padStart(2, '0'),
        breakdown = Forja.dayBreakdown(appState, monthDay);
      values.push({ date: monthDay, day: dayNumber, breakdown: breakdown });
      if (breakdown.total > maximum) maximum = breakdown.total;
      total += breakdown.total;
      if (breakdown.sets || breakdown.run) sessions++;
      if (breakdown.total) activityCount++;
    }
    ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].forEach(function (initial) {
      cells += '<div class="calendar-weekday">' + initial + '</div>';
    });
    for (dayNumber = 0; dayNumber < leadingBlanks; dayNumber++) cells += '<div></div>';
    values.forEach(function (entry) {
      var ratio = entry.breakdown.total / maximum,
        levelClass = !entry.breakdown.total
          ? ''
          : ratio > 0.75
            ? 'level-4'
            : ratio > 0.5
              ? 'level-3'
              : ratio > 0.25
                ? 'level-2'
                : 'level-1';
      var isFuture = entry.date > today();
      cells +=
        '<button class="calendar-day ' +
        levelClass +
        (entry.date === today() ? ' is-today' : '') +
        (isFuture ? ' is-future' : '') +
        '" data-action="pickDay" data-date="' +
        entry.date +
        '" style="padding:0"' +
        (isFuture ? ' disabled aria-disabled="true"' : '') +
        ' aria-label="Dia ' +
        entry.day +
        ': ' +
        entry.breakdown.total +
        ' XP' +
        (isFuture ? ' (ainda não chegou)' : '') +
        '">' +
        entry.day +
        '</button>';
    });
    var previousMonth = new Date(year, month - 1, 1),
      nextMonth = new Date(year, month + 1, 1);
    function toMonthKey(date) {
      return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0');
    }
    return (
      '<div class="row space-between" style="margin:8px 0"><button class="icon-button" data-action="changeMonth" data-month="' +
      toMonthKey(previousMonth) +
      '" aria-label="Mês anterior">' +
      renderIcon('left', 22) +
      '</button><div class="heading-3">' +
      MONTH_NAMES[month] +
      ' de ' +
      year +
      '</div><button class="icon-button" data-action="changeMonth" data-month="' +
      toMonthKey(nextMonth) +
      '" aria-label="Próximo mês">' +
      renderIcon('right', 22) +
      '</button></div>' +
      '<div class="calendar">' +
      cells +
      '</div><div class="small" style="margin-top:12px">' +
      sessions +
      ' sessões • ' +
      activityCount +
      ' dias ativos • ' +
      formatNumber(total, 0) +
      ' XP no mês • média ' +
      formatNumber(activityCount ? total / activityCount : 0, 0) +
      ' XP por dia ativo</div>'
    );
  }

  /* ---------- PROGRESSO ---------- */
  var progressTab = 'resumo',
    progressPeriod = null,
    bodySeries = 'kg',
    chartCounter = 0;
  function formatDayMonth(isoDate) {
    return isoDate.slice(8) + '/' + isoDate.slice(5, 7);
  }
  function formatCompact(value) {
    return value >= 1000 ? formatNumber(value / 1000, 1) + 'k' : formatNumber(value, 0);
  }
  function niceTicks(low, high, count) {
    var span = high - low || 1,
      rawStep = span / count,
      magnitude = Math.pow(10, Math.floor(Math.log(rawStep) / Math.LN10)),
      normalizedStep = rawStep / magnitude;
    var step = (normalizedStep <= 1 ? 1 : normalizedStep <= 2 ? 2 : normalizedStep <= 5 ? 5 : 10) * magnitude,
      start = Math.floor(low / step + 1e-9) * step,
      end = Math.ceil(high / step - 1e-9) * step,
      ticks = [];
    for (var tick = start; tick <= end + step / 2; tick += step) ticks.push(Math.round(tick * 1000) / 1000);
    return ticks;
  }
  function tableHtml(head, rows) {
    return (
      '<table class="data-table"><thead><tr>' +
      head
        .map(function (cell) {
          return '<th scope="col">' + escapeHtml(cell) + '</th>';
        })
        .join('') +
      '</tr></thead><tbody>' +
      rows
        .map(function (row) {
          return (
            '<tr>' +
            row
              .map(function (cell) {
                return '<td>' + escapeHtml(cell) + '</td>';
              })
              .join('') +
            '</tr>'
          );
        })
        .join('') +
      '</tbody></table>'
    );
  }
  /* Todo gráfico grande: svg com título e descrição, resumo visível e tabela "Ver números". */
  function chartBox(svg, summary, head, rows) {
    return (
      '<div class="chart-box">' +
      svg +
      '<div class="small">' +
      escapeHtml(summary) +
      '</div><details class="numbers"><summary>Ver números</summary>' +
      tableHtml(head, rows) +
      '</details></div>'
    );
  }
  function svgHeader(className, viewBox, title, description) {
    var chartId = ++chartCounter;
    return (
      '<svg class="' +
      className +
      '" viewBox="0 0 ' +
      viewBox +
      '" width="100%" role="img" aria-labelledby="chart-title-' +
      chartId +
      ' chart-description-' +
      chartId +
      '"><title id="chart-title-' +
      chartId +
      '">' +
      escapeHtml(title) +
      '</title><desc id="chart-description-' +
      chartId +
      '">' +
      escapeHtml(description) +
      '</desc>'
    );
  }
  var SERIES_STYLES = {
    kg: { color: '#1f7f8e', shape: 'circle', name: 'Peso', unit: 'kg' },
    bf: { color: '#a8790a', shape: 'square', name: 'Gordura', unit: '%' },
    waist: { color: '#d03a20', shape: 'triangle', name: 'Cintura', unit: 'cm' },
  };
  function marker(shape, centerX, centerY, color, attributes, radius) {
    radius = radius || 5;
    var strokeWidth = radius < 3 ? 0 : 1.5; // série densa: ponto pequeno e sem contorno, para não esconder a curva
    if (shape === 'square')
      return (
        '<rect ' +
        attributes +
        ' x="' +
        (centerX - radius + 0.5).toFixed(1) +
        '" y="' +
        (centerY - radius + 0.5).toFixed(1) +
        '" width="' +
        (2 * radius - 1) +
        '" height="' +
        (2 * radius - 1) +
        '" fill="' +
        color +
        '" stroke="' +
        INK_COLOR +
        '" stroke-width="' +
        strokeWidth +
        '"/>'
      );
    if (shape === 'triangle')
      return (
        '<polygon ' +
        attributes +
        ' points="' +
        centerX.toFixed(1) +
        ',' +
        (centerY - radius - 1).toFixed(1) +
        ' ' +
        (centerX + radius + 0.5).toFixed(1) +
        ',' +
        (centerY + radius - 0.5).toFixed(1) +
        ' ' +
        (centerX - radius - 0.5).toFixed(1) +
        ',' +
        (centerY + radius - 0.5).toFixed(1) +
        '" fill="' +
        color +
        '" stroke="' +
        INK_COLOR +
        '" stroke-width="' +
        strokeWidth +
        '"/>'
      );
    return (
      '<circle ' +
      attributes +
      ' cx="' +
      centerX.toFixed(1) +
      '" cy="' +
      centerY.toFixed(1) +
      '" r="' +
      (radius < 3 ? radius : 5) +
      '" fill="' +
      color +
      '" stroke="' +
      INK_COLOR +
      '" stroke-width="' +
      strokeWidth +
      '"/>'
    );
  }
  /* Gráfico de linha por data real. options: {key, points, startDate, endDate, goal, projection:{d0,v0,d1,v1}, title, description, decimals} */
  function lineChart(options) {
    var WIDTH = 300,
      HEIGHT = 200,
      PADDING_LEFT = 40,
      PADDING_RIGHT = 12,
      PADDING_TOP = 24,
      PADDING_BOTTOM = 32,
      style = SERIES_STYLES[options.key];
    var daySpan = Math.max(1, Forja.differenceInDays(options.endDate, options.startDate));
    var values = options.points.map(function (point) {
      return point.v;
    });
    if (options.goal != null) values.push(options.goal);
    if (options.projection) values.push(options.projection.v0, options.projection.v1);
    var ticks = niceTicks(Math.min.apply(null, values), Math.max.apply(null, values), 3),
      minimum = ticks[0],
      maximum = ticks[ticks.length - 1];
    if (maximum === minimum) {
      minimum -= 1;
      maximum += 1;
      ticks = [minimum, maximum];
    }
    if (options.goal != null && options.goal <= minimum) {
      minimum -= ticks[1] - ticks[0];
      ticks.unshift(Math.round(minimum * 1000) / 1000);
    } // meta fora do eixo X
    function scaleX(date) {
      return (
        PADDING_LEFT +
        (Forja.differenceInDays(date, options.startDate) / daySpan) * (WIDTH - PADDING_LEFT - PADDING_RIGHT)
      );
    }
    function scaleY(value) {
      return PADDING_TOP + (1 - (value - minimum) / (maximum - minimum)) * (HEIGHT - PADDING_TOP - PADDING_BOTTOM);
    }
    var grid = '',
      labelCount = root.clientWidth && root.clientWidth <= 340 ? 4 : 6,
      index;
    ticks.forEach(function (tick) {
      grid +=
        '<line x1="' +
        PADDING_LEFT +
        '" x2="' +
        (WIDTH - PADDING_RIGHT) +
        '" y1="' +
        scaleY(tick).toFixed(1) +
        '" y2="' +
        scaleY(tick).toFixed(1) +
        '" stroke="#d4c0a3" stroke-width="1"/><text x="' +
        (PADDING_LEFT - 6) +
        '" y="' +
        (scaleY(tick) + 4).toFixed(1) +
        '" text-anchor="end" font-size="12">' +
        formatNumber(tick, options.decimals == null ? 1 : options.decimals) +
        '</text>';
    });
    for (index = 0; index < labelCount; index++) {
      var labelDate = Forja.addDays(options.startDate, Math.round((index * daySpan) / (labelCount - 1))),
        labelX = scaleX(labelDate);
      grid +=
        '<text x="' +
        labelX.toFixed(1) +
        '" y="' +
        (HEIGHT - 10) +
        '" text-anchor="' +
        (index === 0 ? 'start' : index === labelCount - 1 ? 'end' : 'middle') +
        '" font-size="12" data-x-tick="' +
        labelDate +
        '">' +
        formatDayMonth(labelDate) +
        '</text>';
    }
    grid +=
      '<line x1="' +
      PADDING_LEFT +
      '" x2="' +
      PADDING_LEFT +
      '" y1="' +
      PADDING_TOP +
      '" y2="' +
      (HEIGHT - PADDING_BOTTOM) +
      '" stroke="' +
      INK_COLOR +
      '" stroke-width="2"/><line x1="' +
      PADDING_LEFT +
      '" x2="' +
      (WIDTH - PADDING_RIGHT) +
      '" y1="' +
      (HEIGHT - PADDING_BOTTOM) +
      '" y2="' +
      (HEIGHT - PADDING_BOTTOM) +
      '" stroke="' +
      INK_COLOR +
      '" stroke-width="2"/>';
    if (options.goal != null)
      grid +=
        '<line data-goal x1="' +
        PADDING_LEFT +
        '" x2="' +
        (WIDTH - PADDING_RIGHT) +
        '" y1="' +
        scaleY(options.goal).toFixed(1) +
        '" y2="' +
        scaleY(options.goal).toFixed(1) +
        '" stroke="#d03a20" stroke-width="1.5" stroke-dasharray="2 4"/><text x="' +
        (WIDTH - PADDING_RIGHT - 2) +
        '" y="' +
        (scaleY(options.goal) - 4).toFixed(1) +
        '" text-anchor="end" font-size="12" fill="#a82a14" style="fill:#a82a14">Meta ' +
        formatNumber(options.goal, options.decimals == null ? 1 : options.decimals) +
        '</text>';
    var line = '';
    options.points.forEach(function (point, pointIndex) {
      if (!pointIndex) return;
      var previous = options.points[pointIndex - 1];
      line +=
        '<line x1="' +
        scaleX(previous.d).toFixed(1) +
        '" y1="' +
        scaleY(previous.v).toFixed(1) +
        '" x2="' +
        scaleX(point.d).toFixed(1) +
        '" y2="' +
        scaleY(point.v).toFixed(1) +
        '" stroke="' +
        style.color +
        '" stroke-width="3" stroke-linecap="round"' +
        (point.gap ? ' stroke-dasharray="3 6" data-gap' : '') +
        '/>';
    });
    if (options.projection)
      line +=
        '<line data-projection x1="' +
        scaleX(options.projection.d0).toFixed(1) +
        '" y1="' +
        scaleY(options.projection.v0).toFixed(1) +
        '" x2="' +
        scaleX(options.projection.d1).toFixed(1) +
        '" y2="' +
        scaleY(options.projection.v1).toFixed(1) +
        '" stroke="' +
        style.color +
        '" stroke-width="2.5" stroke-dasharray="3 5"/>';
    options.points.forEach(function (point, pointIndex) {
      var radius = options.points.length > 40 ? 2 : options.points.length > 12 ? 3.5 : 5;
      /* peso com muitos pontos: só o primeiro e o último em destaque, para a linha aparecer */
      if (options.thin && options.points.length > 12)
        radius = pointIndex === 0 || pointIndex === options.points.length - 1 ? 5 : 2.5;
      line += marker(
        style.shape,
        scaleX(point.d),
        scaleY(point.v),
        style.color,
        'data-point data-series="' + options.key + '" data-date="' + point.d + '"',
        radius,
      );
    });
    var lastPoint = options.points[options.points.length - 1];
    if (lastPoint)
      line +=
        '<text x="' +
        Math.min(WIDTH - PADDING_RIGHT - 2, Math.max(PADDING_LEFT + 2, scaleX(lastPoint.d))).toFixed(1) +
        '" y="' +
        (scaleY(lastPoint.v) - 10).toFixed(1) +
        '" text-anchor="' +
        (scaleX(lastPoint.d) > WIDTH - 40 ? 'end' : 'middle') +
        '" font-size="14" font-weight="700">' +
        formatNumber(lastPoint.v, options.decimals == null ? 1 : options.decimals) +
        '</text>';
    return svgHeader('chart line', WIDTH + ' ' + HEIGHT, options.title, options.description) + grid + line + '</svg>';
  }
  function sparkline(points, title, description) {
    var WIDTH = 72,
      HEIGHT = 28,
      values = points.map(function (point) {
        return point.v;
      }),
      minimum = Math.min.apply(null, values),
      maximum = Math.max.apply(null, values),
      valueSpan = maximum - minimum || 1;
    var svgStart = svgHeader('sparkline', WIDTH + ' ' + HEIGHT, title, description).replace(
      'width="100%"',
      'width="72" height="28"',
    );
    if (points.length < 2)
      return (
        svgStart +
        '<circle cx="' +
        WIDTH / 2 +
        '" cy="' +
        HEIGHT / 2 +
        '" r="4" fill="#1f7f8e" stroke="' +
        INK_COLOR +
        '" stroke-width="1.5"/></svg>'
      );
    var coordinates = points.map(function (point, index) {
      return [
        (4 + (index * (WIDTH - 8)) / (points.length - 1)).toFixed(1),
        (HEIGHT - 5 - ((point.v - minimum) / valueSpan) * (HEIGHT - 10)).toFixed(1),
      ];
    });
    return (
      svgStart +
      '<polyline points="' +
      coordinates
        .map(function (point) {
          return point.join(',');
        })
        .join(' ') +
      '" fill="none" stroke="#1f7f8e" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/><circle cx="' +
      coordinates[coordinates.length - 1][0] +
      '" cy="' +
      coordinates[coordinates.length - 1][1] +
      '" r="3.5" fill="#1f7f8e" stroke="' +
      INK_COLOR +
      '" stroke-width="1.5"/></svg>'
    );
  }
  /* Barras por semana. items: {l, v, c (total previsto, opcional), t (texto do valor), empty} */
  function barChart(items, title, description, fill) {
    var WIDTH = 300,
      HEIGHT = 150,
      baseline = 112,
      topPadding = 22,
      count = items.length,
      gap = 4,
      barWidth = Math.max(6, Math.min(26, (WIDTH - 16 - gap * (count - 1)) / count)),
      startX = (WIDTH - (barWidth * count + gap * (count - 1))) / 2;
    var maximum = 1;
    items.forEach(function (item) {
      maximum = Math.max(maximum, item.value, item.planned || 0);
    });
    var labelInterval = Math.ceil(count / 6),
      maximumIndex = -1,
      maximumValue = -1;
    items.forEach(function (item, index) {
      if (item.value > maximumValue) {
        maximumValue = item.value;
        maximumIndex = index;
      }
    });
    var svg =
      '<line x1="6" x2="' +
      (WIDTH - 6) +
      '" y1="' +
      baseline +
      '" y2="' +
      baseline +
      '" stroke="' +
      INK_COLOR +
      '" stroke-width="2"/>';
    items.forEach(function (item, index) {
      var left = startX + index * (barWidth + gap),
        barHeight = (item.value / maximum) * (baseline - topPadding),
        top = baseline - barHeight;
      if (item.empty)
        svg +=
          '<rect data-bar="empty" x="' +
          left.toFixed(1) +
          '" y="' +
          (baseline - 8) +
          '" width="' +
          barWidth.toFixed(1) +
          '" height="8" fill="none" stroke="#7d6a58" stroke-width="1.5" stroke-dasharray="3 3"/>';
      else {
        if (item.planned) {
          var innerHeight = (item.planned / maximum) * (baseline - topPadding);
          svg +=
            '<rect data-bar="plan" x="' +
            left.toFixed(1) +
            '" y="' +
            (baseline - innerHeight).toFixed(1) +
            '" width="' +
            barWidth.toFixed(1) +
            '" height="' +
            innerHeight.toFixed(1) +
            '" fill="none" stroke="' +
            INK_COLOR +
            '" stroke-width="1.5" stroke-dasharray="3 2"/>';
        }
        if (item.value > 0)
          svg +=
            '<rect data-bar="value" x="' +
            left.toFixed(1) +
            '" y="' +
            top.toFixed(1) +
            '" width="' +
            barWidth.toFixed(1) +
            '" height="' +
            Math.max(barHeight, 1).toFixed(1) +
            '" fill="' +
            (fill || '#f8d96a') +
            '" stroke="' +
            INK_COLOR +
            '" stroke-width="2"/>';
        if (count <= 13 || index === maximumIndex || index === count - 1)
          svg +=
            '<text x="' +
            (left + barWidth / 2).toFixed(1) +
            '" y="' +
            (Math.min(top, baseline - ((item.planned || 0) / maximum) * (baseline - topPadding)) - 5).toFixed(1) +
            '" text-anchor="middle" font-size="12" font-weight="700">' +
            escapeHtml(item.valueLabel) +
            '</text>';
      }
      if (index % labelInterval === 0 || index === count - 1)
        svg +=
          '<text x="' +
          (left + barWidth / 2).toFixed(1) +
          '" y="' +
          (baseline + 18) +
          '" text-anchor="middle" font-size="12">' +
          escapeHtml(item.label) +
          '</text>';
    });
    return svgHeader('chart bars', WIDTH + ' ' + HEIGHT, title, description) + svg + '</svg>';
  }
  function heatmap(days, columns) {
    var WIDTH = 300,
      labelPadding = 16,
      cellSize = Math.min(18, Math.floor((WIDTH - labelPadding - 4) / columns)),
      HEIGHT = 6 + 7 * cellSize + 4,
      svg = '',
      row,
      column;
    ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].forEach(function (initial, index) {
      svg +=
        '<text x="8" y="' +
        (6 + index * cellSize + cellSize * 0.72).toFixed(1) +
        '" text-anchor="middle" font-size="' +
        Math.min(11, cellSize) +
        '" fill="#6b5546" style="fill:#6b5546">' +
        initial +
        '</text>';
    });
    days.forEach(function (day, index) {
      column = Math.floor(index / 7);
      row = index % 7;
      var left = labelPadding + column * cellSize,
        top = 6 + row * cellSize;
      svg +=
        '<rect data-date="' +
        day.d +
        '" data-level="' +
        day.level +
        '" class="heatmap-cell' +
        (day.future ? ' is-future' : ' level-' + day.level) +
        '" x="' +
        (left + 1) +
        '" y="' +
        top +
        '" width="' +
        (cellSize - 2) +
        '" height="' +
        (cellSize - 2) +
        '" rx="2"/>';
      if (day.workoutDone || day.runDone || day.activityDone)
        svg +=
          '<circle data-done class="heatmap-done-dot" cx="' +
          (left + cellSize / 2).toFixed(1) +
          '" cy="' +
          (top + (cellSize - 2) / 2).toFixed(1) +
          '" r="' +
          Math.max(1.6, cellSize * 0.17).toFixed(1) +
          '"/>';
    });
    return { content: svg, width: WIDTH, height: HEIGHT };
  }

  function emptyBox(message, button) {
    return '<div class="card"><div class="empty" role="status">' + escapeHtml(message) + '</div>' + button + '</div>';
  }
  function weightButton() {
    return (
      '<button class="button ghost small-size" style="width:100%" data-action="openSheet" data-sheet="weight">' +
      renderIcon('scale', 20, INK_COLOR, 2) +
      ' Registrar peso</button>'
    );
  }
  function todayButton() {
    return '<button class="button ghost small-size" style="width:100%" data-action="nav" data-view="hoje">Ir para Hoje</button>';
  }
  function trendBadge(sign, value, unit, digits) {
    return (
      (value < 0 ? '−' : value > 0 ? '+' : '') + formatNumber(Math.abs(value), digits == null ? 1 : digits) + ' ' + unit
    );
  }

  function progressSegments(current) {
    var tabs = [
      ['resumo', 'Resumo'],
      ['corpo', 'Corpo'],
      ['forca', 'Força'],
      ['rotina', 'Rotina'],
    ];
    return (
      '<div class="segmented four-options" role="group" aria-label="Seções do progresso">' +
      tabs
        .map(function (tab) {
          return (
            '<button class="' +
            (current === tab[0] ? 'is-active' : '') +
            '" data-action="selectProgressTab" data-key="' +
            tab[0] +
            '" aria-pressed="' +
            (current === tab[0]) +
            '">' +
            tab[1] +
            '</button>'
          );
        })
        .join('') +
      '</div>'
    );
  }
  function periodSegments(current) {
    var periods = [
      ['4s', '4 sem'],
      ['3m', '3 meses'],
      ['tudo', 'Tudo'],
    ];
    return (
      '<div class="segmented" style="margin-top:8px" role="group" aria-label="Período">' +
      periods
        .map(function (period) {
          return (
            '<button class="' +
            (current === period[0] ? 'is-active' : '') +
            '" data-action="selectProgressPeriod" data-key="' +
            period[0] +
            '" aria-pressed="' +
            (current === period[0]) +
            '">' +
            period[1] +
            '</button>'
          );
        })
        .join('') +
      '</div>'
    );
  }

  function renderProgressSummary(report) {
    var summary = report.summary,
      allWeights = report.body.kg.all,
      html = '';
    html +=
      '<div class="card"><div class="caption">Como estou indo</div><div class="verdict" role="status">' +
      escapeHtml(summary.verdict) +
      '</div>';
    summary.highlights.forEach(function (highlight) {
      html +=
        '<div class="highlight"><div class="highlight-value"><span class="highlight-arrow" aria-hidden="true">' +
        highlight.arrow +
        '</span> ' +
        escapeHtml(highlight.big) +
        '</div><div class="highlight-text"><b>' +
        escapeHtml(highlight.title) +
        '</b><span class="small">' +
        escapeHtml(highlight.ctx) +
        '</span></div></div>';
    });
    html += '</div>';
    var hasAny = allWeights.length > 0 || report.strength.length > 0 || report.run.total > 0;
    if (!summary.highlights.length) {
      var tilesHtml = '';
      if (allWeights.length < 2)
        tilesHtml +=
          '<div class="pending-task"><span>Registrar o peso em 2 dias diferentes</span><button class="button ghost small-size" data-action="openSheet" data-sheet="weight">Registrar peso</button></div>';
      if (!report.strength.length)
        tilesHtml +=
          '<div class="pending-task"><span>Marcar as séries de um treino</span><button class="button ghost small-size" data-action="nav" data-view="hoje">Ir para Hoje</button></div>';
      if (!report.run.total && runDays().length)
        tilesHtml +=
          '<div class="pending-task"><span>Concluir uma corrida</span><button class="button ghost small-size" data-action="nav" data-view="hoje">Ir para Hoje</button></div>';
      html +=
        '<div class="card"><h2 class="heading-2" style="margin-bottom:8px">O que registrar</h2>' +
        (tilesHtml ||
          '<div class="small">Continue registrando: os destaques aparecem com 2 medições separadas por uma semana.</div>') +
        '</div>';
    }
    if (hasAny) {
      var body = report.body,
        settings = appState.settings,
        rows = [];
      function renderRow(label, initial, current, goal) {
        rows.push(
          '<tr><th scope="row">' +
            escapeHtml(label) +
            '</th><td>' +
            initial +
            '</td><td>' +
            current +
            '</td><td>' +
            goal +
            '</td></tr>',
        );
      }
      var lastWeight = allWeights.length ? allWeights[allWeights.length - 1].v : null;
      renderRow(
        'Peso',
        formatNumber(body.start.kg) + ' kg' + (body.start.kgSrc === 'metas' ? '*' : ''),
        lastWeight != null ? formatNumber(lastWeight) + ' kg' : '–',
        formatNumber(settings.wg) + ' kg',
      );
      var lastFat = body.bf.last ? body.bf.last.v : null;
      renderRow(
        'Gordura',
        formatNumber(body.start.bf) + '%' + (body.start.bfSrc === 'metas' ? '*' : ''),
        lastFat != null ? formatNumber(lastFat) + '%' : '–',
        formatNumber(settings.bfg) + '%',
      );
      renderRow(
        'Cintura',
        body.start.waist != null ? formatNumber(body.start.waist) + ' cm' : '–',
        body.waist.last ? formatNumber(body.waist.last.v) + ' cm' : '–',
        '–',
      );
      report.strength
        .filter(function (exercise) {
          return exercise.kind === 'kg' && !exercise.removed;
        })
        .sort(function (first, second) {
          return second.best.v - first.best.v;
        })
        .slice(0, 3)
        .forEach(function (exercise) {
          renderRow(exercise.name, formatNumber(exercise.first.v) + ' kg', formatNumber(exercise.last.v) + ' kg', '–');
        });
      if (report.run.longest)
        renderRow(
          'Maior corrida',
          '–',
          report.run.longest.km ? formatNumber(report.run.longest.km) + ' km' : report.run.longest.min + ' min',
          '–',
        );
      if (report.run.bestPace) renderRow('Melhor ritmo', '–', formatNumber(report.run.bestPace.v, 1) + ' min/km', '–');
      html +=
        '<div class="card"><h2 class="heading-2" style="margin-bottom:8px">Antes × agora</h2><table class="data-table before-after"><thead><tr><th scope="col"><span class="screen-reader-only">Medida</span></th><th scope="col">Início</th><th scope="col">Atual</th><th scope="col">Meta</th></tr></thead><tbody>' +
        rows.join('') +
        '</tbody></table>' +
        (body.start.kgSrc === 'metas' || body.start.bfSrc === 'metas'
          ? '<div class="small">* valor inicial das Metas (ainda sem medição)</div>'
          : '') +
        '</div>';
    }
    return html;
  }

  function renderProgressBody(report) {
    var body = report.body,
      seriesKey = bodySeries,
      style = SERIES_STYLES[seriesKey],
      series = body[seriesKey],
      points = series.pts,
      html = '',
      settings = appState.settings;
    var segments =
      '<div class="segmented" style="margin-bottom:12px" role="group" aria-label="Medida">' +
      ['kg', 'bf', 'waist']
        .map(function (option) {
          return (
            '<button class="' +
            (seriesKey === option ? 'is-active' : '') +
            '" data-action="selectBodySeries" data-key="' +
            option +
            '" aria-pressed="' +
            (seriesKey === option) +
            '">' +
            SERIES_STYLES[option].name +
            '</button>'
          );
        })
        .join('') +
      '</div>';
    html +=
      '<div class="card"><h2 class="heading-2" style="margin-bottom:8px">Curva de ' +
      style.name.toLowerCase() +
      ' &amp; metas</h2>' +
      segments;
    var goal = seriesKey === 'kg' ? settings.wg : seriesKey === 'bf' ? settings.bfg : null;
    if (!series.all.length) {
      html +=
        '<div class="empty" role="status">' +
        (seriesKey === 'kg'
          ? 'Registre seu peso em pelo menos 2 dias diferentes para ver a curva. Gordura e cintura são opcionais no mesmo registro.'
          : 'Sem medição de ' +
            style.name.toLowerCase() +
            ' ainda. Preencha esse campo ao registrar o peso para ver a curva.') +
        '</div>' +
        weightButton() +
        '</div>';
      return html;
    }
    var endDate = report.range.to,
      startDate = report.range.from;
    if (points.length) {
      if (points[0].d < startDate) startDate = points[0].d;
    } else {
      startDate = Forja.addDays(endDate, -28);
    }
    var projection = null;
    if (seriesKey === 'kg' && body.slope !== null && points.length >= 2) {
      var currentValue = body.fit !== null ? body.fit : series.last.v,
        weeksLeft = Forja.weeksToGoal(currentValue, settings.wg, body.slope);
      var extensionDays = report.range.period === '4s' ? 14 : report.range.period === '3m' ? 28 : 56;
      var projectedDays = weeksLeft !== null ? Math.min(extensionDays, Math.round(weeksLeft * 7)) : extensionDays;
      projection = {
        d0: endDate,
        v0: currentValue,
        d1: Forja.addDays(endDate, projectedDays),
        v1: currentValue + (body.slope / 7) * projectedDays,
      };
      endDate = Forja.addDays(endDate, extensionDays);
      if (projection.v1 < settings.wg) projection.v1 = settings.wg;
    }
    if (Forja.differenceInDays(endDate, startDate) < 7) startDate = Forja.addDays(endDate, -7);
    var firstPoint = points[0],
      lastPoint = points[points.length - 1];
    var change = points.length >= 2 ? Math.round((lastPoint.v - firstPoint.v) * 10) / 10 : null;
    var title =
      'Curva de ' +
      style.name.toLowerCase() +
      ' de ' +
      formatDayMonth(report.range.from) +
      ' a ' +
      formatDayMonth(report.range.to);
    var description = points.length
      ? points.length +
        (points.length === 1 ? ' medição' : ' medições') +
        ', de ' +
        formatNumber(firstPoint.v) +
        ' a ' +
        formatNumber(lastPoint.v) +
        ' ' +
        style.unit +
        (goal != null ? ', meta ' + formatNumber(goal) + ' ' + style.unit : '')
      : 'Sem medições no período';
    var chart = points.length
      ? lineChart({
          key: seriesKey,
          thin: seriesKey === 'kg',
          points: points,
          startDate: startDate,
          endDate: endDate,
          goal: goal,
          projection: projection,
          title: title,
          description: description,
          decimals: 1,
        })
      : '';
    var summary = !points.length
      ? 'Nenhuma medição neste período. Escolha um período maior.'
      : change === null
        ? 'Uma medição no período: ' +
          formatNumber(lastPoint.v) +
          ' ' +
          style.unit +
          ' em ' +
          formatDayMonth(lastPoint.d) +
          '. Registre em outro dia para ver a curva.'
        : trendBadge(0, change, style.unit) +
          ' no período (' +
          formatDayMonth(firstPoint.d) +
          ' a ' +
          formatDayMonth(lastPoint.d) +
          ')' +
          (seriesKey === 'kg' && body.slope !== null ? '; tendência ' + trendBadge(0, body.slope, 'kg/sem', 2) : '') +
          (goal != null && lastPoint.v > goal ? '; faltam ' + formatNumber(lastPoint.v - goal) + ' ' + style.unit : '');
    if (points.length)
      html += chartBox(
        chart,
        summary,
        ['Data', style.name + ' (' + style.unit + ')'],
        points.map(function (point) {
          return [formatDayMonth(point.d), formatNumber(point.v)];
        }),
      );
    else html += '<div class="small">' + escapeHtml(summary) + '</div>';
    var latestValue = series.last.v;
    html +=
      '<div class="three-columns number-summary"><div><div class="number-label">Atual</div><div class="number-value">' +
      formatNumber(latestValue) +
      ' ' +
      style.unit +
      '</div></div><div><div class="number-label">Meta</div><div class="number-value">' +
      (goal != null ? formatNumber(goal) + ' ' + style.unit : '–') +
      '</div></div><div><div class="number-label">Faltam</div><div class="number-value">' +
      (goal != null
        ? latestValue <= goal
          ? 'META ATINGIDA'
          : formatNumber(latestValue - goal) + ' ' + style.unit
        : '–') +
      '</div></div></div>';
    if (seriesKey === 'kg') {
      var fittedValue = body.fit !== null ? body.fit : latestValue,
        weeksRemaining = Forja.weeksToGoal(fittedValue, settings.wg, body.slope);
      html +=
        '<div class="small" style="margin-top:8px">Ritmo: ' +
        (fittedValue <= settings.wg
          ? 'meta atingida'
          : weeksRemaining !== null
            ? 'chegada em ' + weeksRemaining + (weeksRemaining === 1 ? ' semana' : ' semanas')
            : 'registre mais pesos para estimar') +
        '.</div>';
    }
    if (points.length < 2)
      html +=
        '<div class="empty" role="status" style="padding:8px 0">' +
        (seriesKey === 'kg'
          ? 'Registre seu peso em pelo menos 2 dias diferentes para ver a curva. Gordura e cintura são opcionais no mesmo registro.'
          : 'Registre ' + style.name.toLowerCase() + ' em pelo menos 2 dias diferentes para ver a curva.') +
        '</div>';
    html +=
      '<button class="button ghost small-size" style="margin-top:12px;width:100%" data-action="openSheet" data-sheet="weight">' +
      renderIcon('scale', 20, INK_COLOR, 2) +
      ' Registrar peso</button></div>';
    return html;
  }

  function exerciseLine(exercise) {
    var unit = exercise.unit;
    return (
      'Melhor ' +
      formatNumber(exercise.best.v) +
      ' ' +
      unit +
      (exercise.best.extra > 0 ? ' (+' + formatNumber(exercise.best.extra) + ' kg)' : '') +
      (exercise.delta !== null ? ' • ' + trendBadge(0, exercise.delta, unit) : '') +
      (exercise.sessions.length === 1 ? ' • 1 sessão' : '')
    );
  }
  function renderProgressStrength(report) {
    if (!report.strength.length)
      return emptyBox(
        'Marque as séries de um treino em Hoje. A partir da 2ª sessão do mesmo exercício aparece a evolução.',
        todayButton(),
      );
    var html =
      '<div class="card"><h2 class="heading-2" style="margin-bottom:4px">Força por exercício</h2><div class="small" style="margin-bottom:8px">Carga de trabalho: maior carga com o mínimo de repetições do exercício. Toque para ver as sessões.</div>';
    report.strength.forEach(function (exercise) {
      var points = exercise.period.map(function (session) {
        return { d: session.d, v: session.v };
      });
      html +=
        '<button class="exercise-row" data-action="openSheet" data-sheet="exerciseHistory" data-id="' +
        escapeHtml(exercise.id) +
        '" aria-label="' +
        escapeHtml(exercise.name) +
        ': ' +
        escapeHtml(exerciseLine(exercise)) +
        (exercise.pr ? ' • recorde' : '') +
        '"><span class="exercise-row-main"><span class="exercise-row-name">' +
        escapeHtml(exercise.name) +
        (exercise.removed ? ' <span class="small">(removido)</span>' : '') +
        '</span><span class="exercise-row-sets">' +
        escapeHtml(exerciseLine(exercise)) +
        (exercise.pr ? ' • <em>PR</em>' : '') +
        '</span></span>' +
        sparkline(
          points,
          exercise.name,
          points.length + ' sessões no período, última ' + formatNumber(exercise.last.v) + ' ' + exercise.unit,
        ) +
        '</button>';
    });
    return html + '</div>';
  }
  function exDetail(id) {
    var report = Forja.history(appState, { today: today(), period: 'tudo' }),
      exercise = report.strength.filter(function (entry) {
        return entry.id === id;
      })[0];
    if (!exercise)
      return '<h2 class="heading-2" id="sheet-title">Exercício</h2><p class="small">Sem sessões registradas.</p><button class="button ghost" data-action="closeSheet">Fechar</button>';
    var points = exercise.sessions.map(function (session) {
        return { d: session.d, v: session.v, gap: false };
      }),
      html =
        '<h2 class="heading-2">' +
        escapeHtml(exercise.name) +
        '</h2><div class="small">' +
        escapeHtml(exerciseLine(exercise)) +
        ' • melhor em ' +
        formatDayMonth(exercise.best.d) +
        '</div>';
    if (exercise.sessions.length === 1)
      html += '<div class="small" style="margin:8px 0">1 sessão registrada. A evolução aparece a partir da 2ª.</div>';
    else {
      var startDate = points[0].d,
        endDate = points[points.length - 1].d;
      html +=
        '<div class="chart-box">' +
        lineChart({
          key: 'kg',
          points: points,
          startDate: startDate,
          endDate: Forja.differenceInDays(endDate, startDate) < 7 ? Forja.addDays(startDate, 7) : endDate,
          goal: null,
          projection: null,
          decimals: 1,
          title: 'Evolução de ' + exercise.name,
          description:
            points.length +
            ' sessões, de ' +
            formatNumber(points[0].v) +
            ' a ' +
            formatNumber(points[points.length - 1].v) +
            ' ' +
            exercise.unit,
        }) +
        '</div>';
    }
    html += tableHtml(
      ['Data', 'Melhor (' + exercise.unit + ')', 'Séries'],
      exercise.sessions
        .slice()
        .reverse()
        .map(function (session) {
          return [
            formatDayMonth(session.d),
            formatNumber(session.v) + (session.extra > 0 ? ' (+' + formatNumber(session.extra) + ' kg)' : ''),
            session.sets
              .map(function (loggedSet) {
                return loggedSet.r + (loggedSet.l ? '×' + formatNumber(loggedSet.l) : '');
              })
              .join(' '),
          ];
        }),
    );
    return html + '<button class="button ghost" data-action="closeSheet" style="margin-top:12px">Fechar</button>';
  }

  function renderProgressRoutine(report, xpMap) {
    var weeks = report.weeks,
      html = '',
      hasAny =
        weeks.some(function (week) {
          return week.hasData;
        }) || report.run.total > 0;
    if (!hasAny)
      return emptyBox('Conclua treinos e corridas em Hoje. A primeira semana completa aparece aqui.', todayButton());
    var planned = 0,
      done = 0,
      partial = 0;
    weeks.forEach(function (week) {
      planned += week.planned;
      done += week.done;
      partial += week.partial;
    });
    /* aderência */
    var items = weeks.map(function (week) {
      return {
        label: formatDayMonth(week.start),
        value: week.done,
        planned: week.planned,
        valueLabel: week.planned ? week.done + '/' + week.planned : '–',
        empty: !week.hasData,
      };
    });
    html += '<div class="card"><h2 class="heading-2" style="margin-bottom:8px">Treinos por semana</h2>';
    var plannedLine = planned
      ? done + ' de ' + planned + ' completos' + (partial ? ' (+' + partial + ' parcial)' : '')
      : 'Nenhum treino previsto no período';
    html +=
      '<div class="verdict small-size">' +
      escapeHtml(plannedLine) +
      '</div>' +
      chartBox(
        barChart(items.slice(-26), 'Treinos completos por semana', plannedLine, '#1f7f8e'),
        'Barra cheia: completos. Contorno tracejado: previstos. Semana sem registro: contorno pontilhado.',
        ['Semana', 'Completos', 'Previstos', 'Parciais'],
        weeks.map(function (week) {
          return [
            formatDayMonth(week.start),
            week.hasData ? String(week.done) : 'sem registro',
            String(week.planned),
            String(week.partial),
          ];
        }),
      ) +
      '</div>';
    /* mapa */
    var columns = report.days.length / 7,
      heatmapSvg = heatmap(report.days, columns),
      doneWhat =
        runDays().length ||
        report.days.some(function (day) {
          return day.runDone;
        })
          ? 'treino, corrida ou atividade'
          : 'treino ou atividade',
      doneN = report.days.filter(function (day) {
        return day.workoutDone || day.runDone || day.activityDone;
      }).length;
    html +=
      '<div class="card"><h2 class="heading-2" style="margin-bottom:8px">Mapa de dias</h2><div class="chart-box">' +
      svgHeader(
        'heatmap',
        heatmapSvg.width + ' ' + heatmapSvg.height,
        'Mapa de dias',
        columns + ' semanas, ' + doneN + ' dias com ' + doneWhat + ' concluídos',
      ) +
      heatmapSvg.content +
      '</svg>' +
      '<div class="small">' +
      (report.truncated ? 'Mostrando as últimas 26 semanas. ' : '') +
      'Linhas: segunda a domingo. Cor: XP do dia. Ponto: ' +
      doneWhat +
      ' concluídos (' +
      doneN +
      ' dias).</div>' +
      '<div class="legend" aria-hidden="true"><span class="heatmap-cell level-0"></span> 0 <span class="heatmap-cell level-1"></span><span class="heatmap-cell level-2"></span><span class="heatmap-cell level-3"></span><span class="heatmap-cell level-4"></span> mais XP</div>' +
      '<details class="numbers"><summary>Ver números</summary>' +
      tableHtml(
        ['Semana', 'Dias com XP', 'Dias concluídos'],
        weeks.slice(-26).map(function (week) {
          var weekDays = report.days.filter(function (day) {
            return day.d >= week.start && day.d <= Forja.addDays(week.start, 6);
          });
          return [
            formatDayMonth(week.start),
            String(
              weekDays.filter(function (day) {
                return day.xp > 0;
              }).length,
            ),
            String(
              weekDays.filter(function (day) {
                return day.workoutDone || day.runDone || day.activityDone;
              }).length,
            ),
          ];
        }),
      ) +
      '</details></div>' +
      '<button class="button ghost small-size" style="margin-top:8px;width:100%" data-action="showMonthCalendar">Ver calendário do mês</button></div>';
    /* corrida */
    var run = report.run,
      minuteItems = weeks.map(function (week) {
        return {
          label: formatDayMonth(week.start),
          value: week.runMin,
          valueLabel: String(Math.round(week.runMin)),
          empty: !week.hasData,
        };
      });
    if (runDays().length || run.total)
      html += '<div class="card"><h2 class="heading-2" style="margin-bottom:8px">Corrida</h2>';
    if (!runDays().length && !run.total) {
      /* sem dias de corrida no cronograma: o bloco inteiro some */
    } else if (run.sessions.length) {
      html +=
        '<div class="small" style="margin-bottom:6px">' +
        (run.longest
          ? 'Maior corrida: ' + (run.longest.km ? formatNumber(run.longest.km) + ' km' : run.longest.min + ' min')
          : '') +
        (run.bestPace
          ? ' • Melhor ritmo: ' + formatNumber(run.bestPace.v, 1) + ' min/km'
          : ' • Ritmo: registre minutos e km') +
        '</div>' +
        chartBox(
          barChart(
            minuteItems.slice(-26),
            'Minutos de corrida por semana',
            run.sessions.length + ' corridas no período',
            '#f8d96a',
          ),
          'Minutos de corrida por semana.',
          ['Semana', 'Minutos', 'Km'],
          weeks.map(function (week) {
            return [
              formatDayMonth(week.start),
              week.hasData ? formatNumber(week.runMin, 0) : 'sem registro',
              formatNumber(week.runKm),
            ];
          }),
        );
    } else
      html += '<div class="empty" role="status">Nenhuma corrida neste período. Conclua a corrida do dia em Hoje.</div>';
    if (run.total)
      html +=
        '<div class="list-item"><b>Corrida:</b> ' +
        run.total +
        (run.total === 1 ? ' sessão' : ' sessões') +
        (run.km ? ' • ' + formatNumber(run.km) + ' km' : '') +
        '</div>';
    if (runDays().length || run.total) html += '</div>';
    /* xp por semana */
    var xpItems = weeks.map(function (week) {
      return {
        label: formatDayMonth(week.start),
        value: week.xp,
        valueLabel: formatCompact(week.xp),
        empty: !week.hasData,
      };
    });
    html +=
      '<div class="card"><h2 class="heading-2" style="margin-bottom:8px">XP por semana</h2>' +
      chartBox(
        barChart(xpItems.slice(-26), 'XP por semana', 'Total de XP ganho em cada semana', '#f8d96a'),
        'XP ganho em cada semana do período.',
        ['Semana', 'XP'],
        weeks.map(function (week) {
          return [formatDayMonth(week.start), week.hasData ? formatNumber(week.xp, 0) : 'sem registro'];
        }),
      ) +
      '</div>';
    /* xp por dia (existente) */
    html +=
      '<div class="card" id="xp-by-day"><h2 class="heading-2" style="margin-bottom:12px">XP por dia • ' +
      (progressMode === 'semana' ? 'Semana atual' : 'Mês') +
      '</h2><div class="segmented" style="margin-bottom:12px"><button class="' +
      (progressMode === 'semana' ? 'is-active' : '') +
      '" data-action="selectProgressMode" data-mode="semana">Semana</button><button class="' +
      (progressMode === 'mes' ? 'is-active' : '') +
      '" data-action="selectProgressMode" data-mode="mes">Mês</button></div>';
    if (progressMode === 'semana') {
      var weekSummary = weekBars();
      html +=
        '<div class="chart-box">' +
        weekSummary.svg +
        '<div class="small" style="margin-top:8px"><span style="display:inline-block;width:12px;height:12px;background:#1f7f8e;border:2px solid ' +
        INK_COLOR +
        ';vertical-align:-2px"></span> ' +
        (runDays().length ? 'corrida e ' : '') +
        'atividades &nbsp; <span style="display:inline-block;width:12px;height:12px;background:#f8d96a;border:2px solid ' +
        INK_COLOR +
        ';vertical-align:-2px"></span> treino e hábitos</div><details class="numbers"><summary>Ver números</summary>' +
        tableHtml(
          ['Dia', 'XP'],
          weekSummary.values.map(function (entry) {
            return [
              WEEKDAY_SHORT_NAMES[Forja.weekdayOf(entry.date)] + ' ' + formatDayMonth(entry.date),
              formatNumber(entry.total, 0),
            ];
          }),
        ) +
        '</details></div><div class="caption" style="margin-top:8px;color:var(--ink)">MÉDIA: ' +
        formatNumber(weekSummary.average, 0) +
        ' XP/DIA • SEQUÊNCIA: ' +
        Forja.streak(appState, today(), xpMap) +
        ' DIAS ' +
        renderIcon('flame', 14, '#d03a20', 1.8, '#d03a20') +
        '</div>';
    } else html += monthView();
    html += '</div>';
    /* banhos gelados (existente) */
    if (Forja.habitKeys(appState).indexOf('ice') >= 0) {
      var lastDays = [],
        index,
        doneCount = 0;
      for (index = 9; index >= 0; index--) {
        var date = Forja.addDays(today(), -index),
          ok = !!Forja.habitValues(appState, date).ice;
        lastDays.push(ok);
        if (ok) doneCount++;
      }
      var totalIce = 0;
      Object.keys(appState.logs).forEach(function (logDate) {
        if (appState.logs[logDate].h && appState.logs[logDate].h.ice) totalIce++;
      });
      html +=
        '<div class="card"><div class="list-item"><b>Banhos gelados ' +
        renderIcon('snow', 15, '#1f7f8e', 2) +
        ':</b> ' +
        doneCount +
        ' / 10 dias concluídos • ' +
        totalIce +
        ' no total</div><div class="ten-dots">' +
        lastDays
          .map(function (ok) {
            return (
              '<span class="dot ' +
              (ok ? '' : 'is-missed') +
              '">' +
              (ok ? renderIcon('snow', 18, '#1f7f8e', 2.2) : '') +
              '</span>'
            );
          })
          .join('') +
        '</div></div>';
    }
    return html;
  }

  function viewProgress() {
    var xpMap = progressTab === 'rotina' ? Forja.xpByDate(appState) : null,
      period = progressPeriod || Forja.defaultPeriod(appState, today());
    var report = Forja.history(appState, { today: today(), period: progressTab === 'resumo' ? 'tudo' : period });
    var html = '<div class="screen">' + smallHead('PROGRESSO', goalLine()) + progressSegments(progressTab);
    if (progressTab !== 'resumo') html += periodSegments(period);
    html += '<div class="progress-body" style="margin-top:12px">';
    if (progressTab === 'resumo') html += renderProgressSummary(report);
    else if (progressTab === 'corpo') html += renderProgressBody(report);
    else if (progressTab === 'forca') html += renderProgressStrength(report);
    else html += renderProgressRoutine(report, xpMap);
    html += '</div>';
    if (
      progressTab === 'rotina' &&
      Object.keys(xpMap).some(function (date) {
        return xpMap[date] > 0;
      })
    )
      html +=
        '<button class="button ghost" data-action="openSheet" data-sheet="history">Ver histórico completo</button>';
    return html + '</div>';
  }

  /* ---------- PLANO ---------- */
  function currentActivities() {
    return appState.settings.activities.filter(function (activity) {
      return activity.on;
    });
  }
  function runDays() {
    return [1, 2, 3, 4, 5, 6, 0].filter(function (weekday) {
      return appState.settings.schedule[weekday] === 'R';
    });
  }
  function planSummary() {
    var schedule = appState.settings.schedule,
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
  function viewPlan() {
    var settings = appState.settings,
      week = Forja.programWeek(appState, today()),
      runningWeek = Forja.runWeek(appState, today()),
      totalWeeks = settings.months * 4.345;
    var hasRun = runDays().length > 0;
    if (!hasRun && planTab === 'R') planTab = 'A';
    var html =
      '<div class="screen">' +
      smallHead(
        'PLANO',
        planSummary() + settings.months + ' MESES',
        'SEMANA ' + week + ' DE ' + Math.round(totalWeeks),
      );
    html += '<div class="card"><h2 class="heading-2" style="margin-bottom:12px">Semana</h2><div class="week">';
    [1, 2, 3, 4, 5, 6, 0].forEach(function (weekday) {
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
    html +=
      '<div class="segmented"><button class="' +
      (planTab === 'A' ? 'is-active' : '') +
      '" data-action="selectPlanTab" data-key="A">A</button><button class="' +
      (planTab === 'B' ? 'is-active' : '') +
      '" data-action="selectPlanTab" data-key="B">B</button><button class="' +
      (planTab === 'C' ? 'is-active' : '') +
      '" data-action="selectPlanTab" data-key="C">C</button>' +
      (hasRun
        ? '<button class="' +
          (planTab === 'R' ? 'is-active' : '') +
          '" data-action="selectPlanTab" data-key="R">Corrida</button>'
        : '') +
      '</div>';
    if (planTab === 'R') {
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
      var workout = appState.plan[planTab];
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
    return html + '</div>';
  }

  /* ---------- AJUSTES ---------- */
  function viewSettings() {
    var settings = appState.settings,
      notifications = settings.notif,
      html =
        '<div class="screen">' +
        smallHead('AJUSTES', 'Lembretes, metas e backup') +
        '<button class="button ghost" data-action="openSheet" data-sheet="howItWorks" data-key="settings">Como funciona</button>';
    var granted = notificationPermission === 'granted',
      denied = notificationPermission === 'denied',
      isUnsupported = notificationPermission === 'unsupported';
    html += '<div class="card"><h2 class="heading-2" style="margin-bottom:8px">Notificações</h2>';
    html +=
      '<div class="setting-row"><div class="grow"><div class="setting-title">Receber lembretes</div><div class="small" style="color:' +
      (granted ? '#3f8f4f' : denied ? '#a82a14' : 'var(--muted)') +
      '">' +
      (isUnsupported
        ? 'Este navegador não suporta notificações'
        : granted
          ? 'Permitido neste aparelho'
          : denied
            ? 'Bloqueado nas configurações do navegador'
            : 'Toque para permitir') +
      '</div></div><button class="switch ' +
      (notifications.on && granted ? 'is-active' : '') +
      '" role="switch" aria-checked="' +
      (notifications.on && granted) +
      '" aria-label="Receber lembretes" data-action="toggleNotifications"><i></i></button></div>';
    notifications.items.forEach(function (item) {
      if (item.id === 'run' && !runDays().length) return;
      var weekdayLabel =
        item.id === 'train'
          ? [1, 2, 3, 4, 5, 6, 0].filter(function (weekday) {
              return ['A', 'B', 'C'].indexOf(appState.settings.schedule[weekday]) >= 0;
            })
          : item.id === 'run'
            ? runDays()
            : item.days;
      var days =
        weekdayLabel.length === 7
          ? 'Todo dia'
          : weekdayLabel.length
            ? weekdayLabel
                .map(function (weekday) {
                  return WEEKDAY_SHORT_NAMES[weekday];
                })
                .join(', ')
            : 'Nenhum dia';
      html +=
        '<div class="setting-row"><button class="grow" style="text-align:left;background:none;border:0;padding:0;min-height:44px" data-action="openSheet" data-sheet="reminder" data-id="' +
        item.id +
        '"><div class="setting-title">' +
        escapeHtml(item.label) +
        '</div><div class="small">' +
        days +
        ' • ' +
        item.time +
        (item.id === 'train' || item.id === 'run' ? ' • aviso ' + (item.lead || 0) + ' min antes' : '') +
        '</div></button><button class="switch ' +
        (item.on ? 'is-active' : '') +
        '" role="switch" aria-checked="' +
        item.on +
        '" aria-label="' +
        escapeHtml(item.label) +
        '" data-action="toggleReminder" data-id="' +
        item.id +
        '"><i></i></button></div>';
    });
    html +=
      '<div class="row" style="margin-top:12px"><button class="button ghost small-size grow" data-action="testNotification">Testar notificação</button></div>';
    html +=
      '<div class="row" style="margin-top:12px"><button class="button ghost small-size grow" data-action="exportCalendar">Exportar lembretes (.ics)</button></div><div class="small" style="margin-top:8px">No iPhone, adicione o app à Tela de Início antes de ativar.' +
      (settings.icsAt
        ? ' Último arquivo gerado em ' +
          shortDate(settings.icsAt) +
          '/' +
          settings.icsAt.slice(0, 4) +
          '; exporte de novo se mudar a rotina.'
        : '') +
      '</div>';
    html +=
      '<div class="note-box" style="margin-top:12px">Os lembretes aparecem só com o app aberto ou aberto há pouco. Para ser avisado com o app fechado, importe o arquivo de calendário (.ics) no celular.</div></div>';
    html +=
      '<div class="card"><h2 class="heading-2" style="margin-bottom:8px">Atividades</h2><p class="small" style="margin:0 0 8px">Natação, futebol, yoga ou o que você fizer além do treino. Cada uma tem dias, horário, aviso e XP próprios.</p>';
    if (!settings.activities.length) html += '<div class="empty">Nenhuma atividade cadastrada.</div>';
    settings.activities.forEach(function (activity) {
      var weekdayLabel =
        activity.days.length === 7
          ? 'Todo dia'
          : activity.days.length
            ? [1, 2, 3, 4, 5, 6, 0]
                .filter(function (weekday) {
                  return activity.days.indexOf(weekday) >= 0;
                })
                .map(function (weekday) {
                  return WEEKDAY_SHORT_NAMES[weekday];
                })
                .join(', ')
            : 'Sem dias fixos';
      html +=
        '<div class="setting-row"><button class="grow" style="text-align:left;background:none;border:0;padding:0;min-height:44px" data-action="openSheet" data-sheet="activity" data-id="' +
        activity.id +
        '"><div class="setting-title">' +
        escapeHtml(activity.name) +
        '</div><div class="small">' +
        weekdayLabel +
        (activity.time ? ' • ' + activity.time : '') +
        (activity.remind.on && activity.time ? ' • aviso ' + activity.remind.lead + ' min' : '') +
        ' • ' +
        activity.xp +
        ' XP</div></button><button class="switch ' +
        (activity.on ? 'is-active' : '') +
        '" role="switch" aria-checked="' +
        activity.on +
        '" aria-label="' +
        escapeHtml(activity.name) +
        '" data-action="toggleActivity" data-id="' +
        activity.id +
        '"><i></i></button></div>';
    });
    html +=
      '<button class="button ghost small-size" style="margin-top:12px;width:100%" data-action="newActivity">' +
      renderIcon('plus', 18) +
      ' Adicionar atividade</button></div>';
    html +=
      '<div class="card"><h2 class="heading-2" style="margin-bottom:8px">Hábitos</h2><p class="small" style="margin:0 0 8px">Ligue só o que faz sentido para você. Você também pode criar hábitos de sim ou não.</p>';
    settings.habitDefs.forEach(function (definition) {
      var habitName = escapeHtml(definition.type === 'builtin' ? HABIT_NAMES[definition.id] : definition.name);
      html +=
        '<div class="setting-row">' +
        (definition.type === 'builtin'
          ? '<div class="grow"><div class="setting-title">' + habitName + '</div></div>'
          : '<button class="grow" style="text-align:left;background:none;border:0;padding:0;min-height:44px" data-action="openSheet" data-sheet="habitDefinition" data-id="' +
            definition.id +
            '"><div class="setting-title">' +
            habitName +
            '</div><div class="small">Sim ou não</div></button>') +
        '<button class="switch ' +
        (definition.on ? 'is-active' : '') +
        '" role="switch" aria-checked="' +
        definition.on +
        '" aria-label="' +
        habitName +
        '" data-action="toggleHabitDefinition" data-id="' +
        definition.id +
        '"><i></i></button></div>';
    });
    html +=
      '<button class="button ghost small-size" style="margin-top:12px;width:100%" data-action="newHabitDefinition">' +
      renderIcon('plus', 18) +
      ' Adicionar hábito</button></div>';
    html +=
      '<div class="card"><h2 class="heading-2" style="margin-bottom:12px">Metas</h2><div class="stack-12"><div class="two-columns"><div class="field"><label for="goal-start-weight">Peso inicial (kg)</label><input id="goal-start-weight" data-field="settings.w0" inputmode="decimal" value="' +
      formatDecimal(settings.w0) +
      '"></div><div class="field"><label for="goal-target-weight">Peso meta (kg)</label><input id="goal-target-weight" data-field="settings.wg" inputmode="decimal" value="' +
      formatDecimal(settings.wg) +
      '"></div></div><div class="two-columns"><div class="field"><label for="goal-start-fat">Gordura inicial (%)</label><input id="goal-start-fat" data-field="settings.bf0" inputmode="decimal" value="' +
      formatDecimal(settings.bf0) +
      '"></div><div class="field"><label for="goal-target-fat">Gordura meta (%)</label><input id="goal-target-fat" data-field="settings.bfg" inputmode="decimal" value="' +
      formatDecimal(settings.bfg) +
      '"></div></div><div class="two-columns"><div class="field"><label for="goal-start-date">Início</label><input id="goal-start-date" type="date" data-field="settings.start" value="' +
      settings.start +
      '"></div><div class="field"><label for="goal-months">Duração (meses)</label><input id="goal-months" data-field="settings.months" inputmode="numeric" value="' +
      settings.months +
      '"></div></div></div></div>';
    html +=
      '<div class="card"><h2 class="heading-2" style="margin-bottom:12px">Metas de hábitos por dia</h2><div class="stack-12"><div class="two-columns"><div class="field"><label for="goal-water">Água (litros)</label><input id="goal-water" data-field="habits.water" inputmode="decimal" value="' +
      formatDecimal(settings.habits.water) +
      '"></div><div class="field"><label for="goal-protein">Proteína (g)</label><input id="goal-protein" data-field="habits.protein" inputmode="numeric" value="' +
      settings.habits.protein +
      '"></div></div><div class="two-columns"><div class="field"><label for="goal-sleep">Sono (horas)</label><input id="goal-sleep" data-field="habits.sleep" inputmode="decimal" value="' +
      formatDecimal(settings.habits.sleep) +
      '"></div><div class="field"><label for="goal-steps">Passos</label><input id="goal-steps" data-field="habits.steps" inputmode="numeric" value="' +
      settings.habits.steps +
      '"></div></div></div></div>';
    var lastBackup = readStorage(KEY_LAST_BACKUP),
      previousAt = readStorage(KEY_PREVIOUS_AT),
      hasPrev = !!readStorage(KEY_PREVIOUS),
      hasCorrupt = !!readStorage(KEY_CORRUPT);
    var lastBackupText = lastBackup
      ? 'Último backup: ' +
        shortDate(lastBackup) +
        '/' +
        lastBackup.slice(0, 4) +
        (Forja.differenceInDays(today(), lastBackup) > 14 ? '. Faz mais de 14 dias, exporte de novo.' : '.')
      : 'Você ainda não exportou nenhum backup.';
    html +=
      '<div class="card"><h2 class="heading-2" style="margin-bottom:8px">Seus dados</h2><p class="small" style="margin:0 0 8px">Tudo fica só neste aparelho. Exporte um backup de vez em quando, principalmente antes de trocar de celular.</p><p class="small" style="margin:0 0 12px">' +
      lastBackupText +
      (persisted === true ? ' Armazenamento protegido pelo navegador.' : '') +
      '</p><div class="two-columns"><button class="button ghost small-size" data-action="exportBackup">Exportar</button><button class="button ghost small-size" data-action="pickImportFile">Importar</button></div><input type="file" id="import-file" accept="application/json,.json" hidden><div class="two-columns" style="margin-top:12px"><button class="button ghost small-size" data-action="openSheet" data-sheet="demo">Ver com dados de exemplo</button><button class="button danger small-size" data-action="openSheet" data-sheet="wipe">Apagar tudo</button></div>' +
      '<button class="button ghost small-size" style="margin-top:12px;width:100%" data-action="openSheet" data-sheet="backupText">Copiar backup como texto</button>' +
      (hasPrev
        ? '<button class="button ghost small-size" style="margin-top:12px;width:100%" data-action="openSheet" data-sheet="restore">Restaurar versão anterior' +
          (previousAt ? ' (' + shortDate(previousAt) + ')' : '') +
          '</button><div class="small" style="margin-top:8px">Guardada automaticamente antes de importar, apagar ou carregar o exemplo.</div>'
        : '') +
      (hasCorrupt
        ? '<button class="button ghost small-size" style="margin-top:12px;width:100%" data-action="downloadCorruptData">Baixar cópia dos dados ilegíveis</button>'
        : '') +
      '</div>';
    if (deferredPrompt) html += '<button class="button yellow" data-action="installApp">Instalar o app</button>';
    html += '<div class="small" style="text-align:center">Forja 1.0 • dados guardados no aparelho</div></div>';
    return html;
  }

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
  function readNumber(id, thousands) {
    var input = queryElement('#' + id);
    if (!input) return NaN;
    return Forja.parseNumber(input.value, thousands);
  }
  function weekdayActivities(weekday) {
    return appState.settings.activities
      .map(function (activity) {
        return (
          '<div class="setting-row"><div class="setting-title" id="weekday-activity-' +
          activity.id +
          '">' +
          escapeHtml(activity.name) +
          '</div><button class="switch ' +
          (activity.days.indexOf(weekday) >= 0 ? 'is-active' : '') +
          '" role="switch" aria-checked="' +
          (activity.days.indexOf(weekday) >= 0) +
          '" aria-labelledby="weekday-activity-' +
          activity.id +
          '" data-action="toggleWeekdayActivity" data-weekday="' +
          weekday +
          '" data-id="' +
          activity.id +
          '"><i></i></button></div>'
        );
      })
      .join('');
  }
  function extrasHtml() {
    var log = appState.logs[date] || {},
      scheduledIds = Forja.activityIdsOn(appState, date),
      html = '';
    appState.settings.activities.forEach(function (activity) {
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
    var weekdayButtons = [1, 2, 3, 4, 5, 6, 0]
      .map(function (weekday) {
        return (
          '<button type="button" data-action="toggleActivityDay" data-weekday="' +
          weekday +
          '" aria-pressed="' +
          (activity.days.indexOf(weekday) >= 0) +
          '" aria-label="' +
          WEEKDAY_NAMES[weekday] +
          '" style="' +
          (activity.days.indexOf(weekday) >= 0 ? 'background:var(--yellow)' : '') +
          '">' +
          WEEKDAY_SHORT_NAMES[weekday] +
          '</button>'
        );
      })
      .join('');
    function switchRow(flag, label, on) {
      return (
        '<div class="setting-row"><div class="setting-title" id="switch-' +
        flag +
        '">' +
        label +
        '</div><button type="button" class="switch ' +
        (on ? 'is-active' : '') +
        '" role="switch" aria-checked="' +
        on +
        '" aria-labelledby="switch-' +
        flag +
        '" data-action="toggleActivityFlag" data-field="' +
        flag +
        '"><i></i></button></div>'
      );
    }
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
      switchRow('remind', 'Avisar no horário', activity.remind.on) +
      switchRow('streak', 'Conta para a sequência', activity.streak) +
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
  function sheetHtml() {
    var current = sheet,
      html = '';
    if (current.name === 'series') {
      var setExercise = Forja.currentExercise(appState, current.id),
        today = Forja.exerciseToday(appState, setExercise, date),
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
        values = Forja.habitValues(appState, date),
        goals = appState.settings.habits;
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
          appState.weights.filter(function (entry) {
            return entry.d === date;
          })[0] || {},
        lastWeighing = appState.weights[appState.weights.length - 1] || {};
      html =
        '<h2 class="heading-2">Peso • ' +
        dayLabel(date) +
        '</h2><div class="small">Pese em jejum, depois de ir ao banheiro. Olhe a média da semana, não o dia. Gordura e cintura são opcionais.</div>' +
        '<div class="three-columns">' +
        field(
          'weigh-weight',
          'Peso (kg)',
          formatDecimal(recentWeighings.kg || lastWeighing.kg),
          'inputmode="decimal" placeholder="' + formatDecimal(appState.settings.w0) + '"',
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
      var todayWorkoutKey = Forja.workoutFor(appState, date);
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
        dayLabel(date) +
        '</h2>' +
        option('A', 'A • ' + escapeHtml(appState.plan.A.sub)) +
        option('B', 'B • ' + escapeHtml(appState.plan.B.sub)) +
        option('C', 'C • ' + escapeHtml(appState.plan.C.sub)) +
        option('R', 'Corrida') +
        option(null, 'Descanso') +
        (todayWorkoutKey !== 'R' &&
        !(
          appState.logs[date] &&
          appState.logs[date].run &&
          (appState.logs[date].run.done || appState.logs[date].run.min || appState.logs[date].run.km)
        )
          ? '<button class="button ghost" data-action="toggleRunForDay">' +
            (appState.logs[date] && appState.logs[date].runOn
              ? 'Tirar a corrida de hoje'
              : 'Também registrar corrida hoje') +
            '</button>'
          : '') +
        extrasHtml();
    } else if (current.name === 'weekday') {
      var pickedWeekday = current.weekday,
        scheduledKey = appState.settings.schedule[pickedWeekday];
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
    } else if (current.name === 'exercise' || current.name === 'exerciseNew') {
      var editedExercise =
        current.name === 'exercise'
          ? Forja.currentExercise(appState, current.id)
          : { n: '', o: '', sets: 3, min: 8, max: 12, kind: 'kg', load: 0, g: '', tip: '', q: '' };
      html =
        '<h2 class="heading-2">' +
        (current.name === 'exercise' ? 'Editar exercício' : 'Novo exercício') +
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
      var found = Forja.currentExercise(appState, current.id);
      html =
        '<h2 class="heading-2">Remover exercício?</h2><p class="small">' +
        escapeHtml(found ? found.n : '') +
        ' sai do treino. As séries que você já registrou continuam guardadas no histórico.</p><button class="button danger" data-action="confirmDeleteExercise" data-id="' +
        current.id +
        '">Remover</button><button class="button ghost" data-action="closeSheet">Cancelar</button>';
    } else if (current.name === 'restore') {
      var previousAt = readStorage(KEY_PREVIOUS_AT);
      var warning = ' Os dados de agora ficam guardados no lugar, então dá para desfazer.';
      if (appState.settings.demo)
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
        escapeHtml(current.text != null ? current.text : JSON.stringify(appState)) +
        '</textarea></div><button class="button" data-action="copyText">Copiar</button><button class="button ghost" data-action="closeSheet">Fechar</button>';
    } else if (current.name === 'workoutName') {
      var workout = appState.plan[planTab];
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
            [1, 2, 3, 4, 5, 6, 0]
              .map(function (weekday) {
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
              })
              .join('') +
            '</div></div>') +
        '<button class="button" data-action="saveReminder" data-id="' +
        reminder.id +
        '">Salvar</button>';
    } else if (current.name === 'activity') {
      var existing = current.id ? Forja.activityById(appState, current.id) : null;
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
      var editedActivity = Forja.activityById(appState, current.id);
      html =
        '<h2 class="heading-2">Remover atividade?</h2><p class="small">' +
        escapeHtml(editedActivity ? editedActivity.name : '') +
        ' sai da sua rotina e dos lembretes. O XP já ganho continua valendo e os dias marcados mantêm o nome.</p><button class="button danger" data-action="confirmDeleteActivity" data-id="' +
        current.id +
        '">Remover</button><button class="button ghost" data-action="closeSheet">Cancelar</button>';
    } else if (current.name === 'habitDefinition') {
      var editedDefinition = current.id
        ? appState.settings.habitDefs.filter(function (definition) {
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
      var removedDefinition = appState.settings.habitDefs.filter(function (definition) {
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
      var dates = Forja.xpByDate(appState),
        sortedDates = Object.keys(dates).sort().reverse();
      html = '<h2 class="heading-2">Histórico completo</h2>';
      if (!sortedDates.length) html += '<div class="empty">Nada registrado ainda.</div>';
      sortedDates.forEach(function (logDate) {
        var breakdown = Forja.dayBreakdown(appState, logDate),
          workoutKey = Forja.workoutFor(appState, logDate),
          parts = [];
        if (breakdown.sets)
          parts.push(breakdown.sets + ' séries' + (workoutKey && workoutKey !== 'R' ? ' (' + workoutKey + ')' : ''));
        if (breakdown.run) parts.push('corrida');
        breakdown.acts.forEach(function (activity) {
          parts.push(escapeHtml(activity.n));
        });
        if (breakdown.habits.length) {
          parts.push(breakdown.habits.length + '/' + breakdown.habitTotal + ' hábitos');
          appState.settings.habitDefs.forEach(function (definition) {
            if (definition.type === 'bool' && breakdown.habits.indexOf(definition.id) >= 0)
              parts.push(escapeHtml(definition.name));
          });
        }
        if (breakdown.weigh) {
          var weighings = appState.weights.filter(function (entry) {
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
    } else if (current.name === 'howItWorks') {
      var total = totalNow(),
        level = Forja.levelInfo(total).level,
        next = Forja.nextRank(total),
        XP_VALUES = Forja.XP;
      html =
        '<h2 class="heading-2">Como funciona</h2><p class="small">Patente atual: <b>' +
        Forja.rankOf(level) +
        '</b> (nível ' +
        level +
        ').' +
        (next
          ? ' Próxima: <b>' +
            next.name +
            '</b> no nível ' +
            next.level +
            ', faltam ' +
            formatNumber(next.xp, 0) +
            ' XP.'
          : '') +
        '</p>' +
        tableHtml(
          ['Ação', 'XP'],
          [
            ['Série concluída', XP_VALUES.set],
            ['Treino completo (bônus)', '+' + XP_VALUES.workout],
            ['Corrida concluída', XP_VALUES.run],
            ['Atividade', 'o XP de cada uma'],
            ['Hábito concluído', XP_VALUES.habit],
            ['Todos os hábitos do dia (2 ou mais ativos)', '+' + XP_VALUES.allHabits],
            ['Pesagem', XP_VALUES.weigh],
          ],
        ) +
        '<h3 class="heading-3">Sequência</h3><p class="small">Conta os dias seguidos com XP. Dia de descanso agendado e o dia de hoje ainda vazio não quebram. Perder uma atividade que não conta para a sequência também não.</p><button class="button ghost" data-action="closeSheet">Fechar</button>';
    } else if (current.name === 'demo') {
      html =
        '<h2 class="heading-2">Dados de exemplo</h2><p class="small">Isto substitui o que você registrou por 9 semanas de dados fictícios, só para ver o app cheio. Exporte um backup antes se já tem dados seus.</p><button class="button" data-action="confirmDemo">Carregar exemplo</button><button class="button ghost" data-action="closeSheet">Cancelar</button>';
    } else if (current.name === 'wipe') {
      html =
        '<h2 class="heading-2">Apagar tudo?</h2><p class="small">Treinos, pesos, hábitos e ajustes saem deste aparelho. Se houver registros, uma cópia fica em Ajustes, Restaurar versão anterior, até a próxima importação, exclusão ou exemplo.</p><button class="button danger" data-action="confirmWipe">Apagar tudo</button><button class="button ghost" data-action="closeSheet">Cancelar</button>';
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
    html = html.replace('<h2 class="heading-2">', '<h2 class="heading-2" id="sheet-title">');
    return (
      '<div class="scrim" data-action="dismissSheet"><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title"><div class="sheet-header"><div class="sheet-grabber"></div><button type="button" class="icon-button sheet-close" data-action="closeSheet" aria-label="Fechar">' +
      renderIcon('x', 22) +
      '</button></div>' +
      html +
      '</div></div>'
    );
  }

  /* ---------- render ---------- */
  var layer = null,
    root = null,
    mini = null;
  var prefersReducedMotion = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var effects = [],
    navigationEffect = false,
    previousBars = {},
    previousCounters = {},
    closing = false;

  /* ---- foco: render recria o DOM, então guardamos e devolvemos o foco ---- */
  var FOCUS_ATTRIBUTES = [
    'action',
    'id',
    'index',
    'icon',
    'key',
    'view',
    'value',
    'delta',
    'date',
    'sheet',
    'mode',
    'month',
    'weekday',
    'targetInput',
    'field',
  ];
  function toKebabCase(name) {
    return name.replace(/[A-Z]/g, function (letter) {
      return '-' + letter.toLowerCase();
    });
  }
  function selectorFor(element) {
    if (!element || !element.dataset || !element.dataset.action) return element && element.id ? '#' + element.id : null;
    return (
      '[data-action="' +
      element.dataset.action +
      '"]' +
      FOCUS_ATTRIBUTES.slice(1)
        .filter(function (attribute) {
          return element.dataset[attribute] !== undefined;
        })
        .map(function (attribute) {
          return '[data-' + toKebabCase(attribute) + '="' + element.dataset[attribute] + '"]';
        })
        .join('')
    );
  }
  function captureFocus() {
    var element = document.activeElement;
    if (
      !element ||
      element === document.body ||
      !(root.contains(element) || layer.contains(element) || (mini && mini.contains(element)))
    )
      return null;
    return selectorFor(element);
  }
  function restoreFocus(selector) {
    if (!selector) return false;
    var element = null;
    try {
      element = queryElement(selector, layer) || queryElement(selector, root) || queryElement(selector);
    } catch (error) {}
    if (element && element !== document.activeElement) {
      try {
        element.focus({ preventScroll: true });
      } catch (error) {}
    }
    return !!element;
  }
  function restoreOpener() {
    if (!openerSelector) return;
    var selector = openerSelector;
    openerSelector = null;
    restoreFocus(selector);
  }
  function render() {
    if (view !== 'hoje') backupShown = null;
    var scrollTop = window.scrollY,
      focusSelector = captureFocus(),
      hadSheet = !!queryElement('.sheet', layer);
    previousBars = {};
    queryAllElements('[data-bar-key]', root).forEach(function (element) {
      previousBars[view + '|' + date + '|' + element.dataset.barKey] = element.style.width;
    });
    root.className = (navigationEffect ? 'is-navigating ' : '') + 'below-compact-header';
    root.innerHTML =
      (view === 'hoje'
        ? viewToday()
        : view === 'progresso'
          ? viewProgress()
          : view === 'plano'
            ? viewPlan()
            : viewSettings()) + renderTabBar();
    layer.innerHTML = sheet ? sheetHtml() : '';
    window.scrollTo(0, scrollTop);
    afterRender();
    lockBg(!!sheet || !!queryElement('.level-up'));
    var sheetElement = queryElement('.sheet', layer);
    if (sheetElement) {
      sheetElement.setAttribute('tabindex', '-1');
      if (hadSheet) sheetElement.style.animation = 'none'; // redesenhar o sheet aberto não repete a entrada
      if (!hadSheet) {
        var firstField =
          sheet && (sheet.name === 'activity' || sheet.name === 'habitDefinition')
            ? queryElement('#activity-name, #habit-name', sheetElement)
            : null;
        if (firstField) firstField.focus({ preventScroll: true });
        else if (!(sheet && (sheet.name === 'habit' || sheet.name === 'weight')))
          sheetElement.focus({ preventScroll: true });
      } else restoreFocus(focusSelector);
    } else if (hadSheet) restoreOpener();
    else restoreFocus(focusSelector);
  }
  function afterRender() {
    if (!prefersReducedMotion) {
      queryAllElements('[data-bar-key]', root).forEach(function (element) {
        var previous = previousBars[view + '|' + date + '|' + element.dataset.barKey],
          next = element.style.width;
        if (previous !== undefined && previous !== next) {
          element.style.transition = 'none';
          element.style.width = previous;
          void element.offsetWidth;
          element.style.transition = 'width .7s cubic-bezier(.2,.8,.2,1)';
          element.style.width = next;
        }
      });
      queryAllElements('[data-counter]', root).forEach(function (element) {
        var key = element.dataset.counter,
          target = +element.dataset.value,
          previous = previousCounters[key];
        previousCounters[key] = target;
        if (previous !== undefined && target > previous) {
          var startTime = performance.now(),
            duration = 700;
          (function step(timestamp) {
            var progress = Math.min(1, (timestamp - startTime) / duration),
              eased = 1 - Math.pow(1 - progress, 3);
            element.textContent = formatNumber(Math.round(previous + (target - previous) * eased), 0);
            if (progress < 1 && element.isConnected) requestAnimationFrame(step);
            else if (element.isConnected) element.textContent = formatNumber(target, 0);
          })(startTime);
        }
      });
      effects.forEach(function (effect) {
        queryAllElements(effect.selector, root).forEach(function (element) {
          element.classList.remove(effect.className);
          void element.offsetWidth;
          element.classList.add(effect.className);
          element.addEventListener('animationend', function handleEnd(event) {
            if (event.target !== element) return;
            element.classList.remove(effect.className);
            element.removeEventListener('animationend', handleEnd);
          });
        });
      });
    }
    effects = [];
    navigationEffect = false;
    updateMini();
    onScroll();
  }
  function updateMini() {
    if (!mini) return;
    var xpMap = Forja.xpByDate(appState),
      total = 0;
    Object.keys(xpMap).forEach(function (date) {
      total += xpMap[date];
    });
    var info = Forja.levelInfo(total),
      streakDays = Forja.streak(appState, today(), xpMap);
    queryElement('.compact-header-level', mini).textContent = 'NV ' + info.level + ' • ' + Forja.rankOf(info.level);
    queryElement('.compact-header-xp', mini).textContent =
      formatNumber(info.cur, 0) + ' / ' + formatNumber(info.need, 0);
    queryElement('.compact-header-bar i', mini).style.width =
      Math.max(0, Math.min(100, info.pct * 100)).toFixed(1) + '%';
    queryElement('.compact-header-streak b', mini).textContent = streakDays;
    queryElement('.compact-header-content', mini).setAttribute(
      'aria-label',
      'Nível ' +
        info.level +
        ', ' +
        Forja.rankOf(info.level) +
        ', ' +
        formatNumber(info.cur, 0) +
        ' de ' +
        formatNumber(info.need, 0) +
        ' XP, sequência de ' +
        streakDays +
        (streakDays === 1 ? ' dia' : ' dias') +
        '. Como funciona',
    );
  }
  function onScroll() {
    if (mini) mini.classList.add('is-visible');
  }
  function confetti(count) {
    if (prefersReducedMotion) return;
    var colors = ['#d03a20', '#f8d96a', '#1f7f8e', '#3f8f4f', '#6f5bd0'],
      container = document.createElement('div');
    container.className = 'confetti';
    for (var index = 0; index < count; index++) {
      var piece = document.createElement('i'),
        angle = Math.random() * Math.PI * 2,
        distance = 90 + Math.random() * 140;
      piece.style.setProperty('--offset-x', (Math.cos(angle) * distance).toFixed(0) + 'px');
      piece.style.setProperty('--offset-y', (Math.sin(angle) * distance - 50).toFixed(0) + 'px');
      piece.style.setProperty('--rotation', Math.round(Math.random() * 540 - 270) + 'deg');
      piece.style.background = colors[index % colors.length];
      piece.style.animationDelay = (Math.random() * 0.08).toFixed(2) + 's';
      container.appendChild(piece);
    }
    document.body.appendChild(container);
    setTimeout(function () {
      container.remove();
    }, 1400);
  }
  function announce(text) {
    var liveRegion = queryElement('#live-region');
    if (liveRegion) {
      liveRegion.textContent = '';
      setTimeout(function () {
        liveRegion.textContent = text;
      }, 30);
    }
  }
  function popText(text) {
    announce(text);
    var element = document.createElement('div');
    element.className = 'pop';
    element.setAttribute('aria-hidden', 'true');
    element.textContent = text;
    document.body.appendChild(element);
    setTimeout(function () {
      element.remove();
    }, 1000);
  }
  function showLevelUp(level) {
    var overlay = document.createElement('div');
    overlay.className = 'level-up';
    overlay.innerHTML =
      '<div class="level-up-box" role="alertdialog" aria-label="Novo nível"><div class="caption" style="color:var(--ink)">SUBIU DE NÍVEL</div><div class="level-up-title">NÍVEL ' +
      level +
      '</div><div class="heading-3" style="margin:8px 0 16px">' +
      Forja.rankOf(level) +
      '</div><button class="button" data-action="closeLevelUp">Continuar</button></div>';
    document.body.appendChild(overlay);
    confetti(30);
    announce('Subiu de nível. Nível ' + level + ', ' + Forja.rankOf(level) + '.');
    levelUpOpenerSelector = captureFocus();
    lockBg(true);
    var button = queryElement('button', overlay);
    if (button) button.focus();
  }
  function lockBg(on) {
    ['app', 'compact-header'].forEach(function (id) {
      var element = document.getElementById(id);
      if (!element) return;
      if (on) element.setAttribute('inert', '');
      else element.removeAttribute('inert');
    });
  }
  function closeLevelUp(button) {
    var overlay = button.closest('.level-up');
    if (overlay) overlay.remove();
    if (!sheet) lockBg(false);
    var selector = levelUpOpenerSelector;
    levelUpOpenerSelector = null;
    restoreFocus(selector);
  }
  /* Dias passados guardam o retrato das metas da época; hoje e o futuro sempre usam as metas atuais. */
  function stampDate(isoDate) {
    var log = appState.logs[isoDate];
    if (!log) return;
    if (isoDate < today()) Forja.stampDay(appState, isoDate);
    else delete log.snap;
  }
  /* aplica uma mudança, salva, anima XP e nível */
  function commit(change, options) {
    var totalBefore = totalNow(),
      levelBefore = Forja.levelInfo(totalBefore).level,
      breakdownBefore = Forja.dayBreakdown(appState, date),
      completeBefore = breakdownBefore.complete,
      allHabitsBefore = breakdownBefore.allHabits;
    change();
    stampDate(date);
    save();
    var totalAfter = totalNow(),
      levelAfter = Forja.levelInfo(totalAfter).level,
      breakdownAfter = Forja.dayBreakdown(appState, date);
    render();
    if (!(options && options.quiet)) {
      if ((!completeBefore && breakdownAfter.complete) || (!allHabitsBefore && breakdownAfter.allHabits)) confetti(20);
      if (totalAfter > totalBefore) popText('+' + formatNumber(totalAfter - totalBefore, 0) + ' XP');
      if (levelAfter > levelBefore)
        setTimeout(function () {
          showLevelUp(levelAfter);
        }, 350);
    }
  }
  function closeSheet() {
    var scrim = queryElement('.scrim', layer);
    if (scrim && !prefersReducedMotion && !closing) {
      closing = true;
      scrim.classList.add('is-leaving');
      setTimeout(function () {
        closing = false;
        sheet = null;
        render();
        if (pendingRoll) checkDay();
      }, 170);
    } else if (!closing) {
      sheet = null;
      render();
      if (pendingRoll) checkDay();
    }
  }
  /* Virada de dia com o app aberto: se o usuário via "hoje", acompanha; se foi para outro dia de propósito, mantém. */
  function checkDay() {
    var currentToday = today();
    if (currentToday === lastToday) return;
    if (sheet) {
      pendingRoll = true;
      return;
    }
    var wasToday = date === lastToday;
    lastToday = currentToday;
    pendingRoll = false;
    Forja.freezePastDays(appState, currentToday);
    save();
    if (wasToday) date = currentToday;
    backupShown = null;
    navigationEffect = false;
    render();
  }

  /* ---------- ações ---------- */
  document.addEventListener('change', function (event) {
    var target = event.target;
    if (!target || target.id !== 'activity-time' || !target.value || !layer || !layer.contains(target)) return;
    var remindSwitch = layer.querySelector('[data-field="remind"]');
    if (
      remindSwitch &&
      !remindSwitch.classList.contains('is-active') &&
      !remindSwitch.dataset.touched &&
      !layer.querySelector('[data-action="saveActivity"]').dataset.id
    ) {
      remindSwitch.classList.add('is-active');
      remindSwitch.setAttribute('aria-checked', 'true');
    }
  });
  var actions = {
    nav: function (element) {
      if (view !== element.dataset.view) navigationEffect = true;
      view = element.dataset.view;
      backupShown = null;
      sheet = null;
      window.scrollTo(0, 0);
      render();
    },
    changeDay: function (element) {
      var targetDate = Forja.addDays(date, +element.dataset.delta);
      if (targetDate > today()) return;
      date = targetDate;
      navigationEffect = true;
      render();
    },
    goHabits: function () {
      // rola até o cartão, deixando o título abaixo do cabeçalho fixo
      var card = queryElement('#day-habits');
      if (!card) return;
      window.scrollTo({
        top: card.getBoundingClientRect().top + window.scrollY - ((mini && mini.offsetHeight) || 44) - 8,
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      });
    },
    goToday: function () {
      date = today();
      navigationEffect = true;
      render();
    },
    pickDay: function (element) {
      if (element.dataset.date > today()) return;
      date = element.dataset.date;
      view = 'hoje';
      navigationEffect = true;
      sheet = null;
      window.scrollTo(0, 0);
      render();
    },
    toggleExercise: function (element) {
      var key = date + element.dataset.id;
      openOverrides[key] = !openOverrides[key];
      if (openOverrides[key])
        effects = [{ selector: '.exercise[data-id="' + element.dataset.id + '"]', className: 'is-opening' }];
      render();
    },
    toggleSet: function (element) {
      var id = element.dataset.id,
        index = +element.dataset.index,
        exercise = Forja.currentExercise(appState, id),
        today = Forja.exerciseToday(appState, exercise, date);
      if (today.sets[index]) {
        sheet = { name: 'series', id: id, index: index };
        render();
        return;
      }
      effects = [{ selector: '.set[data-id="' + id + '"][data-index="' + index + '"]', className: 'stamp' }];
      commit(function () {
        var log = logFor(date);
        log.sets = log.sets || {};
        var sets = log.sets[id] || [];
        while (sets.length < exercise.sets) sets.push(null);
        sets[index] = { r: today.targets[index], l: exercise.kind === 'tempo' ? 0 : today.load };
        log.sets[id] = sets;
        var updated = Forja.exerciseToday(appState, exercise, date);
        if (updated.done === exercise.sets) {
          var workoutKey = Forja.workoutFor(appState, date),
            nextId = null;
          if (appState.plan[workoutKey])
            appState.plan[workoutKey].ex.forEach(function (other) {
              if (nextId === null && Forja.exerciseToday(appState, other, date).done < other.sets) nextId = other.id;
            });
          openOverrides[date + id] = false;
          var nextExercise = nextId && Forja.currentExercise(appState, nextId);
          if (nextExercise && !(exercise.g && nextExercise.g === exercise.g && openOverrides[date + nextId] === false))
            openOverrides[date + nextId] = true;
        }
      });
    },
    saveSet: function () {
      var current = sheet,
        exercise = Forja.currentExercise(appState, current.id),
        reps = readNumber('set-reps', false),
        load = exercise.kind === 'tempo' ? 0 : readNumber('set-load', false);
      if (!(reps > 0)) return;
      sheet = null;
      commit(
        function () {
          var log = logFor(date);
          log.sets = log.sets || {};
          var sets = log.sets[current.id] || [];
          while (sets.length < exercise.sets) sets.push(null);
          sets[current.index] = { r: reps, l: isNaN(load) ? 0 : load };
          log.sets[current.id] = sets;
        },
        { quiet: true },
      );
    },
    undoSet: function () {
      var current = sheet;
      sheet = null;
      commit(function () {
        var log = logFor(date);
        if (log.sets && log.sets[current.id]) log.sets[current.id][current.index] = null;
      });
    },
    changeLoad: function (element) {
      var id = element.dataset.id,
        exercise = Forja.currentExercise(appState, id),
        today = Forja.exerciseToday(appState, exercise, date),
        newLoad = Math.max(0, Math.round((today.load + +element.dataset.delta) * 10) / 10);
      commit(
        function () {
          var log = logFor(date);
          log.loads = log.loads || {};
          log.loads[id] = newLoad;
          /* séries já feitas hoje com a carga antiga acompanham a nova (as editadas à mão ficam como estão) */
          if (exercise.kind !== 'tempo' && log.sets && log.sets[id])
            log.sets[id].forEach(function (set) {
              if (set && (set.l || 0) === today.load) set.l = newLoad;
            });
        },
        { quiet: true },
      );
    },
    applySuggestion: function (element) {
      var id = element.dataset.id,
        exercise = Forja.currentExercise(appState, id),
        today = Forja.exerciseToday(appState, exercise, date);
      commit(
        function () {
          var log = logFor(date);
          log.loads = log.loads || {};
          log.loads[id] = today.suggestion.load;
        },
        { quiet: true },
      );
    },
    completeRun: function () {
      effects = [{ selector: '[data-action="completeRun"]', className: 'stamp' }];
      commit(function () {
        var log = logFor(date);
        log.run = log.run || {};
        log.run.done = !log.run.done;
      });
    },
    completeHabit: function (element) {
      var key = element.dataset.key,
        goals = appState.settings.habits,
        targets = { water: goals.water * 1000, protein: goals.protein, sleep: goals.sleep, steps: goals.steps }[key];
      effects = [
        { selector: '.habit-done[data-key="' + key + '"]', className: 'stamp' },
        { selector: '.habit-row[data-key="' + key + '"]', className: 'flash' },
      ];
      commit(function () {
        var log = logFor(date);
        log.h = log.h || {};
        log.hp = log.hp || {};
        if (key === 'ice' || /^h_/.test(key)) {
          log.h[key] = !log.h[key];
          return;
        }
        if (Forja.habitDone(appState, date, key)) {
          log.h[key] = log.hp[key] != null ? log.hp[key] : 0;
          delete log.hp[key];
        } else {
          log.hp[key] = log.h[key] || 0;
          log.h[key] = targets;
        }
      });
    },
    completeActivity: function (element) {
      var id = element.dataset.key,
        activity = Forja.activityById(appState, id);
      effects = [
        { selector: '.habit-done[data-key="' + id + '"]', className: 'stamp' },
        { selector: '.habit-row[data-key="' + id + '"]', className: 'flash' },
      ];
      commit(function () {
        var log = logFor(date);
        log.acts = log.acts || {};
        if (log.acts[id] && log.acts[id].done) delete log.acts[id];
        else if (activity) log.acts[id] = { done: true, xp: activity.xp, n: activity.name };
      });
    },
    addExtraActivity: function (element) {
      sheet = null;
      commit(
        function () {
          var log = logFor(date);
          log.actOn = log.actOn || [];
          if (log.actOn.indexOf(element.dataset.id) < 0) log.actOn.push(element.dataset.id);
        },
        { quiet: true },
      );
    },
    removeExtraActivity: function (element) {
      sheet = null;
      commit(
        function () {
          var log = logFor(date);
          log.actOn = (log.actOn || []).filter(function (other) {
            return other !== element.dataset.id;
          });
          if (!log.actOn.length) delete log.actOn;
        },
        { quiet: true },
      );
    },
    openSheet: function (element) {
      openerSelector = selectorFor(element);
      sheet = {
        name: element.dataset.sheet,
        key: element.dataset.key,
        id: element.dataset.id,
        weekday: element.dataset.weekday ? +element.dataset.weekday : undefined,
      };
      render();
      var field = queryElement('.sheet input');
      if (field && (sheet.name === 'habit' || sheet.name === 'weight')) {
        try {
          field.focus({ preventScroll: true });
          field.select();
        } catch (error) {}
      }
    },
    dismissSheet: function (element, event) {
      if (event.target === element) closeSheet();
    },
    closeSheet: closeSheet,
    stepInputValue: function (element) {
      var input = queryElement('#' + element.dataset.targetInput);
      if (!input) return;
      var value = Forja.parseNumber(input.value, false) || 0;
      value = Math.max(0, Math.round((value + +element.dataset.delta) * 100) / 100);
      input.value = formatDecimal(value);
    },
    addHabitAmount: function (element) {
      // soma e salva na hora; o sheet continua aberto
      var key = element.dataset.key,
        amount = Math.max(
          0,
          Math.round(((readNumber('habit-amount', key !== 'sleep') || 0) + +element.dataset.delta) * 100) / 100,
        );
      commit(function () {
        setHabit(key, amount);
      });
      announce(
        'Total: ' + formatNumber(amount) + ' ' + { water: 'ml', protein: 'g', sleep: 'horas', steps: 'passos' }[key],
      );
    },
    saveHabit: function (element) {
      var key = element.dataset.key,
        amount = readNumber('habit-amount', key !== 'sleep');
      if (isNaN(amount)) amount = 0;
      sheet = null;
      commit(function () {
        setHabit(key, amount);
      });
    },
    saveWeight: function () {
      var kg = readNumber('weigh-weight', false),
        bf = readNumber('weigh-body-fat', false),
        waist = readNumber('weigh-waist', false);
      var invalid = [
        ['weigh-weight', 'kg', kg, 'Peso', true],
        ['weigh-body-fat', 'bf', bf, 'Gordura', false],
        ['weigh-waist', 'waist', waist, 'Cintura', false],
      ].filter(function (check) {
        return (check[4] || queryElement('#' + check[0]).value.trim()) && !Forja.inRange(check[1], check[2]);
      })[0];
      if (invalid) {
        var errorBox = queryElement('#weight-error', layer),
          limits = Forja.RANGE[invalid[1]];
        errorBox.textContent =
          invalid[3] + ': digite um número de ' + formatNumber(limits[0]) + ' a ' + formatNumber(limits[1]) + '.';
        errorBox.hidden = false;
        queryElement('#' + invalid[0]).focus();
        return;
      }
      sheet = null;
      commit(function () {
        appState.weights = appState.weights.filter(function (entry) {
          return entry.d !== date;
        });
        var weighing = { d: date, kg: Math.round(kg * 10) / 10 };
        if (!isNaN(bf)) weighing.bf = bf;
        if (!isNaN(waist)) weighing.waist = waist;
        appState.weights.push(weighing);
        appState.weights.sort(function (first, second) {
          return first.d < second.d ? -1 : 1;
        });
      });
    },
    deleteWeight: function () {
      sheet = null;
      commit(function () {
        appState.weights = appState.weights.filter(function (entry) {
          return entry.d !== date;
        });
      });
    },
    chooseWorkout: function (element) {
      var key = element.dataset.key || null;
      sheet = null;
      commit(function () {
        logFor(date).wk = key;
      });
    },
    toggleRunForDay: function () {
      sheet = null;
      commit(
        function () {
          var log = logFor(date);
          if (log.runOn) delete log.runOn;
          else log.runOn = true;
        },
        { quiet: true },
      );
    },
    selectProgressTab: function (element) {
      progressTab = element.dataset.key;
      render();
    },
    selectProgressPeriod: function (element) {
      progressPeriod = element.dataset.key;
      render();
    },
    selectBodySeries: function (element) {
      bodySeries = element.dataset.key;
      render();
    },
    showMonthCalendar: function () {
      progressMode = 'mes';
      render();
      var card = queryElement('#xp-by-day');
      if (card && card.scrollIntoView)
        card.scrollIntoView({ block: 'start', behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    },
    selectProgressMode: function (element) {
      progressMode = element.dataset.mode;
      render();
    },
    changeMonth: function (element) {
      progressMonth = element.dataset.month;
      render();
    },
    selectPlanTab: function (element) {
      planTab = element.dataset.key;
      render();
    },
    setWeekdayWorkout: function (element) {
      var weekday = element.dataset.weekday,
        key = element.dataset.key || null;
      Forja.editSchedule(appState, today(), function () {
        appState.settings.schedule[weekday] = key;
      });
      save();
      render();
    },
    toggleWeekdayActivity: function (element) {
      var weekday = +element.dataset.weekday,
        activity = Forja.activityById(appState, element.dataset.id);
      if (!activity) return;
      Forja.editSchedule(appState, today(), function () {
        var index = activity.days.indexOf(weekday);
        if (index >= 0) activity.days.splice(index, 1);
        else activity.days.push(weekday);
        activity.days.sort(function (first, second) {
          return first - second;
        });
      });
      save();
      render();
    },
    newActivity: function () {
      if (appState.settings.activities.length >= Forja.LIMITS.acts) {
        sheet = {
          name: 'importError',
          title: 'Limite de atividades',
          message: 'Você pode ter até ' + Forja.LIMITS.acts + ' atividades. Remova ou pause uma para criar outra.',
        };
        openerSelector = '[data-action="newActivity"]';
        render();
        return;
      }
      openerSelector = '[data-action="newActivity"]';
      sheet = { name: 'activity' };
      render();
    },
    toggleActivity: function (element) {
      var activity = Forja.activityById(appState, element.dataset.id);
      if (!activity) return;
      Forja.editSchedule(appState, today(), function () {
        activity.on = !activity.on;
      });
      save();
      render();
    },
    chooseActivityIcon: function (element) {
      queryAllElements('[data-action="chooseActivityIcon"]', layer).forEach(function (button) {
        var on = button === element;
        button.setAttribute('aria-checked', on);
        button.style.background = on ? 'var(--yellow)' : '';
      });
    },
    toggleActivityDay: function (element) {
      var on = element.getAttribute('aria-pressed') !== 'true';
      element.setAttribute('aria-pressed', on);
      element.style.background = on ? 'var(--yellow)' : '';
    },
    toggleActivityFlag: function (element) {
      element.dataset.touched = '1';
      var on = !element.classList.contains('is-active');
      element.classList.toggle('is-active', on);
      element.setAttribute('aria-checked', on);
    },
    saveActivity: function (element) {
      var id = element.dataset.id,
        errorBox = queryElement('#activity-error', layer),
        name = (queryElement('#activity-name').value || '').trim();
      function showError(message) {
        if (errorBox) errorBox.textContent = message;
        announce(message);
        var nameField = queryElement('#activity-name');
        if (nameField && !name) nameField.focus();
      }
      if (!name) return showError('Digite um nome para a atividade.');
      var selectedIcon = queryElement('[data-action="chooseActivityIcon"][aria-checked="true"]', layer),
        icon = selectedIcon ? selectedIcon.dataset.icon : 'check';
      var days = queryAllElements('[data-action="toggleActivityDay"][aria-pressed="true"]', layer)
        .map(function (button) {
          return +button.dataset.weekday;
        })
        .sort(function (first, second) {
          return first - second;
        });
      var time = queryElement('#activity-time').value || null,
        end = queryElement('#activity-end').value || null;
      var lead = Math.round(Forja.parseNumber(queryElement('#activity-lead').value, true)),
        xp = Math.round(Forja.parseNumber(queryElement('#activity-xp').value, true));
      if (isNaN(lead)) lead = 0;
      if (isNaN(xp)) xp = 0;
      lead = Math.max(0, Math.min(180, lead));
      xp = Math.max(0, Math.min(1000, xp));
      var remind = queryElement('[data-field="remind"]', layer).classList.contains('is-active'),
        streak = queryElement('[data-field="streak"]', layer).classList.contains('is-active');
      if (remind && !time) {
        var timeField = queryElement('#activity-time');
        if (timeField) timeField.focus();
        return showError('Para receber aviso, preencha o horário de início (ou desligue o aviso).');
      }
      var values = {
        name: name.slice(0, 24),
        icon: icon,
        days: days,
        time: time,
        end: end,
        remind: { on: remind, lead: lead },
        xp: xp,
        streak: streak,
        on: true,
      };
      Forja.editSchedule(appState, today(), function () {
        if (id) {
          var activity = Forja.activityById(appState, id);
          if (activity) {
            values.on = activity.on;
            values.id = activity.id;
            Object.keys(values).forEach(function (key) {
              activity[key] = values[key];
            });
          }
        } else {
          values.id = 'a' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
          appState.settings.activities.push(values);
        }
      });
      sheet = null;
      save();
      announce('Atividade salva.');
      render();
    },
    confirmDeleteActivity: function (element) {
      Forja.editSchedule(appState, today(), function () {
        appState.settings.activities = appState.settings.activities.filter(function (activity) {
          return activity.id !== element.dataset.id;
        });
      });
      sheet = null;
      openerSelector = null;
      save();
      announce('Atividade removida.');
      render();
    },
    toggleHabitDefinition: function (element) {
      var definition = appState.settings.habitDefs.filter(function (other) {
        return other.id === element.dataset.id;
      })[0];
      if (!definition) return;
      if (!definition.on && Forja.habitKeys(appState).length >= Forja.LIMITS.habits) {
        sheet = {
          name: 'importError',
          title: 'Limite de hábitos',
          message: 'Você pode ter até ' + Forja.LIMITS.habits + ' hábitos ligados.',
        };
        render();
        return;
      }
      commit(
        function () {
          definition.on = !definition.on;
        },
        { quiet: true },
      );
    },
    newHabitDefinition: function () {
      if (Forja.habitKeys(appState).length >= Forja.LIMITS.habits) {
        sheet = {
          name: 'importError',
          title: 'Limite de hábitos',
          message: 'Você pode ter até ' + Forja.LIMITS.habits + ' hábitos ligados.',
        };
        openerSelector = '[data-action="newHabitDefinition"]';
        render();
        return;
      }
      openerSelector = '[data-action="newHabitDefinition"]';
      sheet = { name: 'habitDefinition' };
      render();
    },
    saveHabitDefinition: function (element) {
      var name = (queryElement('#habit-name').value || '').trim().slice(0, 24),
        errorBox = queryElement('#habit-error', layer);
      if (!name) {
        if (errorBox) errorBox.textContent = 'Digite um nome para o hábito.';
        announce('Digite um nome para o hábito.');
        return;
      }
      var id = element.dataset.id;
      if (id) {
        var definition = appState.settings.habitDefs.filter(function (other) {
          return other.id === id;
        })[0];
        if (definition) definition.name = name;
      } else
        appState.settings.habitDefs.push({
          id: 'h_' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36),
          name: name,
          type: 'bool',
          on: true,
        });
      sheet = null;
      save();
      render();
    },
    confirmDeleteHabitDefinition: function (element) {
      var id = element.dataset.id;
      appState.settings.habitDefs = appState.settings.habitDefs.filter(function (other) {
        return other.id !== id;
      });
      Object.keys(appState.logs).forEach(function (logDate) {
        if (appState.logs[logDate].h && logDate >= today()) delete appState.logs[logDate].h[id];
      });
      sheet = null;
      openerSelector = null;
      save();
      render();
    },
    saveExercise: function (element) {
      var name = (queryElement('#exercise-name').value || '').trim();
      if (!name) return;
      var values = {
        n: name,
        o: (queryElement('#exercise-order').value || '').trim(),
        sets: Math.max(1, Math.min(10, parseInt(queryElement('#exercise-sets').value, 10) || 3)),
        g: (queryElement('#exercise-superset').value || '').trim(),
        min: Math.max(1, parseInt(queryElement('#exercise-min-reps').value, 10) || 8),
        max: Math.max(1, parseInt(queryElement('#exercise-max-reps').value, 10) || 12),
        kind: queryElement('#exercise-kind').value,
        load: Math.max(0, readNumber('exercise-load', false) || 0),
        tip: queryElement('#exercise-tip').value || '',
      };
      if (values.max < values.min) values.max = values.min;
      var workout = appState.plan[planTab],
        id = element.dataset.id;
      if (id) {
        var exercise = Forja.currentExercise(appState, id);
        Object.assign(exercise, values, { q: exercise.n === name ? exercise.q : '' });
      } else {
        values.id = 'x' + Date.now().toString(36);
        values.step = 2.5;
        values.q = '';
        if (!values.o) values.o = String(workout.ex.length + 1);
        workout.ex.push(values);
      }
      sheet = null;
      save();
      render();
    },
    moveExercise: function (element) {
      var workout = appState.plan[planTab],
        index = workout.ex.findIndex(function (exercise) {
          return exercise.id === element.dataset.id;
        }),
        target = index + +element.dataset.delta;
      if (target < 0 || target >= workout.ex.length) return;
      var moved = workout.ex[index];
      workout.ex[index] = workout.ex[target];
      workout.ex[target] = moved;
      save();
      render();
    },
    confirmDeleteExercise: function (element) {
      var workout = appState.plan[planTab];
      var gone = workout.ex.filter(function (exercise) {
        return exercise.id === element.dataset.id;
      })[0];
      if (gone) Forja.archiveExercise(appState, gone);
      workout.ex = workout.ex.filter(function (exercise) {
        return exercise.id !== element.dataset.id;
      });
      sheet = null;
      save();
      render();
    },
    saveWorkoutName: function () {
      var workout = appState.plan[planTab];
      workout.name = (queryElement('#workout-name').value || '').trim() || workout.name;
      workout.sub = (queryElement('#workout-subtitle').value || '').trim() || workout.sub;
      sheet = null;
      save();
      render();
    },
    toggleReminder: function (element) {
      var reminder = appState.settings.notif.items.filter(function (other) {
        return other.id === element.dataset.id;
      })[0];
      reminder.on = !reminder.on;
      save();
      render();
      if (reminder.on && notificationPermission !== 'granted') askPermission();
    },
    toggleReminderDay: function (element) {
      var reminder = appState.settings.notif.items.filter(function (other) {
          return other.id === element.dataset.id;
        })[0],
        weekday = +element.dataset.weekday,
        index = reminder.days.indexOf(weekday);
      if (index >= 0) reminder.days.splice(index, 1);
      else reminder.days.push(weekday);
      save();
      render();
    },
    saveReminder: function (element) {
      var reminder = itemOf(element.dataset.id),
        time = queryElement('#reminder-time').value,
        leadInput = queryElement('#reminder-lead');
      if (/^\d\d:\d\d$/.test(time)) reminder.time = time;
      if (leadInput) {
        var lead = Math.round(Forja.parseNumber(leadInput.value, true));
        reminder.lead = isNaN(lead) ? 0 : Math.max(0, Math.min(180, lead));
      }
      sheet = null;
      save();
      render();
    },
    toggleNotifications: function () {
      var notifications = appState.settings.notif;
      if (notificationPermission === 'unsupported') return;
      if (notificationPermission !== 'granted') {
        askPermission(true);
        return;
      }
      notifications.on = !notifications.on;
      save();
      render();
    },
    testNotification: function () {
      if (notificationPermission !== 'granted') {
        askPermission(false, true);
        return;
      }
      fire('Forja', 'Lembrete de teste: tudo certo por aqui.', 'test');
    },
    exportBackup: function () {
      flushSave();
      var text = JSON.stringify(appState, null, 1);
      if (download('forja-backup-' + today() + '.json', text, 'application/json')) {
        if (!appState.settings.demo) writeStorage(KEY_LAST_BACKUP, today());
        backupShown = null;
        announce('Backup exportado.');
        render();
      } else {
        sheet = { name: 'backupText', title: 'Backup como texto', text: text };
        render();
      }
    },
    snoozeBackupNotice: function () {
      writeStorage(KEY_BACKUP_SNOOZE, today());
      backupShown = null;
      announce('Aviso de backup adiado por 7 dias.');
      render();
    },
    exportCalendar: function () {
      var calendarText = icsText();
      if (!calendarText) {
        popText('Ligue um lembrete');
        return;
      }
      announce('Arquivo de lembretes gerado.');
      if (!download('forja-lembretes.ics', calendarText, 'text/calendar')) {
        sheet = { name: 'backupText', title: 'Lembretes (.ics)', text: calendarText };
        render();
      }
    },
    copyText: function () {
      var textArea = queryElement('#backup-text');
      if (!textArea) return;
      textArea.focus();
      textArea.select();
      var finish = function (ok) {
        popText(ok ? 'Copiado' : 'Copie à mão');
      };
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(textArea.value).then(
            function () {
              finish(true);
            },
            function () {
              var ok = false;
              try {
                ok = document.execCommand('copy');
              } catch (error) {}
              finish(ok);
            },
          );
          return;
        }
        finish(document.execCommand('copy'));
      } catch (error) {
        finish(false);
      }
    },
    downloadCorruptData: function () {
      var rawText = readStorage(KEY_CORRUPT);
      if (rawText == null) return;
      if (!download('forja-dados-ilegiveis-' + today() + '.txt', rawText, 'text/plain')) {
        sheet = { name: 'backupText', title: 'Cópia dos dados ilegíveis', text: rawText };
        render();
      }
    },
    pickImportFile: function () {
      var input = queryElement('#import-file');
      if (input) input.click();
    },
    confirmImport: function () {
      var migrated;
      try {
        migrated = Forja.migrate(pendingImport, today());
        Forja.xpByDate(migrated);
        Forja.weightSeries(migrated);
        Forja.streak(migrated, today());
        Forja.levelInfo(Forja.totalXP(migrated));
        migrated.plan.A.ex.forEach(function (exercise) {
          Forja.exerciseToday(migrated, exercise, today());
        });
      } catch (error) {
        pendingImport = null;
        sheet = { name: 'importError', message: 'O arquivo tem dados que o app não consegue ler.' };
        render();
        return;
      }
      if (!snapshotPrev()) {
        sheet = {
          name: 'importError',
          message: 'Não há espaço para guardar uma cópia de segurança antes de importar.',
        };
        render();
        return;
      }
      pendingImport = null;
      leaveDemo(migrated);
      announce('Backup importado.');
    },
    confirmRestore: function () {
      var rawText = readStorage(KEY_PREVIOUS),
        migrated;
      try {
        var parsed = JSON.parse(rawText),
          validationError = Forja.validate(parsed);
        if (validationError) throw new Error(validationError);
        migrated = Forja.migrate(parsed, today());
      } catch (error) {
        sheet = { name: 'importError', message: 'A cópia anterior não pôde ser lida.' };
        render();
        return;
      }
      if (!snapshotPrev()) {
        sheet = { name: 'importError', message: 'Não há espaço para guardar os dados de agora antes de restaurar.' };
        render();
        return;
      }
      leaveDemo(migrated);
      announce('Versão anterior restaurada.');
    },
    confirmDemo: function () {
      /* já no exemplo: .real e prev continuam com os dados de antes */
      if (!appState.settings.demo && !(writeStorage(KEY_REAL_DATA, JSON.stringify(appState)) && snapshotPrev())) {
        sheet = {
          name: 'importError',
          title: 'Não foi possível carregar o exemplo',
          message: 'Não há espaço para guardar uma cópia de segurança antes de carregar o exemplo.',
        };
        render();
        return;
      }
      var migrated = Forja.createDemoState(today());
      migrated.settings.notif.on = false;
      migrated.settings.demo = true;
      window.scrollTo(0, 0);
      replaceState(migrated); // o aviso do exemplo fica no topo de Hoje
    },
    exitDemo: function () {
      var rawText = readStorage(KEY_REAL_DATA),
        migrated;
      try {
        migrated = rawText ? Forja.migrate(JSON.parse(rawText), today()) : Forja.defaultState(today());
      } catch (error) {
        sheet = {
          name: 'importError',
          title: 'Não foi possível voltar',
          message: 'Os dados guardados antes do exemplo não puderam ser lidos.',
        };
        render();
        return;
      }
      leaveDemo(migrated);
      announce('Você voltou aos seus dados.');
    },
    confirmWipe: function () {
      if (!snapshotPrev()) {
        sheet = { name: 'importError', message: 'Não há espaço para guardar uma cópia de segurança antes de apagar.' };
        render();
        return;
      }
      leaveDemo(Forja.defaultState(today()));
    },
    installApp: function () {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then(function () {
        deferredPrompt = null;
        render();
      });
    },
    closeLevelUp: function (element) {
      closeLevelUp(element);
    },
  };
  function setHabit(key, value) {
    var log = logFor(date);
    log.h = log.h || {};
    log.h[key] = value;
    if (log.hp) delete log.hp[key];
  }
  var pendingImport = null;
  /* Estado real do aparelho: no exemplo, o de antes dele (sem a cópia, vazio). */
  function realState() {
    if (!appState.settings.demo) return appState;
    try {
      var rawText = readStorage(KEY_REAL_DATA);
      if (rawText) return Forja.migrate(JSON.parse(rawText), today());
    } catch (error) {}
    return Forja.defaultState(today());
  }
  function openImport(parsed) {
    try {
      sheet = {
        name: 'importConfirm',
        file: Forja.backupSummary(Forja.migrate(parsed, today())),
        here: Forja.backupSummary(realState()),
      };
      pendingImport = parsed;
    } catch (error) {
      pendingImport = null;
      sheet = { name: 'importError', message: 'O arquivo tem dados que o app não consegue ler.' };
    }
    render();
  }
  function replaceState(migrated) {
    appState = migrated;
    dirty = true;
    corrupt = false;
    backupShown = null;
    sheet = null;
    date = today();
    lastToday = date;
    view = 'hoje';
    openOverrides = {};
    var ok = flushSave();
    render();
    return ok;
  }
  /* Troca o estado e só então descarta os dados guardados de antes do exemplo. */
  function leaveDemo(migrated) {
    if (replaceState(migrated)) {
      try {
        localStorage.removeItem(KEY_REAL_DATA);
      } catch (error) {}
    }
  }
  function download(name, text, mime) {
    try {
      var link = document.createElement('a');
      if (!('download' in link) || typeof Blob === 'undefined' || !window.URL || !URL.createObjectURL) return false;
      var url = URL.createObjectURL(new Blob([text], { type: mime }));
      link.href = url;
      link.download = name;
      link.rel = 'noopener';
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      setTimeout(function () {
        link.remove();
        URL.revokeObjectURL(url);
      }, 30000);
      return true;
    } catch (error) {
      return false;
    }
  }
  /* Lembretes recorrentes para o calendário do celular (tocam com o app fechado). */
  function icsText() {
    var now = new Date(),
      padTwoDigits = function (value) {
        return String(value).padStart(2, '0');
      };
    var stamp =
      now.getUTCFullYear() +
      padTwoDigits(now.getUTCMonth() + 1) +
      padTwoDigits(now.getUTCDate()) +
      'T' +
      padTwoDigits(now.getUTCHours()) +
      padTwoDigits(now.getUTCMinutes()) +
      padTwoDigits(now.getUTCSeconds()) +
      'Z';
    var sequence = (appState.settings.icsSeq || 0) + 1,
      calendarText = Forja.buildIcs(appState, today(), stamp, sequence);
    if (calendarText) {
      appState.settings.icsSeq = sequence;
      appState.settings.icsAt = today();
      save();
    }
    return calendarText;
  }

  document.addEventListener('click', function (event) {
    var element = event.target.closest('[data-action]');
    if (!element) return;
    var handler = actions[element.dataset.action];
    if (!handler) return;
    if (element.tagName === 'A' && element.getAttribute('href') === '#') event.preventDefault();
    handler(element, event);
  });
  document.addEventListener('change', function (event) {
    var element = event.target,
      field = element.dataset && element.dataset.field;
    if (element.id === 'import-file' && element.files && element.files[0]) {
      var reader = new FileReader(),
        file = element.files[0];
      reader.onload = function () {
        var parsed = null,
          errorMessage = null;
        try {
          parsed = JSON.parse(reader.result);
          errorMessage = Forja.validate(parsed);
        } catch (error) {
          errorMessage = 'o arquivo não é um JSON válido.';
        }
        if (errorMessage) {
          announce('Arquivo inválido');
          sheet = { name: 'importError', message: 'Arquivo inválido: ' + errorMessage };
          render();
        } else openImport(parsed);
      };
      reader.onerror = function () {
        sheet = { name: 'importError', message: 'Não foi possível ler o arquivo.' };
        render();
      };
      reader.readAsText(file);
      element.value = '';
      return;
    }
    if (!field) return;
    var value = Forja.parseNumber(
      element.value,
      field === 'habits.protein' || field === 'habits.steps' || field === 'runMinutes',
    );
    if (field === 'runMinutes' || field === 'runKilometers') {
      var log = logFor(date);
      log.run = log.run || {};
      log.run[field === 'runMinutes' ? 'min' : 'km'] = isNaN(value) ? 0 : value;
      save();
      return;
    }
    var path = field.split('.'),
      key = path[1];
    if (key === 'start') {
      if (/^\d{4}-\d\d-\d\d$/.test(element.value)) appState.settings.start = element.value;
      save();
      return;
    }
    var target = path[0] === 'settings' ? appState.settings : path[0] === 'habits' ? appState.settings.habits : null;
    if (!target) return;
    var card = element.closest('.card'),
      previousError = queryElement('.field-error', card);
    if (previousError) previousError.remove();
    if (!Forja.inRange(key, value)) {
      // mesmo limite de migrate: senão o valor voltaria ao padrão na próxima abertura
      element.value = formatDecimal(target[key]);
      var errorBox = document.createElement('div');
      errorBox.className = 'small field-error';
      errorBox.setAttribute('role', 'alert');
      errorBox.style.cssText = 'color:var(--red-dark);margin-top:8px';
      errorBox.textContent =
        card.querySelector('label[for="' + element.id + '"]').textContent +
        ': use um número de ' +
        formatNumber(Forja.RANGE[key][0]) +
        ' a ' +
        formatNumber(Forja.RANGE[key][1]) +
        '. O valor anterior foi mantido.';
      card.appendChild(errorBox);
      return;
    }
    target[key] = key === 'months' ? Math.round(value) : value;
    save();
  });
  document.addEventListener(
    'pointerdown',
    function () {
      lastTouch = Date.now();
    },
    true,
  );
  document.addEventListener('keydown', function (event) {
    lastTouch = Date.now();
    var overlay = queryElement('.level-up');
    if (event.key === 'Escape') {
      if (overlay) {
        var closeButton = queryElement('button', overlay);
        if (closeButton) closeLevelUp(closeButton);
      } else if (sheet) closeSheet();
      return;
    }
    if (event.key !== 'Tab') return;
    var container = overlay ? queryElement('.level-up-box', overlay) : sheet ? queryElement('.sheet', layer) : null;
    if (!container) return;
    var focusables = queryAllElements(
      'button:not([disabled]), input:not([type=hidden]):not([disabled]), textarea, select, a[href]',
      container,
    );
    if (!focusables.length) {
      event.preventDefault();
      return;
    }
    var first = focusables[0],
      last = focusables[focusables.length - 1],
      focused = document.activeElement;
    if (event.shiftKey && (focused === first || focused === container || !container.contains(focused))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (focused === last || !container.contains(focused))) {
      event.preventDefault();
      first.focus();
    }
  });

  /* ---------- notificações ---------- */
  var serviceWorkerRegistration = null;
  function readPermission() {
    notificationPermission = 'Notification' in window ? Notification.permission : 'unsupported';
  }
  function askPermission(turnOn, thenTest) {
    if (!('Notification' in window)) {
      notificationPermission = 'unsupported';
      render();
      return;
    }
    var request;
    try {
      request = Notification.requestPermission();
    } catch (error) {
      render();
      return;
    }
    Promise.resolve(request).then(function (result) {
      notificationPermission = result;
      if (result === 'granted') {
        appState.settings.notif.on = true;
        save();
        if (thenTest) fire('Forja', 'Lembrete de teste: tudo certo por aqui.', 'test');
      }
      render();
    });
  }
  function fire(title, body, tag) {
    if (notificationPermission !== 'granted') return;
    try {
      if (serviceWorkerRegistration && serviceWorkerRegistration.showNotification)
        serviceWorkerRegistration.showNotification(title, {
          body: body,
          icon: 'icon-192.png',
          badge: 'icon-192.png',
          tag: tag,
          data: { url: './' },
        });
      else new Notification(title, { body: body, icon: 'icon-192.png', tag: tag });
    } catch (error) {}
  }
  function reminderBody(reminder, isoDate) {
    var workoutKey = Forja.workoutFor(appState, isoDate),
      goals = appState.settings.habits,
      values = Forja.habitValues(appState, isoDate);
    if (reminder.id === 'train')
      return workoutKey && appState.plan[workoutKey] && workoutKey !== 'R'
        ? appState.plan[workoutKey].name +
            ': ' +
            appState.plan[workoutKey].sub +
            '. ' +
            Forja.plannedSets(appState, workoutKey) +
            ' séries, cerca de 50 min.'
        : 'Hoje não tem treino de força agendado.';
    if (reminder.id === 'run')
      return 'Corrida da semana ' + Forja.runWeek(appState, isoDate) + ': ' + Forja.runInstructions(appState, isoDate);
    if (reminder.id === 'water') {
      var missingWater = Math.max(0, goals.water * 1000 - (values.water || 0));
      return missingWater
        ? 'Faltam ' + formatNumber(missingWater, 0) + ' ml para fechar a meta de água.'
        : 'Meta de água batida. Boa!';
    }
    if (reminder.id === 'habits') {
      var keys = Forja.habitKeys(appState),
        remaining = keys.filter(function (key) {
          return !Forja.habitDone(appState, isoDate, key);
        });
      var habitName = function (key) {
        if (HABIT_NAMES[key]) return HABIT_NAMES[key].toLowerCase();
        var definition = appState.settings.habitDefs.filter(function (other) {
          return other.id === key;
        })[0];
        return definition ? definition.name : key;
      };
      return remaining.length
        ? 'Pendentes: ' + remaining.map(habitName).join(', ') + '. Dá tempo.'
        : 'Todos os hábitos feitos hoje. +' + Forja.XP.allHabits + ' XP de bônus.';
    }
    if (reminder.id === 'week') return 'Semana fechada: veja o XP e o peso no Progresso.';
    return reminder.label;
  }
  function toMinutes(time) {
    var parts = time.split(':');
    return +parts[0] * 60 + +parts[1];
  }
  /* Lembretes do app aberto: cada evento dispara em (início − aviso), dentro de 45 min. */
  function checkReminders() {
    var notifications = appState.settings.notif;
    readPermission();
    if (!notifications.on || notificationPermission !== 'granted') return;
    var now = new Date(),
      today = Forja.toIsoDate(now),
      minutes = now.getHours() * 60 + now.getMinutes(),
      changed = false,
      offset;
    for (offset = 0; offset <= 1; offset++) {
      var targetDate = Forja.addDays(today, offset),
        weekday = Forja.weekdayOf(targetDate),
        workoutKey = Forja.workoutFor(appState, targetDate);
      var events = [];
      notifications.items.forEach(function (item) {
        if (!item.on) return;
        var ok =
          item.id === 'train'
            ? ['A', 'B', 'C'].indexOf(workoutKey) >= 0
            : item.id === 'run'
              ? workoutKey === 'R'
              : item.days.indexOf(weekday) >= 0;
        if (ok)
          events.push({
            key: targetDate + item.id,
            title: 'Forja • ' + item.label,
            start: toMinutes(item.time),
            lead: item.id === 'train' || item.id === 'run' ? item.lead || 0 : 0,
            tag: item.id,
            body: function () {
              return reminderBody(item, targetDate);
            },
            skip:
              (item.id === 'water' && Forja.habitDone(appState, targetDate, 'water')) ||
              (item.id === 'habits' &&
                Forja.habitKeys(appState).every(function (key) {
                  return Forja.habitDone(appState, targetDate, key);
                })),
          });
      });
      appState.settings.activities.forEach(function (activity) {
        if (
          !activity.on ||
          !activity.remind.on ||
          !activity.time ||
          Forja.activityIdsOn(appState, targetDate).indexOf(activity.id) < 0
        )
          return;
        var log = appState.logs[targetDate];
        events.push({
          key: targetDate + activity.id,
          title: 'Forja • ' + activity.name,
          start: toMinutes(activity.time),
          lead: activity.remind.lead,
          tag: activity.id,
          body: function () {
            return activity.name + ' às ' + formatTime(activity.time) + '.';
          },
          skip: !!(log && log.acts && log.acts[activity.id]),
        });
      });
      events.forEach(function (event) {
        var fireAt = event.start - event.lead; // minutos desde 00:00 do dia do evento
        if (offset === 0) {
          if (fireAt < 0) return;
        } else {
          if (fireAt >= 0) return;
          fireAt += 1440;
        } // aviso que cai na noite anterior
        if (minutes >= fireAt && minutes <= fireAt + 45 && !appState.fired[event.key]) {
          appState.fired[event.key] = 1;
          changed = true;
          if (!event.skip) fire(event.title, event.body(), event.tag);
        }
      });
    }
    Object.keys(appState.fired).forEach(function (key) {
      if (key.slice(0, 10) < Forja.addDays(today, -3)) {
        delete appState.fired[key];
        changed = true;
      }
    });
    if (changed) save();
  }

  /* Nova versão do app: recarrega sozinho, mas só quando é seguro (sem sheet aberta nem toque recente). */
  function tryUpdate() {
    if (!updatePending) return;
    if (sheet || queryElement('.level-up') || Date.now() - lastTouch < 5000 || closing) {
      setTimeout(tryUpdate, 4000);
      return;
    }
    flushSave();
    updatePending = false;
    location.reload();
  }

  /* ---------- início ---------- */
  function init() {
    root = queryElement('#app');
    layer = queryElement('#layer');
    mini = queryElement('#compact-header');
    if (mini) {
      mini.innerHTML =
        '<button type="button" class="compact-header-content" data-action="openSheet" data-sheet="howItWorks" data-key="header"><span class="compact-header-level"></span><span class="bar small-size compact-header-bar"><i></i></span><span class="compact-header-xp"></span><span class="compact-header-streak">' +
        renderIcon('flame', 16, '#d03a20', 1.8, '#d03a20') +
        '<b></b></span></button>';
      window.addEventListener('scroll', onScroll, { passive: true });
    }
    readPermission();
    window.addEventListener('beforeinstallprompt', function (event) {
      event.preventDefault();
      deferredPrompt = event;
      if (view === 'ajustes') render();
    });
    window.addEventListener('pagehide', flushSave);
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') flushSave();
      else {
        checkDay();
        checkReminders();
        readPermission();
      }
    });
    window.addEventListener('pageshow', function () {
      checkDay();
    });
    window.addEventListener('focus', function () {
      checkDay();
    });
    try {
      if (navigator.storage && navigator.storage.persist)
        navigator.storage.persist().then(
          function (ok) {
            persisted = !!ok;
            if (view === 'ajustes' && !sheet) render();
          },
          function () {},
        );
    } catch (error) {}
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
      var hadController = !!navigator.serviceWorker.controller;
      navigator.serviceWorker.addEventListener('controllerchange', function () {
        if (!hadController) {
          hadController = true;
          return;
        } // primeira instalação: nada para recarregar
        updatePending = true;
        tryUpdate();
      });
      navigator.serviceWorker
        .register('sw.js')
        .then(function (registration) {
          serviceWorkerRegistration = registration;
        })
        .catch(function () {});
    }
    render();
    checkReminders();
    setInterval(function () {
      checkDay();
      checkReminders();
    }, 30000);
  }
  init();
  window.__forja = {
    get state() {
      return appState;
    },
    render: render,
    setView: function (nextView) {
      view = nextView;
      render();
    },
  };
})();
