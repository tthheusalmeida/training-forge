# Backlog

## Próximos passos técnicos
- Publicar na Vercel com domínio e conferir instalação no Android e iPhone.
- Push real (Web Push/VAPID) com pequeno servidor, para lembretes com app fechado.
- Sincronização opcional entre aparelhos (hoje só exportar/importar).

## Ideias de produto (fora do escopo atual)
- Hábitos com acompanhamento semanal; gráficos de atividades.
- Marcos e conquistas (metas intermediárias de peso e carga).
- Volume total (kg), estimativa de 1RM, comparação entre períodos.
- Estimativa de massa magra/gorda a partir de peso e gordura.
- Criar treinos novos além de A/B/C; reordenar com renumeração automática (1A, 1B, …).
- Corrida: voltar uma semana do programa após 14 dias sem correr.

## Conhecidos e aceitos
- Texto "0 de 0" quando todos os hábitos estão desligados; "Dia de descanso" pouco específico.
- Resumo do Plano mostra "+N" sem detalhar.
- Feedback visual do sheet de lembretes é discreto.
- Limite de XP não é reaplicado ao importar arquivos editados à mão.
- Metas de hábitos desligados continuam guardadas.

## Bugs menores achados na verificação final (baixa prioridade)
1. O veredito do Resumo diz sempre "em 4 semanas", mas o destaque de peso mostra o período real (1 a 3 semanas).
2. "Antes × agora" inclui exercício removido e chama de "Hoje" a última sessão.
3. Com ~100 pesagens na visão "Tudo" os marcadores se sobrepõem e escondem a curva.
4. A linha da meta de peso cai sobre o eixo X quando a meta é o mínimo do gráfico.
5. Importação aceita o id `__proto__` em `exArchive` (sem efeito real; vale filtrar).
6. A legenda do mapa de dias cita "corrida" mesmo com a corrida desligada.
7. Pesagem duplicada importada perde gordura/cintura da primeira do dia.
Sugestões visuais: destacar "72,1 → 69,7 kg (−2,4)" em Corpo; suavizar sparklines de repetições; limitar o mapa a 16 semanas em telas ≤340 px.
