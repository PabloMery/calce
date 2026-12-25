# Plan de Calce

## Contexto

Calce compara ofertas y sigue postulaciones, pero **no permite crear ni editar un CV**: se cargan con un script fuera del repo. El plan anterior pasaba directo a Gemini sin resolver eso. Además, la regla "vigente = el último de su tipo" haría que un CV adaptado reemplazara al CV base.

**Objetivo:** que Pablo lo use en su búsqueda de empleo, pueda mostrarlo en su CV y quede preparado para ofrecerlo a otras personas. Plazo: 1 a 2 meses. Presupuesto: 0.

**Orden elegido:** ciclo completo local → uso real → IA → nube con beta gratuita. El cobro queda fuera.

## 1. Alcance

**MVP local (fases 0 a 2)**
- Crear y editar CV en una página completa.
- Sugerir el CV más cercano y decir qué le falta.
- Adaptar a mano un CV base a una oferta.
- Encenderlo con un comando y poder respaldar los datos.

**Después del MVP:** IA (fase 4) y nube con beta (fase 5).

**Fuera de este plan:** cobro (los códigos de la beta son gratis), sitio web aparte, varias plantillas, postulación automática, notas y recordatorios, deshacer un envío y borrar postulaciones sueltas.

**El MVP está terminado** cuando Pablo, sin JSON ni scripts, crea un CV, lo adapta a una oferta real, descarga el PDF y registra el envío.

## 2. Arquitectura

Se mantienen las capas actuales: son adecuadas para el tamaño. Lo que mejora es el modelo de CV y dónde se edita.

```
src/main/java/cl/calce/
  modelo/       + ContenidoCv (records tipados, reemplaza Map<String,Object>)
  comparacion/  Comparador ordena CV por cercanía
  servicio/     CalceService, PlantillaCv, GeneradorPdf; IA en la fase 4
  api/          + GET y PUT /api/cvs/{id}; rutas sin datos en la fase 5
extension/
  panel.html    comparar, elegir CV, postular
  editor.html   crear, editar y adaptar CV (pestaña completa)
  src/editor/   componentes del editor; comparte api.ts y los estilos
Dockerfile      mismo empaquetado para uso local y nube
```

Reglas del nuevo modelo:
- **CV base y CV adaptado son distintos:** columna `cv.adaptado` (`false` por defecto). Un adaptado nunca desactualiza a un base.
- **Vigencia:** todo lo que declara sigue en el perfil y, solo si es base, es el último de su tipo.
- **Editar modifica el mismo CV.** El historial no se pierde: el PDF enviado ya se guarda en la postulación.
- **`cubre` siempre se deduce del texto.** La API deja de aceptarlo.
- **Las habilidades propias también cuentan:** si el perfil tiene "Figma", se busca en la oferta y en el CV aunque no esté en el catálogo.

## 3. Cambios

| Acción | Qué |
|---|---|
| **Conservar** | Extractor sin IA, regla de no inventar habilidades, PDF exacto enviado, diseño del PDF, Flyway, DTO, Testcontainers, versión Chrome/Firefox, variables CSS y contraste AA |
| **Refactorizar** | `Comparador`, `CalceService.vigentes` y `guardarCv`, `Cv`, `SoloLocal`, `PostulacionRepository.findAll` (hoy trae los PDF), mensajes 400 en `extension/src/api.ts` |
| **Reescribir** | Solo la lectura y validación manual del JSON en `PlantillaCv`, con `ContenidoCv` |
| **Eliminar** | `cubre` en `CvEntrada`, `version_perfil` y `perfil.version` (sin uso real). `cargar.py` deja de usarse; borrarlo lo decide Pablo |

## 4. Hoja de ruta

Cada tarea es una rama con pruebas y CI en verde. Cada fase depende de la anterior.

