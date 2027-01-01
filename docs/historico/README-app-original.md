# Forja

App de treino gamificado (PWA). Registra séries, cargas, corridas, atividades (luta, natação, o que você quiser), hábitos e peso; calcula XP, nível, sequência e a projeção para a meta. Os dados ficam só no aparelho (localStorage), com exportação e importação de backup.

## Como colocar no ar (grátis)

Os arquivos desta pasta são estáticos: não há build nem servidor.

**Vercel**: `npx vercel --prod` dentro da pasta, ou arraste a pasta em vercel.com/new.
**Netlify**: arraste a pasta em app.netlify.com/drop.
**GitHub Pages**: suba os arquivos num repositório e ative Pages na branch `main`.

O endereço precisa ser HTTPS para instalar o app, funcionar sem internet e usar notificações.

## Instalar no celular

- **Android (Chrome)**: menu ⋮ → Instalar app (ou o botão "Instalar o app" em Ajustes).
- **iPhone (Safari)**: Compartilhar → Adicionar à Tela de Início. No iPhone as notificações só funcionam depois disso (iOS 16.4 ou mais novo).

## Arquivos

| Arquivo | Função |
|---|---|
| `index.html`, `styles.css`, `app.js` | Interface |
| `core.js` | Regras: XP, nível, sequência, progressão de carga, projeção de peso, `history()` (evolução histórica) |
| `sw.js`, `manifest.webmanifest`, `icon-*.png` | PWA: instalação e uso sem internet |
| `fonts/` | Anton, Barlow e Barlow Condensed (embutidas) |

## Regras do jogo

- Série feita: 50 XP. Treino completo: +150. Corrida: 300. Cada atividade vale o XP que você definir (padrão da Luta: 250). Cada hábito: 30. Todos os hábitos: +100. Pesagem: +20.
- Custo de cada nível: 500 + 150 × nível atual (nível 2 com 650 XP; LENDA, nível 40, com ~136 mil XP, perto do fim dos 6 meses para quem cumpre cerca de 80% da rotina).
- XP já ganho não muda: dias passados guardam um retrato das metas e do cronograma da época. Mudar metas vale de hoje em diante.
- Sequência: conta dias com qualquer atividade. Descanso agendado e o dia de hoje ainda vazio não quebram.
- Dupla progressão: a meta de cada série parte do mínimo e sobe 1 repetição por treino até o máximo; quando todas as séries fecham o máximo, o app sugere subir 2,5 kg sobre a carga de trabalho (a maior usada).
- Corrida: a semana do programa avança a cada 2 corridas concluídas, nunca mais rápido que o calendário.

## Backup e segurança dos dados

- Ajustes → Exportar baixa o backup (com opção de copiar como texto) e registra o "último backup".
- Antes de importar, carregar o exemplo, apagar ou restaurar, o app guarda uma cópia (`forja.v1.prev`); Ajustes → Restaurar versão anterior.
- Dados ilegíveis nunca são sobrescritos sem cópia (`forja.v1.corrupt`, baixável em Ajustes).
- Ao publicar uma atualização, aumente o número de `CACHE` em `sw.js` (hoje `forja-v7`); o app se recarrega sozinho quando é seguro.

## Notificações

Ajustes → "Exportar lembretes (.ics)" gera eventos semanais para o calendário do celular, que avisam com o app fechado.


Hoje são lembretes locais: aparecem quando o app está aberto ou foi aberto há pouco (janela de 45 min após o horário). Para receber com o app fechado é preciso push de servidor (Web Push com chaves VAPID). O `sw.js` já tem o tratador do evento `push`; falta um pequeno servidor que guarde a inscrição e dispare os avisos nos horários.

## Testes

`node tests/core.test.js` roda os testes da lógica; `tests/e2e*.py` (Playwright) cobrem os fluxos.

