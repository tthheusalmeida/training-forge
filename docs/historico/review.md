# Forja — revisão de produto e QA

Revisão feita em 2026-12-31 sobre `/home/claude/forja/app`. Nenhum arquivo de `app/` ou `tests/` foi alterado.
Método: leitura de `core.js`, `app.js`, `sw.js`, `styles.css`; `node tests/core.test.js` (16 testes passam); `e2e.py` e `e2e2.py` passam sem erros; scripts Playwright próprios em `/tmp/c1..c5.py` (relógio simulado, importação inválida, localStorage corrompido, 320×568, offline/SW, 800 dias de dados). Capturas em `/tmp/critic-shots`.
"REPRO" = reproduzi no navegador. "CÓDIGO" = evidente na leitura do código.

---

## 1. Resumo executivo

**Nota geral: 7/10.** A base está sólida e o design cumpre o que promete: lógica pura testada, PWA offline que funciona, tema consistente, 8 ms por render com 800 dias de dados. Os problemas estão em quatro frentes: o dia "de hoje" fica velho com o app aberto, a progressão de carga não progride sozinha, backup e importação perdem dados sem aviso, e o XP é recalculado de forma retroativa.

### 5 maiores riscos

1. **Dia travado depois da meia-noite (C1).** O app é aberto às 6h com a tela de ontem. Treino e hábitos são gravados no dia errado, sem aviso. REPRO.
2. **A dupla progressão não progride (C2).** A meta de repetições de cada série é igual ao que você fez da última vez. A sugestão de subir carga só aparece quando você edita cada série à mão até o topo. Também há erros de lógica: alvos desalinhados quando uma série é pulada, e carga sugerida a partir da última série em vez da maior. REPRO.
3. **Perda silenciosa de dados (C3, C4, C5).** Um localStorage corrompido é sobrescrito no primeiro toque, com a mensagem errada ("navegador não permite guardar"). Uma importação com formato inválido grava um estado que derruba as telas Progresso e Plano. Importar, "dados de exemplo" e "apagar tudo" não deixam cópia de segurança. REPRO.
4. **XP, nível e sequência são recalculados retroativamente (C6).** Mudar a meta de passos ou proteína, ou o cronograma da semana, reescreve o XP de todos os dias passados. No demo, uma mudança de metas tirou 1.500 XP. REPRO.
5. **O programa de corrida avança pelo calendário, não pelas corridas feitas (C7)**, e as notificações não disparam com o app fechado (C9). Quem não corre há anos e perde duas semanas por gripe cai direto em "corrida contínua 30–40 min". O lembrete das 5h40 provavelmente nunca toca. CÓDIGO.

---

## 2. Achados

### Críticos / altos

**C1 — Crítico — O dia selecionado não acompanha a virada de dia.**
- Onde: `app.js`, variável `date = today()` (linha ~37). `visibilitychange` (~760) tem a atualização de dia desativada por um `&& false`.
- Repro: abrir às 23:50 do dia 31/12 e avançar o relógio 8 h (`page.clock`). O cabeçalho continua "HOJE • QUINTA, 31 DE DEZEMBRO". Tocar em Banho gelado grava em `logs['2026-12-31']`. Depois do toque o rótulo perde o "Hoje" e aparece "voltar para hoje". Antes do toque o app mostra "HOJE" para um dia que já passou.
- Impacto: num PWA que fica em memória, quem abre o app às 6h vê o dia de ontem. Treino, séries e hábitos vão para o dia errado. O XP e a sequência do dia certo ficam vazios, e a sequência pode quebrar.
- Correção: no `visibilitychange` (visible), no `pageshow` e no `setInterval` já existente, guardar `lastToday`. Se `today() !== lastToday`, fazer `if (date === lastToday) date = today()` e renderizar (sem fechar a sheet aberta). Remover o `&& false`. Só trocar automaticamente quando o usuário estava olhando "hoje".

