# Calce: conócete y arma tu CV

Gestor de postulaciones para empleos en TI. Compara una oferta con tu perfil, sugiere el CV más cercano, te ayuda a adaptarlo y lleva el estado de cada postulación.

| Comparar, en la barra lateral | Adaptar el CV, con vista previa |
|---|---|
| <picture><source media="(prefers-color-scheme: dark)" srcset="docs/panel-oscuro.png"><img src="docs/panel.png" width="230" alt="Panel de Calce: cumples 6 de 7 requisitos, y cada uno muestra si está en el CV más cercano"></picture> | <picture><source media="(prefers-color-scheme: dark)" srcset="docs/editor-oscuro.png"><img src="docs/editor.png" width="640" alt="Editor de CV: lo que pide la oferta, los campos del CV y la vista previa del PDF"></picture> |

*Datos ficticios.*

## Cómo funciona

```mermaid
flowchart LR
    O[Texto de la oferta] --> X[Extractor de requisitos]
    P[Tu perfil] --> C[Comparador]
    X --> C
    V[(Tus CV)] --> C
    C --> S[CV más cercano<br/>y qué le falta]
    S --> A[Adaptar en el editor]
    A --> D[PDF y postulación]
```

La extensión (React y TypeScript) guarda tu perfil, tus CV y tus postulaciones en su propio almacenamiento. Habla con un backend (Java 21 y Spring Boot) que solo calcula: compara, dibuja la vista previa y crea el PDF sin guardar nada. La base PostgreSQL guarda únicamente cuentas y códigos.

## Decisiones de diseño

- **Calce nunca agrega habilidades por ti.** Si tu CV menciona algo que no está en tu perfil, te avisa y puedes guardarlo, pero eso no cuenta al sugerir un CV.
- **Sin IA para comparar.** Un catálogo con expresiones regulares es gratis, inmediato y explicable: siempre se sabe por qué se detectó un requisito.
- **La sugerencia explica su motivo.** Gana el CV que menciona más de lo que cumples; en empate, el que corresponde al tipo de cargo (pruebas, desarrollo u otro), luego el más enfocado y el más nuevo.
- **Adaptar crea una copia.** El CV base no cambia ni queda desactualizado. La copia toma el nombre del cargo, que se puede cambiar, y lo usa en el PDF.
- **El PDF enviado se guarda tal cual.** Aunque después edites el CV, sabes qué recibió cada empresa.
- **Una sola plantilla.** El backend dibuja la vista previa y el PDF con el mismo código.
- **Pruebas contra un PostgreSQL real,** con Testcontainers, en vez de una base simulada.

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
Tus datos (perfil, CV y postulaciones) viven en la extensión y se pierden al desinstalarla. En la pestaña Perfil puedes exportar un respaldo e importarlo después. Contiene tus CV y tus datos de contacto, así que guárdalo fuera del repositorio.

La base PostgreSQL guarda solo cuentas y códigos, en un volumen de Docker: `docker compose down -v` lo borra. Respáldala antes de aplicar una migración nueva.

    docker compose exec -T db pg_dump -U calce -Fc calce > ~/calce-respaldo.dump

Restaurar **reemplaza** las cuentas y los códigos actuales por los del respaldo:

    docker compose up -d db && docker compose stop app
    docker compose exec -T db pg_restore -U calce -d calce --clean --if-exists --single-transaction < ~/calce-respaldo.dump
    docker compose up -d

## API
| Método y ruta | Qué hace |
|---|---|
| POST `/api/motor/habilidades` | Lleva las habilidades a los nombres del catálogo |
| POST `/api/motor/comparaciones` | Compara con el perfil y los CV que vienen en la petición |
| POST `/api/motor/vista-previa` | Muestra un CV y lo que menciona fuera del perfil |
| POST `/api/motor/importar` | Ordena el texto pegado de un CV en un borrador de secciones (sin IA, sin inventar nada) |
| POST `/api/motor/pdf` | Crea el PDF de un CV |
| POST `/api/cuenta` | Dice si una cuenta de Google tiene el plan completo |
| POST `/api/cuenta/canje` | Canjea un código |
| POST `/api/cuenta/borrar` | Borra la cuenta de Google y los códigos que canjeó (204; también si no existía) |

Las rutas `/api/motor` no usan la base de datos ni guardan lo que reciben: junto con `/api/cuenta` son las únicas rutas del backend y las que se publicarán en la nube.

La extensión guarda el perfil, los CV, las postulaciones y los PDF enviados en su propio almacenamiento (`chrome.storage.local`). Se borran al desinstalarla, así que en la pestaña Perfil se puede guardar e importar un respaldo.

## Plan gratuito y códigos
Gratis se pueden guardar 2 CV adaptados; lo demás no tiene límite. Un código quita ese límite. Cada uno sirve una vez y queda ligado a una cuenta de Google.

