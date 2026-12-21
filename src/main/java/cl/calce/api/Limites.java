package cl.calce.api;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.util.HashMap;
import java.util.Map;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.util.unit.DataSize;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Protege el motor cuando está en la nube: limita las peticiones por IP en cada minuto (429) y el
 * tamaño de lo que se envía (413; 411 si no se declara). Nunca registra la IP ni el contenido.
 */
@Component
@Order(2)
public class Limites extends OncePerRequestFilter {

    private static final long MINUTO_MS = 60_000;

    private final int maximoPorMinuto;
    private final long cuerpoMaximo;
    private final boolean detrasDeProxy;
    private final Clock reloj;
    // shortcut: contador en memoria, vale con una sola instancia (--max-instances=1); con más instancias, pasar a Cloud Armor o Redis
    private final Map<String, Integer> cuentas = new HashMap<>();
    private long minutoActual = -1;

    @Autowired
    public Limites(@Value("${calce.limite-por-minuto:300}") int maximoPorMinuto,
                   @Value("${calce.cuerpo-maximo:1MB}") DataSize cuerpoMaximo,
                   @Value("${calce.detras-de-proxy:false}") boolean detrasDeProxy) {
        this(maximoPorMinuto, cuerpoMaximo, detrasDeProxy, Clock.systemUTC());
    }

    Limites(int maximoPorMinuto, DataSize cuerpoMaximo, boolean detrasDeProxy, Clock reloj) {
        this.maximoPorMinuto = maximoPorMinuto;
        this.cuerpoMaximo = cuerpoMaximo.toBytes();
        this.detrasDeProxy = detrasDeProxy;
        this.reloj = reloj;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest peticion, HttpServletResponse respuesta,
                                    FilterChain cadena) throws ServletException, IOException {
        long ahora = reloj.millis();
        int cuenta = contar(ip(peticion), ahora / MINUTO_MS);
        long segundos = Math.max(1, (MINUTO_MS - ahora % MINUTO_MS + 999) / 1000);
        // se escriben antes de seguir la cadena: después la respuesta ya puede estar enviada
        respuesta.setHeader("RateLimit-Limit", String.valueOf(maximoPorMinuto));
        respuesta.setHeader("RateLimit-Remaining", String.valueOf(Math.max(0, maximoPorMinuto - cuenta)));
        respuesta.setHeader("RateLimit-Reset", String.valueOf(segundos));
        if (cuenta > maximoPorMinuto) {
            respuesta.setHeader("Retry-After", String.valueOf(segundos));
            error(respuesta, 429, "Demasiadas peticiones", "Llegaste al máximo de " + maximoPorMinuto
                    + " peticiones por minuto. El contador se reinicia en " + segundos + " s.");
            return;
        }
        if ("POST".equals(peticion.getMethod())) {
            long largo = peticion.getContentLengthLong();
            if (largo < 0) {
                error(respuesta, 411, "Falta el largo", "La petición debe indicar el tamaño de su contenido");
                return;
            }
            if (largo > cuerpoMaximo) {
                error(respuesta, 413, "Contenido demasiado grande", "El contenido supera el máximo permitido");
                return;
            }
        }
        cadena.doFilter(peticion, respuesta);
    }

    /** Cuenta la petición y devuelve cuántas lleva esta IP en el minuto. */
    private synchronized int contar(String ip, long minuto) {
        if (minuto != minutoActual) { // vaciar cada minuto evita que el mapa crezca sin límite
            cuentas.clear();
            minutoActual = minuto;
        }
        return cuentas.merge(ip, 1, Integer::sum);
    }

    /** Detrás del balanceador de Google solo se confía en la última IP: las anteriores las puede inventar el cliente. */
    private String ip(HttpServletRequest peticion) {
        String reenviada = detrasDeProxy ? peticion.getHeader("X-Forwarded-For") : null;
        if (reenviada == null || reenviada.isBlank()) {
            return peticion.getRemoteAddr();
        }
        return reenviada.substring(reenviada.lastIndexOf(',') + 1).trim();
    }

    private static void error(HttpServletResponse respuesta, int estado, String titulo, String detalle)
            throws IOException {
        respuesta.setStatus(estado);
        respuesta.setContentType("application/problem+json");
        respuesta.setCharacterEncoding(StandardCharsets.UTF_8.name());
        respuesta.getWriter().write("{\"type\":\"about:blank\",\"title\":\"" + titulo + "\",\"status\":" + estado
                + ",\"detail\":\"" + detalle + "\"}");
    }
}
