# Verificación final

Autoevaluación de un proyecto de una persona. No es una certificación ISO ni una asesoría legal.

Estados: **Cumple** (con evidencia), **Pendiente** (con su motivo) y **No aplica**.

## Seguridad y privacidad (2026-12-25)

### Seguridad de la aplicación (temas de OWASP ASVS)

Revisión por temas, no requisito por requisito.

| Punto | Estado | Evidencia |
|---|---|---|
| Entradas validadas y con tope de tamaño | Cumple | `Dtos`, `PlantillaCv`, `Limites`; `MotorControllerTest`, `LimitesTest` |
| Una petición no puede ocupar el motor por mucho tiempo | Cumple | Topes de 50.000 caracteres y 300 habilidades: peor comparación permitida, menos de 1 s con 1 CPU |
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
| Enviar solo lo necesario (art. 14 quáter) | Pendiente | Al guardar el perfil viajan los CV con sus datos de contacto, que no hacen falta para buscar habilidades |
| Datos fuera de Chile (art. 14 ter, letra h) | Pendiente | La política informa el país y los proveedores; falta revisar si Brasil se considera adecuado |
| Contratos con Azure y Neon como encargados | Pendiente | Revisar sus condiciones de tratamiento de datos |
| Qué hacer ante una filtración (art. 14 sexies) | Pendiente | Falta escribir el procedimiento |

### Controles de seguridad de la información (ISO/IEC 27001)

| Punto | Estado | Evidencia |
|---|---|---|
| Cambios revisables y probados | Cumple | Pull Request y CI con todas las pruebas |
| Actualización de dependencias | Cumple | Dependabot mensual para Maven, npm, Docker y GitHub Actions |
| Contraseñas fuera del repositorio | Cumple | Secreto de Azure Container Apps |
| Alertas de vulnerabilidades y protección de `main` | Pendiente | Se activan en la configuración de GitHub |
| Verificación en dos pasos en las cuentas que administran Calce | Pendiente | Confirmar en GitHub, Azure, Neon, Google y Mozilla |
| Recuperación de la base de cuentas | Pendiente | El historial de Neon cubre 6 horas; decidir si basta para la beta |

## Por revisar

ISO/IEC 25010, WCAG AA, `/code-review` y `/security-review`.
