<p align="center">
  <img src="app/logo.png" alt="Logo do Forja: uma chama sobre uma bigorna" width="180">
</p>

<h1 align="center">Forja</h1>

<p align="center">
  <strong>Seu treino vira progresso.</strong><br>
  App de treino gamificado, em português, feito para usar no celular.
</p>

<p align="center">
  <a href="https://training-forge-omega.vercel.app"><strong>Abrir o app</strong></a>
  · <a href="#instalar-no-celular">Instalar</a>
  · <a href="#o-que-o-app-faz">Funções</a>
  · <a href="#para-desenvolver">Desenvolvimento</a>
</p>

<p align="center">
  <img src="app/images/mascote-homem.webp" alt="Mascote ferreiro-atleta na forja, com o martelo no ombro" width="49%">
  <img src="app/images/mascote-mulher.webp" alt="Mascote ferreira-atleta na forja, com o martelo no ombro" width="49%">
</p>

O Forja acompanha séries, cargas, corridas, atividades (luta, natação, o que você fizer), hábitos e peso. Cada registro rende XP: você sobe de nível, ganha patentes, mantém a sequência e vê a projeção até a sua meta. É um **PWA**: instala pelo navegador, funciona sem internet e **guarda os dados só no seu aparelho**, sem conta e sem servidor.

## Telas

<table>
  <tr>
    <td align="center"><img src="docs/imagens/boas-vindas.png" alt="Tela de boas-vindas" width="240"><br><sub><b>Boas-vindas</b></sub></td>
    <td align="center"><img src="docs/imagens/primeiro-uso.png" alt="Primeiro passo, com o mascote e a opção Homem ou Mulher" width="240"><br><sub><b>Primeiro uso</b></sub></td>
    <td align="center"><img src="docs/imagens/primeiro-uso-habitos.png" alt="Passo de hábitos" width="240"><br><sub><b>Escolha dos hábitos</b></sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/imagens/hoje.png" alt="Treino do dia com as séries" width="240"><br><sub><b>Treino do dia</b></sub></td>
    <td align="center"><img src="docs/imagens/habitos.png" alt="Hábitos do dia" width="240"><br><sub><b>Hábitos</b></sub></td>
    <td align="center"><img src="docs/imagens/progresso.png" alt="Resumo do progresso" width="240"><br><sub><b>Progresso</b></sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/imagens/plano.png" alt="Semana e treinos" width="240"><br><sub><b>Plano</b></sub></td>
    <td align="center"><img src="docs/imagens/sobre.png" alt="Patente atual e explicações" width="240"><br><sub><b>Sobre e patentes</b></sub></td>
    <td align="center"><img src="docs/imagens/hoje-escuro.png" alt="Treino do dia no tema escuro" width="240"><br><sub><b>Tema escuro</b></sub></td>
  </tr>
</table>

<p align="center"><sub>Capturas com os dados fictícios de exemplo do próprio app.</sub></p>

## O que o app faz

### Treino e rotina

- **Hoje:** duas seções, **Treino** e **Hábitos N/M** (hábitos, atividades, peso e bônus). Abre em Treino, ou em Hábitos nos dias sem treino. As séries são marcadas com um toque; só o exercício da vez fica aberto (no superset ele alterna a cada série) e os demais viram botões compactos. Dica e vídeo abrem a um toque.
- **Sugestão de subir carga** quando você completa as repetições, e programa progressivo de corrida.
- **Plano:** semana e treinos editáveis, de domingo a sábado. Mudar o A, B ou C vale **de hoje em diante**: os dias já feitos continuam mostrando o treino da época.
- **Treino avulso** (L-sit, front lever, outra modalidade): em "Trocar treino do dia", entra no lugar do treino do dia, com aviso na tela e a mesma pontuação. Dá para salvar em **Meus treinos** e repetir quando quiser.
- **Hábitos e atividades** configuráveis, cada um com sua meta.

### Jogo

- **XP e nível** por série, treino, corrida, atividade e hábito.
- **17 patentes**, uma a cada 4 níveis (Júnior, Intermediário e Sênior da 5ª à 1ª classe, Grande Cavaleiro Mágico e Rei Mago), cada uma com ícone e 3 estrelas que acendem uma por nível.
- **Sequência** (o foguinho) e comemoração própria para patente nova.

### Evolução

- **Progresso:** resumo, corpo, força e rotina, com a projeção para a meta de peso e gordura.
- Semana de domingo a sábado nas listas de dias, calendários, gráficos e totais.

### Primeiro uso

- Você escolhe **começar com o treino de exemplo** (treinos A/B/C, corrida e luta, sem histórico), **começar do zero** (tudo em branco) ou importar um backup.
- Um passo a passo de 4 telas (você, meta, semana, hábitos) preenche Homem ou Mulher (Homem vem marcado), nome, peso, metas e agenda. Tudo é opcional e cada passo cabe em uma tela.
- Um **mascote** ferreiro-atleta, conforme a opção, ilustra o passo 1 (dá para trocar em Ajustes > Perfil).

