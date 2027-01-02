# Casos de teste e comportamento

Cada caso diz o comportamento esperado (Dado/Quando/Então) e o que o teste **de fato** confere. Como rodar: `docs/testes.md`.

Onde está: **N** = `tests/core.test.js` (Node), **G** = `tests/golden.test.js`, **F** = `tests/files.test.js`, **E** = `tests/e2e8.py` (navegador), **M** = manual.

## Patentes

| Caso | Comportamento | Onde | O que o teste cobre |
|---|---|---|---|
| P1 | Dado os níveis 1, 2, 4 e 5, quando a patente é calculada, então Júnior 5ª classe com 0, 1 e 3 estrelas e Júnior 4ª com 0. | N | Exatamente isso. |
| P2 | Dado os níveis 20/21, 40/41, 60/61 e 64/65, então a família muda em 21, 41, 61 e 65. | N | Nomes das patentes nos oito níveis. |
| P3 | Dado os níveis 68, 69 e 200, então Rei Mago, 3 estrelas e nenhuma próxima patente. | N | Também cobre o nível 65 e os 17 nomes únicos. |
| P4 | Dado o mesmo estado salvo, quando comparado com a versão anterior às patentes, então XP e nível são iguais. | G | Dois backups de referência: estado migrado, XP, nível e sequência. |
| P5 | Dado qualquer nível, então 3 estrelas, N acesas, ao lado do ícone, e rótulo acessível correto. | E | Níveis 1, 2, 23, 44, 61 e 69, no cabeçalho; largura das estrelas fixa. |
| P6 | Dado uma tela estreita, nível 68 e XP alto, então o cabeçalho tem 44 px, sem corte nem rolagem lateral, e a barra aparece. | E | Larguras 320, 340 e 390 px. |
| P7 | Dado XP perto da próxima patente, quando uma série é marcada, então o aviso de nível mostra a nova patente. | E | Também: subir de nível sem mudar de patente não diz "Nova patente" e só a estrela nova anima. A animação em si não é verificada. |

## Aba Sobre

| Caso | Comportamento | Onde | O que o teste cobre |
|---|---|---|---|
| S1 | Quando o cabeçalho é tocado, então a aba Sobre abre. | E | 390 e 320 px. |
| S2 | Dado a aba Sobre, então 17 patentes, explicação do foguinho e XP igual às constantes. | E | Nomes, presença da palavra "foguinho" e cada valor de XP no texto da tabela (não confere valor por linha). |
| S3 | Quando se navega pelas abas, então nada salvo muda. | E | Texto gravado idêntico. |
| S4 | Dado 320 px, então 5 abas sem rolagem e alvos de 44 px. | E | Abas e títulos dos cartões da Sobre, em 390 e 320 px. |

## Primeiro uso e proteção dos dados

| Caso | Comportamento | Onde | O que o teste cobre |
|---|---|---|---|
| W1 | Dado nada salvo, então aparece a escolha entre exemplo e do zero. | E | Também: sem abas e sem "Restaurar" quando não há cópia. |
| W2 | Dado o passo 3, quando o app é fechado e reaberto, então o primeiro uso volta e nada foi gravado. | E | Evento `pagehide` disparado pelo teste e recarga. |
| W3 | Dado algo salvo (com registros ou só o padrão), então não há primeiro uso. | E | Só o estado padrão, e só a ausência do primeiro uso. |
| W4 | Dado dados ilegíveis, então sem primeiro uso, com aviso e texto preservado. | E | Exatamente isso. |
| W5 | Dado os dados fictícios abertos, quando recarrega, então sem primeiro uso e os dados reais voltam. | E | Junto com E8. |
| W6 | Dado um backup antigo salvo, então sem primeiro uso e cópia com o texto original. | E, G | XP e sequência do mesmo arquivo são conferidos no G, não no navegador. |
| W7 | Quando um backup válido é importado no primeiro uso, o app abre com ele; inválido mostra erro e continua no primeiro uso. | E | Exatamente isso. |
| W8 | Quando volta um passo, os valores digitados continuam. | E | Só o campo de peso. |
| W9 | Quando o peso é "abc" ou 5, há erro e não avança; "72,5" é aceito. | E | O valor gravado 72.5 é conferido em W10. |
| W10 | Quando conclui informando o peso, então nenhuma pesagem é criada e o XP é 0. | E | Exatamente isso. |
| W11 | Dado um nome com marcação HTML, então aparece como texto. | E | Nome `<b>Ana</b>` em Ajustes, Sobre e aviso de nível. |
| W12 | Quando conclui e recarrega, então não há primeiro uso. | E | Exatamente isso. |
| W13 | Quando pula tudo, o app abre sem erro. | E | Exatamente isso. |
| W14 | No celular, o teclado não esconde "Continuar". | M | Não automatizado. |

