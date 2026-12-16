# Calce

Gestor de postulaciones para buscar empleo en TI en Chile. Compara el texto de una oferta con el perfil de la persona, sugiere un CV ya guardado que sirva, genera el CV en PDF y lleva el estado de cada postulación. Es un proyecto personal que también sirve de portafolio, así que importa que el código sea claro, probado y explicable en una entrevista.

## Comandos

Docker debe estar encendido: las pruebas de integración usan Testcontainers.

    docker compose up -d        # PostgreSQL local (puerto 5432)
    mvn clean verify            # compila y corre todas las pruebas (25 hoy)
    mvn spring-boot:run         # backend en 127.0.0.1:8080

    cd extension                # requiere Node 22
    npm ci && npm test          # 6 pruebas
    npm run build               # genera dist/ (Chrome) y dist-firefox/ (Firefox)

Si el backend dice `Connection refused` en el puerto 5432, falta `docker compose up -d`.

## Estructura

- `src/main/java/cl/calce/` — `modelo` (entidades JPA), `repositorio`, `comparacion` (lógica pura, sin Spring), `servicio` (reglas de negocio y PDF), `api` (controlador, DTO y errores).
- `src/main/resources/db/migration/` — esquema con Flyway (V1, V2). Hibernate solo valida (`ddl-auto: validate`). Todo cambio de esquema va en una migración nueva; nunca se edita una ya aplicada.
- `extension/` — React + TypeScript + Vite. Una sola base de código para Chrome (`dist`) y Firefox (`dist-firefox`, adaptada por `firefox.mjs`).
- `.github/workflows/ci.yml` — CI del backend y de la extensión.

## Decisiones que no se deben deshacer

- **Nunca inventar habilidades.** Un CV solo puede declarar lo que está en el perfil (`CalceService.guardarCv` rechaza lo contrario con 409). Si una oferta pide algo que no está en el perfil, se pregunta; no se agrega.
- El contenido de cada CV se guarda como JSON (`JSONB`) y todos los CV usan la misma plantilla (`PlantillaCv`, `GeneradorPdf`). El PDF se genera al pedirlo, pero el PDF que se envió a una empresa se guarda tal cual en la postulación.
- Un CV es reutilizable solo si cubre todo lo que la oferta pide y el candidato tiene, y fue hecho con la versión actual del perfil. Al cambiar el perfil sube su versión y los CV anteriores quedan como desactualizados.
- Tipos de CV: `QA`, `FULLSTACK` y `GENERAL` (enum `BaseCv` y restricción en la base de datos; deben cambiar juntos).
- El extractor de requisitos usa un catálogo de tecnologías, sin IA. Sus límites están en el README.
- El backend escucha solo en 127.0.0.1 y todavía no tiene autenticación. No exponerlo a la red sin agregarla.
- Firefox ignora los permisos de host con puerto, por eso `firefox.mjs` usa `http://127.0.0.1/*`. La versión de Chrome sí lleva `:8080`.

## Datos personales

El teléfono, el correo y el contenido real de los CV están en `~/calce-datos/`, **fuera de este repositorio**. Nunca agregarlos al repo, a los tests ni a los commits; las pruebas usan datos ficticios. Cuando se agregue la IA (Gemini), no se le envían los datos de contacto: la plantilla los agrega al generar el PDF.

## Convenciones

- Código, comentarios, mensajes de commit y textos de la interfaz en español.
- Una rama por cambio (`fase-5`, `cv-general`, etc.) y Pull Request hacia `main`. Antes de crear una rama: `git branch --show-current`. No usar `git push --force`.
- Todo cambio lleva pruebas, y el CI debe quedar en verde antes del merge. La lógica de negocio va en `comparacion` o `servicio`, no en los controladores.
- Las entidades no se exponen por la API; se usan los DTO de `Dtos.java`.

## Estado y siguiente paso

Hecho: modelo de datos, comparación, API, extensión (Chrome y Firefox), CV en PDF y seguimiento de postulaciones.

Siguiente: adaptar un CV con Gemini cuando ninguno de los guardados sirva, sin agregar nada que no esté en el perfil. Antes de construirlo conviene postular a algunas ofertas reales con la versión actual y ver qué hace falta.
