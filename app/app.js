/* Estado, gravação, ações e início do app. */
(function () {
  'use strict';
  var Forja = window.Forja;
  var context = window.ForjaContext;
  var formatDecimal = window.ForjaComponents.formatDecimal;
  var formatNumber = window.ForjaComponents.formatNumber;
  var formatTime = window.ForjaComponents.formatTime;
  var today = window.ForjaComponents.today;
  var prefersReducedMotion = window.ForjaComponents.prefersReducedMotion;
  var restartAnimation = window.ForjaComponents.restartAnimation;
  var leaveWithGhost = window.ForjaComponents.leaveWithGhost;
  var toggleDetails = window.ForjaComponents.toggleDetails;
  var captureBlock = window.ForjaComponents.captureBlock;
  var animateBlock = window.ForjaComponents.animateBlock;
  var hasData = window.ForjaStorage.hasData;
  var KEY_BACKUP_SNOOZE = window.ForjaStorage.KEY_BACKUP_SNOOZE;
  var KEY_CORRUPT = window.ForjaStorage.KEY_CORRUPT;
  var KEY_LAST_BACKUP = window.ForjaStorage.KEY_LAST_BACKUP;
  var KEY_PREVIOUS = window.ForjaStorage.KEY_PREVIOUS;
  var KEY_PREVIOUS_AT = window.ForjaStorage.KEY_PREVIOUS_AT;
  var KEY_REAL_DATA = window.ForjaStorage.KEY_REAL_DATA;
  var readStorage = window.ForjaStorage.readStorage;
  var realState = window.ForjaStorage.realState;
  var STORAGE_KEY = window.ForjaStorage.STORAGE_KEY;
  var writeStorage = window.ForjaStorage.writeStorage;
  var renderIcon = window.ForjaComponents.renderIcon;
  var rankBadge = window.ForjaComponents.rankBadge;
  var rankLabel = window.ForjaComponents.rankLabel;
  var escapeHtml = window.ForjaComponents.escapeHtml;
  var renderTabBar = window.ForjaComponents.renderTabBar;
  var HABIT_NAMES = window.ForjaScreens.HABIT_NAMES;
  var itemOf = window.ForjaScreens.itemOf;
  var totalNow = window.ForjaScreens.totalNow;
  var viewToday = window.ForjaScreens.viewToday;
  var viewProgress = window.ForjaScreens.viewProgress;
  var viewPlan = window.ForjaScreens.viewPlan;
  var viewSettings = window.ForjaScreens.viewSettings;
  var viewAbout = window.ForjaScreens.viewAbout;
  var ONBOARDING_STEP_COUNT = window.ForjaScreens.ONBOARDING_STEP_COUNT;
  var viewOnboarding = window.ForjaScreens.viewOnboarding;
  var refreshOnboardingPreview = window.ForjaScreens.refreshOnboardingPreview;
  var createDraft = window.ForjaScreens.createDraft;
  var collectDraft = window.ForjaScreens.collectDraft;
  var resetStep = window.ForjaScreens.resetStep;
  var validateStep = window.ForjaScreens.validateStep;
  var buildState = window.ForjaScreens.buildState;
  var sheetHtml = window.ForjaScreens.sheetHtml;

  function queryElement(selector, container) {
    return (container || document).querySelector(selector);
  }
  function queryAllElements(selector, container) {
    return Array.prototype.slice.call((container || document).querySelectorAll(selector));
  }
  context.memoryOnly = false;
  context.corrupt = false;
  context.persisted = null;
  var dirty = false;
  /* Texto que esta aba leu ou gravou por último: se o gravado mudou, outra aba mexeu. */
  var lastSeenStoredText = null,
    isReloading = false;
  function load() {
    var rawText = null;
    try {
      rawText = localStorage.getItem(STORAGE_KEY);
      lastSeenStoredText = rawText;
    } catch (error) {
      context.memoryOnly = true;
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
        context.corrupt = true;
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
  /* Aba desatualizada nunca grava por cima: recarrega e lê o que a outra aba deixou. */
  function reloadIfChangedElsewhere() {
    if (isReloading) return true;
    if (context.memoryOnly || readStorage(STORAGE_KEY) === lastSeenStoredText) return false;
    isReloading = true;
    clearTimeout(saveTimer);
    location.reload();
    return true;
  }
  function write() {
    if (context.onboarding) return true; // primeiro uso: só grava no "Concluir"
    if (context.corrupt && !dirty) return true; // nada novo para gravar: preserva o texto original
    if (reloadIfChangedElsewhere()) return false;
    try {
      var text = JSON.stringify(context.appState);
      localStorage.setItem(STORAGE_KEY, text);
      lastSeenStoredText = text;
      return true;
    } catch (error) {
      context.memoryOnly = true;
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
  function snapshotPrev() {
    if (context.memoryOnly) return true;
    var text = null;
    if (context.appState.settings.demo) {
      // o exemplo nunca vira cópia: guarda os dados reais de antes dele
      var realDataText = readStorage(KEY_REAL_DATA);
      try {
        if (realDataText && hasData(JSON.parse(realDataText))) text = realDataText;
      } catch (error) {}
    } else if (hasData(context.appState)) text = JSON.stringify(context.appState);
    if (text === null) return true;
    if (!writeStorage(KEY_PREVIOUS, text)) return false;
    writeStorage(KEY_PREVIOUS_AT, today());
    return true;
  }
  context.appState = load();
  /* Primeiro uso: nada gravado e o armazenamento funciona. Chave presente, mesmo ilegível: nunca. */
  context.onboarding = !context.memoryOnly && readStorage(STORAGE_KEY) === null ? { step: 0 } : null;
  context.view = 'hoje';
  context.date = today();
  context.sheet = null;
  context.progressMode = 'semana';
  context.progressMonth = null;
  context.planTab = 'A';
  context.openOverrides = {};
  /* Blocos recolhíveis que a pessoa deixou abertos (Ajustes e dicas), para sobreviver ao redesenho. */
  context.openSections = { appearance: true };
  /* Seção de Hoje escolhida à mão: 'workout', 'habits' ou null (segue o dia). Não é gravada. */
  context.todaySection = null;
  context.deferredPrompt = null;
  context.notificationPermission = 'default';
  var lastToday = today(),
    pendingRoll = false,
    openerSelector = null,
    levelUpOpenerSelector = null,
    lastTouch = 0,
    updatePending = false;
  function logFor(isoDate) {
    if (!context.appState.logs[isoDate]) context.appState.logs[isoDate] = {};
    return context.appState.logs[isoDate];
  }
  /* Decidido ao entrar em Hoje: aparecer ou sumir no redesenho de um toque moveria o alvo sob o dedo. */
  context.backupShown = null;
  /* ---------- PROGRESSO ---------- */
  context.progressTab = 'resumo';
  context.progressPeriod = null;
  context.bodySeries = 'kg';
  function readNumber(id, thousands) {
    var input = queryElement('#' + id);
    if (!input) return NaN;
    return Forja.parseNumber(input.value, thousands);
  }
  /* ---------- render ---------- */
  context.layer = null;
  context.root = null;
  context.mini = null;
  /* navigationKind: 'tab' | 'day-back' | 'day-forward' | 'step-forward' | 'step-back' | 'choice' | 'arrival' | null */
  var effects = [],
    navigationKind = null,
    previousBars = {},
    previousExercises = {};
  function navigationClassName() {
    if (!navigationKind) return '';
    /* a chegada em Hoje usa a mesma entrada da troca de aba */
    return navigationKind === 'tab' || navigationKind === 'arrival'
      ? 'is-navigating '
      : 'is-navigating-' + navigationKind + ' ';
  }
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
  /* O redesenho cria o interruptor já no estado final: o efeito faz o pino partir do estado anterior. */
  function animateSwitch(element, isTurningOn) {
    effects = [{ selector: selectorFor(element), className: isTurningOn ? 'is-turning-on' : 'is-turning-off' }];
  }
  function animateChosenSegment(element) {
    if (element.classList.contains('is-active')) return;
    effects = [{ selector: selectorFor(element), className: 'is-chosen' }];
  }
  function exerciseEffect(exerciseId, target, className) {
    return { selector: '.exercise[data-id="' + exerciseId + '"]' + target, className: className };
  }
  /* A seta gira a partir de onde estava antes do redesenho. */
  function chevronEffect(exerciseId, isOpening) {
    return exerciseEffect(exerciseId, ' .chevron', isOpening ? 'is-turning-open' : 'is-turning-closed');
  }
  function animateSection(element) {
    if (element.classList.contains('is-active')) return;
    animateChosenSegment(element);
    effects.push({ selector: '.screen', className: 'is-switching-section' });
  }
  /* Gravação sem redesenho: o campo pisca e o leitor de tela ouve "Salvo". */
  function confirmFieldSaved(field) {
    restartAnimation(field, 'flash');
    announce('Salvo');
  }
  /* Concluir comemora; desfazer só volta ao estado anterior. */
  function celebrateHabit(key, isUndoing) {
    if (isUndoing) return;
    effects = [
      { selector: '.habit-done[data-key="' + key + '"]', className: 'stamp' },
      { selector: '.habit-row[data-key="' + key + '"]', className: 'flash' },
    ];
  }
  function captureFocus() {
    var element = document.activeElement;
    if (
      !element ||
      element === document.body ||
      !(
        context.root.contains(element) ||
        context.layer.contains(element) ||
        (context.mini && context.mini.contains(element))
      )
    )
      return null;
    return selectorFor(element);
  }
  function restoreFocus(selector) {
    if (!selector) return false;
    var element = null;
    try {
      element = queryElement(selector, context.layer) || queryElement(selector, context.root) || queryElement(selector);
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
  /* A cópia que está saindo (data-ghost) não conta como aviso aberto. */
  var LEVEL_UP_SELECTOR = '.level-up:not([data-ghost])';
  function render() {
    if (context.view !== 'hoje') context.backupShown = null;
    var scrollTop = window.scrollY,
      focusSelector = captureFocus(),
      hadSheet = !!queryElement('.sheet', context.layer);
    previousExercises = {};
    queryAllElements('.exercise[data-id]', context.root).forEach(function (element) {
      previousExercises[exerciseStateKey(element)] = captureBlock(element);
    });
    previousBars = {};
    queryAllElements('[data-bar-key]', context.root).forEach(function (element) {
      previousBars[context.view + '|' + context.date + '|' + element.dataset.barKey] = element.style.width;
    });
    var isOnboarding = !!context.onboarding;
    context.root.className = navigationClassName() + (isOnboarding ? '' : 'below-compact-header');
    if (context.mini) context.mini.hidden = isOnboarding;
    context.root.innerHTML = isOnboarding
      ? viewOnboarding()
      : (context.view === 'hoje'
          ? viewToday()
          : context.view === 'progresso'
            ? viewProgress()
            : context.view === 'plano'
              ? viewPlan()
              : context.view === 'sobre'
                ? viewAbout()
                : viewSettings()) + renderTabBar();
    /* Toda folha que fecha (X, Esc, fundo, salvar, excluir, escolher) sai pelo mesmo caminho. */
    if (hadSheet && !context.sheet) leaveWithGhost(queryElement('.scrim', context.layer));
    context.layer.innerHTML = context.sheet ? sheetHtml() : '';
    window.scrollTo(0, scrollTop);
    afterRender();
    lockBg(!!context.sheet || !!queryElement(LEVEL_UP_SELECTOR));
    var sheetElement = queryElement('.sheet', context.layer);
    if (sheetElement) {
      sheetElement.setAttribute('tabindex', '-1');
      if (hadSheet) {
        // redesenhar o sheet aberto não repete a entrada
        sheetElement.style.animation = 'none';
        sheetElement.parentElement.style.animation = 'none';
      }
      if (!hadSheet) {
        var firstField =
          context.sheet && (context.sheet.name === 'activity' || context.sheet.name === 'habitDefinition')
            ? queryElement('#activity-name, #habit-name', sheetElement)
            : null;
        if (firstField) firstField.focus({ preventScroll: true });
        else if (!(context.sheet && (context.sheet.name === 'habit' || context.sheet.name === 'weight')))
          sheetElement.focus({ preventScroll: true });
      } else restoreFocus(focusSelector);
    } else if (hadSheet) restoreOpener();
    else restoreFocus(focusSelector);
  }
  function exerciseStateKey(element) {
    return context.view + '|' + context.date + '|' + element.dataset.id;
  }
  function afterRender() {
    queryAllElements('.exercise[data-id]', context.root).forEach(function (element) {
      var before = previousExercises[exerciseStateKey(element)];
      if (before) animateBlock(element, before);
    });
    if (!prefersReducedMotion()) {
      queryAllElements('[data-bar-key]', context.root).forEach(function (element) {
        var previous = previousBars[context.view + '|' + context.date + '|' + element.dataset.barKey],
          next = element.style.width;
        if (previous !== undefined && previous !== next) {
          element.style.transition = 'none';
          element.style.width = previous;
          void element.offsetWidth;
          element.style.transition = 'width .8s cubic-bezier(.2,.8,.2,1)';
          element.style.width = next;
        }
      });
    }
    effects.forEach(function (effect) {
      queryAllElements(effect.selector, context.root)
        .concat(queryAllElements(effect.selector, context.layer))
        .forEach(function (element) {
          restartAnimation(element, effect.className);
        });
    });
    effects = [];
    navigationKind = null;
    updateMini();
    onScroll();
  }
  /* Só redesenha o selo quando a patente muda, para a animação da estrela não se repetir. */
  var headerRank = null;
  function updateHeaderBadge(rank) {
    if (headerRank && headerRank.index === rank.index && headerRank.filledStars === rank.filledStars) return;
    var isNewStar = !!headerRank && headerRank.index === rank.index && rank.filledStars > headerRank.filledStars;
    headerRank = rank;
    queryElement('.compact-header-rank', context.mini).innerHTML = rankBadge({
      rankIndex: rank.index,
      filledStars: rank.filledStars,
      size: 'small',
      decorative: true,
      newStar: isNewStar ? rank.filledStars : null,
    });
  }
  function updateMini() {
    if (!context.mini) return;
    var xpMap = Forja.xpByDate(context.appState),
      total = 0;
    Object.keys(xpMap).forEach(function (date) {
      total += xpMap[date];
    });
    var info = Forja.levelInfo(total),
      streakDays = Forja.streak(context.appState, today(), xpMap);
    var rank = Forja.rankInfo(info.level);
    queryElement('.compact-header-level', context.mini).textContent = 'NV ' + info.level;
    updateHeaderBadge(rank);
    queryElement('.compact-header-xp', context.mini).textContent =
      formatNumber(info.cur, 0) + ' / ' + formatNumber(info.need, 0);
    queryElement('.compact-header-bar i', context.mini).style.width =
      Math.max(0, Math.min(100, info.pct * 100)).toFixed(1) + '%';
    queryElement('.compact-header-streak b', context.mini).textContent = streakDays;
    queryElement('.compact-header-content', context.mini).setAttribute(
      'aria-label',
      'Nível ' +
        info.level +
        ', ' +
        rankLabel(rank.index, rank.filledStars) +
        ', ' +
        formatNumber(info.cur, 0) +
        ' de ' +
        formatNumber(info.need, 0) +
        ' XP, sequência de ' +
        streakDays +
        (streakDays === 1 ? ' dia' : ' dias') +
        '. Abrir Sobre',
    );
  }
  function onScroll() {
    if (context.mini) context.mini.classList.add('is-visible');
  }
  function confetti(count) {
    if (prefersReducedMotion()) return;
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
    }, 1500);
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
    /* um aviso por vez: o novo substitui o anterior */
    queryAllElements('.pop').forEach(function (previous) {
      previous.remove();
    });
    var element = document.createElement('div');
    element.className = 'pop';
    element.setAttribute('aria-hidden', 'true');
    element.textContent = text;
    document.body.appendChild(element);
    setTimeout(function () {
      element.remove();
    }, 1100);
  }
  function showLevelUp(level, levelBefore) {
    var rank = Forja.rankInfo(level),
      rankBefore = Forja.rankInfo(levelBefore),
      isNewRank = rank.index > rankBefore.index,
      isNewStar = rank.filledStars > rankBefore.filledStars,
      userName = context.appState.settings.name,
      overlay = document.createElement('div');
    overlay.className =
      'level-up' + (isNewRank ? ' is-new-rank' : '') + (isNewRank || isNewStar ? ' has-new-badge' : '');
    overlay.innerHTML =
      '<div class="level-up-box" role="alertdialog" aria-label="Novo nível"><div class="caption" style="color:var(--ink)">SUBIU DE NÍVEL</div><div class="level-up-title">NÍVEL ' +
      level +
      '</div>' +
      rankBadge({
        rankIndex: rank.index,
        filledStars: rank.filledStars,
        size: 'large',
        newStar: rank.filledStars || null,
      }) +
      (isNewRank ? '<div class="level-up-new-rank">Nova patente</div>' : '') +
      '<div class="heading-3 level-up-rank">' +
      escapeHtml(rank.name) +
      '</div>' +
      (userName ? '<p class="level-up-user">' + escapeHtml(userName) + '</p>' : '') +
      '<button class="button" data-action="closeLevelUp">Continuar</button></div>';
    document.body.appendChild(overlay);
    confetti(30);
    announce(
      'Subiu de nível. Nível ' +
        level +
        ', ' +
        (isNewRank ? 'nova patente: ' : '') +
        rankLabel(rank.index, rank.filledStars) +
        '.',
    );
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
    var hasNewBadge = !!overlay && overlay.classList.contains('has-new-badge');
    if (overlay) {
      leaveWithGhost(overlay);
      overlay.remove();
    }
    if (!context.sheet) lockBg(false);
    var selector = levelUpOpenerSelector;
    levelUpOpenerSelector = null;
    restoreFocus(selector);
    if (hasNewBadge) restartAnimation(queryElement('.compact-header-rank', context.mini), 'stamp');
  }
  /* Dias passados guardam o retrato das metas da época; hoje e o futuro sempre usam as metas atuais. */
  function stampDate(isoDate) {
    var log = context.appState.logs[isoDate];
    if (!log) return;
    if (isoDate < today()) Forja.stampDay(context.appState, isoDate);
    else delete log.snap;
  }
  /* aplica uma mudança, salva, anima XP e nível */
  function commit(change, options) {
    var totalBefore = totalNow(),
      levelBefore = Forja.levelInfo(totalBefore).level,
      breakdownBefore = Forja.dayBreakdown(context.appState, context.date),
      completeBefore = breakdownBefore.complete,
      allHabitsBefore = breakdownBefore.allHabits;
    change();
    stampDate(context.date);
    save();
    var totalAfter = totalNow(),
      levelAfter = Forja.levelInfo(totalAfter).level,
      breakdownAfter = Forja.dayBreakdown(context.appState, context.date);
    render();
    if (!(options && options.quiet)) {
      if ((!completeBefore && breakdownAfter.complete) || (!allHabitsBefore && breakdownAfter.allHabits)) confetti(20);
      if (totalAfter > totalBefore) popText('+' + formatNumber(totalAfter - totalBefore, 0) + ' XP');
      if (levelAfter > levelBefore)
        setTimeout(function () {
          showLevelUp(levelAfter, levelBefore);
        }, 350);
    }
  }
  function closeSheet() {
    context.sheet = null;
    render();
    if (pendingRoll) checkDay();
  }
  /* Virada de dia com o app aberto: se o usuário via "hoje", acompanha; se foi para outro dia de propósito, mantém. */
  function checkDay() {
    if (context.onboarding) return;
    var currentToday = today();
    if (currentToday === lastToday) return;
    if (context.sheet) {
      pendingRoll = true;
      return;
    }
    var wasToday = context.date === lastToday;
    lastToday = currentToday;
    pendingRoll = false;
    Forja.freezePastDays(context.appState, currentToday);
    save();
    if (wasToday) context.date = currentToday;
    context.backupShown = null;
    navigationKind = null;
    render();
  }
  /* ---------- ações ---------- */
  /* Primeiro uso: o resumo da meta e o mapa da semana acompanham o que é preenchido. */
  ['input', 'change'].forEach(function (eventName) {
    document.addEventListener(eventName, function (event) {
      if (context.onboarding && context.onboarding.draft && event.target.closest('[data-draft]'))
        refreshOnboardingPreview(context.onboarding.draft, context.root);
    });
  });
  /* Ilustração que não carregou sai da tela, em vez de deixar o ícone de imagem quebrada.
     O evento error de imagem não sobe na árvore: por isso a escuta é na captura. */
  document.addEventListener(
    'error',
    function (event) {
      if (event.target.tagName === 'IMG') event.target.hidden = true;
    },
    true,
  );
  /* Blocos recolhíveis (<details>) abrem e fecham animando a altura. */
  document.addEventListener('click', function (event) {
    var summary = event.target.closest('summary');
    if (!summary) return;
    var details = summary.parentElement;
    var isOpening = !details.open || details.classList.contains('is-closing');
    if (details.dataset.remember) context.openSections[details.dataset.remember] = isOpening;
    if (isOpening && details.classList.contains('about-card')) restartAnimation(details, 'is-opening');
    if (toggleDetails(details)) event.preventDefault();
  });
  document.addEventListener('change', function (event) {
    var target = event.target;
    if (!target || target.id !== 'activity-time' || !target.value || !context.layer || !context.layer.contains(target))
      return;
    var remindSwitch = context.layer.querySelector('[data-field="remind"]');
    if (
      remindSwitch &&
      !remindSwitch.classList.contains('is-active') &&
      !remindSwitch.dataset.touched &&
      !context.layer.querySelector('[data-action="saveActivity"]').dataset.id
    ) {
      remindSwitch.classList.add('is-active');
      remindSwitch.setAttribute('aria-checked', 'true');
    }
  });
  var actions = {
    nav: function (element) {
      /* já na Sobre: só volta ao topo; redesenhar fecharia os cartões que a pessoa abriu */
      if (context.view === 'sobre' && element.dataset.view === 'sobre') {
        window.scrollTo(0, 0);
        return;
      }
      if (context.view !== element.dataset.view) navigationKind = 'tab';
      context.view = element.dataset.view;
      context.backupShown = null;
      context.sheet = null;
      window.scrollTo(0, 0);
      render();
    },
    editWorkoutPlan: function (element) {
      context.planTab = element.dataset.key;
      context.view = 'plano';
      navigationKind = 'tab';
      window.scrollTo(0, 0);
      render();
    },
    changeDay: function (element) {
      var targetDate = Forja.addDays(context.date, +element.dataset.delta);
      if (targetDate > today()) return;
      context.date = targetDate;
      navigationKind = +element.dataset.delta < 0 ? 'day-back' : 'day-forward';
      render();
    },
    selectTodaySection: function (element) {
      animateSection(element);
      context.todaySection = element.dataset.key;
      render();
    },
    chooseTheme: function (element) {
      animateChosenSegment(element);
      window.ForjaTheme.choose(element.dataset.key);
      render();
    },
    goToday: function () {
      context.date = today();
      navigationKind = 'day-forward';
      render();
    },
    pickDay: function (element) {
      if (element.dataset.date > today()) return;
      context.date = element.dataset.date;
      context.view = 'hoje';
      navigationKind = 'tab';
      context.sheet = null;
      window.scrollTo(0, 0);
      render();
    },
    toggleExercise: function (element) {
      var key = context.date + element.dataset.id;
      var id = element.dataset.id;
      context.openOverrides[key] = element.getAttribute('aria-expanded') !== 'true';
      effects = [chevronEffect(id, context.openOverrides[key])];
      if (context.openOverrides[key]) effects.push(exerciseEffect(id, '', 'is-opening'));
      render();
    },
    toggleSet: function (element) {
      var id = element.dataset.id,
        index = +element.dataset.index,
        exercise = Forja.exerciseOn(context.appState, context.date, id),
        today = Forja.exerciseToday(context.appState, exercise, context.date);
      if (today.sets[index]) {
        context.sheet = { name: 'series', id: id, index: index };
        render();
        return;
      }
      effects = [{ selector: '.set[data-id="' + id + '"][data-index="' + index + '"]', className: 'stamp' }];
      commit(function () {
        var workoutKey = Forja.workoutFor(context.appState, context.date),
          turnBefore = Forja.exerciseOfTurn(context.appState, workoutKey, context.date);
        var log = logFor(context.date);
        log.sets = log.sets || {};
        var sets = log.sets[id] || [];
        while (sets.length < exercise.sets) sets.push(null);
        sets[index] = { r: today.targets[index], l: exercise.kind === 'tempo' ? 0 : today.load };
        log.sets[id] = sets;
        var isComplete = Forja.exerciseToday(context.appState, exercise, context.date).done === exercise.sets,
          turnAfter = Forja.exerciseOfTurn(context.appState, workoutKey, context.date);
        if (isComplete) {
          context.openOverrides[context.date + id] = false;
          /* último toque do exercício: carimbo no selo dele */
          effects.push(exerciseEffect(id, ' .badge', 'stamp'), chevronEffect(id, false));
        }
        if (turnBefore === turnAfter) return;
        /* a vez passou: quem não foi mexido à mão abre e fecha sozinho */
        if (!isComplete && turnBefore === id && context.openOverrides[context.date + id] === undefined)
          effects.push(chevronEffect(id, false));
        if (turnAfter && context.openOverrides[context.date + turnAfter] === undefined)
          effects.push(exerciseEffect(turnAfter, '', 'is-opening'), chevronEffect(turnAfter, true));
      });
    },
    saveSet: function () {
      var current = context.sheet,
        exercise = Forja.exerciseOn(context.appState, context.date, current.id),
        reps = readNumber('set-reps', false),
        load = exercise.kind === 'tempo' ? 0 : readNumber('set-load', false);
      if (!(reps > 0)) return;
      context.sheet = null;
      commit(
        function () {
          var log = logFor(context.date);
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
      var current = context.sheet;
      context.sheet = null;
      commit(function () {
        var log = logFor(context.date);
        if (log.sets && log.sets[current.id]) log.sets[current.id][current.index] = null;
      });
    },
    changeLoad: function (element) {
      var id = element.dataset.id,
        exercise = Forja.exerciseOn(context.appState, context.date, id),
        today = Forja.exerciseToday(context.appState, exercise, context.date),
        newLoad = Math.max(0, Math.round((today.load + +element.dataset.delta) * 10) / 10);
      commit(
        function () {
          var log = logFor(context.date);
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
        exercise = Forja.exerciseOn(context.appState, context.date, id),
        today = Forja.exerciseToday(context.appState, exercise, context.date);
      commit(
        function () {
          var log = logFor(context.date);
          log.loads = log.loads || {};
          log.loads[id] = today.suggestion.load;
        },
        { quiet: true },
      );
    },
    completeRun: function () {
      effects = [{ selector: '[data-action="completeRun"]', className: 'stamp' }];
      commit(function () {
        var log = logFor(context.date);
        log.run = log.run || {};
        log.run.done = !log.run.done;
      });
    },
    completeHabit: function (element) {
      var key = element.dataset.key,
        goals = context.appState.settings.habits,
        targets = { water: goals.water * 1000, protein: goals.protein, sleep: goals.sleep, steps: goals.steps }[key];
      celebrateHabit(key, Forja.habitDone(context.appState, context.date, key));
      commit(function () {
        var log = logFor(context.date);
        log.h = log.h || {};
        log.hp = log.hp || {};
        if (key === 'ice' || /^h_/.test(key)) {
          log.h[key] = !log.h[key];
          return;
        }
        if (Forja.habitDone(context.appState, context.date, key)) {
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
        activity = Forja.activityById(context.appState, id);
      var previous = (context.appState.logs[context.date] || {}).acts;
      celebrateHabit(id, !!(previous && previous[id] && previous[id].done));
      commit(function () {
        var log = logFor(context.date);
        log.acts = log.acts || {};
        if (log.acts[id] && log.acts[id].done) delete log.acts[id];
        else if (activity) log.acts[id] = { done: true, xp: activity.xp, n: activity.name };
      });
    },
    addExtraActivity: function (element) {
      context.sheet = null;
      commit(
        function () {
          var log = logFor(context.date);
          log.actOn = log.actOn || [];
          if (log.actOn.indexOf(element.dataset.id) < 0) log.actOn.push(element.dataset.id);
        },
        { quiet: true },
      );
    },
    removeExtraActivity: function (element) {
      context.sheet = null;
      commit(
        function () {
          var log = logFor(context.date);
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
      context.sheet = {
        name: element.dataset.sheet,
        key: element.dataset.key,
        id: element.dataset.id,
        weekday: element.dataset.weekday ? +element.dataset.weekday : undefined,
      };
      render();
      var field = queryElement('.sheet input', context.layer);
      if (field && (context.sheet.name === 'habit' || context.sheet.name === 'weight')) {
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
      context.sheet = null;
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
        var errorBox = queryElement('#weight-error', context.layer),
          limits = Forja.RANGE[invalid[1]];
        errorBox.textContent =
          invalid[3] + ': digite um número de ' + formatNumber(limits[0]) + ' a ' + formatNumber(limits[1]) + '.';
        errorBox.hidden = false;
        queryElement('#' + invalid[0]).focus();
        return;
      }
      context.sheet = null;
      commit(function () {
        context.appState.weights = context.appState.weights.filter(function (entry) {
          return entry.d !== context.date;
        });
        var weighing = { d: context.date, kg: Math.round(kg * 10) / 10 };
        if (!isNaN(bf)) weighing.bf = bf;
        if (!isNaN(waist)) weighing.waist = waist;
        context.appState.weights.push(weighing);
        context.appState.weights.sort(function (first, second) {
          return first.d < second.d ? -1 : 1;
        });
      });
    },
    deleteWeight: function () {
      context.sheet = null;
      commit(function () {
        context.appState.weights = context.appState.weights.filter(function (entry) {
          return entry.d !== context.date;
        });
      });
    },
    chooseWorkout: function (element) {
      var key = element.dataset.key || null;
      context.sheet = null;
      commit(function () {
        logFor(context.date).wk = key;
      });
    },
    toggleRunForDay: function () {
      context.sheet = null;
      commit(
        function () {
          var log = logFor(context.date);
          if (log.runOn) delete log.runOn;
          else log.runOn = true;
        },
        { quiet: true },
      );
    },
    selectProgressTab: function (element) {
      animateSection(element);
      context.progressTab = element.dataset.key;
      render();
    },
    selectProgressPeriod: function (element) {
      animateChosenSegment(element);
      context.progressPeriod = element.dataset.key;
      render();
    },
    selectBodySeries: function (element) {
      animateChosenSegment(element);
      context.bodySeries = element.dataset.key;
      render();
    },
    showMonthCalendar: function () {
      context.progressMode = 'mes';
      render();
      var card = queryElement('#xp-by-day');
      if (card && card.scrollIntoView)
        card.scrollIntoView({ block: 'start', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    },
    selectProgressMode: function (element) {
      animateChosenSegment(element);
      context.progressMode = element.dataset.mode;
      render();
    },
    changeMonth: function (element) {
      context.progressMonth = element.dataset.month;
      render();
    },
    selectPlanTab: function (element) {
      animateSection(element);
      context.planTab = element.dataset.key;
      render();
    },
    setWeekdayWorkout: function (element) {
      var weekday = element.dataset.weekday,
        key = element.dataset.key || null;
      Forja.editSchedule(context.appState, today(), function () {
        context.appState.settings.schedule[weekday] = key;
      });
      save();
      render();
    },
    toggleWeekdayActivity: function (element) {
      var weekday = +element.dataset.weekday,
        activity = Forja.activityById(context.appState, element.dataset.id);
      if (!activity) return;
      Forja.editSchedule(context.appState, today(), function () {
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
      if (context.appState.settings.activities.length >= Forja.LIMITS.acts) {
        context.sheet = {
          name: 'importError',
          title: 'Limite de atividades',
          message: 'Você pode ter até ' + Forja.LIMITS.acts + ' atividades. Remova ou pause uma para criar outra.',
        };
        openerSelector = '[data-action="newActivity"]';
        render();
        return;
      }
      openerSelector = '[data-action="newActivity"]';
      context.sheet = { name: 'activity' };
      render();
    },
    toggleActivity: function (element) {
      var activity = Forja.activityById(context.appState, element.dataset.id);
      if (!activity) return;
      Forja.editSchedule(context.appState, today(), function () {
        activity.on = !activity.on;
      });
      animateSwitch(element, activity.on);
      save();
      render();
    },
    chooseActivityIcon: function (element) {
      queryAllElements('[data-action="chooseActivityIcon"]', context.layer).forEach(function (button) {
        var on = button === element;
        button.setAttribute('aria-checked', on);
        button.style.background = on ? 'var(--yellow)' : '';
      });
    },
    toggleActivityDay: function (element) {
      var on = element.getAttribute('aria-pressed') !== 'true';
      element.setAttribute('aria-pressed', on);
    },
    toggleActivityFlag: function (element) {
      element.dataset.touched = '1';
      var on = !element.classList.contains('is-active');
      element.classList.toggle('is-active', on);
      element.setAttribute('aria-checked', on);
    },
    saveActivity: function (element) {
      var id = element.dataset.id,
        errorBox = queryElement('#activity-error', context.layer),
        name = (queryElement('#activity-name').value || '').trim();
      function showError(message) {
        if (errorBox) errorBox.textContent = message;
        announce(message);
        var nameField = queryElement('#activity-name');
        if (nameField && !name) nameField.focus();
      }
      if (!name) return showError('Digite um nome para a atividade.');
      var selectedIcon = queryElement('[data-action="chooseActivityIcon"][aria-checked="true"]', context.layer),
        icon = selectedIcon ? selectedIcon.dataset.icon : 'check';
      var days = queryAllElements('[data-action="toggleActivityDay"][aria-pressed="true"]', context.layer)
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
      var remind = queryElement('[data-field="remind"]', context.layer).classList.contains('is-active'),
        streak = queryElement('[data-field="streak"]', context.layer).classList.contains('is-active');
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
      Forja.editSchedule(context.appState, today(), function () {
        if (id) {
          var activity = Forja.activityById(context.appState, id);
          if (activity) {
            values.on = activity.on;
            values.id = activity.id;
            Object.keys(values).forEach(function (key) {
              activity[key] = values[key];
            });
          }
        } else {
          values.id = 'a' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
          context.appState.settings.activities.push(values);
        }
      });
      context.sheet = null;
      save();
      announce('Atividade salva.');
      render();
    },
    confirmDeleteActivity: function (element) {
      Forja.editSchedule(context.appState, today(), function () {
        context.appState.settings.activities = context.appState.settings.activities.filter(function (activity) {
          return activity.id !== element.dataset.id;
        });
      });
      context.sheet = null;
      openerSelector = null;
      save();
      announce('Atividade removida.');
      render();
    },
    toggleHabitDefinition: function (element) {
      var definition = context.appState.settings.habitDefs.filter(function (other) {
        return other.id === element.dataset.id;
      })[0];
      if (!definition) return;
      if (!definition.on && Forja.habitKeys(context.appState).length >= Forja.LIMITS.habits) {
        context.sheet = {
          name: 'importError',
          title: 'Limite de hábitos',
          message: 'Você pode ter até ' + Forja.LIMITS.habits + ' hábitos ligados.',
        };
        render();
        return;
      }
      animateSwitch(element, !definition.on);
      commit(
        function () {
          definition.on = !definition.on;
        },
        { quiet: true },
      );
    },
    newHabitDefinition: function () {
      if (Forja.habitKeys(context.appState).length >= Forja.LIMITS.habits) {
        context.sheet = {
          name: 'importError',
          title: 'Limite de hábitos',
          message: 'Você pode ter até ' + Forja.LIMITS.habits + ' hábitos ligados.',
        };
        openerSelector = '[data-action="newHabitDefinition"]';
        render();
        return;
      }
      openerSelector = '[data-action="newHabitDefinition"]';
      context.sheet = { name: 'habitDefinition' };
      render();
    },
    saveHabitDefinition: function (element) {
      var name = (queryElement('#habit-name').value || '').trim().slice(0, 24),
        errorBox = queryElement('#habit-error', context.layer);
      if (!name) {
        if (errorBox) errorBox.textContent = 'Digite um nome para o hábito.';
        announce('Digite um nome para o hábito.');
        return;
      }
      var id = element.dataset.id;
      if (id) {
        var definition = context.appState.settings.habitDefs.filter(function (other) {
          return other.id === id;
        })[0];
        if (definition) definition.name = name;
      } else
        context.appState.settings.habitDefs.push({
          id: 'h_' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36),
          name: name,
          type: 'bool',
          on: true,
        });
      context.sheet = null;
      save();
      render();
    },
    confirmDeleteHabitDefinition: function (element) {
      var id = element.dataset.id;
      context.appState.settings.habitDefs = context.appState.settings.habitDefs.filter(function (other) {
        return other.id !== id;
      });
      Object.keys(context.appState.logs).forEach(function (logDate) {
        if (context.appState.logs[logDate].h && logDate >= today()) delete context.appState.logs[logDate].h[id];
      });
      context.sheet = null;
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
      var isAdHoc = context.sheet.name.indexOf('adHoc') === 0;
      /* treino padrão: os dias passados guardam como ele era antes da mudança */
      if (!isAdHoc) Forja.freezeWorkouts(context.appState, today());
      var workout = isAdHoc ? context.appState.logs[context.date].custom : context.appState.plan[context.planTab],
        id = element.dataset.id;
      if (id) {
        var exercise = workout.ex.filter(function (other) {
          return other.id === id;
        })[0];
        if (!isAdHoc && exercise.n !== name && Forja.sessionsOf(context.appState, id).length) {
          context.sheet = { name: 'exerciseRename', id: id, values: values };
          render();
          return;
        }
        Object.assign(exercise, values, { q: exercise.n === name ? exercise.q : '' });
      } else {
        values.id = 'x' + Date.now().toString(36);
        values.step = 2.5;
        values.q = '';
        if (!values.o) values.o = String(workout.ex.length + 1);
        workout.ex.push(values);
      }
      context.sheet = null;
      save();
      render();
    },
    confirmExerciseName: function (element) {
      var current = context.sheet,
        workout = context.appState.plan[context.planTab];
      var index = workout.ex.findIndex(function (exercise) {
        return exercise.id === current.id;
      });
      var exercise = workout.ex[index];
      if (element.dataset.key === 'new') {
        Forja.archiveExercise(context.appState, exercise);
        workout.ex[index] = Object.assign({}, exercise, current.values, { id: 'x' + Date.now().toString(36), q: '' });
      } else Object.assign(exercise, current.values, { q: '' });
      context.sheet = null;
      save();
      render();
    },
    startAdHoc: function (element) {
      var id = element.dataset.id,
        name = id ? '' : queryElement('#ad-hoc-name').value.trim();
      if (!id && !name) {
        queryElement('#ad-hoc-name').focus();
        return;
      }
      context.sheet = null;
      context.todaySection = 'workout';
      commit(
        function () {
          Forja.startAdHoc(context.appState, context.date, name, id);
        },
        { quiet: true },
      );
    },
    cancelAdHoc: function () {
      commit(
        function () {
          Forja.cancelAdHoc(context.appState, context.date);
        },
        { quiet: true },
      );
    },
    saveAdHoc: function () {
      Forja.saveAdHoc(context.appState, context.date, 's' + Date.now().toString(36));
      save();
      render();
    },
    removeAdHocExercise: function (element) {
      var id = element.dataset.id;
      context.sheet = null;
      commit(
        function () {
          var custom = context.appState.logs[context.date].custom;
          custom.ex = custom.ex.filter(function (exercise) {
            return exercise.id !== id;
          });
        },
        { quiet: true },
      );
    },
    confirmRemoveSavedWorkout: function (element) {
      Forja.removeSavedWorkout(context.appState, element.dataset.id);
      context.sheet = null;
      save();
      render();
    },
    moveExercise: function (element) {
      Forja.freezeWorkouts(context.appState, today());
      var workout = context.appState.plan[context.planTab],
        index = workout.ex.findIndex(function (exercise) {
          return exercise.id === element.dataset.id;
        }),
        target = index + +element.dataset.delta;
      if (target < 0 || target >= workout.ex.length) return;
      var moved = workout.ex[index];
      workout.ex[index] = workout.ex[target];
      workout.ex[target] = moved;
      effects = [{ selector: '.plan-exercise[data-id="' + moved.id + '"]', className: 'flash' }];
      save();
      render();
    },
    confirmDeleteExercise: function (element) {
      Forja.freezeWorkouts(context.appState, today());
      var workout = context.appState.plan[context.planTab];
      var gone = workout.ex.filter(function (exercise) {
        return exercise.id === element.dataset.id;
      })[0];
      if (gone) Forja.archiveExercise(context.appState, gone);
      workout.ex = workout.ex.filter(function (exercise) {
        return exercise.id !== element.dataset.id;
      });
      context.sheet = null;
      save();
      render();
    },
    saveWorkoutName: function () {
      Forja.freezeWorkouts(context.appState, today());
      var workout = context.appState.plan[context.planTab];
      workout.name = (queryElement('#workout-name').value || '').trim() || workout.name;
      workout.sub = (queryElement('#workout-subtitle').value || '').trim() || workout.sub;
      context.sheet = null;
      save();
      render();
    },
    toggleReminder: function (element) {
      var reminder = context.appState.settings.notif.items.filter(function (other) {
        return other.id === element.dataset.id;
      })[0];
      reminder.on = !reminder.on;
      animateSwitch(element, reminder.on);
      save();
      render();
      if (reminder.on && context.notificationPermission !== 'granted') askPermission();
    },
    toggleReminderDay: function (element) {
      var reminder = context.appState.settings.notif.items.filter(function (other) {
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
      context.sheet = null;
      save();
      render();
    },
    toggleNotifications: function (element) {
      var notifications = context.appState.settings.notif;
      if (context.notificationPermission === 'unsupported') return;
      if (context.notificationPermission !== 'granted') {
        askPermission(true);
        return;
      }
      notifications.on = !notifications.on;
      animateSwitch(element, notifications.on);
      save();
      render();
    },
    testNotification: function () {
      if (context.notificationPermission !== 'granted') {
        askPermission(false, true);
        return;
      }
      fire('Forja', 'Lembrete de teste: tudo certo por aqui.', 'test');
    },
    exportBackup: function () {
      flushSave();
      var text = JSON.stringify(context.appState, null, 1);
      if (download('forja-backup-' + today() + '.json', text, 'application/json')) {
        if (!context.appState.settings.demo) writeStorage(KEY_LAST_BACKUP, today());
        context.backupShown = null;
        announce('Backup exportado.');
        render();
      } else {
        context.sheet = { name: 'backupText', title: 'Backup como texto', text: text };
        render();
      }
    },
    snoozeBackupNotice: function () {
      writeStorage(KEY_BACKUP_SNOOZE, today());
      context.backupShown = null;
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
        context.sheet = { name: 'backupText', title: 'Lembretes (.ics)', text: calendarText };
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
        context.sheet = { name: 'backupText', title: 'Cópia dos dados ilegíveis', text: rawText };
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
        context.sheet = { name: 'importError', message: 'O arquivo tem dados que o app não consegue ler.' };
        render();
        return;
      }
      if (!snapshotPrev()) {
        context.sheet = {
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
        context.sheet = { name: 'importError', message: 'A cópia anterior não pôde ser lida.' };
        render();
        return;
      }
      if (!snapshotPrev()) {
        context.sheet = {
          name: 'importError',
          message: 'Não há espaço para guardar os dados de agora antes de restaurar.',
        };
        render();
        return;
      }
      leaveDemo(migrated);
      announce('Versão anterior restaurada.');
    },
    confirmDemo: function () {
      /* já no exemplo: .real e prev continuam com os dados de antes */
      if (
        !context.appState.settings.demo &&
        !(writeStorage(KEY_REAL_DATA, JSON.stringify(context.appState)) && snapshotPrev())
      ) {
        context.sheet = {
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
        context.sheet = {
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
        context.sheet = {
          name: 'importError',
          message: 'Não há espaço para guardar uma cópia de segurança antes de apagar.',
        };
        render();
        return;
      }
      if (context.memoryOnly) leaveDemo(Forja.defaultState(today()));
      else startOver();
    },
    chooseStart: function (element) {
      var mode = element.dataset.mode,
        previous = context.onboarding.draft;
      var draft = previous && previous.mode === mode ? previous : createDraft(mode);
      if (previous) draft.values.gender = previous.values.gender; // trocar de modo não muda quem a pessoa é
      context.onboarding = { step: 1, draft: draft };
      showOnboardingStep('step-forward');
    },
    nextOnboardingStep: function () {
      var onboarding = context.onboarding;
      collectDraft(onboarding.draft, context.root);
      onboarding.errors = validateStep(onboarding.draft, onboarding.step);
      var invalid = Object.keys(onboarding.errors)[0];
      if (invalid) {
        render();
        queryElement('#onboarding-' + invalid).focus();
        return;
      }
      advanceOnboarding();
    },
    skipOnboardingStep: function () {
      resetStep(context.onboarding.draft, context.onboarding.step);
      context.onboarding.errors = {};
      advanceOnboarding();
    },
    previousOnboardingStep: function () {
      collectDraft(context.onboarding.draft, context.root);
      context.onboarding.errors = {};
      context.onboarding.step--;
      showOnboardingStep('step-back');
    },
    selectOnboardingGender: function (element) {
      var draft = context.onboarding.draft;
      collectDraft(draft, context.root);
      draft.values.gender = element.dataset.key;
      animateChosenSegment(element);
      render();
    },
    chooseGender: function (element) {
      animateChosenSegment(element);
      context.appState.settings.gender = element.dataset.key;
      save();
      render();
    },
    toggleOnboardingFight: function (element) {
      collectDraft(context.onboarding.draft, context.root);
      context.onboarding.draft.fight = !context.onboarding.draft.fight;
      animateSwitch(element, context.onboarding.draft.fight);
      render();
    },
    toggleOnboardingHabit: function (element) {
      var draft = context.onboarding.draft;
      collectDraft(draft, context.root);
      draft.habitsOn[element.dataset.key] = !draft.habitsOn[element.dataset.key];
      animateSwitch(element, draft.habitsOn[element.dataset.key]);
      render();
    },
    installApp: function () {
      if (!context.deferredPrompt) return;
      context.deferredPrompt.prompt();
      context.deferredPrompt.userChoice.then(function () {
        context.deferredPrompt = null;
        render();
      });
    },
    closeLevelUp: function (element) {
      closeLevelUp(element);
    },
  };
  /* Cada tela nova do primeiro uso começa no topo, com o foco no título.
     transition: 'step-forward' | 'step-back' | 'choice' (abertura da tela de escolha) */
  function showOnboardingStep(transition) {
    navigationKind = transition;
    window.scrollTo(0, 0);
    render();
    var title = queryElement('#onboarding-title');
    if (title) title.focus({ preventScroll: true });
  }
  function advanceOnboarding() {
    if (context.onboarding.step < ONBOARDING_STEP_COUNT) {
      context.onboarding.step++;
      showOnboardingStep('step-forward');
      return;
    }
    var state = buildState(context.onboarding.draft);
    window.scrollTo(0, 0);
    replaceState(state);
  }
  /* "Apagar tudo": a cópia de segurança já foi feita; remove o que está gravado e volta à escolha. */
  function startOver() {
    clearTimeout(saveTimer);
    dirty = false;
    try {
      localStorage.removeItem(STORAGE_KEY);
      lastSeenStoredText = null;
      localStorage.removeItem(KEY_REAL_DATA);
    } catch (error) {
      context.memoryOnly = true;
    }
    context.appState = Forja.defaultState(today());
    context.onboarding = { step: 0 };
    context.corrupt = false;
    context.backupShown = null;
    context.sheet = null;
    context.view = 'hoje';
    context.date = today();
    lastToday = context.date;
    context.openOverrides = {};
    context.todaySection = null;
    showOnboardingStep('choice');
  }
  function setHabit(key, value) {
    var log = logFor(context.date);
    log.h = log.h || {};
    log.h[key] = value;
    if (log.hp) delete log.hp[key];
  }
  var pendingImport = null;
  function openImport(parsed) {
    try {
      context.sheet = {
        name: 'importConfirm',
        file: Forja.backupSummary(Forja.migrate(parsed, today())),
        here: Forja.backupSummary(realState()),
      };
      pendingImport = parsed;
    } catch (error) {
      pendingImport = null;
      context.sheet = { name: 'importError', message: 'O arquivo tem dados que o app não consegue ler.' };
    }
    render();
  }
  function replaceState(migrated) {
    context.onboarding = null;
    context.appState = migrated;
    dirty = true;
    context.corrupt = false;
    context.backupShown = null;
    context.sheet = null;
    context.date = today();
    lastToday = context.date;
    context.view = 'hoje';
    context.openOverrides = {};
    context.todaySection = null;
    var ok = flushSave();
    navigationKind = 'arrival';
    headerRank = null; // dados trocados: a estrela do cabeçalho não é uma conquista nova
    render();
    restartAnimation(context.mini, 'is-arriving');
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
    var sequence = (context.appState.settings.icsSeq || 0) + 1,
      calendarText = Forja.buildIcs(context.appState, today(), stamp, sequence);
    if (calendarText) {
      context.appState.settings.icsSeq = sequence;
      context.appState.settings.icsAt = today();
      save();
    }
    return calendarText;
  }
  document.addEventListener('click', function (event) {
    var element = event.target.closest('[data-action]');
    if (!element || reloadIfChangedElsewhere()) return;
    var handler = actions[element.dataset.action];
    if (!handler) return;
    if (element.tagName === 'A' && element.getAttribute('href') === '#') event.preventDefault();
    handler(element, event);
  });
  document.addEventListener('change', function (event) {
    if (reloadIfChangedElsewhere()) return;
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
          context.sheet = { name: 'importError', message: 'Arquivo inválido: ' + errorMessage };
          render();
        } else openImport(parsed);
      };
      reader.onerror = function () {
        context.sheet = { name: 'importError', message: 'Não foi possível ler o arquivo.' };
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
      var log = logFor(context.date);
      log.run = log.run || {};
      log.run[field === 'runMinutes' ? 'min' : 'km'] = isNaN(value) ? 0 : value;
      save();
      return;
    }
    var path = field.split('.'),
      key = path[1];
    if (field === 'settings.name') {
      var name = Forja.cleanName(element.value);
      if (name) context.appState.settings.name = name;
      else delete context.appState.settings.name;
      element.value = name;
      save();
      confirmFieldSaved(element);
      return;
    }
    if (key === 'start') {
      var isValidDate = /^\d{4}-\d\d-\d\d$/.test(element.value);
      if (isValidDate) context.appState.settings.start = element.value;
      save();
      if (isValidDate) confirmFieldSaved(element);
      return;
    }
    var target =
      path[0] === 'settings'
        ? context.appState.settings
        : path[0] === 'habits'
          ? context.appState.settings.habits
          : null;
    if (!target) return;
    var card = element.closest('.card'),
      previousError = queryElement('.field-error', card);
    if (previousError) previousError.remove();
    if (path[0] === 'settings' && Forja.GOAL_KEYS.indexOf(key) >= 0 && !element.value.trim()) {
      target[key] = null;
      save();
      confirmFieldSaved(element);
      return;
    }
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
    confirmFieldSaved(element);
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
    var overlay = queryElement(LEVEL_UP_SELECTOR);
    if (event.key === 'Escape') {
      if (overlay) {
        var closeButton = queryElement('button', overlay);
        if (closeButton) closeLevelUp(closeButton);
      } else if (context.sheet) closeSheet();
      return;
    }
    if (event.key !== 'Tab') return;
    var container = overlay
      ? queryElement('.level-up-box', overlay)
      : context.sheet
        ? queryElement('.sheet', context.layer)
        : null;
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
    context.notificationPermission = 'Notification' in window ? Notification.permission : 'unsupported';
  }
  function askPermission(turnOn, thenTest) {
    if (!('Notification' in window)) {
      context.notificationPermission = 'unsupported';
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
      context.notificationPermission = result;
      if (result === 'granted') {
        context.appState.settings.notif.on = true;
        save();
        if (thenTest) fire('Forja', 'Lembrete de teste: tudo certo por aqui.', 'test');
      }
      render();
    });
  }
  function fire(title, body, tag) {
    if (context.notificationPermission !== 'granted') return;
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
    var workoutKey = Forja.workoutFor(context.appState, isoDate),
      goals = context.appState.settings.habits,
      values = Forja.habitValues(context.appState, isoDate);
    if (reminder.id === 'train') {
      var workout = workoutKey && workoutKey !== 'R' && Forja.workoutOn(context.appState, isoDate, workoutKey);
      return workout
        ? workout.name +
            ': ' +
            workout.sub +
            '. ' +
            Forja.plannedSets(context.appState, workoutKey, isoDate) +
            ' séries, cerca de 50 min.'
        : 'Hoje não tem treino de força agendado.';
    }
    if (reminder.id === 'run')
      return (
        'Corrida da semana ' +
        Forja.runWeek(context.appState, isoDate) +
        ': ' +
        Forja.runInstructions(context.appState, isoDate)
      );
    if (reminder.id === 'water') {
      var missingWater = Math.max(0, goals.water * 1000 - (values.water || 0));
      return missingWater
        ? 'Faltam ' + formatNumber(missingWater, 0) + ' ml para fechar a meta de água.'
        : 'Meta de água batida. Boa!';
    }
    if (reminder.id === 'habits') {
      var keys = Forja.habitKeys(context.appState),
        remaining = keys.filter(function (key) {
          return !Forja.habitDone(context.appState, isoDate, key);
        });
      var habitName = function (key) {
        if (HABIT_NAMES[key]) return HABIT_NAMES[key].toLowerCase();
        var definition = context.appState.settings.habitDefs.filter(function (other) {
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
    if (context.onboarding) return;
    var notifications = context.appState.settings.notif;
    readPermission();
    if (!notifications.on || context.notificationPermission !== 'granted') return;
    var now = new Date(),
      today = Forja.toIsoDate(now),
      minutes = now.getHours() * 60 + now.getMinutes(),
      changed = false,
      offset;
    for (offset = 0; offset <= 1; offset++) {
      var targetDate = Forja.addDays(today, offset),
        weekday = Forja.weekdayOf(targetDate),
        workoutKey = Forja.workoutFor(context.appState, targetDate);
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
              (item.id === 'water' && Forja.habitDone(context.appState, targetDate, 'water')) ||
              (item.id === 'habits' &&
                Forja.habitKeys(context.appState).every(function (key) {
                  return Forja.habitDone(context.appState, targetDate, key);
                })),
          });
      });
      context.appState.settings.activities.forEach(function (activity) {
        if (
          !activity.on ||
          !activity.remind.on ||
          !activity.time ||
          Forja.activityIdsOn(context.appState, targetDate).indexOf(activity.id) < 0
        )
          return;
        var log = context.appState.logs[targetDate];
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
        if (minutes >= fireAt && minutes <= fireAt + 45 && !context.appState.fired[event.key]) {
          context.appState.fired[event.key] = 1;
          changed = true;
          if (!event.skip) fire(event.title, event.body(), event.tag);
        }
      });
    }
    Object.keys(context.appState.fired).forEach(function (key) {
      if (key.slice(0, 10) < Forja.addDays(today, -3)) {
        delete context.appState.fired[key];
        changed = true;
      }
    });
    if (changed) save();
  }
  /* Nova versão do app: recarrega sozinho, mas só quando é seguro (sem sheet aberta nem toque recente). */
  function tryUpdate() {
    if (!updatePending) return;
    if (context.onboarding || context.sheet || queryElement(LEVEL_UP_SELECTOR) || Date.now() - lastTouch < 5000) {
      setTimeout(tryUpdate, 4000);
      return;
    }
    flushSave();
    updatePending = false;
    location.reload();
  }
  /* ---------- início ---------- */
  function init() {
    context.root = queryElement('#app');
    context.layer = queryElement('#layer');
    context.mini = queryElement('#compact-header');
    if (context.mini) {
      context.mini.innerHTML =
        '<button type="button" class="compact-header-content" data-action="nav" data-view="sobre" data-key="header"><span class="compact-header-level"></span><span class="compact-header-rank"></span><span class="bar small-size compact-header-bar"><i></i></span><span class="compact-header-xp"></span><span class="compact-header-streak">' +
        renderIcon('flame', 16, '#d03a20', 1.8, '#d03a20') +
        '<b></b></span></button>';
      window.addEventListener('scroll', onScroll, { passive: true });
    }
    readPermission();
    window.addEventListener('beforeinstallprompt', function (event) {
      event.preventDefault();
      context.deferredPrompt = event;
      if (context.view === 'ajustes') render();
    });
    window.addEventListener('pagehide', flushSave);
    /* Sem um ouvinte de toque o iPhone não aplica o :active. */
    document.addEventListener('touchstart', function () {}, { passive: true });
    window.addEventListener('storage', function (event) {
      if (event.key === STORAGE_KEY || event.key === null) reloadIfChangedElsewhere();
    });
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
            context.persisted = !!ok;
            if (context.view === 'ajustes' && !context.sheet) render();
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
    if (context.onboarding) navigationKind = 'choice';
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
      return context.appState;
    },
    render: render,
    setView: function (nextView) {
      context.view = nextView;
      render();
    },
  };
})();
