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
| `--red` / `--red-d` | #d03a20 / #a82a14 | ação principal, alerta |
| `--yellow` / `--yellow-l` | #f8d96a / #fbe9a6 | cabeçalho global, destaque |
| `--gold` / `--gold-t` | #e0a91f / #7a4f00 | XP; `gold-t` é a versão de texto com contraste |
| `--teal` #1f7f8e, `--green` #3f8f4f, `--violet` #6f5bd0, `--blue` #2f7fa8 | séries de gráficos e estados |

Espaçamento em grade de 4/8 (`--sp1..--sp6`). Toque mínimo de 44 px.

## Tipografia
Fontes locais (woff2): **Anton** (títulos grandes), **Barlow Condensed** (rótulos, botões), **Barlow** (texto). Não carregar fontes de CDN (funciona offline).

## Componentes
`.card`, `.btn` (com variações), `.seg` (controle segmentado), `.chip`, bottom sheets (`#layer`), barra de abas inferior, **cabeçalho global `#mini`** (amarelo, fixo: "NV n • PATENTE", barra de XP, XP atual/necessário, chama da sequência). O cabeçalho global aparece em todas as telas; **não existe mais o herói grande "FORJA / NÍVEL"**. O texto da meta fica no subtítulo de Progresso. O cabeçalho é um botão que abre o sheet "Como funciona" (tabela de XP, sequência, patente), também disponível em Ajustes.

- **Sheets**: todo sheet tem um cabeçalho fixo e opaco (`.sheethead`) com um X de 44 px (`.sheetx`, "Fechar") à direita e nada tocável ao lado; os botões de cancelar/fechar existentes continuam.
- **Hoje**: dia passado mostra a faixa amarela "Editando dia anterior" com "Voltar para hoje"; a linha do XP tem o atalho "Hábitos N/M"; avisos de exemplo e de backup usam `.notebox`.
- **Toque**: quando o desenho é menor que 44 px (`.switch`, "Ver vídeo", "Hábitos N/M"), só a área clicável é ampliada.

## Animações
Só em navegação e em resposta a ações: entrada de telas (`.nav`), selo ao concluir, flash/pulso, barras que crescem a partir do valor anterior (`data-bk`), contagem de números (`data-cnt`), confete (subida de nível, todos os hábitos, treino completo), chama da sequência, fechamento animado de sheet. **`prefers-reduced-motion` desliga tudo.**

## Acessibilidade
Sheets com `role="dialog"`, `aria-labelledby`, foco preso e fundo `inert`; `#live` anuncia resultados; interruptores com `aria-pressed`/`role="switch"`; texto longo quebra (`overflow-wrap:anywhere`, `min-width:0`) sem rolagem horizontal até 320 px; contraste mínimo 4.5:1 para texto; informação nunca só por cor.

## Regras para mudar CSS
Só **adicionar** regras; não reescrever existentes. Confira Hoje, Plano e Ajustes contra `tests/fixtures/ref-*.png` (devem ficar com 0 px de diferença quando a mudança não é sobre elas).
