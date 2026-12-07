# Lado B

Estante de discos social. Você busca álbuns no Deezer, monta a coleção, dá notas, favorita, escreve
opiniões e ouve as prévias de 30 segundos. Também segue amigos, vê o feed de opiniões deles, a
recomendação da semana de cada um e o quanto o gosto de duas pessoas combina.

Trabalho final em microsserviços: monorepo com dois serviços independentes, cada um com seu banco,
atrás de um API Gateway.

## Responsáveis

| Serviço      | Stack                                    | Responsável |
|--------------|------------------------------------------|-------------|
| `ms-estante` | Laravel 13 (PHP 8.5) + MySQL 8.4 + Sanctum | **Julia**   |
| `ms-social`  | Node 24 + TypeScript + Express 5 + PostgreSQL 17 (local ou **Supabase**) | **Luiz** |
| `ms-pagamentos` | Node 24 + TypeScript + Express 5 + PostgreSQL + **Asaas** (sandbox) | **Luiz** |
| `gateway`    | Nginx                                    | equipe      |
| `frontend`   | React 19 + Vite + TS + Tailwind 4 + Framer Motion + React Router | equipe |

## Documentação

- [`docs/requisitos.md`](docs/requisitos.md): área de negócio, requisitos funcionais (RF), regras de
  negócio (RN) e requisitos não funcionais (RNF), com o serviço que atende cada um.
- [`docs/arquitetura.md`](docs/arquitetura.md): diagrama, comunicação entre os serviços, o porquê de
  cada decisão (proxy do Deezer, rotas internas, cache do token) e limitações conhecidas.
- [`docs/prints/final/`](docs/prints/final/): prints de todas as telas na versão de entrega.
- [`docs/integracoes.md`](docs/integracoes.md): **integrações com serviços externos** — Supabase
  (banco Postgres gerenciado + Storage das fotos de perfil) e Asaas (doação via PIX no sandbox):
  passo a passo para criar as contas, configurar o `.env` e roteiro de demonstração.

## Arquitetura

```
                    ┌──────────────────────────── gateway (Nginx) :8080 ────────────────────────────┐
 navegador  ──────▶ │  /               → frontend   (SPA)                                          │
                    │  /api/estante/*  → ms-estante /api/*                                          │
                    │  /api/social/*   → ms-social  /*                                              │
                    │  /api/estante/internal/*  → bloqueado (404)                                   │
                    └───────────────────────────────────────────────────────────────────────────────┘
                              │                                   │
                   ms-estante (Laravel/FrankenPHP) ◀─ HTTP ─ ms-social (Node)
                      usuários, tokens,        valida token  seguidores, feed,
                      Deezer, discos,          /internal/*   recomendações,
                      opiniões                               compatibilidade
                              │                                   │
                           MySQL                              PostgreSQL
                              │
                       api.deezer.com
```

- O navegador fala **só com o gateway**, numa porta única.
- A API do Deezer não libera CORS, então o **ms-estante faz o proxy** (com cache de 10 min).
- O **ms-social não tem usuários próprios**. Ele valida o token Bearer em `ms-estante /api/auth/me`
  e busca gosto musical, nomes e opiniões nas rotas `/api/internal/*`, protegidas pelo cabeçalho
  `X-Internal-Token` e bloqueadas no gateway.

## Como subir (um comando)

Pré-requisito: Docker Desktop rodando.

```bash
cp .env.example .env          # opcional: sem .env, valem senhas padrão de desenvolvimento
docker compose up --build
```

Na primeira vez leva alguns minutos. Quando todos os serviços estiverem `healthy`
(confira com `docker compose ps`), abra **http://localhost:8080**.

Usuários de exemplo (senha `password`): `ana@ladob.test`, `bruno@ladob.test`, `carla@ladob.test`.
Ana segue Bruno e Carla, que já têm discos e opiniões, então o feed e a compatibilidade funcionam de cara.

Outros comandos úteis:

