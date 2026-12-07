# Lado B: integrações com serviços externos

O Lado B fala com dois serviços externos (SaaS), além do Deezer:

| Serviço externo | Quem usa | Para quê |
|---|---|---|
| **Supabase Database** (Postgres gerenciado) | ms-social e ms-pagamentos | Banco dos seguidores/recomendações (schema `public`) e das doações (schema `pagamentos`) |
| **Supabase Storage** | ms-estante | Fotos de perfil dos usuários (bucket público `avatars`) |
| **Asaas** (sandbox) | ms-pagamentos (microsserviço novo) | Doação via PIX: cliente, cobrança, QR Code, confirmação e webhook |

Tudo é **opcional**: sem as chaves no `.env`, o app sobe como antes (Postgres local) e só as
telas novas avisam que a integração não está configurada. A tela **Integrações** (menu lateral)
mostra o estado de cada uma em tempo real.

## 1. Arquitetura

```mermaid
flowchart LR
    browser([Navegador])

    subgraph compose[docker compose]
        gateway["gateway<br/>Nginx :8080"]
        frontend["frontend<br/>SPA React"]
        estante["ms-estante<br/>Laravel :8000"]
        social["ms-social<br/>Node :3000"]
        pagamentos["ms-pagamentos<br/>Node :3001"]
        mysql[("MySQL<br/>usuários, discos,<br/>opiniões")]
    end

    subgraph supabase[Supabase]
        sbdb[("Postgres<br/>public: follows, recomendações<br/>pagamentos: clientes, doações, webhooks")]
        sbstorage[["Storage<br/>bucket avatars"]]
    end

    asaas[(Asaas sandbox<br/>api-sandbox.asaas.com/v3)]
    deezer[(api.deezer.com)]

    browser --> gateway
    gateway -->|"/"| frontend
    gateway -->|"/api/estante/*"| estante
    gateway -->|"/api/social/*"| social
    gateway -->|"/api/pagamentos/*"| pagamentos

    estante --> mysql
    estante -->|"REST + chave secreta"| sbstorage
    estante --> deezer
    social -->|"TLS, Session pooler"| sbdb
    pagamentos -->|"TLS, Session pooler"| sbdb
    pagamentos -->|"REST, access_token"| asaas
    asaas -. "webhook PAYMENT_RECEIVED<br/>(precisa de URL pública)" .-> gateway

    social -->|"valida token"| estante
    pagamentos -->|"valida token, nomes"| estante
    browser -. "foto direto do CDN público" .-> sbstorage
```

Princípios mantidos:

- **Banco por serviço.** ms-social e ms-pagamentos podem usar o mesmo servidor Postgres do
  Supabase, mas cada um tem seu schema (`public` e `pagamentos`) e nenhum lê as tabelas do outro.
- **Segredos só no servidor.** A chave secreta do Supabase fica no ms-estante; a chave do Asaas, no
  ms-pagamentos. O navegador nunca vê nenhuma das duas.
- **Usuário único no ms-estante.** O ms-pagamentos, como o ms-social, não tem usuários próprios: valida
  o Bearer em `GET /api/auth/me` e busca nomes em `/api/internal/users`.

## 2. Supabase

### 2.1 Criar o projeto (uma vez)

1. Crie uma conta em <https://supabase.com> e um projeto novo (plano gratuito). Região sugerida:
   **South America (São Paulo)**. Anote a **senha do banco** que você definir.
2. **Banco:** botão **Connect** (topo do painel) → aba **Connection String** → **Session pooler**.
   Copie a URL e troque `[YOUR-PASSWORD]` pela senha do banco.
   - Use o **Session pooler** (porta 5432 em `*.pooler.supabase.com`): ele funciona por IPv4. A
     conexão "Direct" (`db.<ref>.supabase.co`) é só IPv6 e costuma falhar dentro do Docker no Windows.
3. **Storage:** Project Settings → **API Keys**. Copie a **URL do projeto**
   (`https://<ref>.supabase.co`) e a chave **secreta** (`service_role` ou `sb_secret_...`).
   O bucket `avatars` é criado sozinho no primeiro upload (público, até 2 MB, só imagens).

