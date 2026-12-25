# Verificación final

Autoevaluación de un proyecto de una persona. No es una certificación ISO ni una asesoría legal.

Estados: **Cumple** (con evidencia), **Pendiente** (con su motivo) y **No aplica**.

## Seguridad y privacidad (2026-12-25)

### Seguridad de la aplicación (temas de OWASP ASVS)

Revisión por temas, no requisito por requisito.

| Punto | Estado | Evidencia |
|---|---|---|
| Entradas validadas y con tope de tamaño | Cumple | `Dtos`, `PlantillaCv`, `Limites`; `MotorControllerTest`, `LimitesTest` |
| Una petición no puede ocupar el motor por mucho tiempo | Cumple | Topes de texto, habilidades y CV por petición. Casos extremos en un contenedor con 1 CPU y 2 GB: comparar, 0,7 s; vista previa, 1,3 s; crear un PDF, unos 10 s |
| Muchas peticiones a la vez no tumban el servicio | Cumple | Dos PDF a la vez (`GeneradorPdf`): con 60 simultáneas, las que sobran reciben 503 y el servicio sigue atendiendo |
| Alguien puede ocupar los turnos de PDF por un rato | Aceptado | Los demás reciben un aviso para reintentar; no se pierden ni exponen datos |
| Límite de peticiones por IP | Cumple | `Limites`, 300 por minuto; `LimitesTest` y prueba en el servicio publicado |
| Sin inyección SQL | Cumple | `CuentaService`: los datos van siempre como parámetros |
| Sin ejecución de HTML ajeno | Cumple | `PlantillaCv.escapar`, vista previa en `iframe` con `sandbox=""`, enlaces solo `http(s)` (`enlaceSeguro`) |
| Identidad comprobada en el servidor | Cumple | `IdentidadGoogle`: firma, emisor, destinatario, vencimiento y correo verificado; `IdentidadGoogleTest` |
| Códigos imposibles de adivinar y de un solo uso | Cumple | `Codigo`: 100 bits al azar, en la base solo su SHA-256; canje en una sola instrucción SQL |
| Sitios web ajenos rechazados | Cumple | `SoloLocal`; respuesta 403 en el servicio publicado |
| Conexión cifrada | Cumple | HTTP redirige a HTTPS; TLS 1.0 y 1.1 rechazados; `permisos.mjs` impide compilar con una dirección sin cifrar |
| Errores sin detalles internos | Cumple | `ManejadorErrores`; un pedido mal formado al servicio publicado devuelve solo un mensaje general |
| Bibliotecas sin fallas conocidas | Cumple | `npm audit`: 0. OSV: 0 en 81 bibliotecas Java; 7 no se pudieron identificar en la consulta |
| Sin secretos en el historial | Cumple | Búsqueda de llaves, tokens y archivos de datos en todos los commits; GitHub bloquea la subida de secretos |
| El límite del plan gratuito se controla en la extensión | Aceptado | Quien la modifique puede saltárselo; no expone datos |
| Canje completo contra el servicio publicado | Pendiente | Solo se ha probado en local |

### Privacidad (Ley 19.628, Ley 21.719 e ISO/IEC 27701)

La Ley 21.719 rige desde el 15 de octubre de 2027, según la Ley 21.855.

