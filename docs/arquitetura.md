# Lado B: arquitetura

## 1. Visão geral

```mermaid
flowchart LR
    browser([Navegador])

    subgraph compose[docker compose]
        gateway["gateway<br/>Nginx :80<br/>(no host: GATEWAY_PORT, padrão 8080)"]
        frontend["frontend<br/>Nginx + SPA React"]
        estante["ms-estante<br/>Laravel 13 em FrankenPHP :8000"]
        social["ms-social<br/>Node 24 + Express 5 :3000"]
        mysql[("MySQL 8.4<br/>usuários, tokens,<br/>discos, opiniões")]
        postgres[("PostgreSQL 17<br/>seguidores,<br/>recomendações")]
    end

    deezer[(api.deezer.com)]
    cdn[(CDN do Deezer<br/>capas e prévias MP3)]

    browser -->|"/"| gateway
    browser -->|"/api/estante/*, /api/social/*"| gateway
    gateway -->|"/"| frontend
    gateway -->|"/api/estante/* → /api/*"| estante
    gateway -->|"/api/social/* → /*"| social
    gateway -- "/api/estante/internal/* → 404" --x estante

    social -->|"GET /api/auth/me (Bearer do usuário)"| estante
    social -->|"GET /api/internal/* (X-Internal-Token)"| estante
    estante --> mysql
    social --> postgres
    estante -->|"proxy com cache de 10 min"| deezer
    browser -.->|"capas e áudio direto, sem proxy"| cdn
```

| Serviço | Responsabilidade | Dados próprios |
|---|---|---|
| **gateway** | Porta única: roteia por prefixo, bloqueia as rotas internas, devolve JSON 503 quando um serviço cai. | — |
| **frontend** | SPA (React 19, Vite, Tailwind 4, Framer Motion). Só fala com o gateway, em `/api`. | — |
| **ms-estante** | Usuários e tokens (Sanctum), proxy do Deezer, discos da estante e opiniões. | MySQL |
| **ms-social** | Seguidores, feed, recomendação da semana (e histórico) e compatibilidade. **Não tem usuários próprios.** | PostgreSQL |

## 2. Comunicação entre os serviços

### 2.1 Navegador → gateway → serviços

Tudo passa pelo gateway, na mesma origem (`http://localhost:8080`). O gateway reescreve o caminho:

| Pedido do navegador | Vai para |
|---|---|
| `/api/estante/discs` | `ms-estante:8000/api/discs` |
| `/api/social/feed` | `ms-social:3000/feed` |
| `/api/estante/internal/...` | respondido no próprio gateway com **404** |
| qualquer outro caminho | `frontend:80` (a SPA cuida das rotas) |

### 2.2 Autenticação: um token, dois serviços

```mermaid
sequenceDiagram
    autonumber
    participant B as Navegador
    participant G as gateway
    participant E as ms-estante
    participant S as ms-social

    B->>G: POST /api/estante/auth/login {email, senha}
    G->>E: POST /api/auth/login
    E-->>B: 200 {token, user}  (token Sanctum guardado no MySQL)

    B->>G: GET /api/social/feed  (Authorization: Bearer token)
    G->>S: GET /feed
    alt token no cache do ms-social (menos de 60 s)
        S->>S: usa o usuário guardado
    else fora do cache
        S->>E: GET /api/auth/me (mesmo Bearer)
        E-->>S: 200 {id, name} ou 401
        S->>S: guarda {token → usuário} por 60 s
    end
    S->>E: GET /api/internal/opinions?user_ids=... (X-Internal-Token)
    E-->>S: opiniões com autor e disco
    S-->>B: 200 {data: [...]}
```

### 2.3 ms-social → ms-estante

O ms-social chama o ms-estante direto pela rede do compose (`http://ms-estante:8000`), sem passar
pelo gateway, com timeout de 10 s:

| Chamada | Para quê | Credencial |
|---|---|---|
| `GET /api/auth/me` | validar o token do usuário | Bearer do próprio usuário |
| `GET /api/deezer/albums/{id}` | conferir o álbum ao criar uma recomendação | Bearer do próprio usuário |
| `GET /api/internal/users?ids=` | nomes para seguidores, recomendações e histórico | `X-Internal-Token` |
| `GET /api/internal/users/{id}/taste` | artistas e gêneros para a compatibilidade | `X-Internal-Token` |
| `GET /api/internal/opinions?user_ids=` | o feed | `X-Internal-Token` |

