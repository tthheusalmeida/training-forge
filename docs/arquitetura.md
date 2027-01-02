# Arquitetura

Sem build, sem framework, sem dependências de runtime. Tudo é servido como arquivo estático.

## Arquivos (`app/`)
Scripts clássicos, sem módulos: a ordem no `index.html` é a ordem de carga, e o `CORE` do `sw.js` lista os mesmos arquivos (`tests/files.test.js` confere).

| Arquivo | Papel |
|---|---|
| `index.html` | Casca: `#app` (tela), `#compact-header` (cabeçalho global), `#layer` (folhas), `#live-region` (aria-live) |
| `core.js` | **Lógica pura**, sem DOM. `window.Forja` no navegador e `module.exports` no Node |
| `components/theme.js` | `window.ForjaTheme`: tema claro, escuro ou do sistema. Carregado no `<head>`, antes do CSS |
| `context.js` | `window.ForjaContext`: o estado que telas e `app.js` compartilham |
| `storage.js` | `window.ForjaStorage`: chaves e acesso ao `localStorage` |
| `components/` | `window.ForjaComponents`: funções que devolvem HTML (`format`, `splash`, `icon`, `field`, `stepper`, `switch-row`, `segmented-tabs`, `card`, `sheet`, `tab-bar`, `charts`, `rank-badge`) e, em `motion`, o que o JavaScript precisa para animar (`prefersReducedMotion`, `restartAnimation`, `leaveWithGhost`) |
| `images/` | mascotes do primeiro uso (no `CORE` do `sw.js`, como opcionais) |
| `screens/` | `window.ForjaScreens`: `common`, `today`, `progress`, `plan`, `settings`, `sheets`, `about`, `onboarding` |
| `app.js` | Gravação, render, ações, eventos, notificações e início |
| `styles.css` | Tema e componentes |
| `sw.js` | Service worker (cache versionado, `notificationclick`, gancho de `push`) |
| `manifest.webmanifest`, ícones, `fonts/` | PWA e fontes locais |

## Fluxo de render
1. O estado salvo é `context.appState` (veja `dados.md`); o de tela também fica em `context`: `view` (hoje/progresso/plano/ajustes/sobre), `date`, `sheet`, `progressTab`, `progressPeriod`, `bodySeries`, `planTab`, `onboarding` (primeiro uso), `todaySection` (seção de Hoje escolhida à mão, ou `null`), `openOverrides` (exercícios abertos ou fechados à mão) e `openSections` (recolhíveis abertos, marcados com `data-remember`).
2. `render()` monta o HTML por texto (`viewToday`, `viewProgress`, `viewPlan`, `viewSettings`, `viewAbout` + `renderTabBar`, ou `viewOnboarding`) e troca o `innerHTML` de `#app`; depois `afterRender()` anima as barras, aplica os `effects` pedidos pela ação e atualiza o cabeçalho; o foco é restaurado. Antes de trocar o `innerHTML`, a folha que fecha deixa uma cópia que sai animada (veja `design.md`).
3. Eventos: **delegação de clique** em um listener. `data-action="nome"` chama `actions.nome(elemento, evento)`; argumentos vão em `data-*`.
4. Mudanças de dados passam por `commit(change, options)`: guarda o XP, executa, salva (com atraso curto), redesenha, mostra "+XP", confete e subida de nível.
5. Folhas: `context.sheet = {name, ...}`, desenhadas em `#layer` por `sheetHtml()` dentro de `sheetFrame`; prendem o foco e deixam o fundo `inert`.

## Primeiro uso
Só quando `localStorage['forja.v1']` não existe e o armazenamento funciona. Enquanto aberto, nada é gravado (`write`, `checkDay`, `checkReminders` e `tryUpdate` não fazem nada); só "Concluir" grava. `screens/onboarding.js` desenha e monta o estado; `app.js` grava.

## Convenções
- Nomes completos; Prettier; componente só para o que se repete.
- Todo texto do usuário em HTML passa por `escapeHtml()`.
- Números no formato brasileiro via `Forja.parseNumber`; exibição com vírgula.
- Datas são textos `YYYY-MM-DD` locais (`Forja.toIsoDate`, `parseIsoDate`, `addDays`, `differenceInDays`). Nunca `toISOString()` para data local.
- Sem dias futuros editáveis.
- Animações só por classes CSS (`transform`, `opacity` e cor); respeitam `prefers-reduced-motion`. Gravação e render nunca esperam animação.

## Persistência
Chaves de `localStorage`: `forja.v1` (estado, apesar do nome o formato é `v: 2`), `forja.v1.prev` (cópia antes de operações destrutivas), `forja.v1.corrupt` (texto ilegível preservado), `forja.v1.real` (dados de antes dos dados fictícios), mais a data do último backup, a do adiamento do aviso (`forja.v1.bkpSnooze`) e o tema (`forja.v1.theme`, preferência do aparelho: fora dos dados e do backup). Detalhes em `dados.md`.

## Service worker
Precache atômico versionado (`CACHE`), cache-first, recarga automática quando seguro. **Aumente `CACHE` a cada entrega.** Detalhes em `deploy-pwa.md`.

## Onde colocar código novo
- Regra, cálculo, validação, migração: `core.js` + teste em `tests/core.test.js`.
- Tela: `screens/`. Peça repetida: `components/`. Ação de clique: `app.js`. CSS: `styles.css` (acrescentar).
- Arquivo novo: `index.html` e `CORE` do `sw.js`.
- Fluxo de ponta a ponta: `tests/e2eN.py`.
