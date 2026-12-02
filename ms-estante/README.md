# ms-estante

Microsserviço da estante (Laravel 13 + MySQL + Sanctum). Responsável: **Julia**.

Cuida de usuários e autenticação, do proxy do Deezer, dos discos da estante e das opiniões.
As rotas e o modo de subir o projeto estão no README da raiz.

## Rodar fora do Docker (opcional)

```bash
cp .env.example .env        # ajuste DB_* (ou use DB_CONNECTION=sqlite)
composer install
php artisan key:generate
php artisan migrate --seed
php artisan serve
```

## Estrutura

- `app/Services/DeezerClient.php`: cliente do Deezer com cache e respostas normalizadas
- `app/Http/Controllers/Api/`: Auth, Deezer, Disc, Opinion, User e Internal (para o ms-social)
- `app/Http/Requests/`: validação (Form Requests)
- `app/Http/Resources/`: formato JSON das respostas
- `app/Policies/`: só o dono edita ou apaga disco e opinião
- `database/seeders/DemoSeeder.php`: usuários de exemplo (senha `password`)