Erros do ms-estante viram erros HTTP coerentes no ms-social: 401 continua 401, 404 continua 404,
falha de rede ou 5xx vira **502 "ms-estante indisponível."**.

## 3. Decisões e por quê

### 3.1 Proxy do Deezer no ms-estante (por causa do CORS)

A API pública do Deezer **não envia cabeçalhos CORS**, então o navegador bloqueia um `fetch` direto
a `api.deezer.com`. Por isso a busca e o detalhe dos álbuns passam pelo ms-estante
(`app/Services/DeezerClient.php`), que:

- devolve só os campos que o app usa, num formato estável;
- guarda cada resposta por **10 minutos** (`DEEZER_CACHE_SECONDS`), o que alivia o limite de uso do
  Deezer e deixa a navegação mais rápida (respostas com erro não vão para o cache);
- traduz os erros: o Deezer responde **200 com `{"error": {"code": 800}}`** quando o álbum não
  existe, e isso vira um **404**; timeout ou 5xx viram **502** com mensagem em português;
- aplica limite de 60 chamadas por minuto por usuário.

Capas (`<img>`) e prévias (`<audio>`) **não** passam pelo proxy: tags de mídia não estão sujeitas a
CORS, então o navegador baixa direto da CDN do Deezer, sem tráfego extra no servidor. Os dados do
álbum são **copiados** para o disco quando ele entra na estante, para a estante não depender do
Deezer a cada leitura.

### 3.2 Rotas internas bloqueadas no gateway

O ms-social precisa de dados que **não** devem ser públicos, como o gosto de qualquer usuário ou as
opiniões de uma lista de usuários sem relação com quem pede. Essas rotas ficam em
`/api/internal/*`, com duas camadas de proteção:

1. **No gateway:** `location ^~ /api/estante/internal/` responde 404, então quem está fora da rede
   do compose nem alcança o ms-estante.
2. **No ms-estante:** o middleware `EnsureInternalToken` exige o cabeçalho `X-Internal-Token` igual
   ao `INTERNAL_API_TOKEN`, compara com `hash_equals` e responde 403 se faltar. Assim, mesmo quem
   tem acesso direto à porta 8000 (exposta para desenvolvimento) não entra sem o segredo.

O ms-social é o único que conhece o segredo; o token de um usuário (Sanctum) não serve para essas
rotas.

### 3.3 Cache de 60 s do token no ms-social, e o trade-off

Cada requisição ao ms-social precisa saber **quem** é o usuário. Sem cache, isso custaria uma
chamada ao ms-estante (e uma consulta ao MySQL) por requisição. As telas de Amigos e de
Recomendações fazem 3 chamadas ao ms-social cada uma, ao abrir.

Por isso, `middleware/auth.ts` guarda em memória `token → usuário` por **60 s** (`AUTH_CACHE_MS`),
com no máximo 1.000 entradas (passou disso, o cache é limpo).

**O ganho:** a maior parte das requisições ao ms-social não depende do ms-estante para autenticar. A
latência cai, a carga no ms-estante também, e uma instabilidade curta dele não derruba o ms-social
para quem já estava usando.

**O custo (trade-off):**

- **Logout não é instantâneo no ms-social.** Depois do logout, o token revogado continua aceito pelo
  ms-social por até 60 s, se estava no cache. O ms-estante recusa na hora. Na prática, quem tem o
  token pode seguir, deixar de seguir e recomendar por até um minuto depois de sair.
- **Mudanças no usuário** (como o nome) também levam até 60 s para aparecer no que o ms-social
  responde.
- O cache é **por processo**: com várias réplicas do ms-social, cada uma teria o seu (não há
  invalidação compartilhada).

**Por que é aceitável aqui:** a janela é curta, as ações do ms-social são de baixo risco (nada de
pagamento ou dado sensível) e o token continua precisando ser válido para ser aceito pela primeira
vez. Se a revogação imediata virasse requisito, as alternativas seriam o ms-estante avisar o
ms-social no logout, um cache compartilhado (Redis) com invalidação, ou tokens JWT de vida curta
validados localmente.

### 3.4 Banco por serviço

Cada serviço é dono dos seus dados e só fala com o outro por HTTP. O ms-social guarda apenas **ids**
de usuário (`follower_id`, `followed_id`, `user_id`), sem chave estrangeira para o outro banco, e
busca nomes no ms-estante quando precisa (`withUsers`). Isso permite trocar ou escalar um serviço
sem mexer no outro e usar o banco que faz mais sentido (PostgreSQL com `ON CONFLICT` e `xmax` para a
recomendação semanal). O preço é a consistência entre bancos: ver as limitações.

