# =====================================================================
# Sistema de Reportes Institucionales - imagen para Railway
# Angular (frontend/) + CodeIgniter 4 (backend/) en un solo servicio:
#   https://dominio/        -> Angular (rutas como /login vuelven a index.html)
#   https://dominio/api/... -> CodeIgniter
# =====================================================================

# --- 1. Compilación de Angular --------------------------------------
FROM node:24-alpine AS frontend
WORKDIR /src/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npx ng build --configuration railway

# --- 2. Dependencias de CodeIgniter con Composer --------------------
FROM composer:2 AS vendor
WORKDIR /src
COPY backend/composer.json backend/composer.lock ./
RUN composer install --no-dev --prefer-dist --no-interaction --no-progress \
        --optimize-autoloader --no-scripts --ignore-platform-reqs

# --- 3. Servidor: PHP + Apache --------------------------------------
FROM php:8.4-apache

RUN apt-get update \
    && apt-get install -y --no-install-recommends libicu-dev \
    && docker-php-ext-install -j"$(nproc)" intl mysqli \
    && rm -rf /var/lib/apt/lists/* \
    && (a2dismod -f mpm_event mpm_worker || true) \
    && a2enmod mpm_prefork rewrite headers \
    && mv "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini"

COPY deploy/railway/php.ini "$PHP_INI_DIR/conf.d/zz-reportes.ini"
COPY deploy/railway/apache.conf /etc/apache2/sites-available/000-default.conf
COPY deploy/railway/iniciar.sh /usr/local/bin/iniciar.sh

WORKDIR /var/www/backend
COPY backend/ ./
COPY --from=vendor /src/vendor ./vendor
COPY --from=frontend /src/frontend/dist/railway/ ./public/

RUN rm -f .env \
    && rm -rf tests public/app \
    && sed -i 's/\r$//' /usr/local/bin/iniciar.sh \
    && chmod +x /usr/local/bin/iniciar.sh \
    && echo 'Listen ${PORT}' > /etc/apache2/ports.conf \
    && chown -R www-data:www-data writable

# Railway asigna PORT; 8080 solo es el valor por omisión para pruebas locales.
# Valores sin secretos. Las credenciales de MySQL (database_default_*), app_baseURL
# y SEMBRAR_DEMO se definen en las variables del servicio en Railway.
ENV PORT=8080 \
    CI_ENVIRONMENT=production \
    app_indexPage="" \
    app_appTimezone=America/Mexico_City \
    database_default_DBDriver=MySQLi \
    database_default_charset=utf8mb4 \
    database_default_DBCollat=utf8mb4_general_ci \
    database_default_numberNative=true \
    session_cookieName=reportes_session \
    session_expiration=7200 \
    cookie_secure=true \
    cookie_samesite=Lax \
    LOGIN_INTENTOS_MINUTO=10 \
    EVIDENCIAS_MAX_KB=5120 \
    EVIDENCIAS_MAX_ARCHIVOS=5 \
    EVIDENCIAS_DIR=uploads/evidencias
EXPOSE 8080

CMD ["iniciar.sh"]
