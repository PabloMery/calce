# Calce: conócete y arma tu CV

Gestor de postulaciones para empleos en TI: compara una oferta con tu perfil, reutiliza CV ya creados y lleva el estado de cada postulación.

## Requisitos
Docker. Para desarrollar, también JDK 21 y Maven 3.9.

## Uso
    docker compose up -d --build     # base de datos y backend en 127.0.0.1:8080

Vuelve a encenderse solo cuando arranca Docker. Repite el comando después de actualizar el código.

## Desarrollo
    mvn verify                       # compila y corre las pruebas (Docker encendido)
    docker compose stop app          # libera el puerto 8080
    docker compose up -d db          # solo la base de datos
    mvn spring-boot:run              # backend con tus cambios

## Respaldo
Tus datos viven en un volumen de Docker: `docker compose down -v` los borra. El respaldo contiene tus CV, así que guárdalo fuera del repositorio.

    docker compose exec -T db pg_dump -U calce -Fc calce > ~/calce-respaldo.dump

Restaurar **reemplaza** los datos actuales por los del respaldo:

    docker compose up -d db && docker compose stop app
    docker compose exec -T db pg_restore -U calce -d calce --clean --if-exists --single-transaction < ~/calce-respaldo.dump
    docker compose up -d

## API
| Método y ruta | Qué hace |
|---|---|
| PUT / GET `/api/perfil` | Guarda o muestra tu perfil |
| POST `/api/comparaciones` | Compara una oferta sin guardarla |
| POST / GET `/api/cvs` | Crea o lista tus CV |
| GET / PUT `/api/cvs/{id}` | Muestra o edita un CV |
| POST `/api/cvs/vista-previa` | Muestra cómo se vería un CV, sin guardarlo |
| DELETE `/api/cvs/desactualizados` | Borra los CV desactualizados que ninguna postulación usa |
| POST / GET `/api/postulaciones` | Guarda o lista postulaciones |
| POST `/api/postulaciones/{id}/envio` | Registra el envío con su CV y PDF |
| GET `/api/cvs/{id}/pdf` | Descarga un CV en PDF |
| GET `/api/postulaciones/{id}/pdf` | Descarga el PDF que se envió |
| PUT `/api/postulaciones/{id}` | Corrige el cargo, la empresa y el enlace |
| PATCH `/api/postulaciones/{id}/estado` | ENTREVISTA, RECHAZADA o ACEPTADA |

## Límites actuales
- El backend rechaza las peticiones hechas por sitios web, pero no tiene usuarios ni contraseñas: cualquier programa de tu equipo puede usarlo.
- El extractor solo reconoce las tecnologías de su catálogo.
- Un CV se rechaza si su texto menciona una tecnología del catálogo que no está en el perfil; lo que el catálogo no conoce no se detecta.
- No distingue un requisito obligatorio de uno deseable, ni frases como "no se requiere Java".

## Extensión (Chrome y Firefox)
    cd extension
    npm ci && npm test && npm run build    # Node 22

Chrome: en `chrome://extensions`, modo de desarrollador, carga `extension/dist`.
Firefox: en `about:debugging`, carga `extension/dist-firefox/manifest.json` como complemento temporal.
El backend debe estar corriendo en 127.0.0.1:8080.

Para comparar, selecciona el texto de una oferta y elige **Comparar con Calce** en el menú del clic derecho, o pega el texto en la pestaña Oferta. Para crear o editar un CV, usa **Nuevo CV** o **Editar** en la pestaña CV: el editor se abre en una página completa. El panel sigue el tema claro u oscuro del navegador. Requiere Chrome 116 o Firefox 128.