### 2.2 Configurar

No `.env` da raiz:

```env
SUPABASE_DATABASE_URL=postgresql://postgres.<ref>:<senha>@aws-0-sa-east-1.pooler.supabase.com:5432/postgres
SUPABASE_URL=https://<ref>.supabase.co
SUPABASE_SERVICE_KEY=<chave secreta>
```

Ao subir, o ms-social e o ms-pagamentos rodam as próprias migrations no Supabase. Dá para ver as
tabelas no **Table Editor** (schema `public`: `follows`, `weekly_recommendations`; schema
`pagamentos`: `clientes`, `doacoes`, `webhook_eventos`).

### 2.3 Como foi feito

**Banco (ms-social e ms-pagamentos)** — `src/config.ts` e `src/db.ts`:

- Se o `DATABASE_URL` aponta para `*.supabase.com`, liga TLS (`ssl: { rejectUnauthorized: false }`)
  e reduz o pool (5 e 3 conexões), porque o pooler gratuito tem limite de conexões.
- O `/health` informa `database_provider: "supabase"` ou `"local"`.
- Migration `003_row_level_security` no ms-social: no Supabase, tabelas do schema `public` ficam
  expostas pela API REST automática (PostgREST) para quem tiver a chave pública. Com RLS ligado e
  nenhuma policy, essa porta fica fechada; o ms-social continua acessando porque é o dono das tabelas.
  O schema `pagamentos` não é exposto por essa API.

**Storage (ms-estante)** — `app/Services/SupabaseStorage.php`, no mesmo estilo do `DeezerClient`:

| Chamada | Quando |
|---|---|
| `POST {url}/storage/v1/object/avatars/users/{id}/{uuid}.png` (cabeçalho `x-upsert`) | enviar a foto |
| `POST {url}/storage/v1/bucket` | primeira vez, se o bucket não existe |
| `DELETE {url}/storage/v1/object/avatars/...` | trocar ou remover a foto (apaga a anterior) |
| `GET {url}/storage/v1/object/public/avatars/...` | o navegador baixa a foto direto, sem chave |

Rotas novas no ms-estante (pelo gateway, `/api/estante/...`):

| Rota | O que faz |
|---|---|
| `POST /me/avatar` (multipart, campo `avatar`, jpg/png/webp até 2 MB) | envia ao Supabase e salva `users.avatar_url` |
| `DELETE /me/avatar` | apaga do Supabase e limpa `avatar_url` |

`avatar_url` passou a aparecer em `/auth/me`, `/users/{id}` e `/internal/users` (então o ms-social e
o ms-pagamentos recebem a foto junto com o nome). Erros: sem chaves → **503**; Supabase fora → **502**.
Testes: `ms-estante/tests/Feature/AvatarTest.php` (API do Supabase falsa com `Http::fake`).

## 3. Asaas (sandbox)

### 3.1 Criar a conta (uma vez)

1. Crie uma conta em <https://sandbox.asaas.com> (é separada da conta de produção; nada é cobrado).
2. **Integrações → Chaves de API** → gere uma chave. Ela começa com `$aact_hmlg_`.
3. (Recomendado) **Pix → Minhas chaves** → cadastre uma **chave aleatória**. Sem chave Pix, o
   sandbox pode não gerar o QR Code; a doação é criada mesmo assim e a simulação de pagamento
   funciona.

### 3.2 Configurar

No `.env` da raiz, **com aspas simples** (o `$` do começo seria lido como variável pelo compose):

```env
ASAAS_API_URL=https://api-sandbox.asaas.com/v3
ASAAS_API_KEY='$aact_hmlg_000...'
```

Se a chave chegar sem o `$`, o ms-pagamentos devolve o `$` sozinho (`normalizeAsaasKey`).

### 3.3 O fluxo de uma doação

