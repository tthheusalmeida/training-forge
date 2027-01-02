# Design

O visual foi **aprovado pelo dono**. Não mude paleta, fontes, layout das telas nem o tema sem pedido explícito. Melhorias e correções, sim. O layout compacto e o tema escuro foram pedidos por ele (rodada 5).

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

## Tema claro e escuro
Controle em Ajustes, Aparência: **Sistema** (padrão), **Claro** e **Escuro**. Fica em `localStorage['forja.v1.theme']`, fora dos dados e do backup. `components/theme.js` roda no `<head>`, antes do CSS (sem clarão): grava `data-theme` no `<html>`, ajusta `theme-color` (#f1e4cf claro, #1b1410 escuro) e acompanha o aparelho. O `manifest.webmanifest` não muda.

- O claro mantém as cores aprovadas. No escuro os tokens mudam no fim do `styles.css`: `--paper` #1b1410, `--card` #271d17, `--ink` #f4e7d0, `--muted` #bfa994, `--line` #55443a, `--red` #c8381f, `--red-dark` #ff8a70, `--gold-text` #f2c457, e versões mais claras de `--teal`, `--green`, `--violet`, `--blue`.
- `--shadow` é a sombra dura (tinta no claro, preto no escuro).
- **Superfícies claras no escuro** (cabeçalho, série feita, botão amarelo, faixa de dia anterior, patente atual, fundo dos ícones de hábito) redefinem `--ink`, `--card` e `--muted` localmente, para o texto continuar escuro.
- Cores fixas dos SVG (gráficos, barra de abas) são trocadas por seletor de atributo. Cor nova em SVG ou em JavaScript deve usar variável CSS ou ganhar a sua regra escura.
- A abertura vira "noite na forja", com a mesma animação.

## Mascote
Ferreiro-atleta original, versões homem e mulher (`app/images/mascote-*.webp`, 984×554, cena de forja de fundo inteiro), escolhidas por `settings.gender`. Abre o passo 1; a tela de escolha, a abertura e os ícones usam o logo. `object-fit: cover` alinhado ao topo (a cabeça nunca é cortada), `alt=""`, mesma imagem no claro e no escuro.

## Tipografia
Fontes locais (woff2): **Anton** (títulos grandes), **Barlow Condensed** (rótulos, botões), **Barlow** (texto). Não carregar fontes de CDN (funciona offline).

## Componentes
`.card`, `.button` (com variações), `.segmented` (controle segmentado), `.chip`, folhas de baixo (`#layer`), barra de abas com **5 itens** (Hoje, Progresso, Plano, Ajustes, Sobre) e o **cabeçalho global `#compact-header`** (amarelo, fixo, 44 px): "NV n", selo de patente, barra de XP, XP atual/necessário, chama da sequência. A 340 px ou menos o número de XP some; a barra e as estrelas nunca. Tocar no cabeçalho abre a aba Sobre.

- **Selo de patente** (`components/rank-badge.js`): ícone original por família (Júnior círculo turquesa, Intermediário escudo violeta, Sênior hexágono vermelho, com o número da classe; Grande Cavaleiro escudo com asas e gema; Rei Mago coroa dourada) e sempre 3 estrelas ao lado (acesa cheia e dourada; apagada um pouco menor e de fundo claro com contorno marrom; em `small` e `medium` o contorno é mais grosso para aparecer). Tamanhos `small`, `medium`, `large`.
- **Folhas**: cabeçalho fixo e opaco com um X de 44 px ("Fechar") e nada tocável ao lado.
- **Sobre**: cartões recolhíveis (`details`), alvo de 44 px.
- **Primeiro uso**: sem cabeçalho nem barra de abas; cada passo cabe em 360×640. Cabeçalho único (ícone, título, "1 de 4" e a barra de 4 segmentos: feitos turquesa, atual vermelho), campos em duas colunas, semana com mapa e listas em grade de 2 colunas, uma linha por hábito, e rodapé de uma linha (Voltar, Pular, Continuar) no fluxo da página (o teclado não o cobre).
- **Logo e ícones**: saem de `design/logo-original.png` com `python tools/make-icons.py` (precisa do Pillow). A abertura (`index.html`, `components/splash.js`) usa um redesenho do logo em SVG, para animar explosão, bigorna, martelo, chama e faíscas separadamente. Entra e sai só com movimento (sem transparência): impacto, tremor, carimbo das letras e três faixas diagonais na saída. A chama é a única animação contínua e dura só enquanto a abertura está na tela. A tela de escolha cabe inteira, sem rolagem (ilustrada pelo logo). Trocar o logo exige refazer esse SVG.
- **Hoje**: dia passado mostra a faixa "Editando dia anterior"; controle segmentado **Treino | Hábitos N/M** (não é salvo; marcar algo não troca de seção); avisos usam `.note-box`. No treino só o exercício da vez abre (`Forja.exerciseOfTurn`), em largura total; os outros são botões em grade de 2 colunas; o que foi aberto ou fechado à mão fica assim. "Trocar treino do dia" é o botão de ícone no canto do cartão.
- **Cartões recolhíveis** (`collapsibleCard`, em `components/card.js`): Ajustes (só Aparência começa aberta; os abertos ficam em `context.openSections`), Sobre (só "Sua patente") e "Dica e vídeo".
- **Botões**: 44 px de altura; opção marcada em fundo `--ink` com texto `--card`.
- **Toque**: quando o desenho é menor que 44 px, só a área clicável é ampliada.

## Animações
Três gestos: **carimbo** (confirmar algo), **virar de quadro** (trocar de conteúdo, deslize curto) e **apertar** (o item tocado afunda ou esmaece). Nada flutua ou pulsa em repouso. Altura só anima nos blocos recolhíveis (`components/collapse.js`).

| Gesto | Duração | Onde |
|---|---|---|
| Apertar / soltar | 90 / 150 ms | cabeçalhos de exercício, hábitos, links, `summary`, segmentos, interruptores, opções do primeiro uso |
| Interruptor, segmento, seta do exercício | 280 ms | `.is-turning-on/off`, `.is-chosen`, `.is-turning-open/closed` |
| Folha entra / sai | 280 / 270 ms | o aviso de nível sai em 260 ms |
| Recolhível abre / fecha | 300 ms | exercícios, cartões da Sobre, "Ver números", "Horários" |
| Troca de dia, abas internas | 300 ms | a barra de data fica parada |
| Passo do primeiro uso | 320 ms | os botões ficam parados |
| Troca de aba e chegada em Hoje | 450 ms no total | barras e gráficos terminam em até 800 ms |
| Carimbo / flash | 600 / 900 ms | |
| Patente nova | até 950 ms | "Continuar" tocável desde o início |

Variáveis em `:root`: `--motion-press`, `--motion-quick`, `--motion-base`, `--motion-ceremony`, `--motion-ease-out`, `--motion-ease-in`, `--motion-ease-stamp`.

Como funciona:
- O `innerHTML` recria os elementos, então transição CSS não roda depois do render. A ação preenche `effects` (`{ selector, className }`) e o `@keyframes` da classe parte do estado anterior.
- `navigationKind` (`tab`, `day-back`, `day-forward`, `step-forward`, `step-back`, `choice`, `arrival`) vira a classe de entrada em `#app`.
- Saída: `leaveWithGhost` (`components/motion.js`) deixa uma cópia marcada com `data-ghost`, sem `id` nem `data-action`, que some sozinha; o app redesenha na hora. O fundo da cópia segura o toque por até 180 ms, menos que a saída inteira.
- Não anima: redesenho que a pessoa não pediu (virada de dia, voltar ao app, permissão, recarga), `−`/`+` de carga e desfazer hábito.
- **`prefers-reduced-motion` desliga tudo** (no CSS e no JavaScript, lido na hora); o "+XP" aparece parado.

## Acessibilidade
Sheets com `role="dialog"`, `aria-labelledby`, foco preso e fundo `inert`; `#live-region` anuncia resultados; interruptores com `aria-pressed`/`role="switch"`; texto longo quebra (`overflow-wrap:anywhere`, `min-width:0`) sem rolagem horizontal até 320 px; contraste mínimo 4.5:1 para texto; informação nunca só por cor.

## Regras para mudar CSS
Só **adicionar** regras; não reescrever existentes. Nomes de classe por extenso. Para conferir que uma mudança não afetou outras telas, compare capturas com `tests/visual.py` antes e depois; `node tests/css-equivalence.js --allow-additions` confere que as regras antigas continuam iguais.
