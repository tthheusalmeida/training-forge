# Dados

Estado único (`context.appState`) salvo como JSON em `localStorage['forja.v1']`. `v` no JSON é **2**. Criação e normalização em `core.js`: `defaultState` (preenchimento padrão e "treino de exemplo"), `createEmptyState` (começar do zero), `validate`, `migrate`.

## Forma do estado
```
{ v: 2,
  settings: { name?, start, months, w0, wg, bf0, bfg, height, gender,
              habits: {water, protein, sleep, steps},     // metas diárias (água em litros)
              schedule: {0..6: 'A'|'B'|'C'|'R'|null},     // dia da semana -> treino (0 = domingo)
              activities: [ {id, name, icon, days[], time, end, remind:{on, lead}, xp, streak, on} ],  // até 8
              habitDefs:  [ {id, name, type:'builtin'|'yn', on} ],                                    // até 12 ligados
              exArchive: { [exId]: {n, kind, ...} },       // exercícios removidos (até 200)
              schedHist, icsSeq, icsAt,
              notif: { on, items: [ {id, label, time, lead, days[], on} ] } },
  plan:    { A|B|C: { name, sub, ex: [ {id, o, n, sets, min, max, kind:'kg'|'corpo'|'tempo', load, step, g, tip, q} ] } },
  logs:    { 'YYYY-MM-DD': Log },
  weights: [ {d, kg, bf?, waist?} ],
  fired:   { ... } }                                       // lembretes já disparados
```

`name` é opcional (sem espaços nas pontas, até 24 caracteres). `w0`, `wg`, `bf0` e `bfg` podem ser `null` (meta em branco): `migrate` preserva o `null` escolhido; campo ausente ou inválido vira o padrão. Nada disso subiu o `v`.

`gender` é `'male'` (padrão) ou `'female'` e só escolhe o mascote. `migrate` transforma dado antigo (sem o campo) ou valor inválido em `'male'`. É um campo a mais, sem mudar nenhum outro: por isso não pede cópia `forja.v1.prev` própria.

## Log do dia
`sets{exId:[{r,l}|null]}` séries por posição; `h{water,protein,sleep,steps,ice,h_<id>}` hábitos; `hp` valor parcial antes de "concluir" (para desfazer); `loads{exId}` carga escolhida; `run{min,km,done}`; `acts{id:{done,xp,n}}` atividades feitas com **XP e nome congelados**; `actOn[]` atividades extras do dia; `runOn`; `wk` treino trocado no dia; `snap{hd,v,k,act}` retrato das metas/cronograma da época (para XP não mudar retroativamente).

## Migração v1 → v2
Em `migrate` (idempotente). Campos antigos `fightDone`, `fightOn`, `settings.fight` viram a atividade `fight` e entradas em `acts`. O XP total e a sequência devem ficar **idênticos** (teste central em `tests/core.test.js`, fixture `tests/fixtures/v1-backup.json`). Antes do primeiro save em v2, o texto original vai para `forja.v1.prev`.

## Regras de integridade
- `validate(json)` recusa arquivo inválido com mensagem; `migrate` normaliza (planos ausentes, logs nulos, tipos, limites). Nunca confiar em JSON importado.
- Antes de importar, carregar exemplo, apagar ou restaurar: copia para `forja.v1.prev` (Ajustes → Restaurar versão anterior).
- Dados fictícios ("Ver o app cheio"): `confirmDemo` guarda o estado atual (mesmo sem registros) em `forja.v1.real` e marca `settings.demo = true` (preservado por `migrate`). Se não conseguir guardar, não carrega o exemplo. Enquanto o exemplo está aberto, `forja.v1.prev` nunca recebe o exemplo (recebe `.real`, se tiver registros), exportar não atualiza o "Último backup" e nada do que for marcado sobrevive à saída. "Voltar aos meus dados" usa `.real` (sem ele, estado padrão) e não toca em `prev`; apagar, importar e restaurar removem `.real` depois de concluídos.
- "Apagar tudo" grava `prev` (se houver registros), remove `forja.v1` e `.real` e volta ao primeiro uso, que não grava nada até "Concluir".
- **Duas abas:** uma aba desatualizada nunca grava. `app.js` guarda o texto que leu ou gravou por último e, se o de `forja.v1` mudou, recarrega sem gravar (`reloadIfChangedElsewhere`), antes de cada ação e de cada gravação e ao receber o evento `storage`. O que estava sendo digitado na aba antiga se perde.
- Quem **já estava no exemplo** ao receber essa versão não tem `settings.demo` (não há heurística de detecção, para nunca tratar dados reais como exemplo). Os dados reais podem ser recuperados em Ajustes → Restaurar versão anterior, se a cópia ainda não foi sobrescrita.
- Fora do estado, em chaves próprias: `forja.v1.lastBackup` (data do último arquivo exportado) e `forja.v1.bkpSnooze` (data do "Lembrar em 7 dias"). O aviso de backup em Hoje segue `Forja.backupDue`. Antes de importar, o app mostra o resumo do arquivo e do aparelho (`Forja.backupSummary`). Os limites de números aceitos estão em `Forja.RANGE`, usados por `migrate` e pela interface.
- Se o JSON salvo estiver ilegível: copiado para `forja.v1.corrupt`, aviso próprio, e nada é sobrescrito sem ação do usuário.
- Mudar campo/forma de dado: novo código em `migrate`, teste de idempotência, e manter leitura do formato anterior.
- Backup: Ajustes → Exportar (arquivo), Copiar como texto, e "Último backup" visível. `navigator.storage.persist()` é pedido na abertura.

## Treino avulso e retratos

- `logs[data].wk = 'X'`: o dia usa o treino avulso guardado em `logs[data].custom` (`name`, `ex`, `replaces`, `savedId`). A semana nunca recebe `X`.
- `settings.savedWorkouts` (`id`, `name`, `ex`, até 20): "Meus treinos". Os dias têm cópia própria, então remover um salvo não muda o passado.
- `logs[data].done` (`k`, `name`, `sub`, `ex`): retrato do A, B ou C de um dia passado, gravado **antes** de o treino ser alterado (`freezeWorkouts`). Dias anteriores a esta versão só passam a ter retrato na primeira alteração.
