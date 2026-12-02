# ms-social

Microsserviço social (Node 24 + TypeScript + Express 5 + PostgreSQL). Responsável: **Luiz**.

Cuida de quem segue quem, do feed de opiniões dos amigos, da recomendação da semana e
da compatibilidade de gosto. Usuários, discos e opiniões ficam no ms-estante e são consultados por HTTP:

- o token do usuário é validado em `GET ms-estante/api/auth/me` (com cache de 60s)
- os dados vêm das rotas `/api/internal/*`, que exigem o cabeçalho `X-Internal-Token`

As rotas e o modo de subir o projeto estão no README da raiz.

## Rodar fora do Docker (opcional)

```bash
npm install
# exporte as variáveis do .env.example (DATABASE_URL, ESTANTE_URL, INTERNAL_API_TOKEN)
npm run dev        # tsx watch
npm test           # testes de Jaccard e da semana
npm run build && npm start
```

## Estrutura

- `src/clients/estante.ts`: cliente HTTP do ms-estante
- `src/middleware/auth.ts`: validação do token Bearer
- `src/db.ts`: pool do Postgres e migrations versionadas (`follows`, `weekly_recommendations`)
- `src/services/compatibility.ts`: índice de Jaccard para artistas (peso 70%) e gêneros (peso 30%)
- `src/services/week.ts`: em que semana estamos (começa na segunda, fuso configurável)
- `src/routes/`: follows, feed, recommendations, compatibility