## Duas abas abertas

Uma aba que ficou para trás nunca grava por cima: ela recarrega e mostra o que a outra deixou. Cada caso roda duas vezes: com o aviso do navegador (evento `storage`) e sem ele, para provar a conferência feita antes de cada ação e de cada gravação.

| Caso | Comportamento | Onde | O que o teste cobre |
|---|---|---|---|
| D1a | Dado duas abas no primeiro uso, quando uma conclui e registra treino, então concluir na outra não grava. | E | Texto gravado idêntico e a aba antiga abre o app. |
| D1b | Idem para importar um backup pela aba antiga. | E | Confirmação de importação já aberta antes. |
| D1c | Idem para restaurar a cópia anterior pela aba antiga. | E | Também confere que a cópia não mudou. |
| D1d | Dado o app aberto em duas abas, quando uma usa "Apagar tudo", então a outra não traz os dados de volta. | E | Sem o evento, a aba antiga é recarregada (grava ao sair, se pudesse). |
| D1e | Dado o app aberto em duas abas, quando uma importa um backup, então a outra não o desfaz. | E | Sem o evento, a aba antiga tenta marcar uma série. |

## Exemplo e do zero

| Caso | Comportamento | Onde | O que o teste cobre |
|---|---|---|---|
| E1 | Quando escolhe o exemplo, então vêm os planos, a semana e a Luta, sem registros, pesagens ou dados fictícios; marcações persistem. | E | Exatamente isso. |
| E2 | Quando escolhe o exemplo e desliga a Luta, então não há atividades. | E | Exatamente isso. |
| E3 | Quando escolhe do zero e pula tudo, então tudo fica vazio e o XP é 0. | E | Planos, semana, atividades, hábitos, metas e registros. |
| E4 | Dado o estado vazio, quando abre telas e folhas, então sem erro no console e sem "null", "NaN", "undefined" ou "0 de 0". | E | As cinco abas, as áreas do Progresso e as folhas que têm botão visível no estado vazio. |
| E5 | Dado o estado vazio, quando migra duas vezes, então fica idêntico. | N | Exatamente isso. |
| E6 | Dado sem peso inicial e com 3 pesagens, então a tendência usa só as pesagens; sem meta, não há semanas. | N | Exatamente isso. |
| E7 | Dado treino sem exercícios no dia, então há atalho para adicionar e nenhum XP; depois de adicionar e marcar tudo, XP das séries e bônus. | E | Exatamente isso. |
| E8 | Dado dados reais, quando vê o app cheio e volta, então os dados são idênticos. | E | Registros, pesos, planos e ajustes. |

## Sequência

| Caso | Comportamento | Onde | O que o teste cobre |
|---|---|---|---|
| Q1 | Dado nenhum compromisso, XP anteontem, ontem vazio e XP hoje, então sequência 1. | N | Exatamente isso. |
| Q2 | Dado treinos na semana e ontem de descanso, então não quebra. | N | Exatamente isso. |
| Q3 | Dado só uma atividade que conta às terças, então outro dia vazio não quebra. | N | Exatamente isso. |
| Q3b | Dado um dia marcado como Descanso sem agenda, então não quebra. | N | Exatamente isso. |
| Q4 | Dado hoje vazio, então não quebra. | N | Exatamente isso. |
| Q5 | Dado a semana esvaziada hoje, então os dias anteriores usam a agenda antiga. | N | Exatamente isso. |

## Perfil, apagar, migração e versão nova

| Caso | Comportamento | Onde | O que o teste cobre |
|---|---|---|---|
| A1 | Quando edita o nome, só o nome muda. | E | Também: apagar o nome remove o campo. |
| A2 | Quando apaga a meta de peso, ela continua vazia após recarregar. | E | Exatamente isso. |
| A3 | Quando usa "Apagar tudo", volta ao primeiro uso com cópia guardada; "Restaurar" traz de volta. | E | Exatamente isso. |
| A4 | Quando recarrega no meio do primeiro uso, continua nele. | E | Em aba limpa. Não refaz "Apagar tudo" antes da recarga. |
| M1 | Dado dados sem nome e sem metas vazias, a migração não muda nada. | N, G | Exatamente isso. |
| M2 | Dado nome com 100 caracteres ou numérico, corta em 24 ou descarta. | N | Também: metas inválidas voltam ao padrão. |
| M3 | Exportar e importar preserva o nome e as metas vazias. | N | Validação e migração do texto exportado. |
| C1 | Todo script e CSS da página existe e está na lista do cache. | F | Exatamente isso. |
| C2 | Quando fica sem internet e recarrega, o app abre completo. | E | Depois da atualização do C3. |
| C3 | Dado a versão 10 instalada com dados, quando a versão nova é publicada, atualiza e mantém os dados. | E | Versão antiga montada com `git` a partir do commit base. |

