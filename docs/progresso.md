# Progresso (evolução histórica)

Tela `viewProgress` em `app/screens/progress.js` (gráficos em `app/components/charts.js`); dados de `Forja.history` em `app/core.js`.

## Estrutura
A aba abre em **Resumo** e tem quatro seções (`progressTab`: `resumo`, `corpo`, `forca`, `rotina`), no mesmo controle segmentado `.segmented`.
- **Resumo**: frase de veredito + até 3 destaques (▲/▼ em texto, não só cor) + "Antes × agora". Cabe nos primeiros ~844 px sem rolar. O veredito aparece em caixa normal (o da Rotina, `.verdict.small-size`, segue em caixa alta).
- **Corpo**: peso em largura total com datas d/m, meta e projeção; trechos sem medição há mais de 14 dias tracejados; gordura e cintura como séries com marcadores próprios (círculo, quadrado, triângulo). No peso com mais de 12 pontos, só o primeiro e o último têm raio 5; os demais, 2,5.
- **Força**: todos os exercícios já treinados, com sparkline, melhor marca, variação no período e "PR". Toque abre a folha `exerciseHistory` com gráfico e tabela de sessões. Métrica = carga de trabalho (kg), repetições (peso corporal) ou segundos.
- **Rotina**: aderência semanal contando treinos **completos** com parcial visível ("3 de 4 completos (+1 parcial)"), mapa de dias (até 26 semanas, cor = XP do dia), corrida, banhos gelados, XP por semana e por dia, e "Ver histórico completo" (botão secundário, oculto sem registros). Os cartões de cada seção têm 16 px entre si (`.progress-body`).
- Período nas três últimas: **4 semanas • 3 meses • Tudo** (`progressPeriod`; padrão `Forja.defaultPeriod`: Tudo se houver até 90 dias de dados, senão 3 meses). Aba e período ficam só em memória; nada novo no `localStorage`.

## Núcleo (`core.js`)
- `Forja.history(state, {today, period|from,to})` é **pura** e rápida (4–5 ms com 400 dias × 20 exercícios). Retorna `body`, `strength`, `weeks`, `run`, `ice`, `xp`, `summary`.
- `Forja.periodRange(state, today, period)` alinha a segunda-feira.
- `summarize` gera veredito e destaques.
- Exercício removido do plano fica em `settings.exArchive` (até 200, nome até 60, campo aditivo sem subir `v`), gravado na exclusão do exercício; sem arquivo o nome vira "Exercício removido". Validado na importação (`validateExArchive`).

## Gráficos e acessibilidade
SVG puro (`lineChart`, `sparkline`, `barChart`, mapa de dias). Cada gráfico: `role="img"`, `<title>`, `<desc>`, **resumo em texto visível** e `<details>` "Ver números" com tabela. Estados vazios explicam o que fazer e têm botão de ação. Sem meta preenchida, o app não mostra valor de meta e convida a defini-la. Sem rolagem horizontal até 320 px. `prefers-reduced-motion` respeitado. Informação nunca só por cor.

## Fora do escopo (decidido)
Hábitos por semana, gráficos de atividades, marcos, volume em kg, 1RM, comparação entre períodos, estimativa de massa magra/gorda. Veja `backlog.md`.

## Testes
`node tests/core.test.js` (`history`, `periodRange`, `exArchive`) e `python3 tests/e2e6.py` (27 critérios, porta 8131).
