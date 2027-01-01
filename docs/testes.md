# Testes

## Lógica (Node, sem dependências)
```
node tests/core.test.js        # 52 testes: XP, nível, sequência, progressão, corrida, migração v1→v2, .ics, validação, history
```

## Ponta a ponta (Python + Playwright + Chrome)
Requer `pip install playwright` e Chrome em `/usr/bin/google-chrome` (ajuste `executable_path` nos scripts se for outro). Cada script sobe/espera um servidor estático na sua porta; suba assim antes:
```
python3 -m http.server 8126 --directory app &     # e2e, e2e2, e2e3, e2e4
python3 -m http.server 8128 --directory app &     # e2e5
python3 -m http.server 8131 --directory app &     # e2e6
python3 -m http.server 8135 --directory app &     # e2e7
python3 tests/e2e4.py
```
| Script | Porta | Cobre |
|---|---|---|
| `e2e.py` | 8126 | fluxos principais do app, telas, persistência, backup/restauro |
| `e2e2.py` | 8126 | hábitos individuais, cabeçalho global, animações |
| `e2e3.py` | 8126 | virada de dia, foco, histórico completo |
| `e2e4.py` | 8126 | atividades e hábitos configuráveis (24 critérios, 94 checagens) |
| `e2e5.py` | 8128 | correções da rodada 6 (cache, renomear, 320 px, rótulos) |
| `e2e6.py` | 8131 | Progresso: evolução histórica (27 critérios, 115 checagens) |
| `e2e7.py` | 8135 | melhorias da rodada 1: exemplo sem perda de dados, aviso de backup, validação, importação, hábitos, superset, alvos de toque, 320 px, sheets, dia passado, "Como funciona" (demora alguns minutos) |

Os scripts antigos fixam o relógio em 2026-12-31 quando dependem da data. Screenshots vão para `shots/` (ignorado pelo git). Referências visuais em `tests/fixtures/ref-*.png`; `tests/fixtures/v1-backup.json` é um backup do formato antigo usado na migração.

## O que rodar e quando
- Mudou `core.js`: `node tests/core.test.js` e `e2e4.py`, `e2e6.py`.
- Mudou tela/CSS: todos os `e2e*.py` + comparação com `ref-*.png`.
- Mudou dados/migração: `core.test.js` (idempotência, XP e sequência idênticos) e importar `v1-backup.json`.
- Antes de qualquer entrega: confira `CACHE` em `sw.js`.
- Nenhum teste deve deixar erro no console.

## Escrevendo testes novos
Lógica pura → `tests/core.test.js` (`assert`). Fluxo de tela → novo `tests/e2eN.py` em porta própria, relógio fixo, esperar `.screen`, 390×844 e também 320 px.
