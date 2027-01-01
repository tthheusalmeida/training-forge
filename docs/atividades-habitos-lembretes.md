# Atividades, hábitos e lembretes

## Atividades (Ajustes → Atividades)
Modelo em `settings.activities` (até 8): `{id, name, icon, days[], time, end, remind:{on, lead}, xp, streak, on}`.
- Ícone entre 10 existentes (`Forja.ACTIVITY_ICONS`): fist, swords, flame, bolt, snow, steps, water, check, scale, play.
- `time`/`end` em `HH:MM`; `end` menor que `time` vira fim no dia seguinte (`.ics`).
- `lead` de aviso: 0 a 180 minutos. Atividade nova começa com aviso desligado até haver horário; campo com erro mostra mensagem.
- XP de 0 a 1000. `streak:false` = não quebra sequência se faltar.
- Quem começa do zero não tem atividade; no treino de exemplo há a Luta.
- Padrão: **Luta** (`id:'fight'`, ter/qui 19:30, aviso 45 min, 250 XP).
- Renomear vale para o histórico enquanto a atividade existe; depois de removida, o nome congelado do dia é usado. Remover/pausar não apaga XP.
- Atividades extras de um dia: `log.actOn`.

## Treinos A/B/C e corrida
Fixos, com horário e aviso editáveis em Ajustes; os dias vêm do Plano (`settings.schedule`). Mudanças de cronograma são versionadas em `settings.schedHist` para não reescrever o passado.

## Hábitos (Ajustes → Hábitos)
`settings.habitDefs`: os 5 padrões (`water`, `protein`, `sleep`, `steps`, `ice`) podem ser ligados/desligados; hábitos novos são **sim/não** (`h_<id>`, 30 XP, até 12 ligados). Hábitos numéricos têm meta diária em `settings.habits`. Cada hábito é concluído individualmente com o botão do lado e mostra "concluído". O bônus "todos os hábitos" exige 2+ ativos. Começando do zero, os 5 vêm desligados.

## Lembretes
- Locais (API Notification + service worker), funcionam com o app aberto ou aberto há pouco (janela de 45 min após o horário). Lista em `settings.notif.items` (treino do dia, corrida, água, hábitos pendentes, resumo semanal) mais os das atividades (derivados de `activities`).
- `fired` evita disparar duas vezes.
- **Push real com app fechado exige servidor** (Web Push/VAPID). `sw.js` já tem o gancho `push`. Ver `backlog.md`.

## Exportar lembretes (.ics)
`Forja.buildIcs(...)`: um evento semanal por lembrete/atividade, `UID` estável (`forja-<id>@forja.local`), `SEQUENCE` crescente (`settings.icsSeq`) para o calendário atualizar ao reimportar, alarme `-PT<aviso>M`, quebra de linha RFC 5545 (`icsFold`, `icsEsc`). Funciona com o app fechado via calendário do celular.
