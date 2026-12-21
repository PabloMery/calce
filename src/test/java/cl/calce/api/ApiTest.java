package cl.calce.api;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import cl.calce.servicio.CuentaService;
import cl.calce.servicio.IdentidadGoogle;
import cl.calce.servicio.IdentidadGoogle.Persona;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

/** Recorre las rutas de cuentas y la protección local contra un PostgreSQL real. */
@SpringBootTest
@Testcontainers
@Transactional
class ApiTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer postgres = new PostgreSQLContainer("postgres:16-alpine");

    @Autowired WebApplicationContext contexto;
    @Autowired SoloLocal soloLocal;
    @Autowired Limites limites;
    @Autowired CuentaService cuentas;
    @Autowired JdbcClient jdbc;
    @MockitoBean IdentidadGoogle google;
    MockMvc mvc;

    @BeforeEach
    void preparar() {
        mvc = MockMvcBuilders.webAppContextSetup(contexto).addFilters(soloLocal, limites).build();
    }

    @Test
    void rechazaPeticionesDeSitiosWeb() throws Exception {
        String cuerpo = "{\"habilidades\": [\"Java\"]}";

        motor("http://127.0.0.1:8080/api/motor/habilidades", "https://sitio.ejemplo", cuerpo)
                .andExpect(status().isForbidden());
        motor("http://sitio.ejemplo:8080/api/motor/habilidades", null, cuerpo).andExpect(status().isForbidden());
        // un iframe aislado o un archivo local envía "Origin: null"
        motor("http://127.0.0.1:8080/api/motor/habilidades", "null", cuerpo).andExpect(status().isForbidden());
        motor("http://127.0.0.1:8080/api/motor/habilidades", "moz-extension://abc", cuerpo)
                .andExpect(status().isOk());
    }

    @Test
    void losLimitesEstanRegistradosEnLaApp() throws Exception {
        mvc.perform(post("/api/motor/habilidades").contentType(MediaType.APPLICATION_JSON)
                .content(new byte[1_048_577])).andExpect(status().isPayloadTooLarge());
    }

    @Test
    void lasRutasDeDatosLocalesYaNoExisten() throws Exception {
        mvc.perform(get("/api/perfil")).andExpect(status().isNotFound());
        mvc.perform(get("/api/cvs")).andExpect(status().isNotFound());
        mvc.perform(get("/api/postulaciones")).andExpect(status().isNotFound());
    }

    @Test
    void soloQuedanLasTablasDeCuentasYCodigos() {
        List<String> tablas = jdbc.sql("SELECT table_name FROM information_schema.tables "
                + "WHERE table_schema = 'public' ORDER BY table_name").query(String.class).list();

        assertEquals(List.of("codigo", "cuenta", "flyway_schema_history"), tablas);
    }

    @Test
    void unCodigoDaElPlanCompletoAUnaSolaCuenta() throws Exception {
        when(google.verificar("ana")).thenReturn(new Persona("1", "ana@ejemplo.cl"));
        when(google.verificar("luis")).thenReturn(new Persona("2", "luis@ejemplo.cl"));
        List<String> codigos = cuentas.crearCodigos(2);

        cuenta("ana").andExpect(jsonPath("$.completo").value(false));
        canjear("ana", "CALCE-00000-00000-00000-00000").andExpect(status().isConflict());
        canjear("ana", codigos.get(0).toLowerCase().replace("-", " "))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.correo").value("ana@ejemplo.cl"))
                .andExpect(jsonPath("$.completo").value(true));
        cuenta("ana").andExpect(jsonPath("$.completo").value(true)); // en otro navegador

        canjear("luis", codigos.get(0)).andExpect(status().isConflict());
        cuenta("luis").andExpect(jsonPath("$.completo").value(false));
        canjear("ana", codigos.get(1)).andExpect(status().isOk()); // ya tenía el plan: no lo gasta
        canjear("luis", codigos.get(1)).andExpect(status().isOk());
    }

    @Test
    void borrarQuitaLaCuentaYSuCodigoYElCodigoNoSeReusa() throws Exception {
        when(google.verificar("ana")).thenReturn(new Persona("1", "ana@ejemplo.cl"));
        when(google.verificar("luis")).thenReturn(new Persona("2", "luis@ejemplo.cl"));
        List<String> codigos = cuentas.crearCodigos(1);
        canjear("ana", codigos.get(0)).andExpect(status().isOk());

        borrar("ana").andExpect(status().isNoContent()).andExpect(content().string(""));

        assertEquals(0, jdbc.sql("select count(*) from cuenta").query(Long.class).single());
        assertEquals(0, jdbc.sql("select count(*) from codigo").query(Long.class).single());
        cuenta("ana").andExpect(jsonPath("$.completo").value(false));
        canjear("luis", codigos.get(0)).andExpect(status().isConflict());
    }

    @Test
    void borrarUnaCuentaQueNoExisteEsIdempotente() throws Exception {
        when(google.verificar("ana")).thenReturn(new Persona("1", "ana@ejemplo.cl"));

        borrar("ana").andExpect(status().isNoContent());
    }

    @Test
    void borrarSinCredencialEsPeticionInvalida() throws Exception {
        json("/api/cuenta/borrar", "{}").andExpect(status().isBadRequest());
    }

    @Test
    void borrarPorCorreoNoDistingueMayusculasYCuentaLasBorradas() throws Exception {
        when(google.verificar("ana")).thenReturn(new Persona("1", "ana@ejemplo.cl"));
        canjear("ana", cuentas.crearCodigos(1).get(0)).andExpect(status().isOk());

        assertEquals(0, cuentas.borrarPorCorreo("otra@ejemplo.cl"));
        assertEquals(1, jdbc.sql("select count(*) from cuenta").query(Long.class).single());
        assertEquals(1, cuentas.borrarPorCorreo("ANA@ejemplo.cl"));
        assertEquals(0, jdbc.sql("select count(*) from cuenta").query(Long.class).single());
        assertEquals(0, jdbc.sql("select count(*) from codigo").query(Long.class).single());
    }

    private ResultActions borrar(String credencial) throws Exception {
        return json("/api/cuenta/borrar", "{\"credencial\": \"" + credencial + "\"}");
    }

    private ResultActions cuenta(String credencial) throws Exception {
        return json("/api/cuenta", "{\"credencial\": \"" + credencial + "\"}").andExpect(status().isOk());
    }

    private ResultActions canjear(String credencial, String codigo) throws Exception {
        return json("/api/cuenta/canje",
                "{\"credencial\": \"" + credencial + "\", \"codigo\": \"" + codigo + "\"}");
    }

    private ResultActions motor(String ruta, String origen, String cuerpo) throws Exception {
        var peticion = post(ruta).contentType(MediaType.APPLICATION_JSON).content(cuerpo);
        return mvc.perform(origen == null ? peticion : peticion.header("Origin", origen));
    }

    private ResultActions json(String ruta, String cuerpo) throws Exception {
        return mvc.perform(post(ruta).contentType(MediaType.APPLICATION_JSON).content(cuerpo));
    }
}
