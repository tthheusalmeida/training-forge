/* Tela Ajustes. */
(function () {
  'use strict';
  var switchButton = window.ForjaComponents.switchButton;
  var field = window.ForjaComponents.field;
  var collapsibleCard = window.ForjaComponents.collapsibleCard;
  var segmentedTabs = window.ForjaComponents.segmentedTabs;
  var GENDER_OPTIONS = window.ForjaComponents.GENDER_OPTIONS;
  var Forja = window.Forja;
  var context = window.ForjaContext;
  var escapeHtml = window.ForjaComponents.escapeHtml;
  var formatDecimal = window.ForjaComponents.formatDecimal;
  var shortDate = window.ForjaComponents.shortDate;
  var today = window.ForjaComponents.today;
  var WEEKDAY_SHORT_NAMES = window.ForjaComponents.WEEKDAY_SHORT_NAMES;
  var KEY_CORRUPT = window.ForjaStorage.KEY_CORRUPT;
  var KEY_LAST_BACKUP = window.ForjaStorage.KEY_LAST_BACKUP;
  var KEY_PREVIOUS = window.ForjaStorage.KEY_PREVIOUS;
  var KEY_PREVIOUS_AT = window.ForjaStorage.KEY_PREVIOUS_AT;
  var readStorage = window.ForjaStorage.readStorage;
  var renderIcon = window.ForjaComponents.renderIcon;
  var HABIT_NAMES = window.ForjaScreens.HABIT_NAMES;
  var runDays = window.ForjaScreens.runDays;
  var smallHead = window.ForjaScreens.smallHead;

  /* ---------- AJUSTES ---------- */
  var THEME_OPTIONS = [
    ['system', 'Sistema'],
    ['light', 'Claro'],
    ['dark', 'Escuro'],
  ];
  function settingsCard(key, title, content, note) {
    return collapsibleCard(title, content, {
      attribute: 'data-remember',
      key: key,
      className: 'settings-card',
      isOpen: !!context.openSections[key],
      note: note,
    });
  }
  function appearanceCard() {
    return settingsCard(
      'appearance',
      'Aparência',
      segmentedTabs(THEME_OPTIONS, {
        current: window.ForjaTheme.choice(),
        action: 'chooseTheme',
        groupLabel: 'Tema: Sistema acompanha o aparelho',
      }),
    );
  }
  function viewSettings() {
    var settings = context.appState.settings,
      notifications = settings.notif,
      html =
        '<div class="screen">' +
        smallHead('AJUSTES', 'Lembretes, metas e backup') +
        appearanceCard() +
        settingsCard(
          'profile',
          'Perfil',
          field(
            'profile-name',
            'Nome',
            settings.name,
            'data-field="settings.name" maxlength="' + Forja.NAME_MAX_LENGTH + '" autocomplete="off"',
          ) +
            segmentedTabs(GENDER_OPTIONS, {
              current: settings.gender,
              action: 'chooseGender',
              className: 'gender-choice',
              groupLabel: 'Você é',
            }),
        );
    var granted = context.notificationPermission === 'granted',
      denied = context.notificationPermission === 'denied',
      isUnsupported = context.notificationPermission === 'unsupported';
    var content =
      '<div class="setting-row"><div class="grow"><div class="setting-title">Receber lembretes</div><div class="small" style="color:' +
      (granted ? 'var(--green)' : denied ? 'var(--red-dark)' : 'var(--muted)') +
      '">' +
      (isUnsupported
        ? 'Este navegador não suporta notificações'
        : granted
          ? 'Permitido neste aparelho'
          : denied
            ? 'Bloqueado nas configurações do navegador'
            : 'Toque para permitir') +
      '</div></div>' +
      switchButton(notifications.on && granted, {
        'aria-label': 'Receber lembretes',
        'data-action': 'toggleNotifications',
      }) +
      '</div>';
    notifications.items.forEach(function (item) {
      if (item.id === 'run' && !runDays().length) return;
      var weekdayLabel =
        item.id === 'train'
          ? window.ForjaComponents.WEEK_ORDER.filter(function (weekday) {
              return ['A', 'B', 'C'].indexOf(context.appState.settings.schedule[weekday]) >= 0;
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
      content +=
        '<div class="setting-row"><button class="grow" style="text-align:left;background:none;border:0;padding:0;min-height:44px" data-action="openSheet" data-sheet="reminder" data-id="' +
        item.id +
        '"><div class="setting-title">' +
        escapeHtml(item.label) +
        '</div><div class="small">' +
        days +
        ' • ' +
        item.time +
        (item.id === 'train' || item.id === 'run' ? ' • aviso ' + (item.lead || 0) + ' min antes' : '') +
        '</div></button>' +
        switchButton(item.on, { 'aria-label': item.label, 'data-action': 'toggleReminder', 'data-id': item.id }) +
        '</div>';
    });
    content +=
      '<div class="row" style="margin-top:12px"><button class="button ghost small-size grow" data-action="testNotification">Testar notificação</button></div>';
    content +=
      '<div class="row" style="margin-top:12px"><button class="button ghost small-size grow" data-action="exportCalendar">Exportar lembretes (.ics)</button></div><div class="small" style="margin-top:8px">No iPhone, adicione o app à Tela de Início antes de ativar.' +
      (settings.icsAt
        ? ' Último arquivo gerado em ' +
          shortDate(settings.icsAt) +
          '/' +
          settings.icsAt.slice(0, 4) +
          '; exporte de novo se mudar a rotina.'
        : '') +
      '</div>';
    content +=
      '<div class="note-box" style="margin-top:12px">Os lembretes aparecem só com o app aberto ou aberto há pouco. Para ser avisado com o app fechado, importe o arquivo de calendário (.ics) no celular.</div>';
    html += settingsCard('notifications', 'Notificações', content);
    content =
      '<p class="small" style="margin:0 0 8px">Natação, futebol, yoga ou o que você fizer além do treino. Cada uma tem dias, horário, aviso e XP próprios.</p>';
    if (!settings.activities.length) content += '<div class="empty">Nenhuma atividade cadastrada.</div>';
    settings.activities.forEach(function (activity) {
      var weekdayLabel =
        activity.days.length === 7
          ? 'Todo dia'
          : activity.days.length
            ? window.ForjaComponents.WEEK_ORDER.filter(function (weekday) {
                return activity.days.indexOf(weekday) >= 0;
              })
                .map(function (weekday) {
                  return WEEKDAY_SHORT_NAMES[weekday];
                })
                .join(', ')
            : 'Sem dias fixos';
      content +=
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
        ' XP</div></button>' +
        switchButton(activity.on, {
          'aria-label': activity.name,
          'data-action': 'toggleActivity',
          'data-id': activity.id,
        }) +
        '</div>';
    });
    content +=
      '<button class="button ghost small-size" style="margin-top:12px;width:100%" data-action="newActivity">' +
      renderIcon('plus', 18) +
      ' Adicionar atividade</button>';
    html += settingsCard('activities', 'Atividades', content);
    content =
      '<p class="small" style="margin:0 0 8px">Ligue só o que faz sentido para você. Você também pode criar hábitos de sim ou não.</p>';
    settings.habitDefs.forEach(function (definition) {
      var rawName = definition.type === 'builtin' ? HABIT_NAMES[definition.id] : definition.name;
      var habitName = escapeHtml(rawName);
      content +=
        '<div class="setting-row">' +
        (definition.type === 'builtin'
          ? '<div class="grow"><div class="setting-title">' + habitName + '</div></div>'
          : '<button class="grow" style="text-align:left;background:none;border:0;padding:0;min-height:44px" data-action="openSheet" data-sheet="habitDefinition" data-id="' +
            definition.id +
            '"><div class="setting-title">' +
            habitName +
            '</div><div class="small">Sim ou não</div></button>') +
        switchButton(definition.on, {
          'aria-label': rawName,
          'data-action': 'toggleHabitDefinition',
          'data-id': definition.id,
        }) +
        '</div>';
    });
    content +=
      '<button class="button ghost small-size" style="margin-top:12px;width:100%" data-action="newHabitDefinition">' +
      renderIcon('plus', 18) +
      ' Adicionar hábito</button>';
    html += settingsCard('habits', 'Hábitos', content);
    html += settingsCard(
      'goals',
      'Metas',
      '<div class="stack-12"><div class="two-columns"><div class="field"><label for="goal-start-weight">Peso inicial (kg)</label><input id="goal-start-weight" data-field="settings.w0" inputmode="decimal" value="' +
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
        '"></div></div></div>',
    );
    html += settingsCard(
      'habitGoals',
      'Metas de hábitos por dia',
      '<div class="stack-12"><div class="two-columns"><div class="field"><label for="goal-water">Água (litros)</label><input id="goal-water" data-field="habits.water" inputmode="decimal" value="' +
        formatDecimal(settings.habits.water) +
        '"></div><div class="field"><label for="goal-protein">Proteína (g)</label><input id="goal-protein" data-field="habits.protein" inputmode="numeric" value="' +
        settings.habits.protein +
        '"></div></div><div class="two-columns"><div class="field"><label for="goal-sleep">Sono (horas)</label><input id="goal-sleep" data-field="habits.sleep" inputmode="decimal" value="' +
        formatDecimal(settings.habits.sleep) +
        '"></div><div class="field"><label for="goal-steps">Passos</label><input id="goal-steps" data-field="habits.steps" inputmode="numeric" value="' +
        settings.habits.steps +
        '"></div></div></div>',
    );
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
    content =
      '<p class="small" style="margin:0 0 8px">Tudo fica só neste aparelho. Exporte um backup de vez em quando, principalmente antes de trocar de celular.</p><p class="small" style="margin:0 0 12px">' +
      lastBackupText +
      (context.persisted === true ? ' Armazenamento protegido pelo navegador.' : '') +
      '</p><div class="two-columns"><button class="button ghost small-size" data-action="exportBackup">Exportar</button><button class="button ghost small-size" data-action="pickImportFile">Importar</button></div><input type="file" id="import-file" accept="application/json,.json" hidden><div class="two-columns" style="margin-top:12px"><button class="button ghost small-size" data-action="openSheet" data-sheet="demo">Ver o app cheio (dados fictícios)</button><button class="button danger small-size" data-action="openSheet" data-sheet="wipe">Apagar tudo</button></div>' +
      '<button class="button ghost small-size" style="margin-top:12px;width:100%" data-action="openSheet" data-sheet="backupText">Copiar backup como texto</button>' +
      (hasPrev
        ? '<button class="button ghost small-size" style="margin-top:12px;width:100%" data-action="openSheet" data-sheet="restore">Restaurar versão anterior' +
          (previousAt ? ' (' + shortDate(previousAt) + ')' : '') +
          '</button><div class="small" style="margin-top:8px">Guardada automaticamente antes de importar, apagar ou carregar o exemplo.</div>'
        : '') +
      (hasCorrupt
        ? '<button class="button ghost small-size" style="margin-top:12px;width:100%" data-action="downloadCorruptData">Baixar cópia dos dados ilegíveis</button>'
        : '');
    html += settingsCard(
      'data',
      'Seus dados',
      content,
      lastBackup ? 'Último backup: ' + shortDate(lastBackup) + '/' + lastBackup.slice(0, 4) : 'Nenhum backup ainda',
    );
    if (context.deferredPrompt)
      html += '<button class="button yellow" data-action="installApp">Instalar o app</button>';
    html += '<div class="small" style="text-align:center">Forja 1.0 • dados guardados no aparelho</div></div>';
    return html;
  }

  var ForjaScreens = (window.ForjaScreens = window.ForjaScreens || {});
  ForjaScreens.viewSettings = viewSettings;
})();
