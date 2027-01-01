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

O processo por trás (crítico × implementador, rodadas, critérios de aceitação) está em `historico/` e só deve ser lido se alguém pedir.