### 3.5 FrankenPHP no ms-estante

O `php artisan serve` é um servidor de desenvolvimento. Em produção, o ms-estante roda no
**FrankenPHP**: o servidor Caddy com o PHP embutido, num processo só (sem php-fpm + Nginx +
supervisor no mesmo container), como `www-data`, com `php.ini` de produção e OPcache. Rotas e
configuração ficam em cache (`php artisan optimize`) na subida.

### 3.6 Healthchecks e ordem de subida

Todo serviço tem `/health`; o ms-estante e o ms-social testam o próprio banco (503 se ele cair). O
compose usa `depends_on: condition: service_healthy`:

```
mysql ─┐
       ├─► ms-estante ─► ms-social ─┐
postgres ───────────────────────────┤
frontend ───────────────────────────┴─► gateway
```

O ms-social responde `status: "degraded"` (ainda 200) quando o ms-estante está fora: o processo está
saudável, e as rotas que dependem do outro serviço devolvem 502 até ele voltar. O gateway usa o DNS
do Docker a cada requisição (`resolver 127.0.0.11`), então sobe mesmo se um serviço reiniciar
depois.

## 4. Limitações conhecidas

- **Logout com atraso no ms-social** (até 60 s): ver 3.3.
- **Consistência entre bancos.** Apagar um usuário no ms-estante não apaga seguidores e
  recomendações dele no ms-social: não há eventos entre os serviços. Hoje não existe exclusão de
  conta pelo app; a limpeza dos testes ponta a ponta apaga os dois lados de propósito
  (`e2e/global-teardown.ts`).
- **Dependência do Deezer.** Sem o Deezer, a busca e o detalhe de álbuns não funcionam (só o que já
  está no cache de 10 min), e só dá para adicionar disco mandando título, artista, gênero e capa. A estante, as
  opiniões e todo o ms-social continuam funcionando, porque os dados do álbum foram copiados.
- **Dependência do ms-estante.** Se ele cair, o ms-social só atende quem está no cache de
  autenticação, e mesmo assim feed, compatibilidade e nomes falham (502).
- **Token no `localStorage`.** Simples para uma SPA, mas exposto a XSS se algum dia entrar conteúdo
  sem escape. Os tokens do Sanctum **não expiram** (`expiration: null`): valem até o logout.
- **Compatibilidade só por artistas e gêneros.** O handoff de design sugeria também considerar a
  proximidade das notas; isso não foi implementado. Gêneros vêm do Deezer e podem ser amplos ("Pop").
- **Uma semana para todo mundo.** A virada da semana segue um fuso só (`America/Sao_Paulo`), não o
  de cada usuário.
- **Sem HTTPS no compose.** Em produção, o TLS ficaria num proxy ou balanceador na frente do gateway.
- **Sem paginação no feed e no histórico** além dos limites (100 opiniões, 52 semanas).
- **Cache e limites por instância.** O cache do Deezer e os contadores de limite de tentativas ficam
  no disco do container do ms-estante; com mais de uma réplica, seria preciso um Redis.

## 5. Rotas sem tela (de propósito)

Toda rota que faz sentido para o usuário tem tela. Estas ficaram de fora de propósito:

| Rota | Por quê |
|---|---|
| `GET /api/estante/deezer/albums/{id}/tracks` | O detalhe do álbum (`/deezer/albums/{id}`) já traz as faixas. Fica para clientes que só querem as faixas. |
| `GET /api/estante/discs/{id}` e `GET /api/estante/opinions/{id}` | Leitura de um item só, parte do CRUD REST. As telas usam as listas com filtro (`?deezer_album_id=`, `?disc_id=`). |
| `GET /api/social/recommendations/friends?week=AAAA-MM-DD` | O parâmetro `week` permite ver uma semana específica; a tela usa a semana atual e o `/history`, que já agrupa as anteriores. |
| `GET /api/social/compatibility/{a}/{b}` | Compara duas pessoas quaisquer. Na interface, só faz sentido comparar a si mesmo com alguém (`/compatibility/{id}`). |
| `GET /health` (todos) e `/api/estante/internal/*` | Uso de infraestrutura (healthchecks) e de serviço para serviço. |
