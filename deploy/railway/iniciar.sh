#!/bin/sh
# Arranque del contenedor en Railway.
set -e
cd /var/www/backend

# 1. Evidencias: el volumen persistente se monta en writable/uploads y llega
#    vacío y con dueño root; se crea la estructura de carpetas.
EVIDENCIAS="writable/${EVIDENCIAS_DIR:-uploads/evidencias}"
mkdir -p "$EVIDENCIAS" writable/cache writable/logs writable/session writable/debugbar
[ -f writable/uploads/index.html ] || cp writable/index.html writable/uploads/index.html

# 2. Base de datos: instala si está vacía o aplica solo migraciones pendientes.
#    Se reintenta porque MySQL puede tardar en aceptar conexiones tras un reinicio.
intento=1
until php spark db:preparar; do
    if [ "$intento" -ge 10 ]; then
        echo "ERROR: no se pudo preparar la base de datos tras $intento intentos." >&2
        exit 1
    fi
    echo "Reintentando la preparación de la base en 5 s (intento $intento)..." >&2
    intento=$((intento + 1))
    sleep 5
done

# 3. Permisos para Apache (www-data) sobre writable/, incluido el volumen.
chown -R www-data:www-data writable

# 4. Apache en primer plano, en el puerto que asigna Railway.
#    mod_php requiere mpm_prefork: se descarta cualquier otro MPM habilitado
#    (evita "AH00534: More than one MPM loaded").
rm -f /etc/apache2/mods-enabled/mpm_event.* /etc/apache2/mods-enabled/mpm_worker.*
apache2ctl -t
echo "Iniciando Apache en el puerto ${PORT}"
exec apache2-foreground
