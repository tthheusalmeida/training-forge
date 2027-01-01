# Mudanças (revisão C1..C20)

| Achado | Status | O que mudou |
|---|---|---|
| C1 virada de dia | corrigido | app.js `checkDay` (visibilitychange, pageshow, focus, timer 30 s); segue "hoje" só se o usuário estava em hoje; adia se há sheet aberta |
| C2 dupla progressão | corrigido (a,b,c,d) | core.js `exerciseToday`, `sessionsOf` (posição por série), `workLoad`; alvo parte do mínimo e +1 rep/sessão; carga de trabalho = maior; app `load` propaga carga às séries já feitas |
| C3 corrompido | corrigido | app.js `load/write`: cópia em `forja.v1.corrupt`, mensagem própria, não grava por cima sem ação; botão de baixar cópia |
| C4 importação | corrigido | core.js `validate` + `migrate` defensivo; sheet de erro; `#imp` zerado |
| C5 rede de segurança | corrigido | `forja.v1.prev` antes de importar/exemplo/apagar/restaurar, botão Restaurar, "Último backup", `storage.persist()`, download via Blob com revoke atrasado + fallback texto/copiar (Web Share não feito) |
| C6 XP retroativo | corrigido | `log.snap` (hábitos cumpridos, treino completo) para dias passados; `settings.schedHist` para cronograma; migração congela dias antigos |
| C7 corrida | parcial | `runWeek`/`runsBefore`: avança por corridas feitas, limitado pelo calendário. Regra "voltar etapa após 14 dias" não feita |
| C8 corrida+força, luta extra | corrigido | sheet "Trocar treino do dia": botões "Também registrar corrida hoje" / "Registrar luta hoje" (`runOn`/`fightOn`) |
| C10 | corrigido | células futuras `disabled`; `pickDay` ignora futuro |
| C11 | corrigido | `F.parseNum`; campos de peso/decimais exibem vírgula |
| C12 | corrigido | `weightSlope` exige 3 pesagens em 14 dias; projeção usa `weightFit` (tendência). "Peso atual" continua bruto. Pesagem anterior ao início não tratada |
| C13 | corrigido | linha .small "Cintura" sob "Peso atual" |
| C14 | corrigido | foco restaurado após render, `#live` aria-live, `label for` nos steppers, inert + trap de foco + Esc nas sheets e no level-up, `:focus-visible` |
| C15 | corrigido | `--gold-t` #8a5a00→#7a4f00; `.hdone.on .x` branco; dias futuros #76624f (>=4,5:1) |
| C16 | parcial | confirmação ao excluir exercício feita; renumerar ordem ao reordenar não feito |
| C17 | corrigido (estratégia diferente) | sw.js `forja-v4`: precache atômico com versão, cache-first (sem misturar versões), fontes best-effort; app recarrega sozinho quando seguro. Sem faixa de aviso |
| C18 | corrigido | `costOf` = 500 + 150·nível (LENDA ≈136 mil XP); testes e README |
| C9 | parcial | botão ".ics" + linha .small; ICS segue cronograma. Lembretes in-app (train/run/fight) ainda usam dias fixos; "Luta 19h30" e lembretes de água/hábitos já cumpridos corrigidos |
| C19, C20 (resto) | não feito | sequência por dia ativo, truncamento de texto em 320 px, manifest; `months` limitado a 1–24 feito |

Testes: `node tests/core.test.js` (26), `tests/e2e.py`, `e2e2.py`, `e2e3.py` (novos fluxos) passam sem erros de console.
Não feito (fora do pedido): cronômetro de descanso, recordes, sincronização, Web Push.
