# Testes

Casos de teste e comportamento (Dado/Quando/Então) e o que cada um cobre: `docs/casos-de-teste.md`.

## Lógica e travas (Node)
```
npm test              # core.test.js, golden.test.js, naming.test.js, files.test.js
npm run lint
npm run format:check
```
- `core.test.js`: XP, nível, patentes, sequência, progressão, corrida, migração, estado vazio, `.ics`, validação, `history`.
- `golden.test.js`: estado migrado, XP, nível e sequência de dois backups de referência não mudam.
- `naming.test.js`: nenhuma classe, id, `data-*` ou variável CSS abreviada.
- `files.test.js`: `index.html`, `CORE` do `sw.js` e disco listam os mesmos arquivos.

## Ponta a ponta (Python + Playwright + Chrome)
```
pip install -r tests/requirements.txt
bash tests/run-e2e.sh              # todas
bash tests/run-e2e.sh e2e8         # uma
```
`run-e2e.sh` sobe os servidores (`tests/server.py`) nas portas 8126, 8128, 8131, 8135 e 8140 e encerra só os que iniciou. Variáveis: `PYTHON`, `FORJA_CHROME` (caminho do Chrome). Logs em `shots/logs/`.

| Script | Porta | Cobre |
|---|---|---|
| `e2e.py` | 8126 | fluxos principais, persistência, backup (confira o log: não imprime OK/FAIL) |
| `e2e2.py` | 8126 | hábitos, cabeçalho, animações (idem) |
| `e2e3.py` | 8126 | dados ilegíveis, importação, virada de dia |
| `e2e4.py` | 8126 | atividades e hábitos configuráveis |
| `e2e5.py` | 8128 | cache, renomear, 320 px, rótulos |
| `e2e6.py` | 8131 | Progresso |
| `e2e7.py` | 8135 | dados fictícios sem perda, backup, validação, alvos de toque, 320 px, folhas, dia passado |
| `e2e8.py` | 8140 | patentes, Sobre, primeiro uso, estado vazio, apagar/restaurar, duas abas, atualização do service worker e uso sem internet (usa `git` para montar a versão antiga) |
| `e2e9.py` | 8140 | animações e transições, com e sem movimento reduzido: casos M1 a M20 da seção "Animações" de `casos-de-teste.md` (o M14 sobe um servidor próprio) |

Os testes que não são do primeiro uso chamam `skip_onboarding(page)` (`tests/seed.py`). Screenshots vão para `shots/` (ignorado pelo git). `tests/fixtures/v1-backup.json` é um backup do formato antigo.

## Comparação visual e de CSS
`tests/visual.py --app app --out <pasta>` gera capturas e `--compare A B` conta pixels diferentes (para refactors que não devem mudar a tela). `node tests/css-equivalence.js --allow-additions` confere que as regras de CSS anteriores continuam iguais (sem a opção, também acusa regras novas: é o modo de refactor).

## O que rodar e quando
- Mudou `core.js`: `npm test`, `e2e4`, `e2e6`, `e2e8`.
- Mudou tela ou CSS: `bash tests/run-e2e.sh`.
- Mudou dados ou migração: idempotência, XP e sequência idênticos (`npm test`).
- Antes de qualquer entrega: `CACHE` em `sw.js`.
- Nenhum teste deve deixar erro no console.

## Testes no celular (manuais)
- O teclado não esconde "Continuar" no primeiro uso.
- Toque, foco por teclado e animações (as capturas não cobrem).
