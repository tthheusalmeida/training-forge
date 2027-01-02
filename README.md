# Forja

App de treino gamificado (PWA) para acompanhar séries, cargas, corridas, atividades (luta, natação, o que você fizer), hábitos e peso, com XP, nível, patente, sequência, projeção para a meta e evolução histórica. Tema mangá colorido, claro ou escuro. Dados só no aparelho.

## O que o app faz
- **Abertura:** ao abrir o app, uma cena de forja (a bigorna cai, o martelo bate, a chama acende) termina com faixas diagonais que abrem o app; um toque pula. Não repete nas recargas automáticas e respeita **reduzir movimento**.
- **Primeiro uso:** você escolhe **começar com o treino de exemplo** (treinos A/B/C, corrida e luta, sem histórico) ou **começar do zero** (tudo em branco). Um passo a passo de 4 telas (você, meta, semana, hábitos) preenche Homem ou Mulher (Homem vem marcado), nome, peso, metas e agenda; um mascote ferreiro-atleta, conforme a opção, ilustra o passo 1 (dá para trocar em Ajustes > Perfil); tudo é opcional. Cada passo tem barra de progresso e quadro próprio, a meta mostra um resumo ao vivo, a semana tem um mapa dos 7 dias e cada hábito é uma linha com ícone, meta e interruptor. Cada passo cabe em uma tela. Também dá para importar um backup.
- **Hoje:** duas seções, **Treino** e **Hábitos N/M** (hábitos, atividades, peso e bônus). Abre em Treino, ou em Hábitos nos dias sem treino. No treino, só o exercício da vez fica aberto (no superset ele alterna a cada série) e os demais viram botões compactos; dica e vídeo abrem a um toque.
- **Progresso:** resumo, corpo, força e rotina.
- **Plano:** semana e treinos editáveis.
- **Ajustes:** cartões recolhíveis: aparência, perfil, lembretes, atividades, hábitos, metas, backup e "Ver o app cheio (dados fictícios)".
- **Tema:** Sistema (padrão, acompanha o aparelho), Claro ou Escuro. É uma preferência do aparelho: não entra no backup e "Apagar tudo" não mexe nela.
- **Sobre:** explica patentes e estrelas (com as patentes já concluídas e onde você está), a sequência (o foguinho), XP, subida de carga, corrida, lembretes, dados e instalação.
- **Duas abas abertas:** a que ficou para trás recarrega em vez de gravar por cima da outra.
- **Patentes:** 17, uma a cada 4 níveis (Júnior, Intermediário e Sênior da 5ª à 1ª classe, Grande Cavaleiro Mágico e Rei Mago), cada uma com ícone e 3 estrelas que acendem uma por nível.

- **Semana de domingo a sábado** nas listas de dias, calendários, gráficos e totais semanais.
- **Transições:** o app responde ao toque; abas e dias deslizam sem piscar; folhas entram e saem animadas por qualquer caminho; blocos recolhíveis abrem e fecham deslizando; o primeiro uso acompanha o sentido dos passos; patente nova tem comemoração própria. Nenhuma animação atrasa a gravação, e a opção de **reduzir movimento** do aparelho desliga todas.

## Rodar localmente
```
python3 tests/server.py 8080 app      # ou: npm start
# abra http://localhost:8080
```

## Testar e formatar
```
npm install          # só ferramentas de desenvolvimento; o app não tem dependências
npm test             # lógica, dados antigos, nomes e lista de arquivos (Node)
npm run lint
npm run format       # Prettier
npm run format:check
bash tests/run-e2e.sh    # ponta a ponta (Python + Playwright + Chrome); veja docs/testes.md
```

## Estrutura de pastas
```
app/
  index.html, styles.css, sw.js, manifest.webmanifest, fonts/, ícones e logo
  images/          mascotes do primeiro uso
  core.js          lógica pura (roda no navegador e no Node)
  context.js       estado compartilhado entre as telas
  storage.js       chaves e acesso ao localStorage
  app.js           estado, gravação, ações e início
  components/      peças reutilizáveis (abertura, ícone, campo, cartão, abas, interruptor, folha, gráficos, selo de patente)
  screens/         uma tela por arquivo (Hoje, Progresso, Plano, Ajustes, Sobre, primeiro uso, folhas)
docs/              documentação por assunto (índice em docs/README.md)
tests/             testes de lógica e de ponta a ponta
design/            imagem original do logo
tools/             make-icons.py (gera favicon, ícones e logo) e registro do refactor
```

## Regras de desenvolvimento
- **Nomes completos e legíveis** em variáveis, funções, métodos, classes CSS, ids, atributos `data-*` e demais códigos. Nada de abreviações (`npm run lint` e `tests/naming.test.js` conferem). Exceção: o que já está gravado nos dados (`w0`, `bf`, `wk`...), que não pode mudar.
- **Formatar com Prettier** antes de entregar.
- **Extrair como componente** (`app/components/`) o que for usado em mais de um lugar.
- **Atualizar este README** a cada mudança que altere o que o app é ou faz.
- **Nunca perder dados do usuário:** mudança de formato pede migração idempotente e cópia de segurança; XP ganho não diminui.
- **Lógica pura no `core.js`**; texto do usuário sempre escapado (`escapeHtml`) antes de entrar no HTML.
- **Testes antes de concluir**, e arquivo servido que mudar pede novo `CACHE` em `app/sw.js` (arquivo novo entra em `CORE` e no `index.html`).
- **pt-BR** na interface e nos commits/PRs; sem japonês.
- **Sem push direto na `main`:** branch e PR.

## Vercel
O `vercel.json` aponta `outputDirectory` para `app`. Se a Vercel não reconhecer, defina **Root Directory = app** nas configurações do projeto (sem build command). Detalhes em `docs/deploy-pwa.md`.