## Atividades e hábitos configuráveis (modelo v2)
- **Atividades** (Ajustes → Atividades, até 8): nome, ícone, dias, horário de início e fim, aviso (0–180 min), XP (0–1000) e se contam para a sequência. A Luta vem como primeira atividade padrão (terça/quinta, 19:30, aviso 45 min, 250 XP) e pode ser editada, pausada ou removida. Novas atividades nascem sem afetar a sequência.
- **Treinos A/B/C e Corrida** continuam fixos, com horário e aviso editáveis; os dias vêm do Plano. Sem dias de corrida, a aba, o lembrete e o evento .ics da corrida somem.
- **Hábitos** (Ajustes → Hábitos): ligue/desligue os 5 padrões e crie hábitos de sim/não (30 XP, até 12 ligados). O bônus de todos os hábitos exige pelo menos 2 ativos e respeita os hábitos ativos em cada dia (`snap.act`).
- **XP nunca se perde**: o XP e o nome de cada atividade ficam congelados no dia em que foram marcados; editar XP, renomear ou remover só afeta dias futuros.
- **Migração v1 → v2**: automática e idempotente. Antes do primeiro save em v2 o texto original é copiado para `forja.v1.prev` (Ajustes → Restaurar versão anterior). O XP total e a sequência ficam idênticos.
- **.ics**: um evento por lembrete/atividade, `UID` estável (`forja-<id>@forja.local`), `SEQUENCE` crescente para atualizar ao reimportar, alarme `-PT<aviso>M`, fim no dia seguinte quando termina depois da meia-noite.
- Testes novos: `node tests/core.test.js` e `python3 tests/e2e4.py` (24 critérios, servidor em 127.0.0.1:8126).

## Progresso: evolução histórica
A aba Progresso abre em **Resumo** e tem quatro seções internas (mesmo `.seg` do app):
- **Resumo**: uma frase de veredito ("Você está no caminho: peso −1,1 kg em 4 semanas, 10 de 11 treinos"), no máximo 3 destaques (▲/▼ em texto) e "Antes × agora" (peso, gordura, cintura, 3 maiores cargas, maior corrida, melhor ritmo; sem medição usa o valor das Metas e avisa). Só há destaque com 2 medições separadas por pelo menos 7 dias.
- **Corpo**: peso, gordura ou cintura em largura total, com datas (d/m), meta, projeção e trechos sem medição há mais de 14 dias tracejados. Cada série tem um marcador diferente (círculo, quadrado, triângulo).
- **Força**: todos os exercícios já treinados, com sparkline, melhor marca, Δ do período e "PR". Toque para ver o gráfico e a tabela de sessões. Métrica: *carga de trabalho* (kg = maior carga com pelo menos o mínimo de repetições; peso do corpo = mais repetições, com "+X kg" de lastro; tempo = maior duração).
- **Rotina**: treinos completos por semana (o parcial aparece ao lado: "3 de 4 completos (+1 parcial)"), mapa de dias (até 26 semanas; cor = XP do dia, ponto = treino/corrida/atividade concluídos), corrida por semana (minutos, maior corrida, melhor ritmo), XP por semana, XP por dia (semana/mês), banhos gelados e "Ver histórico completo".
Corpo, Força e Rotina têm o período **4 sem • 3 meses • Tudo** (padrão: Tudo com até 90 dias de dados). Aba e período ficam só na memória; nada novo no `localStorage`.
- **Gráficos**: SVG puro, cada um com `role="img"`, `<title>`, `<desc>`, resumo em texto e tabela em "Ver números".
- `F.history(state, {today, per})` é pura (`core.js`). Exercícios removidos pelo app ficam em `settings.exArchive` (até 200, nome até 60; campo aditivo, sem mudar `v`); sem arquivo o nome é "Exercício removido". Renomear vale em todo o histórico.
- Testes: `node tests/core.test.js` (`history`, `periodRange`, `exArchive`) e `python3 tests/e2e6.py` (27 critérios; servidor em 127.0.0.1:8131).
