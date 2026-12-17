package cl.calce.api;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.nullValue;
import static org.hamcrest.Matchers.startsWith;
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
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.WebApplicationContext;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

/** Recorre la API de punta a punta contra un PostgreSQL real. */
@SpringBootTest
@Testcontainers
@Transactional
class ApiTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer postgres = new PostgreSQLContainer("postgres:16-alpine");

    @Autowired WebApplicationContext contexto;
    @Autowired SoloLocal soloLocal;
    @Autowired CuentaService cuentas;
    @MockitoBean IdentidadGoogle google;
    MockMvc mvc;

    @BeforeEach
    void preparar() {
        mvc = MockMvcBuilders.webAppContextSetup(contexto).addFilters(soloLocal).build();
    }

    @Test
    void comparaLaOfertaConElPerfil() throws Exception {
        perfil();

        json("/api/comparaciones", "{\"texto\": \"Java, SQL y Docker\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cumples.length()").value(2))
                .andExpect(jsonPath("$.teFalta[0]").value("docker"));
    }

    @Test
    void rechazaPeticionesDeSitiosWeb() throws Exception {
        perfil();

        mvc.perform(get("/api/perfil").header("Origin", "https://sitio.ejemplo")).andExpect(status().isForbidden());
        mvc.perform(get("http://sitio.ejemplo:8080/api/perfil")).andExpect(status().isForbidden());
        mvc.perform(get("http://127.0.0.1:8080/api/perfil").header("Origin", "moz-extension://abc"))
                .andExpect(status().isOk());
    }

    /** Un formulario dentro de un iframe aislado llega con "Origin: null" y sin pedir permiso antes. */
    @Test
    void rechazaElEnvioDesdeUnOrigenAnonimo() throws Exception {
        perfil();
        Number cv = idDe(json("/api/cvs", cv("Java")));
        Number id = idDe(json("/api/postulaciones", "{\"titulo\": \"Dev\", \"texto\": \"Java\"}"));

        mvc.perform(multipart("/api/postulaciones/{id}/envio", id).param("cvId", cv.toString())
                        .header("Origin", "null"))
                .andExpect(status().isForbidden());

        mvc.perform(get("/api/postulaciones")).andExpect(jsonPath("$[0].estado").value("GUARDADA"));
    }

    @Test
    void sinPerfilNoSePuedeComparar() throws Exception {
        json("/api/comparaciones", "{\"texto\": \"Java\"}").andExpect(status().isNotFound());
    }

    @Test
    void loQueNoEstaEnElPerfilSeAvisaPeroNoCuenta() throws Exception {
        perfil();

        json("/api/cvs/vista-previa", cv("Java y Docker"))
                .andExpect(jsonPath("$.fueraDelPerfil.length()").value(1))
                .andExpect(jsonPath("$.fueraDelPerfil[0]").value("docker"));
        json("/api/cvs", cv("Java y Docker"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.desactualizado").value(false));
        mvc.perform(get("/api/cvs"))
                .andExpect(jsonPath("$[0].cubre.length()").value(1))
                .andExpect(jsonPath("$[0].cubre[0]").value("java"));
        json("/api/comparaciones", "{\"texto\": \"Docker\"}")
                .andExpect(jsonPath("$.sugerencia").value(nullValue()));

        perfil("Java", "SQL", "Docker"); // al agregarla, empieza a contar sin volver a guardar el CV
        mvc.perform(get("/api/cvs")).andExpect(jsonPath("$[0].cubre.length()").value(2));
    }

    @Test
    void noGuardaDosVecesLaMismaOferta() throws Exception {
        String oferta = "{\"titulo\": \"Dev Jr\", \"url\": \"https://ejemplo.cl/1\", \"texto\": \"Java\"}";

        json("/api/postulaciones", oferta).andExpect(status().isCreated());
        json("/api/postulaciones", oferta).andExpect(status().isConflict());
    }

    @Test
    void editaUnaPostulacionSinRepetirEnlaces() throws Exception {
        json("/api/postulaciones", "{\"titulo\": \"Otra\", \"url\": \"https://ejemplo.cl/1\", \"texto\": \"Java\"}");
        Number id = idDe(json("/api/postulaciones",
                "{\"titulo\": \"Dev\", \"empresa\": \"https://ejemplo.cl/2\", \"texto\": \"Java\"}"));
        String cambios = "{\"titulo\": \"Dev Jr\", \"empresa\": \"Empresa\", \"url\": \"https://ejemplo.cl/%d\"}";

        editar(id, cambios.formatted(2))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.titulo").value("Dev Jr"))
                .andExpect(jsonPath("$.empresa").value("Empresa"))
                .andExpect(jsonPath("$.url").value("https://ejemplo.cl/2"));
        editar(id, cambios.formatted(2)).andExpect(status().isOk()); // conservar el propio no es repetir
        editar(id, cambios.formatted(1)).andExpect(status().isConflict());
        editar(id, "{\"titulo\": \" \"}").andExpect(status().isBadRequest());
    }

    @Test
    void noCambiaElEstadoAntesDelEnvio() throws Exception {
        Number id = idDe(json("/api/postulaciones", "{\"titulo\": \"Dev\", \"texto\": \"Java\"}"));

        estado(id, "ENTREVISTA").andExpect(status().isConflict());
    }

    @Test
    void registraElEnvioYElAvance() throws Exception {
        perfil();
        Number cv = idDe(json("/api/cvs",
                "{\"base\": \"FULLSTACK\", \"contenido\": {\"nombre\": \"Prueba\"}}"));
        Number id = idDe(json("/api/postulaciones", "{\"titulo\": \"Dev\", \"texto\": \"Java\"}"));

        mvc.perform(multipart("/api/postulaciones/{id}/envio", id)
                        .file(new MockMultipartFile("pdf", "cv.pdf", "application/pdf", new byte[] {1}))
                        .param("cvId", cv.toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("ENVIADA"));

        estado(id, "ENTREVISTA")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("ENTREVISTA"));
    }

    @Test
    void guardaUnCvGeneral() throws Exception {
        perfil();

        json("/api/cvs", "{\"base\": \"GENERAL\", \"contenido\": {\"nombre\": \"Prueba\"}}")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.base").value("GENERAL"));
    }

    @Test
    void generaElPdfYLoGuardaAlEnviar() throws Exception {
        perfil();
        Number cv = idDe(json("/api/cvs", "{\"base\": \"QA\", \"contenido\": "
                + "{\"nombre\": \"Ana Pérez\", \"titulo\": \"Java y SQL\"}}"));
        Number id = idDe(json("/api/postulaciones", "{\"titulo\": \"Dev\", \"texto\": \"Java\"}"));

        // "cubre" se dedujo del texto
        mvc.perform(get("/api/cvs"))
                .andExpect(jsonPath("$[0].cubre.length()").value(2));
        mvc.perform(get("/api/cvs/{id}/pdf", cv))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_PDF))
                .andExpect(content().string(startsWith("%PDF")));

        mvc.perform(multipart("/api/postulaciones/{id}/envio", id).param("cvId", cv.toString()))
                .andExpect(status().isOk());
        mvc.perform(get("/api/postulaciones/{id}/pdf", id))
                .andExpect(content().string(startsWith("%PDF")));
    }

    @Test
    void volverACargarElMismoCvNoLoDuplicaNiLoDesactualiza() throws Exception {
        perfil();
        Number id = idDe(json("/api/cvs", cv("Java")));
        perfil("Java", "SQL", "Git"); // agregar una habilidad no vuelve falso el CV

        json("/api/cvs", cv("Java")).andExpect(jsonPath("$.id").value(id));

        mvc.perform(get("/api/cvs"))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].desactualizado").value(false));
    }

    @Test
    void quitarUnaHabilidadDesactualizaElCvQueLaDeclara() throws Exception {
        perfil();
        idDe(json("/api/cvs", cv("Java y SQL")));
        perfil("Java");

        mvc.perform(get("/api/cvs")).andExpect(jsonPath("$[0].desactualizado").value(true));
        json("/api/comparaciones", "{\"texto\": \"Java\"}")
                .andExpect(jsonPath("$.sugerencia").value(nullValue()));
    }

    @Test
    void borraSoloLosCvDesactualizadosQueNadieUsa() throws Exception {
        perfil();
        Number enviado = idDe(json("/api/cvs", cv("Java")));
        idDe(json("/api/cvs", cv("SQL"))); // lo reemplaza el siguiente y nadie lo usa
        Number vigente = idDe(json("/api/cvs", cv("Java y SQL")));
        Number postulacion = idDe(json("/api/postulaciones", "{\"titulo\": \"Dev\", \"texto\": \"Java\"}"));
        mvc.perform(multipart("/api/postulaciones/{id}/envio", postulacion).param("cvId", enviado.toString()))
                .andExpect(status().isOk());

        mvc.perform(delete("/api/cvs/desactualizados"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.borrados").value(1));

        mvc.perform(get("/api/cvs"))
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].id").value(enviado))
                .andExpect(jsonPath("$[1].id").value(vigente));
        mvc.perform(get("/api/postulaciones/{id}/pdf", postulacion)).andExpect(status().isOk());
    }

    @Test
    void editaElMismoCv() throws Exception {
        perfil();
        Number id = idDe(json("/api/cvs", cv("Java")));

        editarCv(id, "Java y SQL")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(id))
                .andExpect(jsonPath("$.desactualizado").value(false));

        mvc.perform(get("/api/cvs/{id}", id)).andExpect(jsonPath("$.contenido.titulo").value("Java y SQL"));
        mvc.perform(get("/api/cvs"))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].cubre.length()").value(2));
    }

    @Test
    void muestraLaVistaPreviaSinGuardar() throws Exception {
        perfil();

        json("/api/cvs/vista-previa", "{\"contenido\": {\"nombre\": \"Ana <b>\", \"titulo\": \"Java\"}}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.html").value(containsString("<h1>Ana &lt;b&gt;</h1>")))
                .andExpect(jsonPath("$.menciona[0]").value("java"));
        mvc.perform(get("/api/cvs")).andExpect(jsonPath("$.length()").value(0));
    }

    @Test
    void unCvAdaptadoNoDesactualizaAlBase() throws Exception {
        perfil();
        idDe(json("/api/cvs", cv("Java")));
        idDe(json("/api/cvs", cv("SQL").replace("{\"base\"", "{\"adaptado\": true, \"base\"")));

        mvc.perform(get("/api/cvs"))
                .andExpect(jsonPath("$[0].desactualizado").value(false))
                .andExpect(jsonPath("$[1].adaptado").value(true))
                .andExpect(jsonPath("$[1].desactualizado").value(false));
    }

    @Test
    void sugiereElCvAdaptadoYExplicaQueLeFalta() throws Exception {
        perfil("Java", "SQL", "Git");
        idDe(json("/api/cvs", cv("Java")));
        Number adaptado = idDe(json("/api/cvs", cv("Java y SQL").replace("{\"base\"", "{\"adaptado\": true, \"base\"")));

        json("/api/comparaciones", "{\"texto\": \"Java, SQL, Git y Docker\"}")
                .andExpect(jsonPath("$.sugerencia.cvId").value(adaptado))
                .andExpect(jsonPath("$.sugerencia.faltan.length()").value(1))
                .andExpect(jsonPath("$.sugerencia.faltan[0]").value("git"));
    }

    @Test
    void cuentaLasHabilidadesQueNoEstanEnElCatalogo() throws Exception {
        perfil("Java");
        Number id = idDe(json("/api/cvs", cv("Java y Miro")));
        perfil("Java", "Miro"); // el CV ya la mencionaba

        json("/api/comparaciones", "{\"texto\": \"Diseño en Miro\"}")
                .andExpect(jsonPath("$.cumples[0]").value("miro"))
                .andExpect(jsonPath("$.sugerencia.cvId").value(id));

        perfil("Java"); // al quitarla, el CV deja de estar vigente hasta que lo revisas y guardas
        mvc.perform(get("/api/cvs")).andExpect(jsonPath("$[0].desactualizado").value(true));
        editarCv(id, "Java").andExpect(jsonPath("$.desactualizado").value(false));
    }

    @Test
    void enEmpateSugiereElTipoDelCargo() throws Exception {
        perfil();
        Number qa = idDe(json("/api/cvs", cv("Java")));
        Number general = idDe(json("/api/cvs", cv("Java y SQL").replace("QA", "GENERAL")));

        json("/api/comparaciones", "{\"titulo\": \"Analista de Datos\", \"texto\": \"Java\"}")
                .andExpect(jsonPath("$.sugerencia.cvId").value(general));
        json("/api/comparaciones", "{\"titulo\": \"Analista QA\", \"texto\": \"Java\"}")
                .andExpect(jsonPath("$.sugerencia.cvId").value(qa));
    }

    @Test
    void elCvAdaptadoTieneNombrePropioYSeDescargaConEl() throws Exception {
        perfil();
        String adaptado = cv("SQL").replace("{\"base\"", "{\"adaptado\": true, \"nombre\": \"Dev Web\", \"base\"");
        Number id = idDe(json("/api/cvs", adaptado));

        mvc.perform(get("/api/cvs")).andExpect(jsonPath("$[0].nombre").value("Dev Web"));
        mvc.perform(get("/api/cvs/" + id + "/pdf"))
                .andExpect(header().string("Content-Disposition", org.hamcrest.Matchers.containsString("_Dev_Web.pdf")));

        mvc.perform(put("/api/cvs/" + id).contentType(MediaType.APPLICATION_JSON)
                        .content(adaptado.replace("Dev Web", "Datos")))
                .andExpect(jsonPath("$.nombre").value("Datos"));
        json("/api/cvs", adaptado.replace("Dev Web", "x".repeat(81))).andExpect(status().isBadRequest());
    }

    @Test
    void explicaQueDatosEstanMal() throws Exception {
        perfil();

        json("/api/postulaciones", "{\"titulo\": \" \", \"texto\": \"Java\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value(containsString("titulo")));
        json("/api/cvs", "{\"base\": \"QA\", \"contenido\": {\"nombre\": \" \"}}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("El CV necesita un nombre"));
        json("/api/cvs", "{\"base\": \"QA\", \"contenido\": {\"nombre\": \"Ana\", \"secciones\": \"texto\"}}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value(containsString("formato")));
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

    private ResultActions cuenta(String credencial) throws Exception {
        return json("/api/cuenta", "{\"credencial\": \"" + credencial + "\"}").andExpect(status().isOk());
    }

    private ResultActions canjear(String credencial, String codigo) throws Exception {
        return json("/api/cuenta/canje",
                "{\"credencial\": \"" + credencial + "\", \"codigo\": \"" + codigo + "\"}");
    }

    private ResultActions editarCv(Number id, String titulo) throws Exception {
        return mvc.perform(put("/api/cvs/{id}", id).contentType(MediaType.APPLICATION_JSON)
                .content("{\"contenido\": {\"nombre\": \"Prueba\", \"titulo\": \"" + titulo + "\"}}"));
    }

    private static String cv(String titulo) {
        return "{\"base\": \"QA\", \"contenido\": {\"nombre\": \"Prueba\", \"titulo\": \"" + titulo + "\"}}";
    }

    private void perfil() throws Exception {
        perfil("Java", "SQL");
    }

    private void perfil(String... habilidades) throws Exception {
        mvc.perform(put("/api/perfil").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nombre\": \"Prueba\", \"habilidades\": [\""
                                + String.join("\", \"", habilidades) + "\"]}"))
                .andExpect(status().isOk());
    }

    private ResultActions json(String ruta, String cuerpo) throws Exception {
        return mvc.perform(post(ruta).contentType(MediaType.APPLICATION_JSON).content(cuerpo));
    }

    private ResultActions editar(Number id, String cuerpo) throws Exception {
        return mvc.perform(put("/api/postulaciones/{id}", id)
                .contentType(MediaType.APPLICATION_JSON).content(cuerpo));
    }

    private ResultActions estado(Number id, String estado) throws Exception {
        return mvc.perform(patch("/api/postulaciones/{id}/estado", id)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"estado\": \"" + estado + "\"}"));
    }

    private Number idDe(ResultActions resultado) throws Exception {
        String cuerpo = resultado.andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return com.jayway.jsonpath.JsonPath.read(cuerpo, "$.id");
    }
}
