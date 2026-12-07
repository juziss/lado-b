# ms-estante em produção: FrankenPHP (servidor Caddy com o PHP embutido).
# Um processo só, sem php-fpm + Nginx + supervisor dentro do container.
FROM dunglas/frankenphp:1-php8.5-alpine

# Extensão do MySQL e OPcache (curl, mbstring, openssl etc. já vêm na imagem).
RUN install-php-extensions pdo_mysql opcache \
    && cp "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini"
COPY docker/php.ini "$PHP_INI_DIR/conf.d/zz-ladob.ini"
COPY docker/Caddyfile /etc/caddy/Caddyfile

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

WORKDIR /var/www/html

# Dependências primeiro, para aproveitar o cache de camadas do Docker
COPY composer.json composer.lock ./
RUN composer install --no-dev --no-scripts --no-autoloader --prefer-dist --no-interaction

COPY . .

# resources/views: a API não tem views, mas o "php artisan optimize" falha se a pasta
# não existir (e o git não guarda pasta vazia).
RUN composer dump-autoload --optimize --classmap-authoritative --no-dev \
    && mkdir -p storage/framework/cache/data storage/framework/sessions storage/framework/views storage/logs bootstrap/cache resources/views \
    && chown -R www-data:www-data storage bootstrap/cache /config/caddy /data/caddy

# Sem root: a porta 8000 não exige privilégio.
USER www-data

EXPOSE 8000

ENTRYPOINT ["sh", "/var/www/html/docker/entrypoint.sh"]