### Fase 0. Base segura
1. Integrar `deshacer-perfil` en `main`, con la prueba que falta para "Deshacer cambios". Agrega `jsdom` y `@testing-library/react` como dependencias de desarrollo.
2. `SoloLocal`: rechazar también `Origin: null`. Primero una prueba que reproduzca el envío desde un formulario aislado.
3. Versionar `.gitignore` en la raíz. `CLAUDE.md` sigue fuera del repo, como se decidió antes.
4. `Dockerfile` y servicio `app` en `docker-compose.yml`, publicado solo en `127.0.0.1:8080` y con reinicio automático. Para desarrollar: `docker compose up -d db`.
5. Comandos de respaldo y restauración en el README. El respaldo se guarda fuera del repo.
6. Dependabot para Maven, npm y GitHub Actions; actualizar Spring Boot y openhtmltopdf.

**Listo cuando:** `docker compose up -d` deja Calce funcionando y un respaldo se restaura en una base vacía con los mismos registros.

### Fase 1. Crear y editar CV
1. `ContenidoCv` con las mismas claves de hoy. Los tres CV reales deben dar el mismo texto en PDF antes y después.
2. Migración V3: agrega `adaptado` y quita las columnas de versión. Respaldo antes de aplicarla.
3. `GET` y `PUT /api/cvs/{id}`; `cubre` deducido siempre.
4. Editor: datos, secciones, entradas y logros; agregar, quitar y reordenar con teclado.
5. Botones "Nuevo CV" y "Editar" en el panel. Aviso al salir sin guardar y descarga del PDF.
6. Si el texto menciona algo fuera del perfil, decir qué es. Nunca agregarlo solo.

**Listo cuando:** se crea un CV desde cero y se corrige uno existente sin tocar un JSON.

### Fase 2. Sugerir y adaptar
1. Reconocer habilidades del perfil fuera del catálogo. Al guardar el perfil, sumar las nuevas a `cubre` sin quitar las anteriores, para que eliminar una habilidad siga desactualizando el CV.
2. Elegir el CV vigente que cubre más de lo que se pide y se tiene. En empate, el que tiene menos habilidades ajenas a la oferta; luego, el más nuevo.
3. Mostrar qué le falta al CV sugerido, por ejemplo: "QA cubre 4 de 5. Falta mencionar Docker, que está en tu perfil".
4. "Adaptar a esta oferta": abre una copia en el editor junto a los requisitos y la guarda como `adaptado`.
5. README para portafolio: capturas con datos ficticios, diagrama y decisiones.

**Listo cuando:** adaptar un CV QA no desactualiza el QA base y la sugerencia explica su motivo.

### Fase 3. Uso real
Pablo postula a 10 ofertas reales, sin funciones nuevas. Por cada una anota: si la sugerencia sirvió, requisitos no reconocidos, minutos para adaptar y errores. Solo se corrige lo que aparezca.

**Decisión:** si adaptar a mano resulta rápido, la IA se posterga y se pasa a la fase 5.

### Fase 4. IA como ayuda (opcional)
1. Revisar límites, precio y uso de datos de Gemini antes de programar.
2. Un botón propone una redacción sobre la adaptación manual. No se envían nombre, correo ni teléfono.
3. Mostrar los cambios lado a lado. Cada uno se acepta o rechaza; nada se guarda solo.
4. Validar el formato y las habilidades en el backend. La clave de API vive solo ahí.

**Listo cuando:** las pruebas rechazan respuestas con habilidades ajenas al perfil, y Calce funciona igual sin clave o sin conexión.

### Fase 5. Nube y beta gratuita
**Cambio de diciembre de 2026:** los datos viven en el navegador de cada persona y la nube solo calcula. Así no hay una base común de CV que robar ni contraseñas. La única cuenta es la de Google de quien canjea un código: de ella se guardan el correo, el identificador y el código. A cambio, los datos no se sincronizan entre equipos y se pierden al desinstalar la extensión si no hay respaldo.

