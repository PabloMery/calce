# Calce: conócete y arma tu CV

Calce es una extensión de navegador para buscar empleo en TI. Compara una oferta con lo que sabes hacer, te dice cuál de tus CV calza mejor y qué le falta, te ayuda a adaptarlo y lleva el estado de cada postulación.

**Estado:** la uso en mi propia búsqueda de empleo y se prepara una beta gratuita. Todavía no está publicada en las tiendas de extensiones.

| Comparar, en la barra lateral | Adaptar el CV, con vista previa |
|---|---|
| <picture><source media="(prefers-color-scheme: dark)" srcset="docs/panel-oscuro.png"><img src="docs/panel.png" width="230" alt="Panel de Calce: cumples 6 de 7 requisitos, y cada uno muestra si está en el CV más cercano"></picture> | <picture><source media="(prefers-color-scheme: dark)" srcset="docs/editor-oscuro.png"><img src="docs/editor.png" width="640" alt="Editor de CV: lo que pide la oferta, los campos del CV y la vista previa del PDF"></picture> |

*Datos ficticios.*

## Qué hace

- **Compara:** seleccionas el texto de una oferta en cualquier página, o lo pegas, y ves qué requisitos cumples y cuáles te faltan.
- **Sugiere un CV:** elige entre los que ya tienes el que mejor responde a la oferta, y explica qué le falta.
- **Adapta:** crea una copia del CV para esa oferta, con vista previa mientras escribes. El original no cambia.
- **Importa:** ordena en secciones el texto de un CV que ya tengas, para que lo revises antes de guardarlo.
- **Genera el PDF:** todos los CV usan la misma plantilla.
- **Sigue tus postulaciones:** guarda el estado de cada una y el PDF exacto que recibió la empresa.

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

| Parte | Qué hace | Tecnología |
|---|---|---|
| Extensión | Interfaz, y almacenamiento de tu perfil, CV y postulaciones | React, TypeScript y Vite; Chrome y Firefox con el mismo código |
| Motor | Compara, dibuja la vista previa y crea el PDF, sin guardar nada | Java 21 y Spring Boot, en Azure Container Apps |
| Cuentas | Guarda solo quién canjeó un código | PostgreSQL en Neon, con migraciones de Flyway |

## Tus datos

- Tu perfil, tus CV y tus postulaciones viven **en tu navegador**. No hay una base común con los CV de todos que alguien pueda robar.
- El servidor, en São Paulo (Brasil), recibe solo lo necesario para cada cálculo, responde y lo descarta. Calce no guarda registro de las peticiones.
- No hace falta una cuenta para usar Calce. Solo se pide iniciar sesión con Google al canjear un código.
- Puedes exportar un respaldo, importarlo en otro navegador y borrar tu cuenta cuando quieras.

El detalle está en la [política de privacidad](PRIVACIDAD.md).

## Decisiones de diseño

- **Calce nunca agrega habilidades por ti.** Si tu CV menciona algo que no está en tu perfil, te avisa y puedes guardarlo, pero eso no cuenta al sugerir un CV.
- **Sin IA para comparar.** Un catálogo con expresiones regulares es gratis, inmediato y explicable: siempre se sabe por qué se detectó un requisito.
- **La sugerencia explica su motivo.** Gana el CV que menciona más de lo que cumples; en empate, el que corresponde al tipo de cargo (pruebas, desarrollo u otro), luego el más enfocado y el más nuevo.
- **Adaptar crea una copia.** El CV base no cambia ni queda desactualizado. La copia toma el nombre del cargo, que se puede cambiar, y lo usa en el PDF.
- **El PDF enviado se guarda tal cual.** Aunque después edites el CV, sabes qué recibió cada empresa.
- **Una sola plantilla.** El backend dibuja la vista previa y el PDF con el mismo código.
- **Pruebas contra un PostgreSQL real,** con Testcontainers, en vez de una base simulada.

## Seguridad

- El motor rechaza las peticiones que hace cualquier sitio web desde tu navegador.
- Limita las peticiones por IP y el tamaño de cada envío.
- El CV nunca viaja sin cifrar: la extensión solo se conecta por HTTPS o a tu propio equipo.
- La base de datos guarda solo cuentas y huellas de códigos, nunca un CV.

## Calidad

70 pruebas del backend y 128 de la extensión se ejecutan en cada cambio. Las de integración usan un PostgreSQL real. La interfaz tiene modo claro y oscuro, cuida el contraste de los textos (WCAG AA) y nunca comunica algo solo con color.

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

## Plan gratuito

Los CV base, las comparaciones, las postulaciones y el respaldo no tienen límite. Gratis se pueden guardar 2 CV adaptados; un código quita ese límite. Lo que ya creaste nunca se bloquea.

## Límites actuales
- Importar un CV desde texto ordena por títulos de sección, viñetas y fechas, sin IA: reconoce bien los formatos comunes, pero el borrador siempre se revisa antes de guardar. Nunca agrega texto que no estaba.
- El límite del plan gratuito se controla en la extensión, donde están los CV: quien la modifique puede saltárselo.
- Los datos no se sincronizan entre navegadores: se llevan con un respaldo. El archivo no está cifrado e incluye los datos de contacto.
- El motor rechaza las peticiones hechas por sitios web, pero no pide usuario ni contraseña: un programa que no sea un navegador puede usarlo, dentro del límite por IP.
- El extractor solo reconoce las tecnologías de su catálogo y las habilidades de tu perfil, escritas igual.
- El aviso de habilidades fuera del perfil solo reconoce las del catálogo. Lo que el catálogo no conoce no se detecta, y tampoco la experiencia o los logros inventados.
- El catálogo se eligió contando lo que piden 600 ofertas de TI publicadas en Get on Board, más de la mitad en Chile (diciembre de 2026). Con él, las ofertas sin ningún requisito reconocido bajaron de 70 a 29. Quedan fuera palabras ambiguas, como Go, C, R o Cursor; si las agregas a tu perfil, se buscan igual.
- No distingue alternativas: en "React, Vue o similar" cuenta ambos.
- No distingue un requisito obligatorio de uno deseable, ni frases como "no se requiere Java".

## Más información

- [PLAN.md](PLAN.md): alcance, fases y decisiones.
- [PRIVACIDAD.md](PRIVACIDAD.md): qué datos se usan, dónde quedan y cómo borrarlos.

## Licencia
Copyright © 2026 Pablo Mery. Todos los derechos reservados. El código está a la vista para que se pueda leer y evaluar, pero no se puede copiar, modificar, publicar ni usar en otro proyecto sin permiso (ver [LICENSE](LICENSE)). Por eso este repositorio no incluye instrucciones para montarlo.

Los componentes de terceros conservan sus licencias: la letra Archivo (SIL Open Font License, en `extension/public/fuentes/LICENCIA-OFL.txt`), Spring Boot y Flyway (Apache 2.0), openhtmltopdf (LGPL 2.1), React y Vite (MIT). Las demás dependencias están en `pom.xml` y `extension/package.json`.
