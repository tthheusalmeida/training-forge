# Arquitetura

Sem build, sem framework, sem dependências de runtime. Tudo é servido como arquivo estático.

## Arquivos (`app/`)
| Arquivo | Papel |
|---|---|
| `index.html` | Casca: `#app` (tela), `#mini` (cabeçalho compacto global), `#layer` (sheets/overlays), `#live` (aria-live) |
| `core.js` | **Lógica pura**, sem DOM. Exposta como `window.Forja` no navegador e `module.exports` no Node |
| `app.js` | UI: estado `S`, render por string, ações, sheets, notificações, persistência |
| `styles.css` | Tema e componentes |
| `sw.js` | Service worker (cache versionado, `notificationclick`, gancho de `push`) |
| `manifest.webmanifest`, `icon-*.png`, `apple-touch-icon.png` | PWA |
| `fonts/` | Anton, Barlow, Barlow Condensed (woff2 locais) |

## Fluxo de render (`app.js`)
1. Estado global `S` (veja `dados.md`) e variáveis de UI em memória: `view` (hoje/progresso/plano/ajustes), `date` (dia visto), `sheet` (modal aberto), `progTab`, `progPer`, `bodySer`, `planTab`.
2. `render()` monta o HTML da tela por template string (`viewHoje`, `viewProgresso`, `viewPlano`, `viewAjustes` + `tabbar`) e substitui `innerHTML` de `#app`; depois `afterRender()` anima barras e contadores, aplica efeitos pendentes (`fx`), atualiza o `#mini` e restaura o foco.
3. Eventos: **delegação de clique** em um único listener. Elementos com `data-a="nome"` chamam `A.nome(el, ev)`; argumentos vão em `data-*`.
4. Mudanças de dados passam por `commit(fn, opts)`: guarda XP antes, executa `fn`, salva (debounce), renderiza, mostra "+XP", confete e subida de nível.
5. Sheets (modais de baixo) são renderizadas em `#layer` por `sheetHTML()`: `sheet = {t: 'tipo', ...}`. Fecham com animação (`closeSheet`), prendem o foco e marcam o fundo como `inert`.

## Convenções
- Todo texto do usuário em HTML passa por `esc()`.
- Números no formato brasileiro via `F.parseNum`; exibição com vírgula.
- Datas são strings `YYYY-MM-DD` locais (`F.iso`, `F.parse`, `F.addDays`, `F.diffDays`). Nunca `toISOString()` para data local.
- Sem dias futuros editáveis.
- Animações só via classes CSS + `fx`; respeitam `prefers-reduced-motion` (`RM`).

## Persistência
Chaves de `localStorage`: `forja.v1` (estado, apesar do nome o formato é `v: 2`), `forja.v1.prev` (cópia antes de operações destrutivas), `forja.v1.corrupt` (texto ilegível preservado), `forja.v1.real` (dados de antes do exemplo), mais a data do último backup e a do adiamento do aviso (`forja.v1.bkpSnooze`). Detalhes em `dados.md`.

## Service worker
Precache atômico versionado (`CACHE`), cache-first, recarga automática quando seguro. **Aumente `CACHE` a cada entrega.** Detalhes em `deploy-pwa.md`.

## Onde colocar código novo
- Regra, cálculo, validação, migração: `core.js` + teste em `tests/core.test.js`.
- Tela, sheet, ação de clique: `app.js` (+ CSS em `styles.css`, só adições).
- Fluxo de ponta a ponta: novo `tests/e2eN.py`.