```bash
docker compose ps                           # estado e saúde dos serviços
docker compose logs -f ms-estante ms-social # logs
docker compose down                         # para tudo (os dados ficam nos volumes)
docker compose down -v                      # para e APAGA os bancos (o seed roda de novo)
docker compose exec ms-estante php artisan tinker
docker compose exec postgres psql -U ladob ladob_social
```

> **Porta 8080 ocupada?** Defina `GATEWAY_PORT=8088` (ou outra) no `.env`. O mesmo vale para
> `ESTANTE_PORT`, `SOCIAL_PORT`, `MYSQL_PORT` e `POSTGRES_PORT`.

## URLs

| O quê               | URL                                         |
|---------------------|---------------------------------------------|
| App (via gateway)   | http://localhost:8080                       |
| Gateway health      | http://localhost:8080/health                |
| ms-estante via gateway | http://localhost:8080/api/estante/health |
| ms-social via gateway  | http://localhost:8080/api/social/health  |
| ms-estante direto   | http://localhost:8000/health                |
| ms-social direto    | http://localhost:3000/health                |
| MySQL               | `localhost:3307` (db `ladob_estante`)       |
| PostgreSQL          | `localhost:5433` (db `ladob_social`)        |

## Rotas principais

Todas as rotas, exceto cadastro, login e health, exigem `Authorization: Bearer <token>`.
O token é devolvido no cadastro e no login.

### ms-estante (`/api/estante/...`)

| Método | Rota | Descrição |
|---|---|---|
| POST | `/auth/register` | Cadastro `{name, email, password, password_confirmation}` → `{token, user}` |
| POST | `/auth/login` | Login `{email, password}` → `{token, user}` |
| POST | `/auth/logout` | Revoga o token atual |
| GET | `/auth/me` | Usuário atual (com contagem de discos e opiniões) |
| GET | `/deezer/search?q=&limit=` | Busca álbuns no Deezer |
| GET | `/deezer/albums/{id}` | Álbum com gêneros e faixas (com `preview` de 30s) |
| GET | `/deezer/albums/{id}/tracks` | Só as faixas |
| GET | `/discs?search=&genre=&favorite=&sort=recent\|rating\|title\|artist&deezer_album_id=` | Minha estante |
| POST | `/discs` | Adiciona `{deezer_album_id, rating?, favorite?}`. O resto é completado pelo Deezer |
| GET/PATCH/DELETE | `/discs/{id}` | Ver, editar (`rating`, `favorite`, `genre`) e remover |
| GET | `/opinions?disc_id=&user_id=&deezer_album_id=` | Opiniões (sem filtro: as minhas) |
| POST | `/opinions` | `{disc_id, text}`. O disco precisa estar na minha estante |
| GET/PATCH/DELETE | `/opinions/{id}` | Ver, editar e remover |
| GET | `/users?search=` | Buscar pessoas |
| GET | `/users/{id}` e `/users/{id}/discs` | Perfil e estante de outra pessoa |
| GET | `/health` | Saúde do serviço e do MySQL |

Rotas internas (só ms-social, header `X-Internal-Token`): `GET /api/internal/users/{id}/taste`,
`GET /api/internal/users?ids=`, `GET /api/internal/opinions?user_ids=&limit=`.

### ms-social (`/api/social/...`)

| Método | Rota | Descrição |
|---|---|---|
| POST | `/follows/{userId}` | Seguir (idempotente) |
| DELETE | `/follows/{userId}` | Deixar de seguir |
| GET | `/follows/following` · `/follows/followers` | Quem eu sigo / quem me segue |
| GET | `/follows/status/{userId}` | Contagens e se um segue o outro |
| GET | `/feed?limit=` | Opiniões recentes de quem eu sigo |
| POST | `/recommendations` | `{deezer_album_id, note?}`: recomendação **desta semana** (uma por semana; mandar de novo substitui) |
| GET | `/recommendations/me/current` | Minha recomendação desta semana |
| DELETE | `/recommendations/me/current` | Remove a desta semana |
| GET | `/recommendations/friends?week=YYYY-MM-DD` | Recomendações de quem eu sigo (padrão: semana atual) |
| GET | `/recommendations/history?weeks=8` | Semanas anteriores (minhas e de quem eu sigo), agrupadas por semana |
| GET | `/recommendations/users/{userId}` | Histórico de alguém |
| GET | `/compatibility/{userId}` | Eu × outra pessoa |
| GET | `/compatibility/{userA}/{userB}` | Quaisquer duas pessoas |
| GET | `/health` | Saúde do serviço, do Postgres e da conexão com o ms-estante |