```mermaid
sequenceDiagram
    autonumber
    participant B as Navegador (tela Apoiar)
    participant G as gateway
    participant P as ms-pagamentos
    participant E as ms-estante
    participant A as Asaas sandbox
    participant D as Postgres (Supabase)

    B->>G: POST /api/pagamentos/doacoes {valor, cpf_cnpj, mensagem}
    G->>P: POST /doacoes (Bearer)
    P->>E: GET /api/auth/me (valida o token)
    E-->>P: {id, name, email}
    alt primeira doação do usuário
        P->>A: POST /v3/customers {name, cpfCnpj, email}
        A-->>P: {id: cus_...}
        P->>D: INSERT pagamentos.clientes
    end
    P->>A: POST /v3/payments {customer, billingType: PIX, value, dueDate}
    A-->>P: {id: pay_..., status: PENDING, invoiceUrl}
    P->>A: GET /v3/payments/pay_.../pixQrCode
    A-->>P: {encodedImage, payload, expirationDate}
    P->>D: INSERT pagamentos.doacoes
    P-->>B: 201 {situacao: pendente, pix: {qrcode, copia e cola}}

    loop a cada 5 s, enquanto pendente
        B->>P: GET /doacoes/{id}
        P->>A: GET /v3/payments/pay_...
        P->>D: UPDATE status (se mudou)
        P-->>B: {situacao}
    end

    Note over B,A: Demonstração: botão "Simular pagamento (sandbox)"
    B->>P: POST /doacoes/{id}/simular-pagamento
    P->>A: POST /v3/payments/pay_.../receiveInCash
    A-->>P: {status: RECEIVED_IN_CASH}
    P-->>B: {situacao: paga}

    opt webhook (com URL pública)
        A->>G: POST /api/pagamentos/webhooks/asaas (asaas-access-token)
        G->>P: POST /webhooks/asaas
        P->>D: evento já visto? senão UPDATE status + INSERT webhook_eventos
        P-->>A: 200 {received: true}
    end
```

### 3.4 Rotas do ms-pagamentos (pelo gateway, `/api/pagamentos/...`)

| Rota | Auth | O que faz |
|---|---|---|
| `GET /health` | — | banco e se a chave do Asaas existe (usado pelo healthcheck) |
| `GET /status` | — | testa a chave no Asaas (cache de 30 s), ambiente, webhook |
| `POST /doacoes` | Bearer | cria cliente (1ª vez) + cobrança. `forma_pagamento`: `PIX` (devolve QR Code) ou `CREDIT_CARD` (devolve o link do checkout do Asaas) |
| `GET /doacoes` | Bearer | minhas doações |
| `GET /doacoes/{id}` | Bearer | detalhe; se pendente, consulta o Asaas (polling) |
| `POST /doacoes/{id}/simular-pagamento` | Bearer | **só no sandbox**: marca como paga no Asaas |
| `GET /apoiadores` | Bearer | mural: soma das doações pagas por pessoa, com nome e foto |
| `POST /webhooks/asaas` | `asaas-access-token` | recebe eventos do Asaas (idempotente) |

Decisões:

- **Cartão pelo checkout do Asaas.** Na doação por cartão, o ms-pagamentos cria a cobrança com
  `billingType: CREDIT_CARD` e devolve a `invoiceUrl`; a pessoa digita o cartão na página do Asaas.
  Os dados do cartão **nunca passam pelo Lado B**, então o app fica fora do escopo pesado do PCI-DSS
  (a norma de segurança de cartões). No sandbox, o cartão de teste é `4444 4444 4444 4444`. Quando o
  Asaas aprova, a cobrança vira `CONFIRMED`, que o app trata como paga; o status chega pelo polling
  (ou pelo webhook, se configurado). Cartão pode passar por `AWAITING_RISK_ANALYSIS`, e o polling
  continua nesse caso.
- **Polling + webhook.** O webhook é o jeito "certo" de saber que o PIX foi pago, mas o Asaas precisa
  alcançar uma URL pública, e `localhost` não é. Por isso o detalhe da doação também consulta o
  Asaas enquanto ela está pendente: a demonstração funciona sem túnel, e com túnel os dois caminhos
  convivem.