**C2 — Alto — A dupla progressão não evolui sozinha, e três erros de lógica a acompanham.**
- Onde: `core.js`, `exerciseToday` (~234–256), `lastLoad`, `suggestion`, `targets`. `app.js`, ação `set` (~578).
- (a) Alvos repetem o último treino. `t = clamp(last.sets[i].r)`, sem "+1". O toque em uma série grava o alvo como feito. Resultado: 4×6 hoje gera alvo 6,6,6,6 amanhã (REPRO). Para progredir é preciso abrir a sheet de cada série e subir as repetições, 4 séries × ~6 exercícios. Na prática o usuário fica no mesmo número de repetições e nunca chega a `max`, então a sugestão de carga nunca aparece.
- (b) `last.sets` é o array filtrado só com séries feitas. Se a série 2 foi pulada (`[8, null, 8, 7]`), os alvos ficam desalinhados: `[8,8,7,5]` (REPRO). A série 3 recebe o resultado da 4 e a série 4 cai para o mínimo.
- (c) `lastLoad` e a sugestão usam a carga da **última** série. Com 4×8 sendo 50,50,50,40 kg (drop-set), a carga de hoje vira 40 e a sugestão é 42,5 kg (REPRO). Deveria ser a carga de trabalho, isto é, a maior ou a mais frequente.
- (d) A carga alterada depois de marcar séries (stepper de carga) não atualiza as séries já registradas. O histórico guarda a carga antiga e o próximo treino parte dela. CÓDIGO.
- Impacto: o recurso central do app para a meta de "voltar à força" (subir carga) não funciona sem esforço manual. O usuário pode concluir que o app não sugere nada.
- Correção:
  - Alvo da série i = `min(max, lastReps[i] + 1)` quando `lastReps[i] < max`, senão `max`.
  - Manter a posição de cada série no log em vez de filtrar com `filter`. Em `sessionsOf`, guardar `{i, r, l}` ou usar o array original com `null`.
  - `lastLoad = max(l das séries feitas)`.
  - Ao mudar a carga com `loads[id]`, aplicar a nova carga às séries feitas hoje ainda não editadas, ou perguntar.
  - Acrescentar casos nos testes de `core.test.js`: série pulada, drop-set, alvo +1.

**C3 — Alto — localStorage corrompido ou inesperado é sobrescrito, e a mensagem é errada.**
- Onde: `app.js`, `load()` (~22–28). `catch` marca `memoryOnly = true` e devolve `defaultState`.
- Repro: gravar `'{broken'` em `forja.v1` antes de carregar. A tela mostra "Este navegador não permite guardar dados" e o primeiro toque sobrescreve a chave com um estado vazio. O texto original é perdido (REPRO).
- Impacto: um JSON truncado (falha no meio da escrita, quota cheia) apaga meses de treino sem nenhuma chance de recuperar. A mensagem também manda o usuário na direção errada.
- Correção: no `catch`, copiar o texto cru para `forja.v1.corrupt-<data>` antes de qualquer `save`. Mostrar "Seus dados não puderam ser lidos. Guardamos uma cópia; exporte em Ajustes". Separar `memoryOnly` (falha ao gravar) de `corrupt`. Um `try/catch` em volta de `migrate` pelo mesmo motivo.

**C4 — Alto — Importar backup não valida o formato, e um estado ruim derruba telas de forma permanente.**
- Onde: `app.js`, listener `change` de `#imp` (~684) e `importGo` (~666). `core.js`, `migrate`.
- Repro (REPRO): importar `{"settings":{},"plan":{"A":{"ex":[]}}}` gera `Cannot read properties of undefined (reading 'ex')`, de `currentExercise`/`plannedSets` em `core.js`. Importar `{"logs":{"2026-12-30":null}, ...}` gera `reading 'run'`. Depois disso as abas Progresso e Plano não abrem (o `render()` lança antes de trocar o HTML, então o toque no tab não faz nada). O estado ruim já foi gravado e persiste a cada recarga. A saída é "Apagar tudo" em Ajustes.
- Impacto: um backup antigo ou editado à mão pode inutilizar o app. `importGo` engole qualquer exceção em silêncio.
- Correção: `migrate` deve normalizar. Exigir `plan.A/B/C` com `ex` array (senão usar o padrão), converter `logs` para objetos, descartar entradas nulas, forçar números em `weights[].kg`, `settings.*` e validar `start` com regex. Em `importGo`, validar antes de substituir `S` e mostrar "Arquivo inválido" (hoje só o parse mostra). Guardar o estado anterior em `forja.v1.prev` e oferecer "Desfazer importação". Zerar `input.value` depois de ler, para poder importar o mesmo arquivo duas vezes.