**Compatibilidade:** índice de Jaccard (`|A ∩ B| / |A ∪ B|`) calculado sobre os artistas e sobre os
gêneros das duas estantes, combinados em `70% artistas + 30% gêneros` (resultado de 0 a 100).
Nomes são comparados sem diferenciar maiúsculas, acentos e espaços extras.
A semana começa na segunda-feira, no fuso `America/Sao_Paulo`.

## Frontend

Telas: landing, login, cadastro, buscar, minha estante, detalhe do álbum (faixas com prévia,
nota, opiniões, recomendar), amigos (busca de pessoas e feed), recomendações, compatibilidade e perfil.

- **Tema:** todos os tokens (cores, fontes, raios, largura do menu) ficam em
  [`frontend/src/styles/index.css`](frontend/src/styles/index.css), no bloco `@theme`. Os componentes
  usam só nomes semânticos (`bg-surface`, `text-muted`, `bg-accent`, `rounded-card`…), então o
  handoff do Claude Design entra trocando os valores ali.
- **API:** [`frontend/src/lib/api.ts`](frontend/src/lib/api.ts) é o cliente axios (base `/api`, token
  automático, logout em 401). As chamadas ficam em `src/services/estante.ts` e `src/services/social.ts`.

Desenvolvimento com hot reload (com o compose rodando):

```bash
cd frontend
npm install
npm run dev     # http://localhost:5173. O /api vai para o gateway (VITE_GATEWAY_URL, padrão :8080)
```

## Variáveis e segredos

- `.env.example` na raiz (usado pelo docker-compose) e em cada serviço documentam todas as variáveis.
- Nenhum `.env` é versionado. Para produção, troque **todas** as senhas e o `INTERNAL_API_TOKEN` e
  defina `ESTANTE_APP_KEY` (sem ela, o container gera uma chave temporária a cada subida).

## Testes

```bash
cd ms-estante && composer install && php artisan test   # 37 testes de feature (SQLite em memória, Deezer falso)
cd ms-social && npm test         # Jaccard e cálculo da semana
cd frontend && npm run build     # checagem de tipos e build
```

Os testes do ms-estante não chamam o Deezer de verdade: `tests/Concerns/FakesDeezer.php` devolve
respostas falsas no formato da API, e o `TestCase` liga `Http::preventStrayRequests()`.

### Ponta a ponta (Playwright)

Com o docker-compose de pé, roda os fluxos num Chromium de verdade: cadastro, login e logout,
busca, prévia, estante (nota, favorito, remover), opiniões (criar, editar, apagar), erros,
seguir, seguidores, feed, recomendação (e histórico) e compatibilidade, e confere que as telas
principais não estouram a largura em 1024 e 390 px. Também tira um print de cada tela.

```bash
cd e2e
npm install
npx playwright install chromium
E2E_BASE_URL=http://localhost:8080 PRINTS_DIR=../docs/prints/final npm test
npm run report    # relatório HTML
```

Os usuários de teste (`e2e.*@ladob.test`) são apagados ao fim da suíte (`php artisan e2e:limpar`).
Para mantê-los, use `E2E_KEEP_DATA=1`. Prints de cada fase em [`docs/prints/`](docs/prints/).

## Estrutura

```
lado-b/
  frontend/      React SPA (servida por Nginx no container)
  ms-estante/    Laravel: app/Services/DeezerClient.php, app/Http/{Controllers/Api,Requests,Resources}, database/
  ms-social/     Node: src/{routes,services,clients,middleware}, migrations em src/db.ts
  gateway/       nginx.conf do API Gateway
  docker-compose.yml
```
