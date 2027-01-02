# Deploy, PWA e notificações

## Vercel
Projeto estático, sem build. O `vercel.json` da raiz define `outputDirectory: "app"` e cabeçalhos (`sw.js` com `no-cache`, fontes com cache longo). Se a Vercel não aceitar, defina **Root Directory = `app`** e deixe *Build Command* vazio. Precisa de **HTTPS** (a Vercel já entrega) para instalar, funcionar offline e usar notificações. Sem variáveis de ambiente, sem banco.

## Atualizar versão (regra de ouro)
`app/sw.js` tem `var CACHE = 'forja-vN'` (hoje `forja-v17`). **Aumente N a cada mudança em qualquer arquivo servido**, senão quem instalou continua vendo a versão antiga. O service worker baixa todos os arquivos essenciais antes de ativar (nunca mistura `app.js` de uma versão com `core.js` de outra) e o app recarrega sozinho quando é seguro (`tryUpdate` em `app.js`; nunca durante o primeiro uso). Fontes e imagens (`fonts/`, `images/`) que falharem não cancelam a instalação. Se adicionar arquivo novo ao app, inclua-o no `index.html` e na lista `CORE` de `sw.js` (`tests/files.test.js` confere).

## Instalar no celular
- Android (Chrome): menu ⋮ → Instalar app (ou botão em Ajustes).
- iPhone (Safari): Compartilhar → Adicionar à Tela de Início. **No iPhone as notificações só funcionam depois disso** (iOS 16.4+).

## Notificações
- Hoje: locais, só com o app aberto ou aberto há pouco. Calendário `.ics` cobre o app fechado (ver `atividades-habitos-lembretes.md`).
- Push real (app fechado): exige servidor com Web Push/VAPID, inscrições guardadas e um agendador. O `sw.js` já trata o evento `push`. É a próxima etapa técnica.

## Dados e privacidade
Tudo fica no `localStorage` do aparelho; não há conta nem envio de dados. Trocar de aparelho = Ajustes → Exportar / Importar. Limpar dados do navegador apaga tudo: lembre o usuário de exportar.

## Ambientes de pré-visualização
Artefatos do Claude não registram service worker (sandbox); só o site em HTTPS tem instalação e offline de verdade.