## Animações

Os identificadores desta seção são os de `tests/e2e9.py` (**E** aqui é essa suíte). A fluidez, o `:active` no iPhone e o toque acidental no "Continuar" só se conferem no celular.

| Caso | Comportamento | Onde |
|---|---|---|
| M1 | Dado Hoje sem séries, quando marco as séries de um exercício seguidas, então todas ficam gravadas, há no máximo um "+XP" e a tela não reentra. | E |
| M2 | Dado um ganho de XP, quando recarrego 100 ms depois do toque, então o registro está lá. | E |
| M3 | Dado o XP a uma série do próximo nível, quando marco, então o aviso aparece, "Continuar" tem foco e responde, e o nível é anunciado. | E |
| M4 | Dado patente nova, então ícone e "Nova patente" animam em até 900 ms; subindo só estrela, só ela anima. | E |
| M5 | Dado a folha de peso, quando salvo, então o dado é gravado na hora, a folha sai em 170 ms, o foco volta à origem e em 500 ms não há cópia. | E |
| M6 | Dado a folha saindo, quando toco onde estava "Salvar", então a ação ocorre uma vez. | E |
| M7 | Dado a folha saindo, quando aperto Esc ou toco no fundo, então nada quebra e o app volta a responder. | E |
| M8 | Dado o primeiro uso, quando avanço e volto, então a direção acompanha, o título recebe foco e o digitado permanece; com erro, o passo não reanima. | E |
| M9 | Dado um interruptor, quando mudo, então o pino desliza uma vez; outro redesenho não o move. | E |
| M10 | Dado movimento reduzido, quando percorro aba, dia, folha, primeiro uso e nível, então não há animação nem atraso e o "+XP" aparece parado. | E |
| M11 | Dado o app aberto, quando ligo movimento reduzido sem recarregar, então JavaScript e CSS deixam de animar. | E |
| M12 | Dado uma tela já desenhada, quando minimizo e volto, então nada se repete. | E (eventos disparados pelo teste) |
| M13 | Dado duas abas, quando a desatualizada recarrega, então não há chegada, confete nem "+XP" e os dados da outra ficam. | E |
| M14 | Dado atualização pendente, então com folha aberta espera; sem folha nem toque há 5 s, recarrega sem animar. | E |
| M15 | Dado uma aba recém-aberta, quando toco num botão aos 100 ms, então a ação certa executa. | E |
| M16 | Dado 320 px, quando dia, primeiro uso e folhas animam, então não há rolagem lateral. | E |
| M17 | Dado dados ricos, quando importo, restauro ou saio do exemplo, então a tela entra uma vez e o XP confere. | E (a sequência não é conferida) |
| M18 | Dado a Sobre com um cartão que abri, quando toco no cabeçalho, então ele continua aberto. | E |
| M19 | Dado um hábito concluído, quando desfaço, então não há carimbo nem flash. | E |
| M20 | Dado uma meta válida, quando salvo, então o campo pisca, anuncia "Salvo" e persiste; inválida, mantém a anterior e não pisca. | E |
| M21 | Dado uma lista de escolha alterada numa folha, quando a folha sai, então a cópia mostra a opção escolhida. | E |
| M22 | Dado a tela de escolha a 320 ou 390 px, quando o título é carimbado, então o texto não é cortado nem cria rolagem lateral. | E |
| M23 | Dado o próximo exercício em superset, quando concluo o anterior, então o 2A entra animado; depois de uma série dele, o 2B entra no lugar. | E |
| M24 | Dado um cartão da Sobre, quando o toco, então a altura anima abrindo e fechando; toques rápidos terminam no último. | E |
| M25 | Dado um exercício, quando abro ou fecho, então a altura anima e a cópia que sai não tem ações. | E |
| M26 | Dada a lista de patentes, então as passadas têm 3 estrelas, a atual fica destacada e as próximas apagadas. | E |
| M27 | Dada qualquer semana, então ela vai de domingo a sábado, nas listas de dias e nos totais semanais; XP, nível e sequência não mudam. | U |
