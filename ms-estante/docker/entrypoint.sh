#!/bin/sh
set -e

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

echo "[ms-estante] pronto na porta 8000"
exec php artisan serve --host=0.0.0.0 --port=8000 --no-reload
