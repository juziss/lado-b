# Lado B: requisitos

## 1. Área de negócio e problema

**Área:** música e redes sociais de nicho, mais especificamente colecionadores e ouvintes de discos.

**Problema.** Quem gosta de discos costuma guardar a coleção numa planilha, num app de streaming ou
só na memória, e conversa sobre música em grupos de mensagem, onde as dicas se perdem. Falta um lugar
que junte três coisas:

1. **Organizar a coleção**: quais discos a pessoa tem ou ama, com nota, favorito e gênero.
2. **Registrar opiniões** sobre cada disco e ler o que os amigos acharam do mesmo álbum.
3. **Trocar recomendações** de forma leve e com ritmo (um disco por semana, com um bilhete dizendo
   por quê) e saber **o quanto o gosto de duas pessoas combina**.

**Solução.** O Lado B é uma **estante de discos social**. O catálogo vem do Deezer (busca, capas,
faixas e prévias de 30 s), então ninguém precisa cadastrar álbum na mão. Cada pessoa monta a
própria estante, dá notas e opina; segue amigos, vê o feed de opiniões deles, deixa uma recomendação
por semana e compara estantes pela compatibilidade.

**Atores:** visitante (sem conta) e usuário autenticado. Não há perfil de administrador.

## 2. Requisitos funcionais

Legenda do serviço: **E** = `ms-estante` (Laravel + MySQL), **S** = `ms-social` (Node + PostgreSQL),
**F** = só no frontend. O frontend chama os dois serviços sempre pelo gateway.

| Código | Requisito | Serviço | Rota(s) principal(is) |
|---|---|---|---|
| RF01 | Criar conta com nome, e-mail e senha (com confirmação). Já entra logado. | E | `POST /auth/register` |
| RF02 | Entrar com e-mail e senha e receber um token de acesso. | E | `POST /auth/login` |
| RF03 | Sair, invalidando o token usado. | E | `POST /auth/logout` |
| RF04 | Ver os próprios dados (nome, e-mail, número de discos e opiniões). | E | `GET /auth/me` |
| RF05 | Buscar álbuns no catálogo do Deezer por nome do álbum ou do artista. | E | `GET /deezer/search` |
| RF06 | Ver o detalhe de um álbum: capa, artista, gêneros, ano, gravadora e faixas com duração. | E | `GET /deezer/albums/{id}` |
| RF07 | Ouvir a prévia de 30 s de uma faixa num mini player que segue aberto entre as telas; o vinil gira enquanto toca. | F (URL da prévia vem de E) | — |
| RF08 | Adicionar um álbum à estante (pela busca ou pelo detalhe). | E | `POST /discs` |
| RF09 | Ver a estante com busca, filtro "só favoritos" e ordenação (recentes, maior nota, título, artista). | E | `GET /discs` |
| RF10 | Dar nota de 1 a 5 (ou tirar a nota), favoritar e corrigir o gênero de um disco. | E | `PATCH /discs/{id}` |
| RF11 | Tirar um disco da estante. | E | `DELETE /discs/{id}` |
| RF12 | Publicar uma opinião sobre um disco da própria estante. | E | `POST /opinions` |
| RF13 | Editar e apagar as próprias opiniões. | E | `PATCH/DELETE /opinions/{id}` |
| RF14 | Ler as opiniões de todas as pessoas sobre um álbum, na página dele. | E | `GET /opinions?deezer_album_id=` |
| RF15 | Buscar pessoas pelo nome. | E | `GET /users?search=` |
| RF16 | Ver o perfil público de alguém: estante, contagens, seguidores e recomendações recentes. | E + S | `GET /users/{id}`, `/users/{id}/discs`, `GET /follows/status/{id}`, `GET /recommendations/users/{id}` |
| RF17 | Seguir e deixar de seguir uma pessoa. | S | `POST/DELETE /follows/{id}` |
| RF18 | Ver quem eu sigo e quem me segue (com "seguir de volta"). | S | `GET /follows/following`, `GET /follows/followers` |
| RF19 | Ver o feed com as opiniões mais recentes de quem eu sigo. | S (dados de E) | `GET /feed` |
| RF20 | Definir, trocar e retirar a minha recomendação da semana, com um bilhete opcional. | S | `POST /recommendations`, `GET/DELETE /recommendations/me/current` |
| RF21 | Ver as recomendações desta semana de quem eu sigo. | S | `GET /recommendations/friends` |
| RF22 | Ver o histórico de recomendações das semanas anteriores (minhas e de quem eu sigo). | S | `GET /recommendations/history` |
| RF23 | Ver a compatibilidade com outra pessoa: percentual, artistas e gêneros em comum. | S (dados de E) | `GET /compatibility/{id}` |

As rotas estão sem o prefixo do gateway: as do ms-estante ficam em `/api/estante/...` e as do
ms-social em `/api/social/...`.

## 3. Regras de negócio