**C5 — Alto — Ações destrutivas sem rede de segurança.**
- Onde: `app.js`, ações `importGo`, `demoGo`, `wipeGo`; sheets `demo`, `wipe`, `import`.
- A confirmação existe, mas é só um texto ("Exporte um backup antes"). Não há snapshot automático. "Dados de exemplo" substitui os dados reais e grava (`flushSave`) imediatamente. Não existe indicação de "último backup" em lugar nenhum.
- Impacto: um toque duplo no lugar errado destrói tudo. O dado só vive no aparelho (iOS pode limpar o armazenamento de sites não instalados).
- Correção: antes de qualquer uma das três ações, gravar `localStorage['forja.v1.prev'] = JSON.stringify(S)` (uma só geração). Oferecer "Restaurar versão anterior" em Ajustes. Mostrar "Último backup: dd/mm" e, depois de 14 dias sem exportar, uma linha amarela em Ajustes/Hoje. Chamar `navigator.storage.persist()` no `init`. Para exportar no iPhone preferir `navigator.share({files:[File]})` com fallback para o download atual (o `a.download` com blob é pouco confiável no Safari standalone).

**C6 — Alto — XP, nível e sequência são recalculados retroativamente.**
- Onde: `core.js`, `dayBreakdown`, `habitDone`, `workoutFor`, `xpMap`, `totalXP`. XP é derivado do estado atual e nada fica gravado.
- Repro (REPRO, demo de 63 dias): total 40.930 XP. Subir meta de passos para 12.000 e proteína para 170 → 39.430 (−1.500). Trocar a segunda-feira para "descanso" → 38.080. O nível pode cair e sobe de novo ao desfazer. Mudar `settings.start` ou editar exercícios (menos séries) também reescreve dias passados e a sequência.
- Impacto: ao ajustar a meta de água ou proteína (previsto no uso real, dado que a meta é 6 meses), o histórico muda e o usuário perde nível sem entender. O mesmo vale para a sequência. Meta de hábito "feito" no passado vira "não feito".
- Correção, em ordem de custo: (1) mínimo: ao concluir ou fechar o dia, gravar em `log.snap` a meta vigente (`{water, protein, sleep, steps, key, planned}`) e usar o snapshot nos cálculos de dias passados; (2) para dias sem `log.wk`, gravar `wk` do agendamento quando o dia é aberto/editado; (3) avisar na sheet de metas: "Mudanças valem de hoje em diante".

**C7 — Alto — O programa de corrida segue o calendário, não as corridas feitas.**
- Onde: `core.js`, `programWeek`/`runText`/`RUN`. A semana é `floor(diffDays(date, start)/7)+1`.
- Impacto: o usuário não corre há anos. Se ele perde 1–2 semanas (gripe, viagem, chuva), o app já está na semana 3–4 ou em "corrida contínua 30–40 min" sem nunca ter feito esse bloco. Risco de lesão e de abandono. O texto também só distingue terça/quinta pelo dia da semana (`dow === 4`): se a corrida for movida para sábado, mostra o texto de terça.
- Correção: derivar a semana de corrida das corridas concluídas: `runWeek = 1 + floor(corridasConcluidas / 2)`, com opção "repetir esta semana" e "avançar" no cartão. Mostrar "Semana de corrida X • corrida N" em vez de depender de `start`. Quando passar 14 dias sem corrida, voltar uma etapa.

