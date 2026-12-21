# Datos para la ficha de Calce en AMO

Texto para pegar al publicar en addons.mozilla.org (tarea 17). Antes de usarlo, reemplazar el correo de contacto y la región de Neon en `PRIVACIDAD.md`.

## Política de privacidad

AMO pide el texto de la política: pegar el contenido de `PRIVACIDAD.md` y enlazar a
https://github.com/PabloMery/calce/blob/main/PRIVACIDAD.md

## Declaración de datos del manifiesto

`firefox.mjs` declara en `data_collection_permissions.required`:

| Categoría de Mozilla | Por qué |
|---|---|
| `personallyIdentifyingInfo` | El CV que se envía para la vista previa y el PDF lleva nombre, correo y teléfono. Al canjear un código se guarda el correo de Google. |
| `websiteContent` | El texto de la oferta que la persona selecciona en una página y envía con «Comparar con Calce». |

No se declaran `browsingActivity`, `locationInfo`, `healthInfo`, `financialAndPaymentInfo` ni `authenticationInfo`. Calce no recibe contraseñas: el inicio de sesión lo hace Google.

## Justificación de permisos (para el revisor)

| Permiso | Para qué |
|---|---|
| `contextMenus` | La opción «Comparar con Calce» sobre el texto seleccionado. |
| `sidebar_action` (en Chrome, `sidePanel`) | El panel de Calce. No es un permiso en Firefox. |
| `storage` | Guardar perfil, CV y postulaciones en el navegador. |
| `identity` | Iniciar sesión con Google solo al canjear un código. |
| Host del servicio (`VITE_API`) | Enviar al motor lo que debe calcular. No hay permisos sobre otras páginas. |

## Notas para el revisor

- El código fuente y las instrucciones para compilarlo están en `BUILD.md`.
- Para probar el canje se puede entregar un código de prueba en las notas de la revisión: crear uno con `--crear-codigos=1` y borrarlo después con `--borrar-cuenta`.