### Aparência e experiência

- **Tema** Sistema (padrão, acompanha o aparelho), Claro ou Escuro. É uma preferência do aparelho: não entra no backup e "Apagar tudo" não mexe nela.
- **Abertura:** uma cena de forja (a bigorna cai, o martelo bate, a chama acende) termina com faixas diagonais que abrem o app; um toque pula. Não repete nas recargas automáticas.
- **Transições:** o app responde ao toque; abas e dias deslizam sem piscar, folhas e blocos recolhíveis abrem e fecham animados. Nenhuma animação atrasa a gravação, e a opção de **reduzir movimento** do aparelho desliga todas.
- **Sobre:** explica patentes e estrelas (com as já concluídas e onde você está), sequência, XP, subida de carga, corrida, lembretes, dados e instalação.

## Seus dados

- Ficam **só no aparelho** (`localStorage`). Não há conta nem envio de dados.
- **Backup:** exporte e importe em Ajustes, principalmente antes de trocar de aparelho. Limpar os dados do navegador apaga tudo.
- **Ver o app cheio:** em Ajustes, carrega dados fictícios para explorar, guardando os seus.
- Com **duas abas abertas**, a que ficou para trás recarrega em vez de gravar por cima da outra.

## Instalar no celular

Abra **<https://training-forge-omega.vercel.app>** e:

| Aparelho         | Como instalar                                      |
| ---------------- | -------------------------------------------------- |
| Android (Chrome) | Menu ⋮ → **Instalar app** (ou o botão em Ajustes)  |
| iPhone (Safari)  | Compartilhar → **Adicionar à Tela de Início**      |

**Lembretes:** as notificações só funcionam com o app aberto ou aberto há pouco (no iPhone, só depois de instalado, a partir do iOS 16.4). Para avisos com o app fechado, exporte o arquivo de calendário (`.ics`).

## Para desenvolver

HTML, CSS e JavaScript puros, **sem build e sem dependências** no app.

### Rodar localmente

```
python3 tests/server.py 8080 app      # ou: npm start
# abra http://localhost:8080
```

### Testar e formatar

```
npm install          # só ferramentas de desenvolvimento
npm test             # lógica, dados antigos, nomes e lista de arquivos (Node)
npm run lint
npm run format       # Prettier
npm run format:check
bash tests/run-e2e.sh    # ponta a ponta (Python + Playwright + Chrome); veja docs/testes.md
```

### Estrutura de pastas

```
app/
  index.html, styles.css, sw.js, manifest.webmanifest, fonts/, ícones e logo
  images/          mascotes do primeiro uso
  core.js          lógica pura (roda no navegador e no Node)
  context.js       estado compartilhado entre as telas
  storage.js       chaves e acesso ao localStorage
  app.js           estado, gravação, ações e início
  components/      peças reutilizáveis (abertura, tema, ícone, campo, cartão, abas, interruptor, folha, gráficos, selo de patente)
  screens/         uma tela por arquivo (Hoje, Progresso, Plano, Ajustes, Sobre, primeiro uso, folhas)
docs/              documentação por assunto (índice em docs/README.md); imagens/ deste README
tests/             testes de lógica e de ponta a ponta
design/            imagem original do logo
tools/             make-icons.py (gera favicon, ícones e logo) e registro do refactor
```

A documentação completa está em [`docs/`](docs/README.md).

### Regras de desenvolvimento

- **Nomes completos e legíveis** em variáveis, funções, métodos, classes CSS, ids, atributos `data-*` e demais códigos. Nada de abreviações (`npm run lint` e `tests/naming.test.js` conferem). Exceção: o que já está gravado nos dados (`w0`, `bf`, `wk`...), que não pode mudar.
- **Formatar com Prettier** antes de entregar.
- **Extrair como componente** (`app/components/`) o que for usado em mais de um lugar.
- **Atualizar este README** a cada mudança que altere o que o app é ou faz.
- **Nunca perder dados do usuário:** mudança de formato pede migração idempotente e cópia de segurança; XP ganho não diminui.
- **Lógica pura no `core.js`**; texto do usuário sempre escapado (`escapeHtml`) antes de entrar no HTML.
- **Testes antes de concluir**, e arquivo servido que mudar pede novo `CACHE` em `app/sw.js` (arquivo novo entra em `CORE` e no `index.html`).
- **pt-BR** na interface e nos commits/PRs; sem japonês.
- **Sem push direto na `main`:** branch e PR.

### Publicação (Vercel)

O `vercel.json` aponta `outputDirectory` para `app`. Se a Vercel não reconhecer, defina **Root Directory = app** nas configurações do projeto (sem build command). Detalhes em [`docs/deploy-pwa.md`](docs/deploy-pwa.md).
