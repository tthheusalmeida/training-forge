# Regras do jogo

Implementadas em `app/core.js`. Mudou uma regra: atualize o teste em `tests/core.test.js` e o `README` de `app/`.

## XP
| Ação | XP |
|---|---|
| Série concluída | 50 |
| Treino completo | +150 |
| Corrida concluída | 300 |
| Atividade (ex.: luta) | configurável, padrão da luta 250 |
| Hábito concluído | 30 |
| Todos os hábitos do dia | +100 (exige pelo menos 2 hábitos ativos) |
| Pesagem | 20 |

Constantes em `F.XP`. O cálculo do dia está em `dayBreakdown(state, date)`; `xpMap` soma por dia; `totalXP` soma tudo.

## XP congelado
Cada dia guarda um retrato (`log.snap`) das metas e do cronograma da época; atividades guardam `{xp, n}` no momento da marcação. Editar metas, horários, XP ou nome de atividade só vale **de hoje em diante**. XP já ganho nunca diminui. Função `freeze` congela dias passados na virada do dia.

## Nível
Custo para subir do nível `l`: `500 + 150·l` (`costOf`). Nível 2 com 650 XP. LENDA (nível 40) em cerca de 136 mil XP, perto do fim dos 6 meses para quem cumpre uns 80% da rotina. Patentes em `rankOf(level)`.

## Sequência (streak)
Conta dias consecutivos com XP > 0. Não quebram a sequência: dia de descanso agendado e o dia de hoje ainda vazio. Atividades com `streak:false` não quebram se faltadas. `streak(state, today, map)`.

## Dupla progressão
Em cada exercício de carga (`kind:'kg'`) ou peso corporal (`'corpo'`): a meta de repetições de cada série parte do **mínimo** e sobe 1 repetição por treino até o **máximo**. Quando todas as séries fecham o máximo, o app sugere **+2,5 kg** sobre a *carga de trabalho* (maior carga das séries concluídas). Séries puladas mantêm o alinhamento por posição. `exerciseToday`, `lastSession`, `workLoad`. Exercícios `'tempo'` (prancha/L-sit) progridem em segundos.

## Corrida
Programa em `F.RUN` (semanas 1–2: 1 min trotando + 2 min caminhando; 3–4: 2+1; 5–6: 5+1; 7–8: contínuo 30–40 min; 9+: terça leve e longa, quinta com tiros). A semana do programa avança **a cada 2 corridas concluídas**, nunca mais rápido que o calendário (`runWeek`, `runsBefore`, `programWeek`). A corrida é um treino do dia ("R"), não uma atividade; pode ser desligada (sem dias de corrida somem aba, lembrete e evento `.ics`).

## Projeção de peso
Regressão linear sobre as pesagens (`regress`, `weightSlope`, `weightFit`, `weeksToGoal`). Só projeta com dados suficientes; caso contrário mostra orientação em vez de número enganoso.