**C8 — Alto — Sem alternativa para corrida + treino no mesmo dia, nem luta extra.**
- Onde: `app.js`, `workoutCard`, ação `setWk`, `habitsCard` (a linha da luta só aparece se `isFightDay`).
- O dia tem um único `wk` (A/B/C/R/descanso). Trocar o treino para registrar uma corrida **substitui** o treino do dia. Terça e quinta já são corrida + luta, mas, em um dia em que a luta é remarcada, não há como registrar luta (a linha só existe quando o dia da semana está marcado). Quem quer fazer corrida e força no mesmo dia também não consegue.
- Impacto: o registro fica incompleto justamente quando o plano sai da rotina. Isso reduz a confiança no app.
- Correção: no cartão de corrida mostrar "Registrar corrida" também em dias de treino (cartão extra), e mostrar a linha "Luta" em qualquer dia com um botão "Adicionar luta" (já existe `fightDone`). Dá para fazer sem mudar o visual dos componentes.

### Médios

**C9 — Médio — Lembretes só funcionam com o app aberto, o que inviabiliza o lembrete das 5h40.**
- Onde: `app.js`, `checkReminders` (~731), `setInterval` 30 s; janela de 45 min; README já admite.
- O app fecha à noite. Um lembrete às 5h40 só dispara se o app for aberto até 6h25, o que não ajuda a levantar da cama. A UI de Ajustes mostra todos os lembretes como "ativos" e passa a ideia de que vão tocar. A nota explicativa existe, mas está no fim do cartão em texto pequeno.
- Correção agora, sem servidor: (1) exportar um arquivo `.ics` com eventos recorrentes (treino 5h40 seg/qua/sex, corrida 5h40 ter/qui, luta 18h45 ter/qui, hábitos 21h) para o calendário nativo, que é o que realmente toca; (2) subir a nota para junto do interruptor principal; (3) mais tarde, Web Push.
- Também: `train` (dias [1,3,5]) e `run` ([2,4]) são fixos e não seguem `settings.schedule`. O texto da luta diz "19h30" fixo, mesmo com o horário do lembrete configurável. Ligar um item individual (`remOn`) com a chave geral desligada não faz nada e não avisa. Lembretes de água e hábitos disparam mesmo quando tudo já está feito ("Meta de água batida. Boa!" às 15h é ruído): pular se concluído.

**C10 — Médio — Datas futuras podem ser editadas pelo calendário mensal.**
- Onde: `app.js`, `monthView` (célula `off` ainda é `<button data-a="pickDay">`), ação `pickDay` sem teste `> today()`.
- Repro (REPRO): Progresso → Mês → "Próximo mês" → tocar no dia 1. A tela abre "Segunda, 1 de fevereiro", o botão "próximo dia" fica desativado e Banho gelado grava em `logs['2027-02-01']`.
- Impacto: XP futuro infla o total e o nível hoje. A sequência não é afetada, mas XP e "média" sim.
- Correção: em `pickDay`, `if (d > today()) return;` e `disabled` + `aria-disabled` nas células `.off`.

**C11 — Médio — Digitar números no formato brasileiro dá valores errados.**
- Onde: `app.js`, `readNum` (`replace(',', '.')` apenas) e o listener `change`.
- Repro (REPRO): em Passos digitar `8.500` grava 8,5 passos; água `2.000` ml grava 2. Os valores aparecem com separador de milhar ("8.000") na tela, então é natural digitar assim.
- Correção: remover pontos quando houver ponto seguido de exatamente 3 dígitos (`/^\d{1,3}(\.\d{3})+(,\d+)?$/`), ou usar `inputmode="numeric"` para passos e ml e aceitar só dígitos. Mostrar ponto decimal como vírgula no campo de peso (o campo vem com `72.3`, o resto do app usa `72,3`).

