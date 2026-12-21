package cl.calce.api;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.Set;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Escuchar en 127.0.0.1 no basta: cualquier página abierta en tu navegador también llega ahí.
 * Si la petición trae Origin, debe ser el de una extensión: así quedan fuera los sitios web y los
 * iframes aislados, que envían "null". En local también se rechazan los dominios ajenos que apuntan
 * a este equipo (Host, el ataque "DNS rebinding"); en la nube el Host es el del servicio y no se revisa.
 */
@Component
@Order(1)
public class SoloLocal extends OncePerRequestFilter {

    private static final Set<String> HOSTS = Set.of("127.0.0.1", "localhost");

    private final boolean soloLocal;

    public SoloLocal(@Value("${calce.solo-local:true}") boolean soloLocal) {
        this.soloLocal = soloLocal;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest peticion, HttpServletResponse respuesta,
                                    FilterChain cadena) throws ServletException, IOException {
        String origen = peticion.getHeader("Origin");
        boolean origenAjeno = origen != null && !origen.matches("(chrome|moz)-extension://.*");
        if (origenAjeno || (soloLocal && !HOSTS.contains(peticion.getServerName()))) {
            respuesta.setStatus(HttpServletResponse.SC_FORBIDDEN);
            return;
        }
        cadena.doFilter(peticion, respuesta);
    }
}