Para crear códigos (se muestran solo esta vez; en la base queda su huella):

    docker compose run --rm app --crear-codigos=1

Para borrar a pedido una cuenta y sus códigos (imprime cuántas cuentas borró):

    docker compose run --rm app --borrar-cuenta=persona@ejemplo.cl

Para que se puedan canjear, una sola vez:
1. En Google Cloud, crea un proyecto y un cliente OAuth de tipo «Aplicación web». No requiere cuenta de facturación.
2. Agrega como URI de redirección la de la extensión: escribe `chrome.identity.getRedirectURL()` en su consola. Chrome y Firefox tienen una distinta. La de Firefox se deriva del id `calce@pablomery` y es `https://28c70fb54f474f69745a2b5605a36672cf9333f5.extensions.allizom.org/`.
3. Pon el identificador del cliente (no es secreto) en `.env` como `GOOGLE_CLIENT_ID=…` y en `extension/.env.local` como `VITE_GOOGLE_CLIENT_ID=…`; luego vuelve a compilar ambos. El secreto del cliente no se usa y no hay que guardarlo.
4. Deja la pantalla de consentimiento en modo «Prueba» y agrega como usuarios de prueba las cuentas que canjearán un código.

## Límites actuales
- El backend acepta hasta 300 peticiones por minuto por IP (429) y cuerpos de hasta 1 MB (413). Se ajustan con `calce.limite-por-minuto` y `calce.cuerpo-maximo`; en la nube, `calce.solo-local=false` y `calce.detras-de-proxy=true`.
- Importar un CV desde texto ordena por títulos de sección, viñetas y fechas, sin IA: reconoce bien los formatos comunes, pero el borrador siempre se revisa antes de guardar. Nunca agrega texto que no estaba.
- El límite del plan gratuito se controla en la extensión, donde están los CV: quien la modifique puede saltárselo.
- Los datos no se sincronizan entre navegadores: se llevan con un respaldo. El archivo no está cifrado e incluye los datos de contacto.
- Un complemento temporal de Firefox puede perder sus datos al cerrar el navegador: no sirve para el uso diario.
- El backend rechaza las peticiones hechas por sitios web, pero no tiene usuarios ni contraseñas: cualquier programa de tu equipo puede usarlo.
- El extractor solo reconoce las tecnologías de su catálogo y las habilidades de tu perfil, escritas igual.
- El aviso de habilidades fuera del perfil solo reconoce las del catálogo. Lo que el catálogo no conoce no se detecta, y tampoco la experiencia o los logros inventados.
- El catálogo se eligió contando lo que piden 600 ofertas de TI publicadas en Get on Board, más de la mitad en Chile (diciembre de 2026). Con él, las ofertas sin ningún requisito reconocido bajaron de 70 a 29. Quedan fuera palabras ambiguas, como Go, C, R o Cursor; si las agregas a tu perfil, se buscan igual.
- No distingue alternativas: en "React, Vue o similar" cuenta ambos.
- No distingue un requisito obligatorio de uno deseable, ni frases como "no se requiere Java".

## Extensión (Chrome y Firefox)
    cd extension
    npm ci && npm test && npm run build    # Node 22

Chrome: en `chrome://extensions`, modo de desarrollador, carga `extension/dist`.
Firefox: en `about:debugging`, carga `extension/dist-firefox/manifest.json` como complemento temporal.
El backend debe estar corriendo en 127.0.0.1:8080.

Para compilar contra otro backend (por ejemplo el de la nube): `VITE_API=https://calce.xyz.chilecentral.azurecontainerapps.io npm run build`, o escribe `VITE_API=…` en `extension/.env.local`. Solo se acepta `https://…` o una dirección local (`http://127.0.0.1[:puerto]`, `http://localhost[:puerto]`), sin ruta: el CV no puede viajar sin cifrar. La misma dirección fija los permisos de host de ambos manifiestos.

Para comparar, selecciona el texto de una oferta y elige **Comparar con Calce** en el menú del clic derecho, o pega el texto en la pestaña Oferta. Para crear o editar un CV, usa **Nuevo CV** o **Editar** en la pestaña CV: el editor se abre en una página completa. El panel sigue el tema claro u oscuro del navegador. Requiere Chrome 116 o Firefox 128.

## Privacidad

Qué datos usa Calce, dónde quedan y cómo borrarlos: [PRIVACIDAD.md](PRIVACIDAD.md).

## Licencia
Copyright © 2026 Pablo Mery. Todos los derechos reservados: el código se puede leer, pero no copiar, modificar ni usar en otro proyecto sin permiso (ver [LICENSE](LICENSE)).

Los componentes de terceros conservan sus licencias: la letra Archivo (SIL Open Font License, en `extension/public/fuentes/LICENCIA-OFL.txt`), Spring Boot y Flyway (Apache 2.0), openhtmltopdf (LGPL 2.1), React y Vite (MIT). Las demás dependencias están en `pom.xml` y `extension/package.json`.
