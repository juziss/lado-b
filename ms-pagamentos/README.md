# ms-pagamentos

Microsserviço de doações via PIX do Lado B. Node 24 + TypeScript + Express 5 + PostgreSQL
(local ou Supabase, schema `pagamentos`), integrado ao **Asaas** (sandbox).

Documentação completa, diagramas e roteiro de demonstração: [`../docs/integracoes.md`](../docs/integracoes.md).

## Rodar

Pelo docker compose da raiz (recomendado): `docker compose up --build`. Fica em
`http://localhost:8080/api/pagamentos/...` (gateway) ou `http://localhost:3001` (direto).

Fora do Docker:

```bash
npm install
# exporte as variáveis de .env.example (DATABASE_URL, ESTANTE_URL, ASAAS_API_KEY...)
npm run dev
```

## Testes

```bash
npm test        # regras puras: status do Asaas, CPF/CNPJ, datas, chave, comparação do token
npm run typecheck
```

## Estrutura

```
src/
  app.ts              rotas e /health, /status
  config.ts           variáveis de ambiente
  db.ts               pool + migrations (schema pagamentos)
  clients/asaas.ts    API v3 do Asaas
  clients/estante.ts  ms-estante (valida token, nomes)
  middleware/auth.ts  Bearer -> usuário (cache de 60 s)
  routes/doacoes.ts   doações, simulação (sandbox) e mural
  routes/webhooks.ts  webhook do Asaas (idempotente)
  services/domain.ts  regras puras
```
