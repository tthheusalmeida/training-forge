# Decisões e por quê

Formato: decisão → motivo. Só mude com um bom motivo e atualize aqui.

1. **Sem framework nem build** → abre em qualquer host estático, fácil de manter e testar; o app é pequeno.
2. **`core.js` puro, UI separada** → lógica testável em Node sem navegador; evita bugs silenciosos de XP.
3. **Dados só no aparelho** → privacidade e simplicidade; risco de perda mitigado por exportar/importar, cópias `.prev`/`.corrupt` e `storage.persist()`.
4. **Chave `forja.v1` com formato `v:2`** → não invalidar instalações existentes; a versão real está dentro do JSON.
5. **XP congelado por dia (`snap`, `{xp,n}` nas atividades)** → editar metas, XP ou nomes nunca pode apagar esforço já registrado.
6. **Dupla progressão** (repetições até o máximo, depois +2,5 kg) → simples, previsível, serve a calistenia e a barra.
7. **Corrida avança por corridas concluídas, no máximo uma semana por semana do calendário** → quem não corria há anos não pode ser empurrado para frente por semanas sem treinar.
8. **Luta como atividade configurável (não fixa)** → o usuário pode trocar por outra coisa e ajustar horário, XP e aviso; corrida continua "treino do dia" porque tem programa próprio.
9. **Cabeçalho global compacto no lugar do herói grande** → pedido explícito do dono: nível e XP em todas as telas, sem repetição dentro das telas.
10. **Hábitos concluídos individualmente com botão** → pedido do dono; "Concluir" por hábito e estado "concluído".
11. **Progresso em 4 seções (Resumo, Corpo, Força, Rotina)** → a primeira tela responde "estou evoluindo?" sem rolar; detalhe um toque adiante.
12. **Aderência conta treinos completos, com parcial visível** → não inflar o número; mostrar o esforço parcial sem esconder o que faltou.
13. **`exArchive` aditivo, sem subir `v`** → preservar o nome de exercícios removidos no histórico sem migração nova.
14. **Gráficos em SVG próprio com resumo em texto e "Ver números"** → acessibilidade, offline, zero dependência, sem depender de cor.
15. **Lembretes locais + `.ics`** → funciona sem servidor; push real fica para depois.
16. **Nome "Forja" mantido; tema mangá; sem japonês** → escolha do dono.
17. **Exportação `.ics` com `UID` estável e `SEQUENCE` crescente** → reimportar atualiza os eventos em vez de duplicar.
18. **Cache do service worker versionado e atômico** → nunca misturar arquivos de versões diferentes.

### Rodada 2 (patentes, Sobre, primeiro uso, refactor)
19. **Patente a cada 4 níveis, 17 patentes, 3 estrelas** → progressão uniforme e sem fim curto; Rei Mago no nível 65. Nomes tirados de uma obra de terceiros: ok para uso pessoal, rever se publicar. Ícones originais.
20. **Sobre é a 5ª aba** (no lugar da folha "Como funciona") → pedido do dono; uma fonte só de explicações. Cabe a 320 px.
21. **Estrelas ao lado do ícone, também no cabeçalho** → pedido do dono; se faltar espaço, some o número de XP.
22. **"Treino de exemplo" = treino pronto sem histórico** → o histórico fictício continua como "Ver o app cheio (dados fictícios)".
23. **"Do zero" = sem exercícios, agenda, atividades, hábitos ligados nem metas** → "todos os dados limpos".
24. **Nomes completos em todo o código** (classes, ids, `data-*`, variáveis CSS, JS, API `Forja.*`), exceto o que está gravado em `localStorage` e backups → legibilidade sem tocar nos dados.
25. **Componentes e telas em arquivos com scripts clássicos** (sem módulos, sem build) → `core.js` continua rodando no Node.
26. **Sem nenhum compromisso semanal, um dia passado vazio quebra a sequência** → do contrário, quem começa do zero nunca perderia a sequência. XP não muda.
27. **"Apagar tudo" volta ao primeiro uso, mantendo `forja.v1.prev`** → permite escolher de novo sem perder a cópia.
28. **Peso do primeiro uso vira peso inicial, sem criar pesagem** → uma pesagem daria XP sem ação.

### Rodada 5 (uma tela, botões, tema escuro)
29. **Cada passo do primeiro uso cabe em 360×640; Hoje cabe em 360×740** → pedido do dono. Rolar continua aceitável com aviso, muitos itens, teclado aberto ou recolhível aberto; nada é escondido para caber.
30. **Hoje em duas seções (Treino | Hábitos)**, escolha não salva → treino e hábitos juntos não cabem em uma tela.
31. **Só o exercício da vez abre; no superset alterna a cada série** → abrir o par não cabe, e alternar sozinho não pede toque a mais.
32. **Ajustes e Sobre em cartões recolhíveis** → menos rolagem sem tirar função.
33. **Tema Sistema/Claro/Escuro, padrão Sistema, em chave própria** (`forja.v1.theme`) → é preferência do aparelho, não dado: sem migração e fora do backup. Quem usa o celular no escuro passa a ver o app escuro.
34. **Homem/Mulher escolhe o mascote** (`settings.gender`, padrão `male`) → pedido do dono; não altera treino, XP nem metas.
35. **Treino avulso no lugar do treino do dia** (`wk = X`, mesma pontuação, salvar é opcional) → pedido do dono; não há letras extras. Não entra no lugar de um treino já completado, para o XP não sair.
36. **Mudar A, B ou C não é retroativo** (retrato por dia; ao renomear exercício com histórico o app pergunta se é outro) → pedido do dono.

O processo por trás (crítico × implementador, rodadas, critérios de aceitação) está em `historico/` e só deve ser lido se alguém pedir.
