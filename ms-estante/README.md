# ms-estante

Microsserviço da estante (Laravel 13 + MySQL + Sanctum). Responsável: **Julia**.

Cuida de usuários e autenticação, do proxy do Deezer, dos discos da estante e das opiniões.
As rotas e o modo de subir o projeto estão no README da raiz.

## No container

Roda em **FrankenPHP** (Caddy com o PHP embutido, um processo só, sem root), com `php.ini` de
produção e OPcache. Configuração em `docker/Caddyfile` e `docker/php.ini`. O `docker/entrypoint.sh`
roda as migrations e o seed e depois `frankenphp run`. Com argumentos, roda só o comando pedido:

```bash
docker compose run --rm ms-estante php artisan key:generate --show
```

## Testes

```bash
composer install
php artisan test
```

Testes de feature em `tests/Feature/` (autenticação, discos, opiniões, proxy do Deezer e rotas
internas), com SQLite em memória. O HTTP do Deezer é sempre falso (`tests/Concerns/FakesDeezer.php`).

## Rodar fora do Docker (opcional)

```bash
cp .env.example .env        # ajuste DB_* (ou use DB_CONNECTION=sqlite)
composer install
php artisan key:generate
php artisan migrate --seed
php artisan serve            # só para desenvolvimento; no container é o FrankenPHP
```

## Estrutura

- `app/Services/DeezerClient.php`: cliente do Deezer com cache e respostas normalizadas
- `app/Http/Controllers/Api/`: Auth, Deezer, Disc, Opinion, User e Internal (para o ms-social)
- `app/Http/Requests/`: validação (Form Requests)
- `app/Http/Resources/`: formato JSON das respostas
- `app/Policies/`: só o dono edita ou apaga disco e opinião
- `database/seeders/DemoSeeder.php`: usuários de exemplo (senha `password`)
