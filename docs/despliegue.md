# Desplegar Calce en Azure

El motor y las cuentas corren en Azure Container Apps (Brazil South, São Paulo, suscripción Azure for Students) y la base de datos en Neon (São Paulo). El despliegue es a mano. Ninguna contraseña va en el repositorio.

## Preparación (una vez)

Los comandos `az` se ejecutan en Cloud Shell (portal de Azure, ícono `>_`, Bash, sin almacenamiento), porque la universidad bloquea `az login --use-device-code`. Los de `docker` y `git`, en el equipo.

    az provider register --namespace Microsoft.App --wait
    az group create --name calce --location brazilsouth
    az containerapp env create --name calce --resource-group calce --location brazilsouth --logs-destination none

La suscripción de estudiante solo permite algunas regiones, y Chile Central no está entre ellas. Para verlas: `az policy assignment list --disable-scope-strict-match`. El grupo `calce` quedó creado en Chile Central; solo guarda la lista de recursos y no afecta dónde corre el servicio.

`--logs-destination none`: no se guarda ningún registro, como dice `PRIVACIDAD.md`. Para ver un fallo mientras ocurre: `az containerapp logs show --name calce --resource-group calce --follow`.

Azure creó el entorno en modo `Express` (se ve en `environmentMode`), con la misma cuota gratuita. Si un cambio de Azure da problemas, revisar primero sus [limitaciones](https://learn.microsoft.com/en-us/azure/container-apps/express-overview).

Crear además una alerta de presupuesto en el portal (Cost Management → Budgets).

## Publicar la imagen

La imagen va a GHCR y debe quedar pública (GitHub → Packages → calce → Package settings). No contiene secretos: solo el programa. La etiqueta es el commit, para saber qué está publicado y poder volver atrás.

    docker login ghcr.io -u PabloMery        # token clásico de GitHub con write:packages
    IMAGEN=ghcr.io/pablomery/calce:$(git rev-parse --short HEAD)
    docker buildx build --platform linux/amd64 --provenance=false --load -t $IMAGEN . && docker push $IMAGEN
    docker logout ghcr.io

Hay que usar `buildx` (paquete `docker-buildx`), no el constructor antiguo de Docker: ese mezcla formatos OCI y Docker en la misma imagen y Azure la rechazó con un error engañoso («Authentication failed when pulling container image»), aunque era pública. Con un solo formato funcionó.

## Crear el servicio (la primera vez)

Dirección actual: `https://calce.orangeflower-77048ba5.brazilsouth.azurecontainerapps.io`. Si se borra el entorno, cambia, y habría que recompilar la extensión.

Los datos de conexión salen de Neon (conexión directa, sin «pooler», porque Flyway la necesita). El proyecto de Neon es `calce` y la base también se llama `calce`; no usar `neondb`, que trae las tablas de Neon Auth. En Cloud Shell, escribir también `IMAGEN=` con la imagen publicada. `read` evita que la contraseña quede en el historial; pegar cada línea por separado:

    read -r  -p 'Host de Neon: ' DB_HOST
    read -r  -p 'Usuario: ' DB_USER
    read -rs -p 'Contraseña: ' DB_PASSWORD
    read -r  -p 'Client ID de Google: ' GOOGLE_CLIENT_ID

    az containerapp create --name calce --resource-group calce --environment calce \
      --image $IMAGEN --cpu 1 --memory 2Gi --min-replicas 0 --max-replicas 1 \
      --ingress external --target-port 8080 \
      --secrets "db-password=$DB_PASSWORD" \
      --env-vars SERVER_ADDRESS=0.0.0.0 CALCE_SOLOLOCAL=false CALCE_DETRASDEPROXY=true \
        "DB_URL=jdbc:postgresql://$DB_HOST/calce?sslmode=require" "DB_USER=$DB_USER" \
        DB_PASSWORD=secretref:db-password "GOOGLE_CLIENT_ID=$GOOGLE_CLIENT_ID" \
      --query properties.configuration.ingress.fqdn

- `--max-replicas 1` es obligatorio: el límite por IP se cuenta en memoria (`Limites`).
- `--min-replicas 0` apaga el servicio cuando nadie lo usa y así cabe en la cuota gratuita (180.000 vCPU-segundos al mes, unas 50 horas).

## Actualizar

Publicar la imagen nueva y luego:

    az containerapp update --name calce --resource-group calce --image $IMAGEN

Para volver atrás, el mismo comando con la etiqueta anterior.

## Códigos y borrado de cuentas en la nube

Desde el equipo, contra Neon, con las mismas variables (hay que volver a leerlas ahí):

    export DB_URL="jdbc:postgresql://$DB_HOST/calce?sslmode=require" DB_USER DB_PASSWORD
    docker compose run --rm --no-deps -e DB_URL -e DB_USER -e DB_PASSWORD app --crear-codigos=1
    docker compose run --rm --no-deps -e DB_URL -e DB_USER -e DB_PASSWORD app --borrar-cuenta=persona@ejemplo.cl

## Comprobar después de publicar

- `/api/perfil`, `/api/cvs` y `/api/postulaciones` responden 404.
- Una petición con `Origin: https://ejemplo.cl` recibe 403.
- La petición 301 de una IP en un minuto recibe 429, también si se inventa `X-Forwarded-For`.
- Tiempo de la primera petición con el servicio apagado: la meta es menos de 15 s.

### Resultado del 2026-12-25 (imagen `ea94230-2`)

- Rutas antiguas 404, origen ajeno 403, credencial falsa 401, cuerpo de 1,1 MB 413.
- Límite: 300 respuestas normales y 10 rechazos (429) de 310, también con `X-Forwarded-For` inventado. Cada red tiene su propia cuenta: al agotarla desde Cloud Shell, la de otro equipo no bajó.
- Arranque en frío: 12,0 y 12,2 s (2 mediciones, no las 20 del criterio 5). Encendido: p95 de 0,24 s en 20 comparaciones.
- Neon: solo `cuenta`, `codigo` y `flyway_schema_history`.
- Registros en vivo: 59 líneas, ninguna con datos del CV de prueba.
