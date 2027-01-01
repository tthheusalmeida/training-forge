/* Aba Sobre: o que precisa de explicação no app. Os números saem das constantes do core.js. */
(function () {
  'use strict';
  var Forja = window.Forja;
  var context = window.ForjaContext;
  var escapeHtml = window.ForjaComponents.escapeHtml;
  var formatNumber = window.ForjaComponents.formatNumber;
  var rankBadge = window.ForjaComponents.rankBadge;
  var tableHtml = window.ForjaComponents.tableHtml;
  var smallHead = window.ForjaScreens.smallHead;
  var totalNow = window.ForjaScreens.totalNow;

  function paragraph(text) {
    return '<p class="small">' + text + '</p>';
  }

  /* title e content já são HTML escrito aqui (ou escapado por quem chama). */
  function aboutCard(key, title, content, isOpen) {
    return (
      '<details class="card about-card" data-about="' +
      key +
      '"' +
      (isOpen ? ' open' : '') +
      '><summary><h2 class="heading-2">' +
      title +
      '</h2></summary>' +
      content +
      '</details>'
    );
  }

  function currentRankCard() {
    var total = totalNow(),
      level = Forja.levelInfo(total).level,
      rank = Forja.rankInfo(level),
      next = Forja.nextRank(total),
      userName = context.appState.settings.name;
    return aboutCard(
      'rank',
      'Sua patente',
      '<div class="about-rank">' +
        rankBadge({ rankIndex: rank.index, filledStars: rank.filledStars, size: 'medium' }) +
        '<div><div class="setting-title">' +
        escapeHtml(rank.name) +
        '</div><div class="small">' +
        (userName ? escapeHtml(userName) + ' • ' : '') +
        'nível ' +
        level +
        '</div></div></div>' +
        paragraph(
          next
            ? 'Próxima: <b>' +
                escapeHtml(next.name) +
                '</b> no nível ' +
                next.level +
                ', faltam ' +
                formatNumber(next.xp, 0) +
                ' XP.'
            : 'Você chegou à última patente.',
        ),
      true,
    );
  }

  /* Uma linha da lista: conquistadas com todas as estrelas, a atual destacada, as próximas apagadas. */
  function rankListItem(index, current) {
    var isCurrent = index === current.index,
      isEarned = index < current.index,
      filledStars = isEarned ? Forja.STARS_PER_RANK : isCurrent ? current.filledStars : 0,
      status = '';
    if (isEarned) status = ' • concluída';
    if (isCurrent) status = ' • <b>você está aqui</b>';
    return (
      '<li class="about-rank' +
      (isCurrent ? ' is-current" aria-current="step' : isEarned ? ' is-earned' : '') +
      '">' +
      rankBadge({ rankIndex: index, filledStars: filledStars, size: 'medium', decorative: true }) +
      '<div><div class="setting-title">' +
      escapeHtml(Forja.rankByIndex(index).name) +
      '</div><div class="small">a partir do nível ' +
      Forja.rankStartLevel(index) +
      status +
      (isCurrent
        ? '<span class="screen-reader-only">, ' + filledStars + ' de ' + Forja.STARS_PER_RANK + ' estrelas</span>'
        : '') +
      '</div></div></li>'
    );
  }

  function rankListCard() {
    var current = Forja.rankInfo(Forja.levelInfo(totalNow()).level),
      items = '';
    for (var index = 0; index < Forja.RANK_COUNT; index++) items += rankListItem(index, current);
    return aboutCard(
      'ranks',
      'Patentes e estrelas',
      paragraph(
        'São ' +
          Forja.RANK_COUNT +
          ' patentes, uma a cada ' +
          Forja.LEVELS_PER_RANK +
          ' níveis. Dentro da patente, as ' +
          Forja.STARS_PER_RANK +
          ' estrelas ao lado do ícone acendem uma por nível.',
      ) +
        '<ul class="about-list">' +
        items +
        '</ul>',
      true,
    );
  }

  function streakCard() {
    return aboutCard(
      'streak',
      'Sequência (o foguinho)',
      paragraph('O número ao lado do foguinho, no topo, conta os dias seguidos em que você ganhou XP.') +
        paragraph(
          'Não quebram a sequência: o dia de descanso da sua agenda, o dia de hoje enquanto ainda está vazio e uma atividade perdida que não conta para a sequência.',
        ) +
        paragraph(
          'Um dia vazio só vale como descanso se você tiver algum compromisso na semana (treino na agenda ou atividade que conta para a sequência) ou se marcar o próprio dia como Descanso. Sem nada agendado, um dia vazio encerra a sequência.',
        ),
      true,
    );
  }

  function experienceCard() {
    var values = Forja.XP;
    return aboutCard(
      'xp',
      'XP e níveis',
      tableHtml(
        ['Ação', 'XP'],
        [
          ['Série concluída', values.set],
          ['Treino completo (bônus)', '+' + values.workout],
          ['Corrida concluída', values.run],
          ['Atividade', 'o XP de cada uma'],
          ['Hábito concluído', values.habit],
          ['Todos os hábitos do dia (2 ou mais ativos)', '+' + values.allHabits],
          ['Pesagem', values.weigh],
        ],
      ) +
        paragraph(
          'O nível 2 pede ' +
            formatNumber(Forja.levelCost(1), 0) +
            ' XP e cada nível seguinte pede ' +
            formatNumber(Forja.levelCost(2) - Forja.levelCost(1), 0) +
            ' XP a mais que o anterior. XP já ganho não diminui quando você edita metas, atividades ou exercícios.',
        ),
    );
  }

  function loadCard() {
    return aboutCard(
      'load',
      'Quando subir a carga',
      paragraph(
        'A meta de cada série começa no mínimo de repetições do exercício e sobe 1 por treino até o máximo. Quando todas as séries fecham o máximo, o app sugere <b>+2,5 kg</b> sobre a carga de trabalho (a maior carga das séries concluídas).',
      ) + paragraph('Exercícios por tempo, como prancha, progridem em segundos.'),
    );
  }

  function runCard() {
    return aboutCard(
      'run',
      'Corrida',
      paragraph(
        'O programa avança uma semana a cada 2 corridas concluídas, nunca mais rápido que o calendário. Sem dias de corrida na agenda, a corrida some do Plano, dos lembretes e do calendário.',
      ) +
        '<ul class="about-stages">' +
        Forja.RUN_STAGES.map(function (stage) {
          return (
            '<li class="small"><b>Semanas ' +
            stage.firstWeek +
            (stage.lastWeek > 50 ? ' em diante' : ' a ' + stage.lastWeek) +
            ':</b> ' +
            escapeHtml(stage.text || 'primeira corrida: ' + stage.firstRun + ' Segunda corrida: ' + stage.secondRun) +
            '</li>'
          );
        }).join('') +
        '</ul>',
    );
  }

  function remindersCard() {
    return aboutCard(
      'reminders',
      'Hábitos e lembretes',
      paragraph(
        'Ligue em Ajustes só os hábitos que fazem sentido para você; dá para criar hábitos de sim ou não. As metas do dia valem de hoje em diante.',
      ) +
        paragraph(
          'Os lembretes aparecem só com o app aberto ou aberto há pouco. Para ser avisado com o app fechado, exporte o arquivo de calendário (.ics) em Ajustes e importe no celular.',
        ),
    );
  }

  function dataCard() {
    return aboutCard(
      'data',
      'Seus dados e backup',
      paragraph(
        'Tudo fica só neste aparelho. Exporte um backup em Ajustes de vez em quando, principalmente antes de trocar de celular.',
      ) +
        paragraph(
          'No primeiro uso você escolhe: <b>começar com o treino de exemplo</b> (treinos prontos, sem histórico) ou <b>começar do zero</b> (tudo em branco). Apagar tudo volta a essa escolha.',
        ) +
        paragraph(
          '<b>Ver o app cheio (dados fictícios)</b>, em Ajustes, mostra semanas inventadas só para você conhecer as telas. Seus dados ficam guardados e voltam quando você sai.',
        ),
    );
  }

  function installCard() {
    return aboutCard(
      'install',
      'Instalar no celular',
      paragraph('<b>Android (Chrome):</b> menu do navegador, "Instalar app" ou "Adicionar à tela inicial".') +
        paragraph('<b>iPhone (Safari):</b> botão Compartilhar, "Adicionar à Tela de Início".') +
        paragraph('Depois de instalado, o app funciona sem internet.'),
    );
  }

  function viewAbout() {
    return (
      '<div class="screen">' +
      smallHead('SOBRE', 'Como o app funciona') +
      currentRankCard() +
      rankListCard() +
      streakCard() +
      experienceCard() +
      loadCard() +
      runCard() +
      remindersCard() +
      dataCard() +
      installCard() +
      '</div>'
    );
  }

  var ForjaScreens = (window.ForjaScreens = window.ForjaScreens || {});
  ForjaScreens.viewAbout = viewAbout;
})();