**C12 — Médio — A projeção de chegada usa uma única pesagem e oscila muito.**
- Onde: `app.js` `viewProgresso` (`cur = curP.kg`), `core.js` `weeksToGoal`/`weightSlope`.
- Repro (node): pesos 72,0 / 71,4 / 70,9 / 71,9 → inclinação −0,08 kg/sem. O resultado "chegada em 87 semanas" vira 68 só porque a última pesagem seria 70,4 em vez de 71,9. Uma pesagem em dia de retenção de líquido muda a previsão em meses.
- Correção: usar o valor da regressão no dia de hoje (ou média móvel de 7 dias) como "peso atual" na projeção, e mostrar também "média 7 dias". Mostrar a pesagem bruta só como leitura secundária. Se faltar dado, "REGISTRE MAIS PESOS" está certo.
- Relacionado (baixo): pesagem com data anterior ao início deixa o gráfico com ponto fora do eixo e "peso atual" errado (REPRO, 90 kg em 2020); meta maior que peso inicial não é tratada.

**C13 — Médio — Cintura e gordura corporal são coletadas mas quase não aparecem.**
- Onde: `app.js`, sheet `weight` (campo "Cintura") e `viewProgresso`.
- A cintura é gravada (`waist`), mas não é exibida nem tem gráfico em lugar nenhum. A altura (`settings.height`) existe no estado e não é usada. Para o objetivo "perder a barriga", a cintura é a métrica mais honesta (o peso sozinho oscila). Gordura aparece só como "15% → X%", sem projeção.
- Correção (cabe no design): na caixa de stats do Progresso, trocar "Gordura (BF)" por duas linhas ou alternar, mostrando "Cintura: X cm (−Y desde o início)". Calcular a primeira cintura como referência.

**C14 — Médio — Acessibilidade de teclado e leitor de tela.**
- Onde: `app.js`, `render()` (recria o DOM a cada toque); `stepper()`; sheets; `popText`; `levelUp`.
- (a) Foco perdido a cada ação: depois de apertar Enter em uma série o foco vai para `BODY` (REPRO). Quem usa teclado ou leitor de tela volta ao topo a cada toque. Correção: guardar `document.activeElement` (`data-a`+`data-id`/`data-i`/`data-k`) antes do `render` e restaurar depois.
- (b) Nenhuma região `aria-live`. "+50 XP", "Arquivo inválido" e o level-up não são anunciados. Correção: um `<div aria-live="polite" class="sr-only">` fixo no `index.html`, preenchido por `popText`.
- (c) `stepper()` cria `<label>` sem `for`; os inputs `sr` e `sl` têm `labels.length = 0` e nenhum `aria-label` (REPRO). Correção: `<label for="id">`.
- (d) A sheet tem `aria-modal="true"`, mas o fundo não fica inerte e o foco não fica preso. Ao fechar o foco vai para `BODY` (REPRO). Correção: `inert` no `#app`/`tabbar` enquanto a sheet está aberta, foco inicial no `.sheet` e devolver o foco ao botão de origem.
- (e) `#mini` tem `aria-hidden` fixo e o modal de nível não fecha com Esc nem prende o foco.
- (f) Não há estilo `:focus-visible` próprio (vale o padrão do navegador, em borda fina sobre fundo bege). Dá para acrescentar `outline: 3px solid var(--ink)` sem mudar o visual para ponteiro.

**C15 — Médio — Contraste insuficiente em textos pequenos.**
- Calculado a partir do CSS: `.hdone.on .x` (amarelo `#f8d96a` sobre teal `#1f7f8e`, 13 px) = 3,37:1. `.set.done .c` (`--gold-t` sobre amarelo, 13 px) = 4,27:1. Dias futuros do calendário (`#a8957f` sobre `#f1e4cf`) = 2,30:1. Barra violeta de sono sobre `#eadfc9` = 3,89:1 (componente gráfico, mínimo 3:1, passa).
- Correção sem mudar a paleta: nos dois primeiros, escurecer `--gold-t` para `#7a4f00` e usar `#fff` no `.x` do botão ativo, ou aumentar o peso/tamanho para 14–15 px. Para os dias futuros, usar `--muted` com `opacity` em vez de uma cor mais clara.

**C16 — Médio — Exclusão de exercício sem confirmação e sem desfazer; reordenar não renumera.**
- Onde: `app.js`, `exDel` e `exMove`.
- `exDel` apaga na hora o exercício e remove ele da lista de Progresso (o histórico fica no log, mas sem ponto de acesso). `exMove` troca posições, mas a coluna "ordem" (`o`: "2A", "2B") continua a original, então a lista fica "1, 3A, 2A".
- Correção: confirmação na própria sheet ("Remover? O histórico fica guardado") e opção "Reordenar" que recalcula `o` quando o usuário não digitou ordem personalizada.

