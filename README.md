# Forja

App de treino gamificado (PWA) para acompanhar séries, cargas, corridas, atividades (luta, natação, o que você fizer), hábitos e peso, com XP, nível, sequência, projeção para a meta e evolução histórica. Tema mangá colorido. Dados só no aparelho.

- Código do app: `app/` (estático, sem build).
- Documentação por assunto: `docs/` (índice em `docs/README.md`; agentes começam por `CLAUDE.md`).
- Testes: `tests/`.

## Rodar localmente
```
python3 -m http.server 8080 --directory app
# abra http://localhost:8080
node tests/core.test.js
```

## Vercel
O `vercel.json` aponta `outputDirectory` para `app`. Se a Vercel não reconhecer, defina **Root Directory = app** nas configurações do projeto (sem build command). Detalhes em `docs/deploy-pwa.md`.
