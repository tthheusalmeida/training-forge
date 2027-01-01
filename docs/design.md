# Design

O visual foi **aprovado pelo dono**. Não mude paleta, fontes, layout das telas nem o tema sem pedido explícito. Melhorias e correções, sim.

## Tema
Mangá colorido: papel creme, contorno de tinta de 2 px e sombra dura de 3 px, títulos em fonte condensada pesada. Arte original, **sem kanji ou texto em japonês** na interface e sem personagens ou logos de terceiros.

## Tokens (`styles.css` `:root`)
| Token | Valor | Uso |
|---|---|---|
| `--paper` | #f1e4cf | fundo |
| `--card` | #fcf5e8 | cartões |
| `--ink` | #2a1a14 | texto e contornos |
| `--muted` | #6b5546 | texto secundário |
| `--line` | #d4c0a3 | divisórias |
| `--red` / `--red-dark` | #d03a20 / #a82a14 | ação principal, alerta |
| `--yellow` / `--yellow-light` | #f8d96a / #fbe9a6 | cabeçalho global, destaque |
| `--gold` / `--gold-text` | #e0a91f / #7a4f00 | XP; `gold-text` é a versão de texto com contraste |
| `--teal` #1f7f8e, `--green` #3f8f4f, `--violet` #6f5bd0, `--blue` #2f7fa8 | séries de gráficos e estados |

Espaçamento em grade de 4/8 (`--space-1..--space-6`). Toque mínimo de 44 px.

## Tipografia
Fontes locais (woff2): **Anton** (títulos grandes), **Barlow Condensed** (rótulos, botões), **Barlow** (texto). Não carregar fontes de CDN (funciona offline).

## Componentes
`.card`, `.button` (com variações), `.segmented` (controle segmentado), `.chip`, folhas de baixo (`#layer`), barra de abas com **5 itens** (Hoje, Progresso, Plano, Ajustes, Sobre) e o **cabeçalho global `#compact-header`** (amarelo, fixo, 44 px): "NV n", selo de patente, barra de XP, XP atual/necessário, chama da sequência. A 340 px ou menos o número de XP some; a barra e as estrelas nunca. Tocar no cabeçalho abre a aba Sobre.

- **Selo de patente** (`components/rank-badge.js`): ícone original por família (Júnior círculo turquesa, Intermediário escudo violeta, Sênior hexágono vermelho, com o número da classe; Grande Cavaleiro escudo com asas e gema; Rei Mago coroa dourada) e sempre 3 estrelas ao lado (acesa cheia e dourada; apagada um pouco menor e de fundo claro com contorno marrom; em `small` e `medium` o contorno é mais grosso para aparecer). Tamanhos `small`, `medium`, `large`.
- **Folhas**: cabeçalho fixo e opaco com um X de 44 px ("Fechar") e nada tocável ao lado.
- **Sobre**: cartões recolhíveis (`details`), alvo de 44 px.
- **Primeiro uso**: sem cabeçalho nem barra de abas; botões no fluxo da página (o teclado não os cobre).
- **Hoje**: dia passado mostra a faixa "Editando dia anterior"; a linha do XP tem o atalho "Hábitos N/M"; avisos usam `.note-box`.
- **Toque**: quando o desenho é menor que 44 px, só a área clicável é ampliada.

## Animações
Só em navegação e em resposta a ações: entrada de telas (`.is-navigating`), selo ao concluir, flash, barras que crescem a partir do valor anterior (`data-bar-key`), contagem de números (`data-counter`), confete, estrela recém-acesa, chama da sequência, fechamento de folha. **`prefers-reduced-motion` desliga tudo.**

## Acessibilidade
Sheets com `role="dialog"`, `aria-labelledby`, foco preso e fundo `inert`; `#live-region` anuncia resultados; interruptores com `aria-pressed`/`role="switch"`; texto longo quebra (`overflow-wrap:anywhere`, `min-width:0`) sem rolagem horizontal até 320 px; contraste mínimo 4.5:1 para texto; informação nunca só por cor.

## Regras para mudar CSS
Só **adicionar** regras; não reescrever existentes. Nomes de classe por extenso. Para conferir que uma mudança não afetou outras telas, compare capturas com `tests/visual.py` antes e depois; `node tests/css-equivalence.js --allow-additions` confere que as regras antigas continuam iguais.
