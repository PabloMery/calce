# Política de privacidad de Calce

**Vigente desde:** la publicación de la versión 0.4.0. Última revisión: 25 de diciembre de 2026.

Calce es una extensión para Firefox (y más adelante Chrome) que compara ofertas de empleo con tu perfil, arma tus CV en PDF y lleva tus postulaciones. La desarrolla y responde por ella Pablo Mery, en Chile. Contacto: **merybzcorps@gmail.com**.

## En corto

- Tus CV, tu perfil y tus postulaciones se guardan **en tu navegador**, no en un servidor.
- Para comparar, mostrar la vista previa, crear un PDF u ordenar un CV pegado, la extensión envía ese contenido al servicio de Calce. El servicio lo procesa, responde y no lo guarda.
- Solo si canjeas un código, Calce guarda tu correo de Google, el identificador de esa cuenta y el código canjeado. Puedes borrarlos tú mismo cuando quieras.
- Calce no vende datos, no muestra publicidad, no usa analítica ni rastreadores y no usa inteligencia artificial.

## Qué datos hay y dónde están

### En tu navegador

Tu perfil (habilidades), tus CV (incluidos los datos de contacto que escribas en ellos), tus postulaciones, los PDF que registraste como enviados y el estado de tu plan se guardan en el almacenamiento de la extensión en tu equipo. No se sincronizan con otros equipos.

Se borran al desinstalar la extensión. Si exportas un respaldo, ese archivo queda donde lo guardes y es tuyo.

### Lo que se envía al servicio de Calce

Cada vez que usas una de estas funciones, la extensión envía por HTTPS solo lo necesario para responder:

| Función | Qué se envía |
|---|---|
| Comparar con una oferta | El texto de la oferta que seleccionaste o pegaste, su título, tus habilidades y, de cada CV, solo su número, su tipo y las habilidades que menciona |
| Guardar el perfil | Las habilidades que escribiste, para reconocerlas, y el contenido de tus CV guardados, para saber cuáles las mencionan. Desde la versión 0.4.1, Calce quita antes los números y correos de «Contacto», y los correos y teléfonos que reconozca en el resto del CV |
| Vista previa, guardar un CV y PDF | El contenido de ese CV, incluidos sus datos de contacto, y tus habilidades |
| Importar desde texto | El texto del CV que pegaste |
| Canjear un código, recuperar el plan o borrar la cuenta | La credencial que Google entrega al iniciar sesión y, al canjear, el código |

El servicio trabaja con esos datos en memoria, devuelve el resultado y los descarta. No los guarda en ninguna base de datos y no los escribe en sus registros.

La extensión no lee las páginas que visitas. Solo usa el texto que tú seleccionas y envías con «Comparar con Calce», o el que pegas.

### Registros técnicos

Calce no guarda un registro de las peticiones. El servidor solo emite mensajes sobre su funcionamiento, como el arranque o un error, que no incluyen el contenido de tus CV ni de las ofertas y que Calce no conserva. Como en todo servicio web, el proveedor que lo aloja recibe tu dirección IP para poder responderte.

Para limitar el abuso, el servicio cuenta cuántas peticiones llegan desde cada IP. Ese contador vive solo en memoria y se reinicia cada minuto.

### Tu cuenta, solo si canjeas un código

Al canjear un código inicias sesión con Google. Calce le pide a Google solo tu correo y un identificador de tu cuenta: no recibe tu contraseña, tu nombre ni ningún otro dato.

Se guardan:

- tu correo y el identificador de tu cuenta de Google;
- la huella del código canjeado (no el código mismo);
- las fechas en que se crearon la cuenta y el código, y la del canje.

Sirven solo para saber que tienes el plan completo y recuperarlo en otro navegador. Se guardan hasta que borres tu cuenta. Después, el historial de recuperación de la base de datos puede conservarlos hasta 6 horas más, y luego desaparecen.

Estos datos los entregas tú, directamente o a través de Google al iniciar sesión. Calce los trata porque son necesarios para darte el plan que pediste, y no los usa para nada más. Lo que sugiere (por ejemplo, qué CV usar) es un cálculo sobre tus propios datos: no decide nada por ti ni crea un perfil tuyo.

## Con quién se comparten

Con nadie, salvo los proveedores que hacen funcionar el servicio, que procesan los datos por encargo de Calce:

- **Microsoft Azure (Container Apps):** ejecuta el servicio. Región: Brazil South (São Paulo, Brasil).
- **Neon:** guarda la base de datos de cuentas y códigos. Región: São Paulo, Brasil.
- **Google (inicio de sesión):** verifica tu identidad cuando canjeas un código. Google trata esos datos según su propia política de privacidad.

Estos proveedores procesan los datos fuera de Chile. El servicio y la base están en Brasil, pero las empresas que los operan son de Estados Unidos y pueden apoyarse en otras, también fuera de Chile ([lista de Neon](https://neon.com/subprocessors)). Chile todavía no publica qué países considera con protección adecuada.

## Tus derechos

Puedes pedir acceso a los datos que Calce tiene de ti, su corrección, su borrado o su traspaso. También puedes oponerte a su uso. Estos derechos están reconocidos por la ley chilena de protección de datos personales.

- **Borrar tu cuenta tú mismo:** en la extensión, en la pestaña Perfil, pulsa «Borrar mi cuenta». Si no aparece, pulsa antes «Ya canjeé uno». Se borran de la base al instante tu correo, el identificador de tu cuenta y el código canjeado, y vuelves al plan gratuito. Ese código no se puede volver a usar. Tus CV y postulaciones siguen en tu navegador.
- **Por correo:** escribe a **merybzcorps@gmail.com** desde el correo de tu cuenta. Sirve también si ya desinstalaste la extensión. La respuesta llega en un plazo máximo de 30 días.
- **Tus datos del navegador:** ya están en tu poder. Puedes exportarlos con «Respaldo» o borrarlos desinstalando la extensión.

Si Calce no responde o rechaza tu solicitud, desde el 15 de octubre de 2027, cuando empiece a regir la Ley 21.719, podrás reclamar ante la Agencia de Protección de Datos Personales.

## Seguridad

- Las conexiones usan HTTPS.
- El servicio rechaza las peticiones que hace cualquier sitio web desde tu navegador, y limita cuántas acepta de cada IP y su tamaño.
- La base de datos guarda solo cuentas y huellas de códigos, nunca un CV.
- Los registros no incluyen el contenido de tus peticiones.

## Menores de edad

Calce está pensado para personas que buscan empleo, mayores de 18 años.

## Cambios

Si esta política cambia, la nueva versión se publica en este mismo archivo con su fecha. Su historial completo queda en el repositorio. Si un cambio afecta lo que se guarda de ti, se avisa en la extensión antes de que aplique.
