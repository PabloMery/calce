package cl.calce.api;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.util.unit.DataSize;

/** Pruebas rápidas de los filtros, sin Spring ni base de datos. */
class LimitesTest {

    private static final Instant INICIO = Instant.parse("2026-12-20T10:00:10Z");

    private int estado(Limites filtro, MockHttpServletRequest peticion) throws Exception {
        var respuesta = new MockHttpServletResponse();
        filtro.doFilter(peticion, respuesta, new MockFilterChain());
        return respuesta.getStatus();
    }

    private MockHttpServletRequest desde(String ip) {
        var peticion = new MockHttpServletRequest("POST", "/api/motor/habilidades");
        peticion.setRemoteAddr(ip);
        peticion.setContent(new byte[10]);
        return peticion;
    }

    private Limites filtro(int maximo, boolean proxy, Clock reloj) {
        return new Limites(maximo, DataSize.ofMegabytes(1), proxy, reloj);
    }

    @Test
    void laPeticionSiguienteAlMaximoRecibe429ConRetryAfter() throws Exception {
        var filtro = filtro(3, false, Clock.fixed(INICIO, ZoneOffset.UTC));

        for (int i = 0; i < 3; i++) {
            assertEquals(200, estado(filtro, desde("10.0.0.1")));
        }
        var respuesta = new MockHttpServletResponse();
        filtro.doFilter(desde("10.0.0.1"), respuesta, new MockFilterChain());

        assertEquals(429, respuesta.getStatus());
        assertEquals("50", respuesta.getHeader("Retry-After")); // faltan 50 s para el próximo minuto
        assertEquals(200, estado(filtro, desde("10.0.0.2")));
    }

    @Test
    void losEncabezadosRateLimitBajanDeUnoEnUnoYElDetalleDel429DiceElTope() throws Exception {
        var filtro = filtro(2, false, Clock.fixed(INICIO, ZoneOffset.UTC));
        var primera = new MockHttpServletResponse();
        filtro.doFilter(desde("10.0.0.1"), primera, new MockFilterChain());
        var segunda = new MockHttpServletResponse();
        filtro.doFilter(desde("10.0.0.1"), segunda, new MockFilterChain());
        var tercera = new MockHttpServletResponse();
        filtro.doFilter(desde("10.0.0.1"), tercera, new MockFilterChain());

        assertEquals("2", primera.getHeader("RateLimit-Limit"));
        assertEquals("1", primera.getHeader("RateLimit-Remaining"));
        assertEquals("50", primera.getHeader("RateLimit-Reset"));
        assertEquals("0", segunda.getHeader("RateLimit-Remaining"));
        assertEquals(429, tercera.getStatus());
        assertEquals("0", tercera.getHeader("RateLimit-Remaining")); // nunca negativo
        assertEquals(tercera.getHeader("Retry-After"), tercera.getHeader("RateLimit-Reset"));
        assertTrue(tercera.getContentAsString().contains(
                "Llegaste al máximo de 2 peticiones por minuto. El contador se reinicia en 50 s."));
    }

    @Test
    void alCambiarDeMinutoVuelveAPasar() throws Exception {
        var reloj = new Clock() {
            Instant ahora = INICIO;
            public java.time.ZoneId getZone() { return ZoneOffset.UTC; }
            public Clock withZone(java.time.ZoneId z) { return this; }
            public Instant instant() { return ahora; }
        };
        var filtro = filtro(1, false, reloj);

        assertEquals(200, estado(filtro, desde("10.0.0.1")));
        assertEquals(429, estado(filtro, desde("10.0.0.1")));
        reloj.ahora = INICIO.plusSeconds(50);
        assertEquals(200, estado(filtro, desde("10.0.0.1")));
    }

    @Test
    void laIpReenviadaSoloSeUsaDetrasDeProxy() throws Exception {
        var conProxy = filtro(1, true, Clock.fixed(INICIO, ZoneOffset.UTC));
        var sinProxy = filtro(1, false, Clock.fixed(INICIO, ZoneOffset.UTC));

        // el cliente inventa la primera IP; cuenta la última, que agrega el balanceador
        assertEquals(200, estado(conProxy, conReenvio("1.1.1.1, 9.9.9.9")));
        assertEquals(429, estado(conProxy, conReenvio("2.2.2.2, 9.9.9.9")));
        assertEquals(200, estado(conProxy, conReenvio("2.2.2.2, 8.8.8.8")));

        assertEquals(200, estado(sinProxy, conReenvio("1.1.1.1")));
        assertEquals(429, estado(sinProxy, conReenvio("2.2.2.2"))); // se ignora: misma IP de conexión
    }

    @Test
    void rechazaCuerposGrandesYSinLargo() throws Exception {
        var filtro = filtro(300, false, Clock.fixed(INICIO, ZoneOffset.UTC));

        var grande = desde("10.0.0.1");
        grande.setContent(new byte[1_048_577]);
        assertEquals(413, estado(filtro, grande));

        var justo = desde("10.0.0.1");
        justo.setContent(new byte[1_048_576]);
        assertEquals(200, estado(filtro, justo));

        var sinLargo = desde("10.0.0.1");
        sinLargo.removeHeader("Content-Length");
        sinLargo.setContent(null);
        sinLargo.addHeader("Transfer-Encoding", "chunked");
        sinLargo.setContentType("application/json");
        assertEquals(411, estado(filtro, sinLargo));

        var consulta = new MockHttpServletRequest("GET", "/api/motor");
        assertEquals(200, estado(filtro, consulta));
    }

    @Test
    void sinSoloLocalElHostAjenoPasaPeroElOrigenWebNo() throws Exception {
        var nube = new SoloLocal(false);
        var local = new SoloLocal(true);

        assertEquals(200, estado(nube, "calce.ejemplo", null));
        assertEquals(403, estado(local, "calce.ejemplo", null));
        assertEquals(403, estado(nube, "calce.ejemplo", "https://sitio.ejemplo"));
        assertEquals(403, estado(nube, "calce.ejemplo", "null"));
        assertEquals(200, estado(nube, "calce.ejemplo", "chrome-extension://abc"));
    }

    private int estado(SoloLocal filtro, String host, String origen) throws Exception {
        var peticion = new MockHttpServletRequest("POST", "/api/motor/habilidades");
        peticion.setServerName(host);
        if (origen != null) {
            peticion.addHeader("Origin", origen);
        }
        var respuesta = new MockHttpServletResponse();
        filtro.doFilter(peticion, respuesta, new MockFilterChain());
        return respuesta.getStatus();
    }

    private MockHttpServletRequest conReenvio(String cabecera) {
        var peticion = desde("172.16.0.1");
        peticion.addHeader("X-Forwarded-For", cabecera);
        return peticion;
    }
}