1. **Hecho:** comparar hosting. la opción elegida es Azure Container Apps con Azure for Students (2026-12-25), que no pide tarjeta. Reemplaza a Cloud Run, que exige tarjeta o prepago. Calce arranca en 16 s con 1 CPU, pero no con 0,1 ni 0,25 CPU, así que los planes gratuitos de Render y Koyeb no sirven. La suscripción se renueva cada año mientras Pablo sea estudiante; después habría que mudar el contenedor.
2. **Hecho:** rutas `/api/motor`: comparan, muestran la vista previa y crean el PDF con lo que llega en la petición, sin base de datos.
3. **Hecho:** guardar perfil, CV, postulaciones y PDF enviados en el almacenamiento de la extensión (no en la caché, que el navegador puede borrar).
4. **Hecho:** exportar e importar un respaldo, y avisar cuando haga falta uno. Sin esto no hay beta.
5. Plan gratuito y códigos:
   - **Hecho, sin probar con Google:** 2 CV adaptados gratis; los CV base, las postulaciones y el respaldo no tienen límite, y lo ya creado nunca se bloquea. Un código de un solo uso, ligado a una cuenta de Google, quita el límite.
   - Cliente OAuth creado (2026-12-21); canje y recuperación de la cuenta probados en Firefox. Falta probarlo en Chrome.
   - En la beta los códigos son gratis y Pablo los envía a mano, preguntando cuánto pagarían. Si de 20 a 30 personas al menos 3 pagarían, evaluar cobro (pago único), correo automático y trámites tributarios.
6. **Hecho** (traspaso comprobado el 2026-12-20 y rutas antiguas retiradas). Instalar la extensión de forma permanente **antes** del traspaso. En Firefox hoy es un complemento temporal y, según Mozilla, al descargarse se borra su almacenamiento: hay que firmarla en addons.mozilla.org como «no listada», o usar Chrome. Luego, traspasar los datos de Pablo desde PostgreSQL y comprobar que están todos. Resultado: la 0.3.0 se firmó (no listada) y se instaló en Firefox, y los datos de Pablo se traspasaron y comprobaron. Antes del paso 7 se retiraron las rutas y tablas que ya no se usen (`CalceController` y V6), para que el servicio publicado no tenga código que guarde un CV. Tareas detalladas en `docs/specs/2026-12-20-calce-fase-5.md`.
7. **Hecho (2026-12-25), falta la alerta de presupuesto y probar el canje con la 0.4.0:** publicar en la nube el motor y las cuentas, con una base (Neon) que tenga solo las tablas `cuenta` y `codigo`: HTTPS, solo orígenes de extensión (el de Firefox cambia en cada instalación, así que no sirve una lista; la revisión de `Host` queda solo en local), límites de uso y de tamaño, una sola instancia, alerta de presupuesto y registros sin el contenido de las peticiones.
8. **Hecho, falta el correo de contacto:** `PRIVACIDAD.md`, «Borrar mi cuenta» en la extensión, `--borrar-cuenta` para pedidos por correo y textos para la ficha de Mozilla. Política de privacidad, borrado de la cuenta a pedido y declaración de datos en las tiendas. Hoy el manifiesto de Firefox dice que no se envía nada (`none`); al usar la nube habrá que declarar que se transmiten el CV y, al canjear un código, el correo.
9. **Verificación final, antes de invitar a nadie.** Lista en el repositorio con cada punto, su evidencia (prueba, archivo o captura) y lo que quede pendiente:
   - **Leyes de Chile:** Ley 19.628 vigente y Ley 21.719, que la moderniza. Según Garrigues, la Ley 21.855 postergó su aplicación al 15 de octubre de 2027: confirmarlo en el Diario Oficial. Si hay usuarios de otros países, revisar también sus leyes. Consultar a un profesional antes de cobrar.
   - **ISO/IEC 25010 (calidad del software):** revisar sus nueve características: adecuación funcional, eficiencia, compatibilidad, capacidad de interacción, fiabilidad, seguridad, mantenibilidad, flexibilidad y protección frente a daños.
   - **ISO/IEC 27001 y 27701 (seguridad y privacidad):** aplicar los controles que correspondan a un proyecto de una persona. Es una autoevaluación: Calce no puede decir que está certificado.
   - **OWASP ASVS y WCAG AA**, más `/code-review` y `/security-review`.