**C17 — Médio — Cache do service worker pode misturar versões e não avisa de atualização.**
- Onde: `sw.js`, estratégia cache-first com atualização em segundo plano; `CACHE = 'forja-v3'` fixo.
- Cada arquivo é revalidado de forma independente. Se `app.js` novo chegar e `core.js` ainda for o velho (conexão interrompida no meio), a próxima abertura pode carregar versões incompatíveis. Também não há aviso "nova versão disponível"; o usuário só vê a mudança na segunda abertura. A lista de precache usa `addAll`: uma falha em qualquer fonte cancela a instalação inteira.
- Correção: versionar o cache a cada deploy (`forja-v4`...) e, na ativação, apagar os antigos (já existe); servir `index.html`, `app.js`, `core.js` e `styles.css` como um conjunto (revalidar todos juntos antes de usar) ou carregar com `?v=`; emitir `postMessage('update')` no `activate` e mostrar uma faixa "Atualizado, toque para recarregar".

### Baixos

**C18 — Baixo — A escala de XP sobe tão rápido que o rank máximo chega no meio do programa.**
- Semana "perfeita" ≈ 6.590 XP (3 treinos de 21 séries + corridas + luta + hábitos + pesagens). O custo de nível é `500 + 100·nível`. Chega-se ao nível 40 ("LENDA") com ~97.500 XP, perto da semana 15 de 26. Séries e hábitos (marcados com um toque) dominam o total, e treino completo vale pouco perto das séries (150 contra ~1.000). A pontuação premia tocar mais do que progredir.
- Sugestão: custo por nível que cresça mais rápido (ex.: `500 + 250·nível`), ou XP extra por "subiu carga/repetição" (o app já sabe quando isso acontece), em vez de mais XP por tap.

**C19 — Baixo — Sequência: pesagem sozinha conta como dia ativo; corrida perdida quebra tudo.**
- `core.js` `streak`: qualquer XP > 0 conta (só pesar = +20 XP = dia ativo, REPRO em node). Uma corrida de terça não feita quebra a sequência inteira, sem "dia de graça". Para quem volta a treinar depois de anos, isso desanima. Sugestão: dia ativo = treino, corrida, luta ou ≥ 3 hábitos; 1 "congelamento" por semana.

**C20 — Baixo — Notificação, textos e detalhes diversos.**
- `app.js` `reminderBody`: "Luta às 19h30" é texto fixo.
- Treino C: `c4`/`c5` etc. têm ids próprios, mas exercícios com o mesmo nome em planos diferentes (panturrilha, barra fixa) têm históricos separados: a sugestão de carga de um não ajuda o outro. Aceitável, mas vale mencionar no Plano.
- `Banho gelado` mostra "Água fria, se..." e "Pese-se em j..." truncados com reticências em 320 px (REPRO, `.hbody .v` tem `nowrap`). Permitir 2 linhas.
- `weightSave` só aceita 20–400 kg e `settings` aceita qualquer `months` (ex.: 4345 semanas no cabeçalho). Adicionar limites razoáveis (`months` 1–24, `wg` < `w0` ou aviso).
- `Importar`: `#imp` não zera o `value`, então escolher o mesmo arquivo de novo não dispara `change`.
- `manifest`: sem `id`, sem `screenshots`/`categories`; sem tela de abertura para iOS. Baixa prioridade.

---

## 3. Pontos de atenção e o que está bem feito (não quebrar)

