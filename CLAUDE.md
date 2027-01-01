# Forja — guia para o agente

Forja é um PWA de treino gamificado (HTML/CSS/JS puro, sem build), em pt-BR, usado no celular. Dados só no aparelho (`localStorage`). Código em `app/`, testes em `tests/`, documentação em `docs/`.

## Leia só o que a tarefa pede

Comece sempre por este arquivo. Depois abra **apenas** o doc do assunto. Não leia `docs/historico/` a menos que o usuário peça.

- Quando a tarefa for entender o que o app é, para quem e o que está dentro ou fora do escopo, leia `docs/produto.md`.
- Quando a tarefa mexer na estrutura do código, em como a tela é desenhada (render, ações, sheets), em service worker ou em onde colocar um arquivo novo, leia `docs/arquitetura.md`.
- Quando a tarefa tocar no formato dos dados salvos, em migração, importação, exportação, backup ou validação, leia `docs/dados.md`.
- Quando a tarefa for sobre XP, nível, sequência, progressão de carga, programa de corrida ou projeção de peso, leia `docs/regras-do-jogo.md`.
- Quando a tarefa for sobre atividades personalizadas (como a luta), hábitos configuráveis, horários, lembretes ou o arquivo `.ics`, leia `docs/atividades-habitos-lembretes.md`.
- Quando a tarefa for sobre a aba Progresso, gráficos, evolução histórica, `Forja.history` ou acessibilidade dos gráficos, leia `docs/progresso.md`.
- Quando a tarefa mudar aparência, cores, tipografia, espaçamento, componentes, animações ou acessibilidade visual, leia `docs/design.md`.
- Quando a tarefa for escrever ou rodar testes, ou investigar uma falha de teste, leia `docs/testes.md`.
- Quando a tarefa for publicar na Vercel, instalar como PWA, atualizar versão do cache ou tratar notificações e push, leia `docs/deploy-pwa.md`.
- Quando a tarefa pedir para mudar uma regra que parece ter sido decidida de propósito, ou você precisar saber por que algo é do jeito que é, leia `docs/decisoes.md`.
- Quando o usuário pedir ideias, próximos passos ou o que ficou de fora, leia `docs/backlog.md`.

## Regras que valem para qualquer tarefa

1. **Não mude o visual aprovado** (tema mangá colorido, paleta, fontes, layout das telas) sem pedido explícito. Telas novas usam componentes existentes.
2. **Nunca perca dados do usuário.** Mudança no formato de dados exige migração idempotente em `core.js` (`migrate`) e cópia `forja.v1.prev`. XP já ganho não pode diminuir ao editar metas, atividades ou exercícios.
3. **Lógica pura fica em `app/core.js`** (testável em Node). A interface fica em `app/app.js` (estado e ações), `app/screens/`, `app/components/` e `app/storage.js`. Todo texto vindo do usuário passa por `escapeHtml()` antes de entrar em HTML.
4. **Ao mudar qualquer arquivo servido, aumente `CACHE` em `app/sw.js`.** Sem isso, quem já instalou o app não recebe a atualização.
5. **Rode os testes antes de concluir:** `npm test`, `npm run lint`, `npm run format:check` e os `tests/e2e*.py` relevantes (veja `docs/testes.md`).
6. Idioma da interface e dos commits/PRs: português do Brasil. Sem kanji nem texto em japonês na interface.
7. Pedidos do tipo "sobe como PR": crie uma branch, faça commits pequenos e abra o PR; não faça push direto na `main`.
8. **Código legível:** nomes completos em variáveis, funções, métodos, classes CSS, ids e atributos `data-*`; formate com Prettier; o que for reutilizado vira componente em `app/components/`. Exceção: chaves e campos já gravados nos dados não mudam de nome.
9. **Atualize o `README.md`** a cada mudança que altere o que o app é ou faz.