| Punto | Estado | Evidencia |
|---|---|---|
| Se guarda lo mínimo | Cumple | V6: en la nube solo `cuenta` y `codigo`; el motor no usa la base (`MotorControllerTest`) |
| Los registros no llevan el contenido | Cumple | Sin escritura de contenido en el código; revisión de los registros en vivo |
| La política dice qué se envía, para qué y por cuánto tiempo (art. 14 ter) | Cumple | `PRIVACIDAD.md`, contrastada con el código |
| Borrado, acceso, corrección y traspaso | Cumple | «Borrar mi cuenta», `--borrar-cuenta`, respaldo exportable y correo de contacto; `ApiTest` |
| Enviar solo lo necesario (art. 14 quáter) | Cumple desde la 0.4.1 | Al buscar habilidades en los CV guardados se quitan los correos y teléfonos reconocidos (`sinDatosPersonales` en `api.ts`); `datos.test.ts` |
| Datos fuera de Chile (arts. 14 ter y 27) | Pendiente | La política lo informa. No encontramos una lista chilena de países adecuados; revisar antes del 15 de octubre de 2027 si basta el contrato con cada proveedor |
| Contrato con Neon como encargado (art. 15 bis) | Cumple | Sus [condiciones](https://neon.com/platform-terms) se aceptan al usar el servicio, abarcan los planes de autoservicio e incluyen un anexo de tratamiento de datos |
| Contrato con Azure como encargado (art. 15 bis) | Pendiente | Microsoft tiene un anexo de tratamiento de datos; falta confirmar que cubre la oferta Azure for Students |
| Qué hacer ante una filtración (art. 14 sexies) | Cumple | Procedimiento escrito en las guías privadas: contener, revisar, avisar y registrar |

### Controles de seguridad de la información (ISO/IEC 27001)

| Punto | Estado | Evidencia |
|---|---|---|
| Cambios revisables y probados | Cumple | Pull Request y CI con todas las pruebas |
| Actualización de dependencias | Cumple | Dependabot mensual para Maven, npm, Docker y GitHub Actions |
| Contraseñas fuera del repositorio | Cumple | Secreto de Azure Container Apps |
| Alertas de vulnerabilidades y protección de `main` | Cumple | Activas en GitHub: `main` exige PR con las pruebas `test` y `extension` en verde |
| Continuidad del hosting | Aceptado para la beta | [Azure for Students](https://azure.microsoft.com/en-us/pricing/offers/ms-azr-0170p/) puede terminar sin aviso y retirar recursos tras 90 días sin actividad; los datos de cada persona siguen en su navegador. Antes de cobrar, mudar el servicio |
| Verificación en dos pasos en las cuentas que administran Calce | Pendiente | Confirmar en GitHub, Azure, Neon, Google y Mozilla |
| Recuperación de la base de cuentas | Pendiente | El historial de Neon cubre 6 horas; decidir si basta para la beta |

## Accesibilidad (WCAG 2.2 AA, 2026-12-25)

| Punto | Estado | Evidencia |
|---|---|---|
| Revisión automática | Cumple | axe-core en Firefox: 11 pantallas en modo claro y oscuro, con datos ficticios y sin fallas |
| Contraste de textos y controles | Cumple | `panel.test.ts`; los textos de ejemplo usan `--texto-suave` |
| Ventana de 320 px sin desplazamiento horizontal | Cumple | Panel y editor en la misma revisión |
| Teclado y foco | Cumple | Pestañas con flechas, bloques que conservan el foco, el foco vuelve al cancelar, hoja desplazable; `Editor.test.tsx`, `Respaldo.test.tsx` |
| Avisos anunciados sin mover el foco | Cumple | `role="status"` y `role="alert"`, también al terminar de comparar |
| El color no es la única señal | Cumple | `ESTADOS` y `Calce` llevan ícono y texto |
| Prueba con lector de pantalla | Pendiente | Hace falta recorrerlo a mano; la revisión automática no lo reemplaza |
| PDF etiquetado | Pendiente | El texto se puede seleccionar y leer, pero no lleva etiquetas de accesibilidad |

## Calidad del software (ISO/IEC 25010, 2026-12-25)

| Característica | Estado | Evidencia |
|---|---|---|
| Adecuación funcional | Cumple | 72 pruebas del backend y 131 de la extensión; uso real de Pablo |
| Eficiencia | Cumple | Con el servicio encendido, 95 % de las comparaciones en 0,24 s o menos; si estaba apagado, unos 12 s |
| Compatibilidad | Pendiente | Probado en Firefox; falta el canje en Chrome |
| Capacidad de interacción | Cumple | Sección anterior; importar un CV, deshacer y confirmar antes de borrar |
| Fiabilidad | Cumple | Cada petición tiene un tope de 60 s, un fallo no cambia lo guardado (`cambiar`), respaldo y recordatorio |
| Seguridad | Cumple | Primera sección, con sus pendientes |
| Mantenibilidad | Cumple | Cálculo separado de los controladores, una sola plantilla de CV, CI y migraciones con Flyway |
| Flexibilidad | Cumple | Contenedor que corre igual en local y en la nube; la dirección se elige al compilar |
| Protección frente a daños | No aplica | Calce no controla equipos ni toma decisiones; nunca agrega habilidades que la persona no tiene |

## Revisión del código (2026-12-25)

`/code-review` sobre los cambios de esta verificación: 7 observaciones, todas corregidas.

Revisión independiente del código completo, por un agente sin conocimiento previo de los cambios: 7 fallas (1 alta, 2 medias y 4 bajas). Seis corregidas. Queda una baja: la extensión 0.4.0 muestra un mensaje poco claro si el perfil supera los topes nuevos; la 0.4.1 lo explica.