**Bem feito**
- `core.js` é lógica pura e testável, com 16 testes. Datas locais via `iso()`/`parse()` e `diffDays` com `Math.round` resistem a horário de verão.
- Persistência: `save()` com debounce de 60 ms, `flushSave` em `pagehide`/`visibilitychange`/exportar. Nenhum dado perdido em uso normal (e2e confirma).
- Corrida de números: `runmin`/`runkm` gravam no `change`, que dispara antes do clique no botão; verificado.
- PWA: funciona offline depois da primeira visita (REPRO: `set_offline` + reload carrega sem erro), `skipWaiting`/`claim`, `notificationclick` focando a janela, ícones maskable.
- Dados de exemplo e "Apagar tudo" pedem confirmação. A confirmação de importação avisa que substitui.
- Hábitos com botão individual, desfazer restaura o valor parcial (`hp`). Banho gelado é booleano. Bom.
- Toques ≥ 44 px, `aria-pressed`/`aria-expanded`/`aria-checked` presentes, `lang="pt-BR"`, `prefers-reduced-motion` respeitado. 320×568 sem rolagem horizontal em nenhuma aba (REPRO).
- Desempenho: 800 dias de histórico e 13 exercícios = 8,6 ms por render.
- Segurança de saída: `esc()` aplicado aos textos do usuário (nome do exercício e dica).

**Não quebrar ao corrigir**
- O fluxo de "um toque marca a série" é o ponto forte do app para treinar em 50 min. Manter o toque único ao mudar os alvos (C2).
- Ao corrigir C6 (snapshot), manter `xpMap` determinístico e os testes atuais de `core.test.js`.
- `mini` (barra compacta) e as animações de `commit`: ao restaurar foco (C14) não disparar animações de novo.

---

## 4. Melhorias de produto que servem ao objetivo

### Cabem agora, sem mudar o design
1. **Corrigir a dupla progressão (C2).** É o recurso principal para "voltar à força". Inclui alvo +1 rep, carga de trabalho (máx.) e alinhamento por índice.
2. **Virada de dia (C1) e datas futuras (C10).** São correções pequenas e evitam registros no dia errado.
3. **Rede de segurança de dados (C3, C4, C5)**: cópia da chave corrompida, `forja.v1.prev`, "último backup" em Ajustes, `navigator.storage.persist()`, exportar via Web Share no iPhone.
4. **Semana de corrida por corridas feitas (C7)** e botão para registrar corrida/luta fora do dia previsto (C8). A corrida é o ponto mais frágil para quem está voltando.
5. **Cintura visível no Progresso (C13)** e peso "atual" suavizado na projeção (C12). A barriga se mede melhor pela cintura do que pelo peso diário.
6. **Cronômetro de descanso** na sheet/linha do exercício (2 min nos compostos, 1:30 nos supersets, já escritos nas dicas). Seria só um contador sem som, na linha "Descanse 2 min", dentro dos 50 min do treino.
7. **Arquivo `.ics` com os horários recorrentes** (C9): é o único jeito de ter o despertar das 5h40 sem servidor.
8. **Snapshot de metas por dia (C6)** para o histórico não mudar quando a meta muda.
9. **Acessibilidade (C14, C15):** restaurar foco, `aria-live`, `label for`, `inert` na sheet, contraste dos 13 px.
10. **Proteína/água com os atalhos já usados**: lembrar o último valor digitado como atalho (hoje `+250/+500/+1 L` é fixo). Reduz toques no dia a dia.

### Ideias futuras
- Web Push com servidor pequeno (README já descreve) para lembretes com o app fechado.
- Semana de descarga automática (a cada 4–6 semanas, −10% de carga) e aviso quando uma carga fica 3 treinos sem subir.
- Tela de meta de composição: peso, BF e cintura num só gráfico; projeção por massa gorda/magra (a meta 72→65 kg com 15→8% BF implica ~−5,6 kg de gordura e ~−1,4 kg de massa magra, o que pede atenção à proteína e à progressão de carga).
- Recordes pessoais (PR) por exercício e comparação com a semana anterior no histórico.
- Backup automático opcional na nuvem (arquivo no Drive/iCloud via Web Share) e sincronização entre aparelhos.
- Registro de RPE ou "como foi" no fim do treino, e ajuste de plano quando uma sessão passa de 50 min (o app não mede a duração).
- Contagem automática de passos via Health Connect/HealthKit não existe na web; manter manual, mas permitir importar do Atalhos (iOS).
