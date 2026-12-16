# Calce: conócete y arma tu CV

Gestor de postulaciones para empleos en TI: compara una oferta con tu perfil, reutiliza CV ya creados y lleva el estado de cada postulación.

## Requisitos
JDK 21, Maven 3.9 y Docker.

## Uso
    mvn verify                 # compila y corre las pruebas (Docker encendido)
    docker compose up -d       # base de datos local
    mvn spring-boot:run        # backend en 127.0.0.1:8080

## API
| Método y ruta | Qué hace |
|---|---|
| PUT / GET `/api/perfil` | Guarda o muestra tu perfil |
| POST `/api/comparaciones` | Compara una oferta sin guardarla |
| POST / GET `/api/cvs` | Registra o lista tus CV |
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

Para comparar, selecciona el texto de una oferta y elige **Comparar con Calce** en el menú del clic derecho, o pega el texto en la pestaña Oferta. El panel sigue el tema claro u oscuro del navegador. Requiere Chrome 116 o Firefox 128.
