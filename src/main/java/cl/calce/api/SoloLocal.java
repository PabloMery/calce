package cl.calce.api;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.Set;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Escuchar en 127.0.0.1 no basta: cualquier página abierta en tu navegador también llega ahí.
 * Se rechazan las peticiones hechas por sitios web (Origin) y los dominios ajenos que apuntan
 * a este equipo (Host, el ataque "DNS rebinding"). La extensión usa otro esquema de origen.
 */
@Component
public class SoloLocal extends OncePerRequestFilter {

    private static final Set<String> HOSTS = Set.of("127.0.0.1", "localhost");

    @Override
    protected void doFilterInternal(HttpServletRequest peticion, HttpServletResponse respuesta,
                                    FilterChain cadena) throws ServletException, IOException {
        String origen = peticion.getHeader("Origin");
        boolean esSitioWeb = origen != null && origen.matches("(?i)https?://.*");
        if (esSitioWeb || !HOSTS.contains(peticion.getServerName())) {
            respuesta.setStatus(HttpServletResponse.SC_FORBIDDEN);
            return;
        }
        cadena.doFilter(peticion, respuesta);
    }
}