| Código | Regra | Onde é garantida |
|---|---|---|
| RN01 | **Uma recomendação por pessoa por semana.** A semana começa na segunda-feira, no fuso `America/Sao_Paulo` (`WEEK_TIMEZONE`). Recomendar de novo na mesma semana **substitui** a anterior (responde 200 em vez de 201). Só dá para recomendar na semana atual; as passadas viram histórico. | S: `UNIQUE (user_id, week_start)` + `INSERT ... ON CONFLICT DO UPDATE`; `services/week.ts` |
| RN02 | **Disco único por usuário.** O mesmo álbum do Deezer não entra duas vezes na mesma estante ("Esse álbum já está na sua estante.", 422). Pessoas diferentes podem ter o mesmo álbum. | E: `UNIQUE (user_id, deezer_album_id)` + validação em `StoreDiscRequest` |
| RN03 | **Só o dono edita ou remove um disco.** Outra pessoa recebe 403. | E: `DiscPolicy` |
| RN04 | **Só o autor edita ou apaga uma opinião.** Outra pessoa recebe 403. | E: `OpinionPolicy` |
| RN05 | **Só se opina sobre disco da própria estante** ("O disco precisa estar na sua estante.", 422). | E: `StoreOpinionRequest` |
| RN06 | Tirar um disco da estante apaga as opiniões sobre ele. | E: `cascadeOnDelete` |
| RN07 | A nota é um inteiro de 1 a 5 ou vazia. Opinião tem de 2 a 2.000 caracteres; o bilhete da recomendação, até 500. | E e S: validação |
| RN08 | **Compatibilidade** = índice de Jaccard (itens em comum ÷ itens no total) dos **artistas**, com peso 70%, mais o dos **gêneros**, com peso 30%, arredondado de 0 a 100. Se nenhuma das duas estantes tiver gênero, conta só artistas. A comparação ignora maiúsculas, acentos e espaços extras. | S: `services/compatibility.ts` |
| RN09 | Não dá para seguir a si mesmo (422). Seguir alguém que já sigo não dá erro (idempotente). | S: `routes/follows.ts` + `CHECK (follower_id <> followed_id)` |
| RN10 | O feed traz as 30 opiniões mais recentes (até 100 com `?limit=`) de quem eu sigo **no momento**. | S: `routes/feed.ts` |
| RN11 | O histórico de recomendações mostra as últimas 8 semanas (até 52 com `?weeks=`), sem a semana atual, de mim e de quem eu sigo hoje. | S: `GET /recommendations/history` |
| RN12 | E-mail único; senha de no mínimo 8 caracteres com confirmação. O e-mail de uma pessoa só aparece para ela mesma. | E: `RegisterRequest`, `UserResource` |
| RN13 | Login errado não diz se o e-mail existe: a mensagem é sempre "E-mail ou senha inválidos.". | E: `AuthController` |
| RN14 | Limites de uso: login, 10 tentativas por minuto por e-mail + IP; cadastro, 20 por minuto por IP; proxy do Deezer, 60 chamadas por minuto por usuário. | E: `AppServiceProvider`, `routes/api.php` |
| RN15 | Título, artista, gênero e capa são **copiados** do Deezer quando o disco entra na estante (e quando a recomendação é feita). Mudanças posteriores no Deezer não alteram o que já foi salvo; o gênero pode ser corrigido pelo dono. | E: `DiscController@store`; S: `POST /recommendations` |

## 4. Requisitos não funcionais

| Código | Requisito | Como é atendido |
|---|---|---|
| RNF01 | **Gateway como porta única.** O navegador só fala com uma origem e uma porta. | Nginx (`gateway/nginx.conf`): `/` → frontend, `/api/estante/*` → ms-estante, `/api/social/*` → ms-social. Sem CORS entre serviços. |
| RNF02 | **Rotas internas não são expostas.** | O gateway responde 404 para `/api/estante/internal/*`; no ms-estante elas ainda exigem o cabeçalho `X-Internal-Token` (403 sem ele). |
| RNF03 | **Banco por serviço.** Nenhum serviço lê o banco do outro. | ms-estante → MySQL 8.4; ms-social → PostgreSQL 17. Dados do outro serviço só por HTTP. |
| RNF04 | **Containers.** Tudo sobe com `docker compose up --build`, sem instalar nada além do Docker. | 6 containers: gateway (Nginx), frontend (Nginx com a SPA), ms-estante (FrankenPHP), ms-social (Node 24), mysql, postgres. Migrations e seed rodam sozinhos. |
| RNF05 | **Healthchecks** e ordem de subida. | Cada serviço tem `/health` (ms-estante e ms-social testam o próprio banco). O compose só sobe quem depende depois de o outro ficar *healthy*: bancos → ms-estante → ms-social → gateway. |
| RNF06 | **Autenticação por token.** | Token Bearer do Laravel Sanctum, emitido no login/cadastro e revogado no logout. O ms-social valida o token no ms-estante (`/auth/me`) e guarda o resultado por 60 s. |
| RNF07 | **Segurança.** | Senhas com bcrypt; nenhum `.env` versionado; `APP_ENV=production` e `APP_DEBUG=false` por padrão; ms-estante e ms-social rodam sem root; limites de tentativas (RN14). |
| RNF08 | **Desempenho.** | Cache de 10 min das respostas do Deezer; OPcache no PHP; o frontend é estático, servido pelo Nginx. |
| RNF09 | **Usabilidade e acessibilidade.** | Responsivo de 390 a 1440 px (menu fixo, trilho ou gaveta); alvos de toque de 44 px; `prefers-reduced-motion`; rótulos ARIA (estrelas, player, menu); textos em pt-BR. |
| RNF10 | **Testabilidade.** | 37 testes de feature no ms-estante (Deezer falso), 9 testes unitários no ms-social e 23 testes ponta a ponta (Playwright) contra o compose, inclusive em 1024 e 390 px. |
