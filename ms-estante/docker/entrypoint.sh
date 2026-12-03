#!/bin/sh
set -e

# Com argumentos, só roda o comando pedido (ex.: docker compose run --rm ms-estante php artisan key:generate --show).
if [ "$#" -gt 0 ]; then
  exec "$@"
fi

# Sem APP_KEY, gera uma temporária (a API usa tokens Sanctum, que não dependem dela).
if [ -z "$APP_KEY" ]; then
  APP_KEY="base64:$(head -c 32 /dev/urandom | base64)"
  export APP_KEY
  echo "[ms-estante] APP_KEY não definida; usando uma chave temporária."
fi

php artisan config:clear > /dev/null
php artisan migrate --force

if [ "${SEED_DEMO:-true}" = "true" ]; then
  php artisan db:seed --force
fi

php artisan optimize > /dev/null

echo "[ms-estante] FrankenPHP na porta 8000"
exec frankenphp run --config /etc/caddy/Caddyfile