10. Publicar la extensión e invitar a 5 a 10 personas:
   - **Firefox primero.** Se sube a addons.mozilla.org con el código fuente y las instrucciones para compilarlo, porque Vite lo empaqueta. Su equipo de revisión debe obtener el mismo resultado: probar la compilación en su entorno (Node 24, hoy usamos 22).
   - **Chrome después.** Cobra un registro único. La beta puede ir como «no listada»: la instala quien tenga el enlace. La revisión suele tardar unos días y puede llegar a semanas.
   - **Edge, opcional.** No cobra registro y debería servir la misma versión de Chrome.
   - Para las tres: descripción, capturas con datos ficticios, justificación de cada permiso y enlace a la política de privacidad.

**Listo cuando:** el servicio publicado no guarda ningún CV ni postulación, y un respaldo exportado se importa en un navegador vacío con los mismos registros.

**Ritmo:** lo que ocupa calendario es la revisión de Pablo, la fase 3, las cuentas externas y la revisión de las tiendas, más que escribir el código. Si el plazo aprieta, se recorta la fase 4, nunca la seguridad de la fase 5.

## 5. Pruebas y verificación

- **Reglas** (`comparacion`, `servicio`): pruebas unitarias, incluidos empates y habilidades fuera del catálogo.
- **API y migraciones:** Testcontainers. V3 se prueba además sobre una restauración del respaldo, no solo en una base vacía.
- **Interfaz:** interacciones del editor y del perfil con Testing Library; contraste AA como hoy.
- **Al cerrar cada fase:** `mvn clean verify`, `npm ci && npm test && npm run build` con Node 22 y recorrido manual en Firefox. Chrome, antes de publicar.

## 6. Riesgos y decisiones pendientes

| Riesgo | Respuesta |
|---|---|
| Perder datos al migrar | Respaldo probado en la fase 0, antes de V3 |
| La IA inventa experiencia o logros | El validador solo detecta habilidades, así que la revisión humana es obligatoria |
| El hosting gratuito no soporta Java o se pausa | Probarlo antes de construir la fase 5 |
| Datos personales de terceros | Verificación final de la fase 5 (paso 9) y, antes de cobrar, consultar a un profesional |
| Perder los datos guardados en el navegador | Exportar e importar respaldos antes de la beta (fase 5) |
| Construir sin saber si alguien lo quiere | La beta decide si se habla de cobro |

Por decidir, sin bloquear las fases 0 a 2:
- **Cuándo pagar servidor:** propuesta, al llegar a 20 personas activas por semana o si las pausas molestan en la beta.
- **Chrome Web Store:** cobra un registro único (confirmar el monto al registrarse). Con presupuesto 0, se publica primero en Firefox.
- **Otras áreas además de TI (después de la beta):** el perfil ya acepta cualquier habilidad y la busca en la oferta. Faltan tipos de CV libres (hoy QA, Full Stack y General) y catálogos por área, porque sin ellos Calce no dice qué pide la oferta que la persona no tiene. Empezar por una sola área, elegida según quién pida Calce.
- **Licencia y visibilidad del repo:** definir antes de la beta, porque afecta una venta futura.

## Al aprobar este plan

1. Copiar este contenido a `PLAN.md`.
2. Actualizar `CLAUDE.md`: objetivo, reglas del nuevo modelo, enlace a `PLAN.md` y siguiente paso. Aclarar que una regla nueva rige desde la fase que la implementa, y quitar la indicación de pasar directo a Gemini.
3. Empezar por la fase 0. Subir ramas, abrir PR o publicar requiere el visto bueno de Pablo cada vez.