- **Idempotência do webhook.** O Asaas entrega "pelo menos uma vez". Cada evento (`evt_...`) é
  gravado em `pagamentos.webhook_eventos` **depois** de aplicado: se a atualização falhar, o
  ms-pagamentos responde 500 e o Asaas reenvia; se o evento repetir, só recebe 200.
- **Ordem dos eventos.** Um `PAYMENT_CREATED` atrasado não "despaga" uma doação já paga.
- **Token do webhook** comparado em tempo constante (`safeEqual`).
- **Simulação só no sandbox.** A rota `simular-pagamento` responde 403 se `ASAAS_API_URL` não for o
  sandbox. Ela usa `receiveInCash`, que no Asaas vira `RECEIVED_IN_CASH` e dispara `PAYMENT_RECEIVED`.
- **CPF/CNPJ validado antes** (dígitos verificadores), para o erro aparecer em português e sem ida ao
  Asaas. A tela tem um botão que gera um CPF de teste válido.
- Erros do Asaas viram HTTP coerente: validação (400) → **422** com a mensagem do Asaas; chave
  recusada ou Asaas fora → **502**; sem chave → **503**.

### 3.5 Webhook (opcional)

1. Gere um token aleatório de 32+ caracteres e coloque em `ASAAS_WEBHOOK_TOKEN` no `.env`.
2. Exponha o gateway com um túnel, por exemplo: `cloudflared tunnel --url http://localhost:8080`
   (ou `ngrok http 8080`).
3. No sandbox: **Integrações → Webhooks → Adicionar**. URL:
   `https://<seu-tunel>/api/pagamentos/webhooks/asaas`, mesmo token, eventos de **Cobranças**.

## 4. Roteiro de demonstração

1. `docker compose up --build` e abra <http://localhost:8080>. Entre com `ana@ladob.test` / `password`.
2. **Integrações**: mostre o ms-social com `database_provider = supabase`, o Storage configurado e
   o Asaas `ok` / `sandbox`.
3. **Perfil → Adicionar foto**: a foto aparece; no painel do Supabase, **Storage → avatars** mostra o
   arquivo em `users/1/...`.
4. **Amigos**: siga alguém; no Supabase, **Table Editor → follows** mostra a linha nova.
5. **Apoiar**: R$ 10, "Gerar CPF de teste", **Gerar PIX** → QR Code e copia-e-cola. No sandbox do
   Asaas, **Cobranças** mostra a cobrança. Clique em **Simular pagamento** → vira **Paga** e entra no
   **Mural de apoiadores**. No Supabase, `pagamentos.doacoes` mostra `RECEIVED_IN_CASH`.
6. **Apoiar → Cartão de crédito**: **Continuar para o cartão** → **Pagar com cartão no Asaas** abre o
   checkout. Pague com `4444 4444 4444 4444` (validade futura, qualquer CVV). Volte para a aba do
   Lado B: em até 5 s a doação vira **Paga** (status `CONFIRMED`).

## 5. Limitações

- **Dados em lugares diferentes.** Com o Supabase, os dados do ms-social e do ms-pagamentos
  **sobrevivem** a `docker compose down -v`, mas os usuários (MySQL local) não. Os ids dos usuários de
  exemplo (1, 2, 3) voltam iguais, então a demonstração continua coerente; usuários criados à mão e
  apagados podem deixar seguidores/doações órfãos no Supabase.
- **TLS sem verificar a CA** no Postgres do Supabase (`rejectUnauthorized: false`): suficiente para o
  trabalho; em produção, use o certificado do Supabase.
- **Cliente Asaas por usuário** é criado uma vez com o primeiro CPF informado; os próximos CPFs são
  ignorados.
- **Webhook** só chega com URL pública (túnel); sem ele, o status vem do polling. Isso vale para PIX e
  para cartão: o webhook só avisa, não é ele que aprova o pagamento.
- **A fatura do Asaas mostra os dados cadastrados na conta do sandbox** (nome, documento, endereço).
  Para apresentar, use dados de teste nesse cadastro.
